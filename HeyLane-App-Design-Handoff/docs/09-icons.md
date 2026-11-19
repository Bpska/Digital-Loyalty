# 09 · Icons

References:
- `04-icons/` (SVG, PNG, `icons.json`)
- `03-components-png/icon-set-sheet.png`

## Style

- **Grid:** 24 × 24 with about 2 pt of padding.
- **Stroke:** 1.75, round caps and joins.
- **Duotone:** a **gold fill** (`#F5B321`) on the one meaningful part, under a night-green stroke (`#0B3328`).
  - On dark backgrounds the stroke becomes `#F4F3EE`; the gold stays.
- **Outline version** (`svg/outline/`, `currentColor`): use it for inactive tabs and small inline icons. Inactive tabs are outline only; active tabs get the gold fill.

## Drawn for Bhubaneswar

| Icon | What it is |
|---|---|
| `cat-cafe` | South Indian filter-coffee tumbler and dabara |
| `cat-restaurant` | Plate with fork and spoon |
| `cat-stay` | Bed with a gold pillow |
| `cat-grocery` | Kirana basket |
| `cat-pharmacy` | Medicine bottle with a cross |
| `cat-clinic` | Stethoscope |
| `cat-salon` | Scissors |
| `cat-ride` | Auto-rickshaw |

**Tabs:**
- `tab-home`
- `tab-lane-maps` (folded map with a pin)
- `tab-chat`
- `tab-passes` (ticket with a star)

**UI (`ui-*`):**
- search, place, directions, bookmark, share
- layers, locate, filter, list, clock
- walk, circle, star, calendar, camera
- language, phone, help, info, document
- shield, send, plus, close, back
- chevron-right, chevron-down

## Usage rules

- **Sizes:** 24 in tabs and toolbars, 30 in category tiles, 16–20 inline in chips and rows.
- **Category tiles:** a 64 white tile with a hairline (Rides: a night tile with a paper stroke and a SOON tag).
- **No other icon sets:** never mix in Material or SF icons for these concepts, and never use emoji.
- **New icons:** draw them on the same grid, then add them to `icons.json` so all platforms stay in sync.
- **Format:** ship as SVG. On Android, convert to VectorDrawable; in Flutter, use `flutter_svg` or an icon font built from the outline set.
