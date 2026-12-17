export type Point = { latitude: number; longitude: number };
export type Bounds = { south: number; west: number; north: number; east: number };
export type Viewport = { center: Point; bounds: Bounds; zoom: number; width: number };
export const settleDelay = 500;
export const zoomThreshold = 1;
const earthRadius = 6371008.8;
const radians = Math.PI / 180;

export const wrapLongitude = (longitude: number) => ((longitude + 180) % 360 + 360) % 360 - 180;
export const longitudeSpan = ({ east, west }: Bounds) => east < west ? east + 360 - west : east - west;

export function distanceMeters(a: Point, b: Point) {
  const h = Math.sin((a.latitude - b.latitude) * radians / 2) ** 2 +
    Math.cos(a.latitude * radians) * Math.cos(b.latitude * radians) *
    Math.sin(wrapLongitude(a.longitude - b.longitude) * radians / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function viewportMode({ center, bounds, zoom }: Viewport) {
  if (longitudeSpan(bounds) >= 359.999 || zoom <= 3) return 'world';
  if (zoom <= 9 || longitudeSpan(bounds) >= 180) return 'regional';
  const corners = [bounds.south, bounds.north].flatMap(latitude =>
    [bounds.west, bounds.east].map(longitude => ({ latitude, longitude })),
  );
  return corners.some((point, index) => distanceMeters(center, point) > 25000.000001 ||
    corners.slice(index + 1).some(other => distanceMeters(point, other) > 50000.000001))
    ? 'regional' : 'detailed';
}

function mercatorY(latitude: number) {
  const lat = Math.max(-85.05112878, Math.min(85.05112878, latitude)) * radians;
  return Math.asinh(Math.tan(lat)) / (2 * Math.PI);
}

export function movedEnough(applied: Viewport, current: Viewport) {
  const dx = wrapLongitude(current.center.longitude - applied.center.longitude) / 360;
  const dy = mercatorY(current.center.latitude) - mercatorY(applied.center.latitude);
  const mapWidth = longitudeSpan(applied.bounds) / 360;
  return viewportMode(applied) !== viewportMode(current) ||
    Math.abs(current.zoom - applied.zoom) >= zoomThreshold ||
    Math.hypot(dx, dy) >= mapWidth * 0.2 - 1e-12;
}

export function extendsStreetSearch({ center, bounds, zoom }: Viewport) {
  if (zoom < 19) return false;
  return [
    { latitude: bounds.south, longitude: center.longitude },
    { latitude: bounds.north, longitude: center.longitude },
    { latitude: center.latitude, longitude: bounds.west },
    { latitude: center.latitude, longitude: bounds.east },
  ].some(point => distanceMeters(center, point) < 250);
}
