# 04 · Components

All sizes are in pt or dp. Build each component once and reuse it.

## Buttons

| Type | Spec | Use |
|---|---|---|
| Primary (light surface) | night `#0B3328` or emerald fill, white 17/600 text, height 56 (sheets 52), radius 18 | One per view: Send code, Verify, Next |
| Primary (dark surface) | gold fill, night text | Get started, Join the early list, Message on a booking card |
| Secondary | white, hairline 1, ink text, height 48–52 | Go, Save, "Choose my area instead" |
| On-dark secondary | `rgba(244,243,238,.1)` with a 1 pt light edge | Directions on a booking card |
| Icon button | 44 circle, white with hairline (light) or glass (on map/photo) | Back, share, save, search |
| Text button | 15/600 emerald, at least 44 tall | Skip, Edit, Clear, Cancel |
| Destructive | text `#B53832` | Log out |

**Button rules:**
- Labels start with a verb ("Send code", "Start exploring").
- Never use "OK" or "Submit".
- The pressed state scales to 0.97 over 100 ms.

## Chips and segmented controls

- **Filter chip:** height 36–40, full pill, a 16–18 icon plus a 13.5 label.
  - Off: glass or white.
  - On: night fill and white text (gold fill and night text on dark).
- **Status chip in a list row:** height 24, radius 8, tinted background and matching text:
  - green: Table or Booking
  - gold: Preorder
  - night with gold text: Member
- **Segmented control:** track `#E9E6DC`, height 40–44, the selected segment is a white pill with a soft shadow.

## Cards

| Card | Spec |
|---|---|
| Content card | white, radius 20–24, hairline, padding 16–20 |
| Brand panel | night, radius 24–26, padding 20–22, text in onDark colours |
| Quote card | Alternate night and white. Bricolage 20/27 quote, gold closing quote mark, place strip at the bottom |
| Photo card (map carousel) | 304 × 118, padding 12, photo 94 square radius 16 with a category badge, name, meta, social row, points bar |
| Featured vibe | 430 tall, full photo, gradient to night, glass place bar at the bottom |
| Offer ticket | gold, 104 tall, perforation (24 pt paper-coloured circles at top and bottom of a dashed divider) |
| Quick-facts strip | white raised card, 76 tall, three columns split by hairlines, overlapping the hero photo by 36 |

## Inputs

- **Height:** 52–60, radius 16–18, white, text 16+.
- **Label:** visible above the field (13/600). Placeholders show only a hint.
- **Focus:** 2 pt emerald ring plus a soft emerald shadow.
- **Phone field:** country code segment (`IN +91 ⌄`), then the number. The keyboard is numeric.
- **Code input:** 6 boxes, 60 tall, gap 8. The current box has an emerald ring and caret. Auto-fill from SMS.

## Lists

- Rows are 52–80 tall, with a photo or icon tile at the left and a chevron at the right.
- Dividers are an inset hairline.
- Settings rows sit inside a white radius-22 group with a caps overline above it.

## Avatars and rings

- **Initials avatars** use the avatar palette (`tokens.color.avatar`).
- **Points ring (chat list, chat header):** a conic emerald arc shows points progress at that place. It turns full gold when the pass is active.
- **New-vibe ring (Lane Vibes):** a gold-to-emerald sweep. A seen vibe gets a grey ring.
- **Stacked avatars:** overlap by −6 to −8 with a 2 pt background-coloured ring.

## Sheets

- Radius 28 at the top, a 36 × 5 handle, padding 20.
- **Detents on the map:** peek (carousel), mid (place selected, top at 372) and full (search).
- The selected pin must stay visible above the sheet; the camera eases to keep it there.

## Progress

- **Bar:** 6–8 tall on track `#EDEBE4`. Emerald fill on light, gold on dark.
- **Wheel:** see doc 07.

## Badges

- **Red count:** unread only.
- **"SOON":** gold pill. Rides only.
- **"Sample":** small neutral pill, on any example data shown in the product.
