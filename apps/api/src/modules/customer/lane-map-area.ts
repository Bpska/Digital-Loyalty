import { BadRequestException } from '@nestjs/common';

export type Point = { latitude: number; longitude: number };
export type Bounds = { south: number; west: number; north: number; east: number };
export type SearchKind = 'viewport' | 'discovery' | 'street-expansion';
export type SearchMode = 'detailed' | 'regional' | 'world';
export type LaneMapArea = {
  kind: SearchKind; center: Point; zoom: number; mode: SearchMode;
  bounds: Bounds; radiusMeters?: number; footprint?: Point[] | undefined;
};

export const EARTH_RADIUS_METERS = 6_371_008.8;
const radians = Math.PI / 180;
const boundaryTolerance = 1e-6;

export function longitudeSpan({ west, east }: Bounds): number {
  return east >= west ? east - west : 360 + east - west;
}

export function unwrapLongitude(longitude: number, west: number): number {
  return longitude < west ? longitude + 360 : longitude;
}

const wrap = (longitude: number): number => ((longitude + 540) % 360) - 180;

export function distanceMeters(a: Point, b: Point): number {
  const haversine = Math.sin((a.latitude - b.latitude) * radians / 2) ** 2 +
    Math.cos(a.latitude * radians) * Math.cos(b.latitude * radians) *
    Math.sin((a.longitude - b.longitude) * radians / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

export function radiusBounds(center: Point, meters: number): Bounds {
  const angle = meters / EARTH_RADIUS_METERS;
  const degrees = angle / radians;
  const south = Math.max(-90, center.latitude - degrees);
  const north = Math.min(90, center.latitude + degrees);
  if (south === -90 || north === 90) return { south, north, west: -180, east: 180 };
  const span = Math.asin(Math.sin(angle) / Math.cos(center.latitude * radians)) / radians;
  return { south, north, west: wrap(center.longitude - span), east: wrap(center.longitude + span) };
}

function cross(a: Point, b: Point, c: Point): number {
  return (b.longitude - a.longitude) * (c.latitude - a.latitude) -
    (b.latitude - a.latitude) * (c.longitude - a.longitude);
}

export function resolveLaneMapArea(input: {
  kind: SearchKind;
  center: Point;
  zoom: number;
  bounds?: Bounds | undefined;
  footprint?: Point[] | undefined;
}): LaneMapArea {
  const { kind, center, zoom } = input;
  if (kind !== 'viewport') {
    if (input.bounds || input.footprint) throw new BadRequestException('Radius searches use the centre only');
    const radiusMeters = kind === 'discovery' ? 5000 : 250;
    const mode: SearchMode = zoom <= 3 ? 'world' : zoom <= 9 ? 'regional' : 'detailed';
    return { kind, center, zoom, mode, bounds: radiusBounds(center, radiusMeters), radiusMeters };
  }
  const bounds = input.bounds;
  if (!bounds || bounds.north <= bounds.south || longitudeSpan(bounds) <= 0) {
    throw new BadRequestException('Provide a non-empty viewport');
  }
  const width = longitudeSpan(bounds);
  const unwrappedCenter = unwrapLongitude(center.longitude, bounds.west);
  if (center.latitude < bounds.south || center.latitude > bounds.north ||
      unwrappedCenter > bounds.west + width) {
    throw new BadRequestException('The viewport centre must be inside its bounds');
  }

  const corners = [
    { latitude: bounds.south, longitude: bounds.west },
    { latitude: bounds.south, longitude: bounds.west + width },
    { latitude: bounds.north, longitude: bounds.west + width },
    { latitude: bounds.north, longitude: bounds.west },
  ];
  let footprint: Point[] | undefined;
  if (input.footprint) {
    if (width >= 180 || input.footprint.length < 3 || input.footprint.length > 8) {
      throw new BadRequestException('Invalid viewport footprint');
    }
    footprint = input.footprint.map((point) => ({
      latitude: point.latitude,
      longitude: unwrapLongitude(point.longitude, bounds.west),
    }));
    if (footprint.some((point) => point.latitude < bounds.south || point.latitude > bounds.north ||
        point.longitude > bounds.west + width)) {
      throw new BadRequestException('The footprint must be inside the viewport');
    }
    const polygon = footprint;
    const [a, b, c] = polygon;
    if (!a || !b || !c) throw new BadRequestException('Invalid viewport footprint');
    const orientation = Math.sign(cross(a, b, c));
    if (!orientation || polygon.some((point, index) => {
      const nextIndex = (index + 1) % polygon.length;
      return polygon.some((other, otherIndex) => otherIndex !== index && otherIndex !== nextIndex &&
        orientation * cross(point, polygon[nextIndex] ?? a, other) <= 0);
    })) throw new BadRequestException('The footprint must be a convex polygon with ordered vertices');
    if (orientation < 0) footprint.reverse();
    if (polygon.some((point, index) => cross(point, polygon[index + 1] ?? polygon[0] ?? point,
      { latitude: center.latitude, longitude: unwrappedCenter }) < -1e-12)) {
      throw new BadRequestException('The viewport centre must be inside its footprint');
    }
  }

  const vertices = footprint ?? corners;
  const limited = width < 180 && vertices.every((point, index) =>
    distanceMeters(center, point) <= 25000 + boundaryTolerance &&
    vertices.slice(index + 1).every((other) => distanceMeters(point, other) <= 50000 + boundaryTolerance),
  );
  const mode: SearchMode = width >= 359.999 || zoom <= 3 ? 'world' :
    zoom <= 9 || !limited ? 'regional' : 'detailed';
  return { kind, center, zoom, mode, bounds, footprint };
}
