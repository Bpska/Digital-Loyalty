# 06 · Assets: slots and ChatGPT image prompts

The owner generates images in ChatGPT (Pro) and drops them into `public/images/raw/`. Claude Code then crops, grades and exports them (AVIF and WebP at 640/1280/1920) into `public/images/`.

Until an image exists, use the placeholder from `reference/mock-v3/assets/` with the same key, so layouts never break.

**How to use these prompts:** paste the **shared style** block first, then the asset's own line. Generate 2–4 options and pick the most natural one. If anything looks "AI" (waxy skin, extra fingers, garbled signs, symmetrical posing, glowing light), regenerate.

## Shared style: documentary photos (paste before every photo prompt)

```
Documentary editorial photograph for a local business app. Shot on a full-frame camera with a 35mm f/2 lens, natural available light, true-to-life colour with a slightly warm grade, fine film grain. Real skin texture with pores and small imperfections, natural relaxed hands with five fingers, candid moment, people not looking at the camera, nothing staged or symmetrical. Setting: a modern, tidy, independent business in Bhubaneswar, Odisha, India, today. People: Indian adults aged 22 to 45 in everyday contemporary clothes. One small deep emerald-green detail somewhere in the scene (an apron, a chair, a cup). No text, no readable signs, no logos, no brand names, no watermarks, no HDR, no glossy CGI look, no lens flare. Landscape 3:2.
```

## Customer category photos (`public/images/categories/`)

| File | Subject (paste after the shared style) |
|---|---|
| `cafes.jpg` | Two friends at a window table in a small specialty café, one laughing mid-sentence, filter coffee and a cappuccino on a wooden table, soft morning light, background softly out of focus. Leave calm space on the left third. |
| `restaurants.jpg` | Four friends sharing dinner at a contemporary Odia-fusion restaurant, hands reaching for shared plates, warm evening light, natural expressions. |
| `stays-hotel.jpg` | A clean, contemporary city hotel room in Bhubaneswar at golden hour: white bedding, oak headboard, one emerald armchair, large window with soft city view. No people. |
| `stays-guesthouse.jpg` | A boutique guest house lounge with a small reception desk, plants, a host handing a key to a guest, daylight. |
| `stays-homestay.jpg` | A modern homestay veranda in the hills of Odisha (Daringbadi-style pine hills) with morning mist, two chairs and chai on a table. No people. |
| `grocery-kirana.jpg` | A modern neighbourhood kirana / mini-market: neat shelves of packaged goods, the owner at a counter with a tablet billing screen, a customer paying by phone. No vegetables, no stalls. |
| `pharmacies.jpg` | A bright, organised pharmacy; a pharmacist in a white coat explaining a box to a customer across the counter. No readable medicine names. |
| `clinics.jpg` | A calm, modern clinic reception; a receptionist helping a visitor at the desk, plants and daylight. No medical procedures. |
| `salons-men.jpg` | A modern men's salon; a barber shaping a fade, mirror reflections, warm light. |
| `salons-women.jpg` | A modern women's salon; a stylist blow-drying a client's hair, natural expressions. |
| `salons-unisex.jpg` | A modern unisex salon with two stations: a man getting a trim and a woman getting her hair styled, a relaxed atmosphere. |

## Business industry photos (`public/images/industries/`)

Each one shows the **owner or staff at work, with technology in the scene**. Use the shared style, plus:

```
The business owner is the subject, confident and busy, a tablet or phone with a blurred business app in frame. Leave clean space on the right third for UI overlays.
```

| File | Subject |
|---|---|
| `cafes-owner.jpg` | A café owner at the counter, tablet at hand, a barista in the background. |
| `restaurants-owner.jpg` | A restaurant manager checking a tablet beside the pass during evening service. |
| `stays-owner.jpg` | A guest house owner at the reception desk with a laptop, keys on hooks behind. |
| `grocery-owner.jpg` | A kirana owner scanning packaged goods at the billing counter. |
| `pharmacies-owner.jpg` | A pharmacist checking stock on a tablet between neat shelves. |
| `clinics-owner.jpg` | A clinic administrator at the front desk, monitor and appointment book. |
| `salons-owner.jpg` | A salon owner at the front desk, with a stylist working in the background. |

## Rides (`public/images/rides/`)

| File | Subject |
|---|---|
| `auto-dusk.jpg` | A green-and-yellow auto-rickshaw waiting at a clean Bhubaneswar street corner at dusk, the driver smiling at a passenger getting in, street lights coming on. |
| `bike-ride.jpg` | A bike-taxi rider and passenger, both wearing full-face helmets, stopped at a signal on a wide tree-lined Bhubaneswar road, morning light. |

## Textures and objects (built in code since phase 2)

Owner decision (phase-1 re-review): these are no longer ChatGPT images.

- **Pass enamel:** `components/art/EnamelTexture.tsx`. SVG `feTurbulence` grain plus the lane ribbon from the official symbol at 4% opacity, as one cached background tile. Used by every `PassCard`.
- **Konark wheel:** `components/art/KonarkWheel.tsx`. Geometric SVG: 8 broad and 8 slender spokes, a medallion on each broad spoke, a beaded rim and hub, 1.5px ink strokes at 520px and an emerald hub. Used in the customer Local section.

## Map imagery (for Claude Code, not ChatGPT)

AI-generated maps invent streets. Use real data instead:
- Render a static Bhubaneswar map (centred near Patia / KIIT Road, zoom 15, 1600×2000) with **MapLibre GL** and a custom style:
  - land `#E8EDE6`, parks `#D2E6D6`, water `#CFE3EA`, roads white, labels Geist 11px `#8A938E`
  - a dark variant for Rides: land `#0F3E31`, roads `#1B5747`
- Export PNGs to `public/images/maps/`.
- Credit "© OpenStreetMap contributors" in small text under the visual.
- Anchors (café, salon, stay, user location) are absolutely positioned DOM elements over the map, so the 3D pin can land on them.

**Done in phase 1** (`pnpm maps`, `scripts/render-maps.mjs`):

| File | Area | Size | Use |
|---|---|---|---|
| `public/images/maps/patia-light.webp` | Patia / KIIT Road, zoom 15 | 362×604 design px at 3× (1086×1812) | Phone, Lane Maps screen |
| `public/images/maps/bhubaneswar-dark.webp` | Damana / Nandankanan Road, zoom 14 | 640×556 at 2× (1280×1112) | Rides card |

- Tiles: OpenFreeMap (OpenMapTiles schema, OSM data). Credit shown: "© OpenStreetMap contributors · OpenFreeMap".
- Anchors are snapped to real road nodes, and the walk and ride routes are shortest paths along real roads; both are written to `content/maps.ts`.
- Labels use Noto Sans (OpenFreeMap glyphs), not Geist: Geist isn't available as map glyphs. Size and colour follow the spec.
- The phone map is sized to the phone's map area (not 1600×2000) so it isn't downscaled 4×. Re-run `pnpm maps` after changing a style or area.

## Built in code (no image needed)

- The 3D logo and pin
- The phone and every app screen
- Pass cards, with the enamel texture (`EnamelTexture`)
- The Konark wheel (`KonarkWheel`)
- Chat window, dashboard, plan cards and tables
- Social share images: 1200×630, generated with `next/og` at build time
