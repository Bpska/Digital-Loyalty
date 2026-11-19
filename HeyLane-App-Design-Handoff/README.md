# HeyLane customer app: design handoff (V4 final)

This folder holds everything the dev team needs to redesign the HeyLane customer app with Claude Code:
- the final screens
- tokens, icons, pins and map styles
- the opening animation
- the written rules behind every decision

Prepared by Logisaar Technologies, 17 Nov 2026. The source design board is the Claude Design canvas "HeyLane App — Home & Lane Maps", page **Complete app (V4)**.

## Start here (10 minutes)

1. Open `00-overview-all-screens.png`. It shows every screen at a glance.
2. Read `docs/01-design-language.md`. It explains the style in one page.
3. Copy `CLAUDE.md` into the root of the app repository. Claude Code reads it on every session.
4. Follow `docs/12-claude-code-playbook.md` phase by phase. Each phase has a prompt to paste.

## Folder map

| Folder | What it is | Use it for |
|---|---|---|
| `00-overview-all-screens.png` | Contact sheet of all final screens | Orientation |
| `01-design-tokens/` | `tokens.json`, `tokens.css` | Single source for colour, type, spacing, radius, glass, motion |
| `02-screens-png/` | 23 full-length screen renders at 2× | Pixel reference for every screen and state |
| `03-components-png/` | Tab bar states, pass card states, icon sheet, pin system, glass variants | Component reference |
| `04-icons/` | 39 icons in SVG (duotone, on-dark, outline) and PNG @1x/2x/3x, plus `icons.json` | The only icon set to use |
| `05-map-pins/` | Map pins per category (default and "has points"), dots, cluster, the "you" location marker, selected pill, SVG + PNG@3x | Lane Maps markers |
| `06-brand/` | Official logo SVG/PDF/PNG, app icon, fonts | Brand assets, never redraw |
| `07-maps/` | MapLibre style JSON (day, night), map look samples | Lane Maps basemap |
| `08-motion/` | Opening animation (playable HTML), logo animation layers | Splash and motion |
| `09-source-reference/` | The exact HTML source of every final screen (`.dc.html`) | Exact values: open in a text editor and copy numbers |
| `docs/` | The written guide (12 parts) | Rules and specs |
| `CLAUDE.md` | Drop-in rules file for the app repo | Claude Code context |

## Docs

| # | Doc | Covers |
|---|---|---|
| 01 | `design-language.md` | The style: what HeyLane looks and feels like, and why |
| 02 | `foundations.md` | Colour, type, spacing, radii, elevation, glass, safe areas |
| 03 | `navigation-tab-bar.md` | The floating glass tab bar, in detail |
| 04 | `components.md` | Buttons, chips, cards, inputs, lists, sheets, avatars, badges |
| 05 | `screens.md` | Every screen: purpose, layout, states, data, links |
| 06 | `lane-maps.md` | Basemap, pins, clustering, sheet, search, night mode |
| 07 | `pass-card-and-points.md` | The Konark-wheel pass card and the points system UI |
| 08 | `motion-and-opening-animation.md` | Splash timeline, transitions, reduced motion |
| 09 | `icons.md` | Icon rules and the full list |
| 10 | `content-and-honesty-rules.md` | What we may and may not claim, plus the copy voice |
| 11 | `accessibility-and-qa.md` | Platform rules and the release checklist |
| 12 | `claude-code-playbook.md` | Phased rebuild plan with prompts to paste |

## How these designs were made

- **Research:**
  - Apple HIG on tab bars, maps and iOS 26 Liquid Glass
  - Samsung One UI 8.5's floating bottom bar
  - Material and WCAG touch and contrast rules
  - map UX write-ups (Eleken, UXPin, Mapbox)
  - search UX (Algolia)
- **Process:** four rounds.
  - V1: first layout.
  - V2: real map, custom icons, 8 pt grid.
  - V3: safe areas, floating glass bar, photo cards, search.
  - V4: full app, plus a redesigned place page, chat, passes, pass card and Lane Vibes.
- **The look in one line:** a warm paper base, deep night-green and gold accents, editorial type, glass only for floating controls, and real photos of places.

## Open decisions (owner)

- **Framework:** Flutter or React Native. The docs cover both.
- **Proposed features not yet confirmed:**
  - place menu
  - structured "Table held" chat cards
  - the live, screenshot-proof pass
  - chat booking tags
- **Rides:** stays "Coming soon" until launch.
- **Content:** prices, offers and pass terms shown are **Sample**.
