# 06 · Lane Maps

References:
- `02-screens-png/08*`
- `03-components-png/map-pin-system.png`
- `05-map-pins/`
- `07-maps/`

## Why it looks this way

- **Muted basemap:** our places must be the loudest thing on screen. Apple's HIG recommends a muted map when your own content needs to stand out.
- **No third-party POIs:** every pin on the map is a HeyLane place you can open.
- **Pins carry meaning:** points or pass, friends who went, open now.

## Stack

- **Map engine:** MapLibre.
  - iOS/Android: MapLibre Native
  - Flutter: `maplibre_gl`
  - React Native: `@maplibre/maplibre-react-native`
- **Tiles:** OpenFreeMap vector tiles (OpenMapTiles schema).
- **Styles:**
  - `07-maps/heylane-map-day.style.json`
  - `07-maps/heylane-map-night.style.json` (follows the system dark mode)
- **Attribution:** "© OpenStreetMap contributors" must stay visible. Place it bottom-left, above the cards.

## Basemap palette

| Layer | Day | Night |
|---|---|---|
| Land | `#F1EDE2` | `#0D2620` |
| Parks | `#CFE5D2` | `#123B2E` |
| Water | `#C6E0EC` | `#0E3044` |
| Buildings (z14+), with a 3 pt south-east shadow | `#E7E2D4` / shadow `#DCD6C6` | `#163A30` / `#081C17` |
| Minor roads, with casing | `#FFFFFF` / `#D9D2BF` | `#2A5446` / `#0A1F19` |
| Major roads, with casing | `#FBE6B2` / `#EBCF8A` | `#4A4527` |
| Labels, with halo | `#6E7A73` / halo land | `#8FB5A6` |

**What the style hides or limits:**
- All `poi`, `housenumber` and transit icon layers are removed.
- Road names show from zoom 14.
- Area names (Patia, Saheed Nagar) show in caps at zoom 12–15.
- 3D buildings off; max zoom 18; pitch locked to 0.

`07-maps/map-day.webp` and `map-night.webp` show the intended look.

## Pins (draw as native views, not map symbols, so they can animate)

| Zoom | Pin |
|---|---|
| ≤ 13 | Dot, 12 pt, emerald (gold if you have points or a pass), 2 pt white edge |
| 14–16 | Badge pin: 40 pt white rounded square (radius 14), category icon 24, short tail, soft ground shadow. Tap area 44 |
| Has points/pass | Gold 2.5 pt ring, gold tail, night medallion with a gold star top-right |
| Friends went | 22 pt avatar bottom-left of the badge. At most 2 extra marks per pin |
| Selected | Grows into a night pill: photo 36 with gold ring, name 14/600, "650 m · Open". Ground ring marks the spot. 180 ms |
| Cluster | 48 night circle, gold number, white 4 pt ring. Merge radius 48 pt. Tap zooms to fit |
| You | Gold-ringed night puck (paper on night) with a heading cone. Not Google's blue dot |

SVG and PNG versions are in `05-map-pins/`.

## Screen layout (explore)

- **Search bar:** glass, height 52, radius 18. Search icon, "Search Patia", profile avatar. Sits at top 59.
- **Chips:** glass, height 40, scroll horizontally:
  - Open now
  - Circle's picks
  - My passes
  - one chip per category

  The active chip is night.
- **Top scrim:** a gradient behind the controls, so they stay readable.
- **Map controls:** 44 glass circles (layers, locate), right side, above the cards.
- **List button:** glass pill "List · N places", left side, above the cards.
- **Card carousel:** photo cards (304 × 118) snapping horizontally, 12 above the tab bar.
  - Swiping a card selects its pin and pans to it.
  - Tapping a pin scrolls to its card.

## Place selected

- **Camera:** eases so the pin sits about 30% from the top.
- **Walking route:** dotted emerald over white, from you to the place.
- **Sheet (mid detent):**
  - 2 photos with "8 photos"
  - name, area, "Open till"
  - share and close buttons
  - chips for walk time and your points
  - actions: Message (emerald), Go, Save
  - the friend quote
- **Tab bar:** stays visible over the sheet.

## Search

- **Field:** focused field with an emerald ring and Cancel.
- **Quick chips:** Open now, Circle's picks, My passes.
- **RECENT:** clock icon, query, area, and Clear.
- **PICKED FOR YOU:** photo, name, distance and a **reason**, such as "Ananya and 2 others have been", "Your circle's favourite this week" or "220 points here already".
- **BROWSE:** a scrolling row of category tiles.
- **As you type:** autocomplete with the matched part in bold, and results update live.

## Performance

- Cache Bhubaneswar tiles.
- Cluster in the data layer.
- Pins only within the viewport plus 20%.
- 60 fps pan and zoom on mid-range Android.
