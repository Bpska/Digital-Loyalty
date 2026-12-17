# Lane Maps area search

## Existing behavior

| Surface | Status before the change | Evidence |
| --- | --- | --- |
| Flutter customer Lane Maps | Partial | The map used Google Maps Flutter 2.20.1. The button read the visible region, downloaded the directory with the location as its origin, and applied bounds after download. The directory request carried no viewport. The map had no settled-camera threshold or cluster response. |
| React Lane View | Missing | The `/lane-view` route in `frontend/src/routes/klyroRoutes.jsx` displayed an unbounded `GET /customer/nearby-branches` result. The separate branch-location editor already used Leaflet 1.9.4 through React Leaflet 4.2.1. |
| Existing customer API | Partial | `CustomerService.nearby` supported rectangular branch filtering and a directory cursor. It could also provide estimated locations and had no search-mode gating or independent marker payload. |
| PostgreSQL | Partial | Registered branch locations are stored as `DECIMAL(10,7)` latitude and longitude. Existing nearby eligibility requires an active, non-deleted business and branch. The local database has no PostGIS extension and the existing branch indexes did not cover geographic filtering. |

Replaying the old Flutter directory request with simulated Bengaluru coordinates returned nine rows. Its single registered location was outside the Mysuru viewport. The request was `GET /api/v1/customer/nearby-branches?directoryPage=branches&limit=100&latitude=12.972&longitude=77.595`. The client performed the area filter after receiving this response.

## Implementation

- Flutter reads the settled Google Maps camera and projects visible corners when the map is tilted or rotated. React uses Leaflet's settled movement event and retains the map camera across list toggles. Both keep device location, camera, and applied search separate.
- The detailed-search button evaluates cumulative projected movement after 500 ms. The thresholds are 20% of the applied viewport width or one zoom level. Regional and world changes use coarse search modes.
- Detailed mode returns a 20-row page and up to 100 independent pins. Higher pin counts use clusters across the matching set. Regional responses are capped at 64 cells. The world response requires no listing database query.
- Map searches use inclusive bounds and an optional convex footprint. Discovery starts with a 5 km radius. Empty results can be expanded explicitly, with a 250 m centre-based search offered at street level when it reaches beyond the viewport.
- Both clients retain the last response on failure, retry the failed request, cancel superseded requests, and keep list pagination tied to the applied query. Card distances are calculated on the client from the device fix.

## API and database

`POST /api/v1/customer/lane-maps/search` accepts `kind` (`viewport`, `discovery` or `street-expansion`), `center`, `zoom`, optional `categories` and `keyword`, and a scoped `cursor`. A viewport requires `bounds` and may include 3–8 ordered `footprint` vertices. Radius requests supply a centre and omit bounds.

The response includes `area`, `mode`, `items`, `pins`, `clusters` and `nextCursor`. A cluster includes an ID, a count, a position and drill-down bounds. Viewport requests carry the camera position. Card distance needs neither a server-side device-location field nor a shared cache.

Deploy migration `20261215000100_lane_map_coordinate_indexes` with the regular Prisma migration process. It adds two partial coordinate indexes for active branches. The endpoint uses indexed coordinate predicates and a Haversine distance calculation for radial searches.

## Captured remote-city request

The Chromium smoke test mounted the production Lane View component and sent requests through the local REST API. Simulated GPS was in Bengaluru at `12.972, 77.595`. After selecting Mysuru and dragging at zoom 14, the drag sent no search. Clicking **Search this area** sent the captured body below.

```json
{
  "categories": [],
  "keyword": "",
  "kind": "viewport",
  "center": { "latitude": 12.305035007923687, "longitude": 76.67959213256836 },
  "zoom": 14,
  "bounds": {
    "south": 12.287507916038171,
    "north": 12.322560930368583,
    "west": 76.62551879882812,
    "east": 76.7336654663086
  }
}
```

The API returned HTTP 200. The development database had no eligible locations in those bounds, so the map and list both showed the empty state. Switching views caused no extra search. The browser check also passed at a 390 px viewport. The Flutter entry-point test used a Mysuru listing fixture and verified the pin and list card with a Bengaluru-based distance.

## Verification

- The Flutter entry-point tests covered the 19% and 20% thresholds, the 500 ms settle delay, one request for repeated taps, retained results on failure, retry, movement during a request, and stale responses. Existing category and Café photo tests passed.
- The React viewport tests covered projected thresholds in both directions, fractional zoom, longitude wrapping, regional and world decisions, street expansion availability, and device distance.
- The NestJS geometry tests covered the geographic caps, malformed footprints, invalid coordinates and world extent. The API development TypeScript check and lint for the changed API modules passed.
- A rollback-only PostgreSQL audit exercised inclusivity, filtering, 20-item pagination, 100 versus 101 locations, cluster counts, radius searches, a rotated footprint and a wrapped search. The 25,000-row fixture used a bitmap index scan on `branches_lane_map_latitude_idx` for the geographic predicate.
- The project-wide API typecheck reports existing errors in unrelated hotel scripts and a hotel test. Dart analysis found existing Lane Maps warnings for unused code and deprecations. The seeded web login returned HTTP 401, so the Chrome check used a temporary mount of the routed component. The Android APK built successfully. The phone was disconnected, so physical tilt and rotation still need device verification.
