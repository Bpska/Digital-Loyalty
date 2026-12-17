import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { EARTH_RADIUS_METERS, longitudeSpan, resolveLaneMapArea, type Bounds, type LaneMapArea, type Point, type SearchMode } from './lane-map-area';
import type { LaneMapSearchDto } from './lane-map-search.controller';
import { nearbyOpeningHours } from './nearby-opening-hours';

type Branch = Point & {
  id: string; businessId: string; businessName: string; branchName: string; phone: string | null;
  category: string; categoryKey: string; address: string; timezone: string;
  metadata: Record<string, unknown> | null;
};
type Cluster = Point & { count: number; cell: string; bounds: Bounds };
type SearchRows = { page: Branch[]; pins: Branch[]; clusters: Cluster[] };
type PublicBranch = Omit<Branch, 'metadata' | 'timezone'> & {
  branchId: string; coverPhotos: string[]; vibeTags: string[];
  isOpen: boolean | null; reviewCount: number; vibeScore: number;
} & Record<
  'coverUrl' | 'logoUrl' | 'tagline' | 'description' | 'featuredQuote' | 'offerPrice' | 'offerText' | 'openingHours',
  string | null
>;
export type LaneMapSearchResponse = {
  area: LaneMapArea; mode: SearchMode; items: PublicBranch[]; pins: PublicBranch[];
  clusters: Array<Omit<Cluster, 'cell'> & { id: string }>; nextCursor: string | null;
};
const pageSize = 20;
const pinLimit = 100;

function serializeBranch({ metadata, timezone, ...branch }: Branch, now: Date): PublicBranch {
  const info = metadata ?? {};
  const text = (key: string): string | null => typeof info[key] === 'string' ? info[key] : null;
  const strings = (key: string): string[] => {
    const values = info[key];
    return Array.isArray(values) ? values.filter((value): value is string => typeof value === 'string' && value.trim() !== '') : [];
  };
  const coverPhotos = strings('coverPhotos');
  const reviews: unknown[] = Array.isArray(info.vibeReviews) ? info.vibeReviews : [];
  const ratings = reviews.map(review => review && typeof review === 'object' && 'rating' in review
    ? Number(review.rating) : 0).filter(rating => rating >= 1 && rating <= 5);
  const hours = nearbyOpeningHours(info.openingHours, timezone, now);
  return {
    ...branch, category: branch.category || branch.categoryKey, branchId: branch.id,
    coverUrl: (branch.categoryKey === 'cafe' ? text('cafePhotoUrl') : null) ||
      coverPhotos[0] || text('coverPhoto') || text('coverUrl'),
    coverPhotos, logoUrl: text('logoUrl'), tagline: text('tagline'), description: text('description'),
    featuredQuote: text('featuredQuote'), offerPrice: text('offerPrice'), offerText: text('offerText'),
    openingHours: hours.label, isOpen: hours.isOpen, vibeTags: strings('tags'), reviewCount: ratings.length,
    vibeScore: ratings.length ? Number((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1)) : 0,
  };
}

@Injectable()
export class LaneMapSearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search({ categories, keyword, cursor, ...input }: LaneMapSearchDto): Promise<LaneMapSearchResponse> {
    const area = resolveLaneMapArea(input);
    const categoryKeys = [...new Set(categories ?? [])].sort();
    const text = keyword?.trim().toLowerCase() ?? '';
    const scope = createHash('sha256').update(JSON.stringify([area, categoryKeys, text])).digest('hex').slice(0, 24);
    const [cursorScope, cursorId] = cursor?.split(':') ?? [];
    if (cursor && (cursorScope !== scope || area.mode !== 'detailed')) {
      throw new BadRequestException('The cursor does not match this search');
    }
    const result = { area, mode: area.mode, items: [], pins: [], clusters: [], nextCursor: null };
    if (area.mode === 'world') return result;

    const { west, east, south, north } = area.bounds;
    const longitude = west <= east
      ? Prisma.sql`br.longitude BETWEEN ${west}::numeric AND ${east}::numeric`
      : Prisma.sql`(br.longitude >= ${west}::numeric OR br.longitude <= ${east}::numeric)`;
    const unwrapped = Prisma.sql`(CASE WHEN br.longitude < ${west} THEN br.longitude + 360 ELSE br.longitude END)::float8`;
    const footprint = area.footprint;
    const polygon = footprint?.map((point, index) => {
      const next = footprint[index + 1] ?? footprint[0] ?? point;
      return Prisma.sql`(${next.longitude - point.longitude} * (br.latitude::float8 - ${point.latitude}) -
        ${next.latitude - point.latitude} * (${unwrapped} - ${point.longitude})) >= -1e-12`;
    });
    const radius = area.radiusMeters;
    const haversine = Prisma.sql`power(sin(radians(br.latitude::float8 - ${area.center.latitude}) / 2), 2)
      + cos(radians(br.latitude::float8)) * cos(radians(${area.center.latitude}::float8))
      * power(sin(radians(br.longitude::float8 - ${area.center.longitude}) / 2), 2)`;
    const width = longitudeSpan(area.bounds);

    const [rows] = await this.prisma.$queryRaw<SearchRows[]>`
      WITH eligible AS (
        SELECT br.id, br.business_id AS "businessId", b.name AS "businessName", br.name AS "branchName",
          b.category, b.timezone, br.phone, br.latitude::float8 AS latitude, br.longitude::float8 AS longitude,
          ${unwrapped} AS lon, br.metadata,
          concat_ws(', ', nullif(br.address_line_1, ''), nullif(br.address_line_2, ''),
            nullif(br.city, ''), nullif(br.state, ''), nullif(br.postal_code, '')) AS address,
          CASE
            WHEN b.category ~* 'restro[_ -]?(hotel|caf[eé])|restaurant|food|dining|eatery|dhaba|kitchen|bistro' THEN 'restaurant'
            WHEN b.category ~* 'salon|spa|beauty|barber|grooming' THEN 'salon'
            WHEN b.category ~* 'pharma|chemist|medical[_ -]store|drugstore' THEN 'pharmacy'
            WHEN b.category ~* 'grocery|kirana|supermarket|^mart$' THEN 'grocery'
            WHEN b.category ~* 'ride|taxi|transport|^(auto|cab)$' THEN 'ride'
            WHEN b.category ~* 'cafe|café|coffee|bakery|roastery|(^|[^a-z])tea([^a-z]|$)' THEN 'cafe'
            WHEN b.category ~* 'hotel|resort|lodg|homestay|hostel|guest[_ -]?house|stay|villa|palace|^(inn|suites)$' THEN 'stay'
            WHEN b.category ~* 'clinic|doctor|hospital|dental|diagnostic' THEN 'clinic'
            WHEN 'CAFE' = ANY(packs.names) THEN 'cafe'
            WHEN 'RESTAURANT' = ANY(packs.names) THEN 'restaurant'
            WHEN 'HOTEL' = ANY(packs.names) THEN 'stay'
            WHEN 'CLINIC' = ANY(packs.names) THEN 'clinic'
            WHEN 'PHARMACY' = ANY(packs.names) THEN 'pharmacy'
            ELSE 'retail'
          END AS "categoryKey"
        FROM branches br
        JOIN businesses b ON b.id = br.business_id AND b.status = 'ACTIVE' AND b.deleted_at IS NULL
        LEFT JOIN LATERAL (
          SELECT array_agg(pack::text) AS names FROM business_industry_packs
          WHERE business_id = b.id AND enabled
        ) packs ON true
        WHERE br.is_active AND br.deleted_at IS NULL
          AND br.latitude BETWEEN ${south}::numeric AND ${north}::numeric AND ${longitude}
          ${polygon?.length ? Prisma.sql`AND ${Prisma.join(polygon, ' AND ')}` : Prisma.empty}
          ${radius ? Prisma.sql`AND (${haversine}) <= ${Math.sin(radius / EARTH_RADIUS_METERS / 2) ** 2}` : Prisma.empty}
      ), matched AS MATERIALIZED (
        SELECT * FROM eligible WHERE true
          ${categoryKeys.length ? Prisma.sql`AND "categoryKey" IN (${Prisma.join(categoryKeys)})` : Prisma.empty}
          ${text ? Prisma.sql`AND strpos(lower(concat_ws(' ', "businessName", "branchName", address,
            category, "categoryKey", metadata->>'tags', metadata->>'tagline')), ${text}) > 0` : Prisma.empty}
      ), page AS (
        SELECT * FROM matched
        WHERE ${area.mode === 'detailed'}
          ${cursorId ? Prisma.sql`AND ("businessName", "branchName", id) >
            (SELECT "businessName", "branchName", id FROM matched WHERE id = ${cursorId}::uuid)` : Prisma.empty}
        ORDER BY "businessName", "branchName", id LIMIT ${pageSize + 1}
      ), sampled_pins AS (
        SELECT * FROM matched WHERE ${area.mode === 'detailed'} LIMIT ${pinLimit + 1}
      ), cells AS (
        SELECT *,
          greatest(0, least(7, floor((lon - ${west}) / ${width} * 8)::int)) AS x,
          greatest(0, least(7, floor((latitude - ${south}) / ${north - south} * 8)::int)) AS y
        FROM matched
        WHERE ${area.mode === 'regional'} OR (SELECT count(*) FROM sampled_pins) > ${pinLimit}
      ), clusters AS (
        SELECT concat(x, ':', y) AS cell, count(*)::int AS count, avg(latitude) AS latitude,
          CASE WHEN avg(lon) > 180 THEN avg(lon) - 360 ELSE avg(lon) END AS longitude,
          json_build_object('south', min(latitude), 'north', max(latitude),
            'west', CASE WHEN min(lon) > 180 THEN min(lon) - 360 ELSE min(lon) END,
            'east', CASE WHEN max(lon) > 180 THEN max(lon) - 360 ELSE max(lon) END) AS bounds
        FROM cells GROUP BY x, y ORDER BY x, y
      )
      SELECT
        coalesce((SELECT jsonb_agg(to_jsonb(page) - 'lon' ORDER BY "businessName", "branchName", id) FROM page), '[]'::jsonb) AS page,
        coalesce((SELECT jsonb_agg(to_jsonb(sampled_pins) - 'lon') FROM sampled_pins
          HAVING count(*) <= ${pinLimit}), '[]'::jsonb) AS pins,
        coalesce((SELECT json_agg(clusters) FROM clusters), '[]'::json) AS clusters`;

    if (!rows) return result;
    const now = new Date();
    const items = rows.page.slice(0, pageSize);
    const finalItem = items.at(-1);
    return {
      area, mode: area.mode, items: items.map(branch => serializeBranch(branch, now)),
      pins: rows.pins.map(branch => serializeBranch(branch, now)),
      clusters: rows.clusters.map(({ cell, ...cluster }) => ({ ...cluster, id: `${scope}:${cell}` })),
      nextCursor: rows.page.length > pageSize && finalItem ? `${scope}:${finalItem.id}` : null,
    };
  }
}
