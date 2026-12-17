import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EARTH_RADIUS_METERS, distanceMeters, radiusBounds, resolveLaneMapArea } from './lane-map-area';
import { LaneMapSearchDto } from './lane-map-search.controller';

const degrees = (meters: number): number => meters * 180 / Math.PI / EARTH_RADIUS_METERS;
const center = { latitude: 0, longitude: 0 };

describe('Lane Maps area validation', () => {
  it.each([
    [24999.99, 'detailed'], [25000, 'detailed'], [25000.01, 'regional'],
  ])('applies the 25 km centre and 50 km diagonal boundaries at %s metres', (distance, mode) => {
    const halfSpan = degrees(distance);
    expect(resolveLaneMapArea({
      kind: 'viewport', center, zoom: 10,
      bounds: { south: -1e-8, north: 1e-8, west: -halfSpan, east: halfSpan },
    }).mode).toBe(mode);
  });

  it('validates the centre-to-corner cap even for a diagonal shorter than 50 km', () => {
    expect(resolveLaneMapArea({
      kind: 'viewport', center, zoom: 14,
      bounds: { south: -0.001, north: 0.001, west: -0.001, east: degrees(25001) },
    }).mode).toBe('regional');
  });

  it('handles wrap, zoom 9 and full-world extent', () => {
    const view = {
      kind: 'viewport' as const, center: { latitude: 0, longitude: -180 },
      bounds: { south: -0.01, north: 0.01, west: 179.99, east: -179.99 },
    };
    expect(resolveLaneMapArea({ ...view, zoom: 15 }).mode).toBe('detailed');
    expect(resolveLaneMapArea({ ...view, zoom: 9 }).mode).toBe('regional');
    expect(resolveLaneMapArea({
      ...view, zoom: 11, bounds: { south: -80, north: 80, west: -180, east: 180 },
    }).mode).toBe('world');
  });

  it('rejects self-intersecting footprints and out-of-range or nonnumeric coordinates', async () => {
    const bounds = { south: -1, north: 1, west: -1, east: 1 };
    expect(() => resolveLaneMapArea({
      kind: 'viewport', center, bounds, zoom: 10,
      footprint: [
        { latitude: -1, longitude: -1 }, { latitude: 1, longitude: 1 },
        { latitude: 1, longitude: -1 }, { latitude: -1, longitude: 1 },
      ],
    })).toThrow();
    for (const latitude of [91, NaN, '0']) {
      const dto = plainToInstance(LaneMapSearchDto, { kind: 'viewport', center: { latitude, longitude: 0 }, zoom: 10, bounds });
      expect(await validate(dto)).not.toHaveLength(0);
    }
  });

  it('uses explicit radius centres and wraps their candidate bounds', () => {
    const location = { latitude: 0, longitude: 179.999 };
    const bounds = radiusBounds(location, 250);
    expect(bounds.west).toBeGreaterThan(bounds.east);
    expect(distanceMeters(location, { latitude: 0, longitude: bounds.east })).toBeCloseTo(250, 5);
    expect(resolveLaneMapArea({ kind: 'discovery', center: location, zoom: 12 }).radiusMeters).toBe(5000);
    expect(resolveLaneMapArea({ kind: 'street-expansion', center: location, zoom: 20 }).radiusMeters).toBe(250);
  });
});
