import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import { nearbyOpeningHours } from '../customer/nearby-opening-hours';
import { publicHotelHeroCaptions } from '../hotel/hotel-hero-captions';
import { isHotelStayCategory } from '../setup/industry-pack';
import { isPrivateHotelMediaTag, publicHotelMediaUrl } from '../hotel/hotel-media-url';

export interface ListPublicPlacesQuery {
  city?: string | undefined;
  area?: string | undefined;
  category?: string | undefined;
  q?: string | undefined;
  isOpen?: string | undefined;
  sort?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

@Injectable()
export class PublicDirectoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: RedisCacheService,
  ) {}

  private jsonObj(v: unknown): Record<string, any> {
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {};
  }

  private resolveBusinessType(cat?: string | null, packs: Array<{ pack: string }> = []): string {
    const rawCat = String(cat ?? '');
    if (/restro[_ -]?(caf[eé]|hotel)/i.test(rawCat)) return 'RESTAURANT';
    if (packs.some((p) => p.pack === 'HOTEL') || /hotel|resort|lodge|homestay|stay/i.test(rawCat)) return 'HOTEL';
    if (packs.some((p) => p.pack === 'SALON') || /salon|spa|beauty|hair|grooming/i.test(cat ?? '')) return 'SALON';
    if (packs.some((p) => p.pack === 'CAFE') || /cafe|café|coffee|bakery|tea/i.test(cat ?? '')) return 'CAFE';
    if (packs.some((p) => p.pack === 'RESTAURANT') || /restaurant|food|dining|eatery/i.test(cat ?? '')) return 'RESTAURANT';
    if (packs.some((p) => p.pack === 'CLINIC') || /clinic|doctor|hospital/i.test(cat ?? '')) return 'CLINIC';
    if (packs.some((p) => p.pack === 'KIRANA') || /kirana|grocery|mart|store/i.test(cat ?? '')) return 'KIRANA';
    return 'RETAIL';
  }

  private schemaOrgType(bType: string): string {
    switch (bType) {
      case 'CAFE':
        return 'CafeOrCoffeeShop';
      case 'RESTAURANT':
        return 'Restaurant';
      case 'HOTEL':
        return 'Hotel';
      case 'SALON':
        return 'BeautySalon';
      case 'CLINIC':
        return 'MedicalClinic';
      case 'KIRANA':
        return 'GroceryStore';
      default:
        return 'LocalBusiness';
    }
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async listPlaces(query: ListPublicPlacesQuery) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 24));
    const cacheKey = RedisCacheService.globalKey(
      'public:places',
      JSON.stringify({ ...query, page, limit }),
    );

    return this.cache.wrap(cacheKey, 30, async () => {
      const now = new Date();
      const branches = await this.prisma.branch.findMany({
        where: {
          isActive: true,
          deletedAt: null,
          business: { status: 'ACTIVE', deletedAt: null },
        },
        select: {
          id: true,
          businessId: true,
          name: true,
          phone: true,
          addressLine1: true,
          addressLine2: true,
          city: true,
          state: true,
          postalCode: true,
          latitude: true,
          longitude: true,
          metadata: true,
          updatedAt: true,
          business: {
            select: {
              id: true,
              name: true,
              slug: true,
              category: true,
              timezone: true,
              industryPacks: { where: { enabled: true }, select: { pack: true } },
            },
          },
        },
        orderBy: [{ isPrimary: 'desc' }, { updatedAt: 'desc' }],
        take: 300,
      });

      const cityFilter = query.city?.trim().toLowerCase() || '';
      const areaFilter = query.area?.trim().toLowerCase() || '';
      const catFilter = query.category?.trim().toLowerCase() || '';
      const qFilter = query.q?.trim().toLowerCase() || '';
      const openOnly = query.isOpen === 'true';

      const mapped = branches.map((b) => {
        const meta = this.jsonObj(b.metadata);
        const bType = this.resolveBusinessType(b.business.category, b.business.industryPacks);
        const coverPhotos = Array.isArray(meta.coverPhotos) ? meta.coverPhotos.filter(Boolean) : [];
        const coverUrl = coverPhotos[0] || meta.coverPhoto || meta.coverUrl || null;
        const hours = nearbyOpeningHours(
          meta.openingHours,
          b.business.timezone,
          now,
          meta.openingHoursTimeFormat ?? meta.timeFormat,
        );
        const reviews = Array.isArray(meta.vibeReviews) ? meta.vibeReviews : [];
        const avgRating = reviews.length
          ? Number(
              (
                reviews.reduce((s: number, r: any) => s + (Number(r?.rating) || 0), 0) /
                reviews.length
              ).toFixed(1),
            )
          : 0;
        const address = [b.addressLine1, b.addressLine2, b.city, b.state, b.postalCode]
          .filter(Boolean)
          .join(', ');

        return {
          id: b.business.id,
          branchId: b.id,
          slug: b.business.slug,
          businessName: b.business.name || b.name,
          branchName: b.name,
          category: b.business.category || bType,
          businessType: bType,
          city: b.city,
          state: b.state,
          area: b.addressLine2 || b.city,
          address,
          latitude: b.latitude ? Number(b.latitude) : null,
          longitude: b.longitude ? Number(b.longitude) : null,
          phone: String(meta.phone || b.phone || '').trim() || null,
          coverUrl,
          coverPhotos,
          tagline: typeof meta.tagline === 'string' ? meta.tagline : '',
          openingHours: hours.label,
          openingHoursTimeFormat: hours.timeFormat,
          isOpen: hours.isOpen,
          vibeScore: avgRating,
          reviewCount: reviews.length,
          tags: Array.isArray(meta.tags) ? meta.tags.slice(0, 6) : [],
          updatedAt: b.updatedAt.toISOString(),
        };
      });

      const filtered = mapped.filter((item) => {
        if (cityFilter && !item.city.toLowerCase().includes(cityFilter)) return false;
        if (areaFilter && !item.area.toLowerCase().includes(areaFilter) && !item.address.toLowerCase().includes(areaFilter)) {
          return false;
        }
        if (
          catFilter &&
          catFilter !== 'all' &&
          item.businessType.toLowerCase() !== catFilter &&
          !item.category.toLowerCase().includes(catFilter)
        ) {
          return false;
        }
        if (openOnly && item.isOpen !== true) return false;
        if (qFilter) {
          const hay = `${item.businessName} ${item.category} ${item.city} ${item.area} ${item.address} ${item.tagline} ${item.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(qFilter)) return false;
        }
        return true;
      });

      if (query.sort === 'rating') {
        filtered.sort((a, b) => b.vibeScore - a.vibeScore || b.reviewCount - a.reviewCount);
      }

      const total = filtered.length;
      const start = (page - 1) * limit;
      return {
        items: filtered.slice(start, start + limit),
        meta: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      };
    });
  }

  async getDirectoryCities() {
    const cacheKey = RedisCacheService.globalKey('public:directory:cities');
    return this.cache.wrap(cacheKey, 120, async () => {
      const branches = await this.prisma.branch.findMany({
        where: { isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
        select: {
          city: true,
          business: { select: { category: true, industryPacks: { where: { enabled: true }, select: { pack: true } } } },
        },
        take: 500,
      });

      const cityMap = new Map<string, number>();
      const catMap = new Map<string, number>();
      for (const b of branches) {
        const city = (b.city || '').trim();
        if (city) cityMap.set(city, (cityMap.get(city) || 0) + 1);
        const bType = this.resolveBusinessType(b.business.category, b.business.industryPacks);
        catMap.set(bType, (catMap.get(bType) || 0) + 1);
      }

      return {
        cities: Array.from(cityMap.entries())
          .map(([name, count]) => ({ name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), count }))
          .sort((a, b) => b.count - a.count),
        categories: Array.from(catMap.entries())
          .map(([key, count]) => ({ key, count }))
          .sort((a, b) => b.count - a.count),
      };
    });
  }

  async getPlaceBySlug(slugOrId: string, baseUrl = 'https://heylane.in') {
    const clean = slugOrId.trim();
    const cacheKey = RedisCacheService.globalKey('public:place', clean);

    return this.cache.wrap(cacheKey, 60, async () => {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean);
      const business = await this.prisma.business.findFirst({
        where: {
          status: 'ACTIVE',
          deletedAt: null,
          ...(isUuid ? { OR: [{ id: clean }, { slug: clean }] } : { slug: clean }),
        },
        select: {
          id: true,
          name: true,
          slug: true,
          category: true,
          timezone: true,
          updatedAt: true,
          industryPacks: { where: { enabled: true }, select: { pack: true } },
          branches: {
            where: { isActive: true, deletedAt: null },
            orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
            take: 1,
          },
          memberships: {
            where: { isActive: true, deletedAt: null, user: { phone: { not: null } } },
            orderBy: { createdAt: 'asc' },
            take: 1,
            select: { user: { select: { phone: true } } },
          },
        },
      });

      if (!business) {
        throw new NotFoundException('Business profile not found');
      }

      const branch = business.branches[0] || null;
      const meta = this.jsonObj(branch?.metadata);
      const bType = this.resolveBusinessType(business.category, business.industryPacks);
      const hours = nearbyOpeningHours(
        meta.openingHours,
        business.timezone,
        new Date(),
        meta.openingHoursTimeFormat ?? meta.timeFormat,
      );
      const coverPhotos = Array.isArray(meta.coverPhotos) ? meta.coverPhotos.filter(Boolean) : [];
      const highlightPhotos = Array.isArray(meta.highlightPhotos) ? meta.highlightPhotos.filter(Boolean) : [];
      const phone = String(meta.phone || branch?.phone || business.memberships[0]?.user?.phone || '').trim() || null;
      const address = [branch?.addressLine1, branch?.addressLine2, branch?.city, branch?.state, branch?.postalCode]
        .filter(Boolean)
        .join(', ');

      const rawReviews = Array.isArray(meta.vibeReviews) ? meta.vibeReviews : [];
      const reviews = rawReviews.slice(0, 15).map((r: any) => ({
        id: String(r?.id || ''),
        guestName: String(r?.guestName || 'Guest'),
        rating: Number(r?.rating || 5),
        comment: String(r?.comment || ''),
        date: String(r?.date || ''),
        vibeTags: Array.isArray(r?.vibeTags) ? r.vibeTags : [],
        reply: r?.reply ? String(r.reply) : null,
      }));
      const vibeScore = reviews.length
        ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
        : 0;

      // Load vertical catalog preview (Salon / Hotel / Cafe menu)
      const [salonServices, hotelProperties, menuItems] = await Promise.all([
        bType === 'SALON'
          ? (this.prisma.$queryRawUnsafe?.(
              `SELECT id, name, category, duration_minutes AS "durationMinutes", price, offer_price AS "offerPrice", description, media
               FROM salon_services
               WHERE business_id = $1 AND status <> 'INACTIVE'
               ORDER BY created_at ASC
               LIMIT 24`,
              business.id,
            ).catch(() => []) ?? Promise.resolve([]))
          : Promise.resolve([]),
        bType === 'HOTEL'
          ? this.prisma.hotelProperty.findMany({
              where: { businessId: business.id, ...(branch ? { OR: [{ branchId: branch.id }, { branchId: null }] } : { branchId: null }) },
              orderBy: [{ branchId: { sort: 'desc', nulls: 'last' } }, { createdAt: 'asc' }, { id: 'asc' }],
              take: 1,
              include: {
                promotions: {
                  where: { status: 'ACTIVE', announcement: { not: null }, bookingFrom: { lte: new Date() }, bookingTo: { gte: new Date() } },
                  orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
                  select: { announcement: true },
                  take: 1,
                },
                roomTypes: {
                  where: { isActive: true },
                  take: 12,
                  include: {
                    mediaAssets: { orderBy: { sortOrder: 'asc' }, take: 5 },
                    ratePlans: { include: { ratePlan: true }, take: 1 },
                  },
                },
                amenities: { include: { amenity: true } },
              },
            }).catch(() => [])
          : Promise.resolve([]),
        bType === 'CAFE' || bType === 'RESTAURANT'
          ? this.prisma.item.findMany({
              where: { businessId: business.id, isActive: true },
              orderBy: { name: 'asc' },
              take: 40,
              select: {
                id: true,
                name: true,
                category: { select: { name: true } },
                variants: {
                  take: 1,
                  select: {
                    prices: { take: 1, select: { price: true } },
                  },
                },
              },
            }).catch(() => [])
          : Promise.resolve([]),
      ]);

      const hotel = hotelProperties[0] || null;
      const rooms = hotel
        ? hotel.roomTypes.map((rt: any) => ({
            id: rt.id,
            name: rt.name,
            description: String(rt.description || '').replace(/\n?<!--PRICING_CONFIG:.*?-->/g, '').trim(),
            bedType: rt.bedType,
            sizeSqft: rt.sizeSqft,
            pricePerNight: Number(rt.ratePlans?.[0]?.ratePlan?.basePrice ?? 0),
            images: (rt.mediaAssets || [])
              .filter((m: any) => !isPrivateHotelMediaTag(m.tag))
              .map((m: any) => publicHotelMediaUrl(m.id, m.url))
              .filter(Boolean),
          }))
        : [];

      const menu = menuItems.map((it: any) => ({
        id: it.id,
        name: it.name,
        categoryName: it.category?.name || 'Menu',
        price: Number(it.variants?.[0]?.prices?.[0]?.price ?? 0),
      }));

      const canonicalUrl = `${baseUrl.replace(/\/+$/, '')}/place/${business.slug}`;
      const citySlug = (branch?.city || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': this.schemaOrgType(bType),
            name: business.name,
            url: canonicalUrl,
            ...(coverPhotos[0] ? { image: coverPhotos } : {}),
            ...(phone ? { telephone: phone } : {}),
            description: typeof meta.description === 'string' && meta.description.trim()
              ? meta.description.trim()
              : `${business.name} in ${branch?.city || 'India'} — verified on HeyLane.`,
            address: {
              '@type': 'PostalAddress',
              streetAddress: [branch?.addressLine1, branch?.addressLine2].filter(Boolean).join(', '),
              addressLocality: branch?.city || '',
              addressRegion: branch?.state || '',
              postalCode: branch?.postalCode || '',
              addressCountry: 'IN',
            },
            ...(branch?.latitude && branch?.longitude
              ? {
                  geo: {
                    '@type': 'GeoCoordinates',
                    latitude: Number(branch.latitude),
                    longitude: Number(branch.longitude),
                  },
                }
              : {}),
            ...(vibeScore > 0 && reviews.length > 0
              ? {
                  aggregateRating: {
                    '@type': 'AggregateRating',
                    ratingValue: vibeScore,
                    reviewCount: reviews.length,
                  },
                }
              : {}),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Directory', item: `${baseUrl.replace(/\/+$/, '')}/directory` },
              ...(citySlug
                ? [{ '@type': 'ListItem', position: 2, name: branch?.city || '', item: `${baseUrl.replace(/\/+$/, '')}/in/${citySlug}` }]
                : []),
              { '@type': 'ListItem', position: citySlug ? 3 : 2, name: business.name, item: canonicalUrl },
            ],
          },
          {
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: `What are the opening hours of ${business.name}?`,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: hours.label ? `${business.name} is open ${hours.label}.` : `Contact ${business.name} directly for current timings.`,
                },
              },
              {
                '@type': 'Question',
                name: `Where is ${business.name} located?`,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: address ? `${business.name} is located at ${address}.` : `${business.name} is located in ${branch?.city || 'India'}.`,
                },
              },
              ...(phone
                ? [
                    {
                      '@type': 'Question',
                      name: `How can I contact ${business.name}?`,
                      acceptedAnswer: {
                        '@type': 'Answer',
                        text: `You can call ${business.name} directly at ${phone}.`,
                      },
                    },
                  ]
                : []),
            ],
          },
        ],
      };

      return {
        businessId: business.id,
        branchId: branch?.id || '',
        slug: business.slug,
        businessName: business.name,
        category: business.category || bType,
        businessType: bType,
        city: branch?.city || '',
        state: branch?.state || '',
        area: branch?.addressLine2 || branch?.city || '',
        address,
        latitude: branch?.latitude ? Number(branch.latitude) : null,
        longitude: branch?.longitude ? Number(branch.longitude) : null,
        phone,
        openingHours: hours.label,
        openingHoursTimeFormat: hours.timeFormat,
        isOpen: hours.isOpen,
        coverPhotos,
        ...(isHotelStayCategory(business.category) ? { hotelHeroCaptions: publicHotelHeroCaptions(coverPhotos, meta.hotelHeroCaptions) } : {}),
        ...(hotel ? {
          roomsFull: hotel.manualRoomsFull,
          hotelAnnouncement: hotel.status === 'LIVE' && hotel.listedOnMarketplace ? hotel.promotions[0]?.announcement ?? null : null,
        } : {}),
        highlightPhotos,
        tagline: typeof meta.tagline === 'string' ? meta.tagline : '',
        about: typeof meta.description === 'string' ? meta.description : '',
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        vibeScore,
        reviewCount: reviews.length,
        reviews,
        salonServices,
        rooms,
        menu,
        canonicalUrl,
        jsonLd,
        updatedAt: business.updatedAt.toISOString(),
      };
    });
  }

  async buildSitemapXml(baseUrl = 'https://heylane.in'): Promise<string> {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const cacheKey = RedisCacheService.globalKey('public:sitemap', cleanBase);
    return this.cache.wrap(cacheKey, 300, async () => {
      const [businesses, citiesData] = await Promise.all([
        this.prisma.business.findMany({
          where: { status: 'ACTIVE', deletedAt: null },
          select: { slug: true, updatedAt: true },
          take: 5000,
        }),
        this.getDirectoryCities(),
      ]);

      const urls: string[] = [
        `<url><loc>${cleanBase}/directory</loc><changefreq>daily</changefreq><priority>0.9</priority></url>`,
      ];

      for (const c of citiesData.cities) {
        urls.push(
          `<url><loc>${cleanBase}/in/${encodeURIComponent(c.slug)}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`,
        );
      }

      for (const b of businesses) {
        urls.push(
          `<url><loc>${cleanBase}/place/${encodeURIComponent(b.slug)}</loc><lastmod>${b.updatedAt.toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
        );
      }

      return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
    });
  }

  buildRobotsTxt(baseUrl = 'https://heylane.in'): string {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    return [
      'User-agent: *',
      'Allow: /directory',
      'Allow: /in/',
      'Allow: /place/',
      'Disallow: /api/',
      'Disallow: /login',
      'Disallow: /dashboard/',
      `Sitemap: ${cleanBase}/sitemap.xml`,
    ].join('\n');
  }

  async buildLlmsTxt(baseUrl = 'https://heylane.in'): Promise<string> {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const citiesData = await this.getDirectoryCities();
    const topCities = citiesData.cities.slice(0, 20).map((c) => `- ${c.name} (${c.count} places): ${cleanBase}/in/${c.slug}`).join('\n');
    return [
      '# HeyLane Local Business Directory',
      '',
      '> Verified local cafés, restaurants, salons, hotels, clinics, and stores across India with live hours, menus, services, room rates, and Lane Vibe guest reviews.',
      '',
      '## Key Public Endpoints',
      `- Directory: ${cleanBase}/directory`,
      `- Sitemap: ${cleanBase}/sitemap.xml`,
      `- Public Places API: ${cleanBase}/api/v1/public/places`,
      '',
      '## Active Cities',
      topCities || '- Bhubaneswar',
    ].join('\n');
  }

  async renderPlaceSeoHtml(slugOrId: string, baseUrl = 'https://heylane.in'): Promise<string> {
    const place = await this.getPlaceBySlug(slugOrId, baseUrl);
    const title = this.escapeHtml(`${place.businessName} — ${place.category} in ${place.city || 'India'} | HeyLane`);
    const desc = this.escapeHtml(
      place.about || place.tagline || `${place.businessName} (${place.category}) at ${place.address}. View hours, menu/services, and Lane Vibe reviews on HeyLane.`,
    );
    const image = place.coverPhotos[0] ? this.escapeHtml(String(place.coverPhotos[0])) : '';
    const jsonLdString = JSON.stringify(place.jsonLd).replace(/</g, '\\u003c');

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <meta name="description" content="${desc}" />
  <link rel="canonical" href="${this.escapeHtml(place.canonicalUrl)}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:type" content="business.business" />
  <meta property="og:url" content="${this.escapeHtml(place.canonicalUrl)}" />
  ${image ? `<meta property="og:image" content="${image}" />` : ''}
  <script type="application/ld+json">${jsonLdString}</script>
</head>
<body>
  <main>
    <h1>${this.escapeHtml(place.businessName)}</h1>
    <p>${this.escapeHtml(place.category)} · ${this.escapeHtml(place.address)}</p>
    ${place.openingHours ? `<p>Hours: ${this.escapeHtml(place.openingHours)}</p>` : ''}
    ${place.phone ? `<p>Phone: ${this.escapeHtml(place.phone)}</p>` : ''}
    ${place.vibeScore > 0 ? `<p>Lane Vibe Rating: ${place.vibeScore}/5 (${place.reviewCount} reviews)</p>` : ''}
    <p>${desc}</p>
  </main>
</body>
</html>`;
  }

  async renderDirectorySeoHtml(city?: string, category?: string, baseUrl = 'https://heylane.in'): Promise<string> {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const data = await this.listPlaces({ city, category, sort: 'rating', limit: 30 });
    const cityTitle = city ? city.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '';
    const catTitle = category && category !== 'all' ? category.toUpperCase() : 'Businesses';
    const title = this.escapeHtml(`Best ${catTitle}${cityTitle ? ` in ${cityTitle}` : ''} | HeyLane Directory`);
    const canonical = city
      ? `${cleanBase}/in/${encodeURIComponent(city)}${category ? `/${encodeURIComponent(category)}` : ''}`
      : `${cleanBase}/directory`;
    const itemListJsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: title,
      url: canonical,
      numberOfItems: data.items.length,
      itemListElement: data.items.map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: p.businessName,
        url: `${cleanBase}/place/${p.slug}`,
      })),
    }).replace(/</g, '\\u003c');
    const links = data.items
      .map((p) => `<li><a href="${cleanBase}/place/${this.escapeHtml(p.slug)}">${this.escapeHtml(p.businessName)}</a> — ${this.escapeHtml(p.address || p.city)}</li>`)
      .join('\n');

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <meta name="description" content="Explore ${data.items.length} verified ${this.escapeHtml(catTitle)}${cityTitle ? ` in ${this.escapeHtml(cityTitle)}` : ''} with ratings, hours, menus, and contacts on HeyLane." />
  <link rel="canonical" href="${this.escapeHtml(canonical)}" />
  <script type="application/ld+json">${itemListJsonLd}</script>
</head>
<body>
  <main>
    <h1>${title}</h1>
    <ul>${links}</ul>
  </main>
</body>
</html>`;
  }
}
