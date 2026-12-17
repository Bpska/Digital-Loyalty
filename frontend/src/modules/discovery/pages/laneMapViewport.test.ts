import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distanceMeters, extendsStreetSearch, movedEnough, viewportMode, wrapLongitude, type Viewport } from './laneMapViewport.ts';

const base: Viewport = {
  center: { latitude: 12.305, longitude: 76.645 },
  bounds: { south: 12.3, west: 76.64, north: 12.31, east: 76.65 },
  width: 450, zoom: 16,
};

test('cumulative pans cross the 20 percent threshold in either direction', () => {
  for (const sign of [1, -1]) {
    const pan = (delta: number): Viewport => ({
      ...base, center: { ...base.center, longitude: base.center.longitude + sign * delta },
      bounds: { ...base.bounds, west: base.bounds.west + sign * delta, east: base.bounds.east + sign * delta },
    });
    assert(!movedEnough(base, pan(0.0019)));
    assert(movedEnough(base, pan(0.002)));
    assert(!movedEnough(base, pan(0.0011)));
  }
});

test('fractional zoom and regional and world transitions are meaningful', () => {
  assert(!movedEnough(base, { ...base, zoom: 15.01 }));
  assert(movedEnough(base, { ...base, zoom: 15 }));
  assert.equal(viewportMode({ ...base, zoom: 9 }), 'regional');
  assert.equal(viewportMode({ ...base, bounds: { south: -85, north: 85, west: -180, east: 180 } }), 'world');
});

test('antimeridian pans project across the short side and street expansion is explicit', () => {
  const start = { ...base, center: { latitude: 0, longitude: 179.9995 },
    bounds: { south: -0.005, north: 0.005, west: 179.995, east: -179.995 } };
  const moved = { ...start, center: { latitude: 0, longitude: wrapLongitude(180.001) } };
  assert(!movedEnough(start, moved));
  assert(!extendsStreetSearch(base));
  assert(extendsStreetSearch({
    ...base, zoom: 20, bounds: { south: 12.304, north: 12.306, west: 76.644, east: 76.646 },
  }));
});

test('device-to-business distance uses the original city after a pan', () => {
  const device = { latitude: 12.972, longitude: 77.595 };
  const meters = distanceMeters(device, base.center);
  assert(meters > 126000 && meters < 129000);
});
