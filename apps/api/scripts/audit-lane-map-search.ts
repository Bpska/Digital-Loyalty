import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import type { PrismaService } from '../src/database/prisma.service';
import { LaneMapSearchService } from '../src/modules/customer/lane-map-search.service';
import type { LaneMapSearchDto } from '../src/modules/customer/lane-map-search.controller';

config({ path: '../../.env' });
const databaseUrl = new URL(process.env.DATABASE_URL ?? '');
assert(['localhost', '127.0.0.1', '[::1]'].includes(databaseUrl.hostname), 'Use a local development database');
const prisma = new PrismaClient();
const rollback = new Error('Discard Lane Maps audit fixtures');

async function audit() {
  try {
    await prisma.$transaction(async tx => {
      const id = randomUUID();
      const keyword = `lane-map-audit-${id}`;
      await tx.business.create({ data: {
        id, name: keyword, slug: keyword, category: 'Cafe', status: 'ACTIVE',
      } });
      const makeBranch = (name: string, latitude: number, longitude: number) => ({
        id: randomUUID(), businessId: id, code: name, name, latitude, longitude,
        addressLine1: 'Fixture only', city: 'Fixture', state: 'Fixture', postalCode: '000000',
      });
      const mysuru = { latitude: 12.305, longitude: 76.645 };
      const bengaluru = { latitude: 12.972, longitude: 77.595 };
      const center = mysuru;
      const bounds = { south: 12.30, north: 12.31, west: 76.64, east: 76.65 };
      const rows = Array.from({ length: 98 }, (_, i) => makeBranch(`Mysuru-${i}`, center.latitude, center.longitude));
      const edge = makeBranch('Mysuru boundary', bounds.south, bounds.west);
      const extra = makeBranch('Mysuru extra', 12.308, 76.649);
      const atDateline = [makeBranch('Dateline west', 0, 179.999), makeBranch('Dateline east', 0, -179.999)];
      await tx.branch.createMany({ data: [
        ...rows, edge, extra, makeBranch('Outside viewport', 12.3101, 76.645),
        makeBranch('Bengaluru', bengaluru.latitude, bengaluru.longitude), ...atDateline,
        { ...makeBranch('Inactive', center.latitude, center.longitude), isActive: false },
      ] });
      const service = new LaneMapSearchService(tx as unknown as PrismaService);
      const request = { kind: 'viewport', center, bounds, zoom: 16, categories: ['cafe'], keyword } satisfies LaneMapSearchDto;
      const first = await service.search(request);
      assert.equal(first.mode, 'detailed');
      assert.equal(first.items.length, 20);
      assert.equal(first.pins.length, 100);
      assert(first.pins.some(place => place.id === edge.id));
      assert(!first.pins.some(place => place.branchName === 'Outside viewport'));
      const ids: string[] = first.items.map(place => place.id);
      let cursor = first.nextCursor;
      while (cursor) {
        const page = await service.search({ ...request, cursor });
        ids.push(...page.items.map(place => place.id));
        cursor = page.nextCursor;
      }
      assert.equal(ids.length, 100);
      assert.equal(new Set(ids).size, 100);
      await assert.rejects(service.search({ ...request, keyword: 'another area', cursor: first.nextCursor! }));

      await tx.branch.create({ data: makeBranch('Mysuru overflow', center.latitude, center.longitude) });
      const overflow = await service.search(request);
      assert.equal(overflow.items.length, 20);
      assert.equal(overflow.pins.length, 0);
      assert.equal(overflow.clusters.reduce((sum, cluster) => sum + cluster.count, 0), 101);
      const regional = await service.search({
        ...request, zoom: 5, center: { latitude: 20, longitude: 79 },
        bounds: { south: 8, north: 36, west: 67, east: 98 },
      });
      assert.equal(regional.mode, 'regional');
      assert.equal(regional.items.length, 0);
      assert.equal(regional.clusters.reduce((sum, cluster) => sum + cluster.count, 0), 103);
      const world = await service.search({
        ...request, zoom: 2, bounds: { south: -85, north: 85, west: -180, east: 180 },
      });
      assert.equal(world.mode, 'world');
      assert.equal(world.items.length + world.pins.length + world.clusters.length, 0);
      const wrapped = await service.search({
        ...request, center: { latitude: 0, longitude: -180 },
        bounds: { south: -0.01, north: 0.01, west: 179.99, east: -179.99 },
      });
      assert.deepEqual(new Set(wrapped.pins.map(pin => pin.id)), new Set(atDateline.map(pin => pin.id)));
      for (const kind of ['discovery', 'street-expansion'] as const) {
        const radius = await service.search({ kind, center: bengaluru, zoom: 16, keyword });
        assert.deepEqual(radius.items.map(place => place.branchName), ['Bengaluru']);
      }
      const rotated = await service.search({
        ...request, footprint: [
          { latitude: 12.30, longitude: 76.645 }, { latitude: 12.305, longitude: 76.65 },
          { latitude: 12.31, longitude: 76.645 }, { latitude: 12.305, longitude: 76.64 },
        ],
      });
      assert.equal(rotated.pins.length, 99);
      assert(!rotated.pins.some(pin => pin.id === edge.id));

      for (const statement of readFileSync('prisma/migrations/20261215000100_lane_map_coordinate_indexes/migration.sql', 'utf8').split(';')) {
        // The statements come from the checked-in migration, never from request input.
        if (statement.trim()) await tx.$executeRawUnsafe(statement.replace('CREATE INDEX', 'CREATE INDEX IF NOT EXISTS'));
      }
      await tx.$executeRaw`
        INSERT INTO branches (id, business_id, name, code, address_line_1, city, state, postal_code, latitude, longitude, updated_at)
        SELECT gen_random_uuid(), ${id}::uuid, 'Dense plan fixture', 'plan-' || i, '', '', '', '',
          CASE WHEN i <= 5000 THEN 12.29 + (i % 1200) * 0.000025 ELSE -60 + (i % 1000) * 0.13 END,
          CASE WHEN i <= 5000 THEN 76.63 + (i % 1100) * 0.000031 ELSE -179 + (i % 900) * 0.39 END,
          now()
        FROM generate_series(1, 25000) AS series(i)`;
      await tx.$executeRaw`ANALYZE branches`;
      const plan = await tx.$queryRaw<Array<{ 'QUERY PLAN': string }>>`
        EXPLAIN (ANALYZE, BUFFERS) SELECT id FROM branches WHERE is_active AND deleted_at IS NULL
          AND latitude BETWEEN 12.30 AND 12.31 AND longitude BETWEEN 76.64 AND 76.65`;
      assert(plan.some(row => /branches_lane_map_(latitude|longitude)_idx/.test(row['QUERY PLAN'])));
      const extensions = await tx.$queryRaw<Array<{ extname: string }>>`
        SELECT extname FROM pg_extension WHERE extname = 'postgis'`;
      console.log(JSON.stringify({
        mode: first.mode, initialPage: first.items.length, pins: first.pins.length,
        overflowClusterCount: overflow.clusters.reduce((sum, cluster) => sum + cluster.count, 0),
        postgis: extensions.length > 0,
        plan: plan.map(row => row['QUERY PLAN']),
      }, null, 2));
      throw rollback;
    }, { timeout: 30000 });
  } catch (error) {
    if (error !== rollback) throw error;
  } finally {
    await prisma.$disconnect();
  }
}

void audit().catch(error => { console.error(error.message); process.exitCode = 1; });
