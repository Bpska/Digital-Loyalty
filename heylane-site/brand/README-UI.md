# Logo in the UI

Use `components/brand/Logo.tsx`. It renders the official artwork from `brand/svg/` (generated into `components/brand/logo-art.ts` by `node scripts/gen-logo.mjs`). The paths are copied as they are. Only `<title>`, `<desc>` and `id` attributes are removed.

## Trimmed viewBoxes

The brand SVGs include 50 units of clear space in their `viewBox`. This made the Business lockup too tall and pushed it off-centre in the mock header (07-KNOWN-ISSUES.md #4). The UI variants trim that padding, so each `viewBox` equals the visible artwork bounds. These bounds were checked with `getBBox()` in Chrome.

| Variant | Source | Trimmed viewBox |
|---|---|---|
| wordmark / -reverse / -mono | HeyLane-Master / -Reverse / -Monochrome | `0.1268 -0.1329 1174.9467 244.155` |
| horizontal / -reverse | HeyLane-Horizontal / -Reverse | `0 -0.1329 1543.5735 244.155` |
| business / -reverse | HeyLane-Business / -Reverse | `0 -0.1329 1665.0735 382.6259` |
| symbol / -reverse / -small | HeyLane-Symbol / -Reverse / -Small | `0 0 490 375` |

Clear space still applies in layouts. Keep at least the cap height of empty space around the logo, which the header's padding provides.

## Sizing (by height, never width)

| Placement | Variant | Size |
|---|---|---|
| Customer header, ≥ 960 px | wordmark | 32 px cap height (39.1 px total, 188 px wide) |
| Business header, ≥ 960 px | business | 44 px total height (191.5 px wide) |
| Customer header, < 960 px | horizontal | 26 px cap height (31.7 px total, 200.6 px wide) |
| Business header, < 960 px | business | 36 px total height (156.7 px wide) |
| Footer | wordmark / business, reverse | 34 px cap / 56 px total |

## Documented exception: compact headers

The guide recommends minimum visible widths of 240 px for the wordmark, 400 px for the horizontal lockup and 480 px for Business. The header uses the logo at about 157–201 px wide. This is a deliberate exception for compact headers:

- The 80 px and 64 px header heights cannot hold the minimum widths without crowding the navigation.
- At these sizes the pin counter and letterforms stay clearly legible on screen.
- On mobile the business header keeps the Business lockup (at 36 px height) so the site stays recognisable as HeyLane Business. A larger lockup also appears in the business hero and footer.

The logo and the nav share one vertical centre line. Add `?guides` to any URL to see the 1 px centre guide.
