# 02 · Foundations

The source of truth is `01-design-tokens/tokens.json`. Never hard-code a value that has a token.

## Colour

| Token | Hex | Use |
|---|---|---|
| night | `#0B3328` | Brand panels, pass card, primary buttons on light, profile avatar |
| nightDeep | `#071E18` | Pass-at-counter background |
| emerald | `#007F5F` | Primary action, "open" text, active tab, progress |
| emeraldTint | `#E3F0EA` | Active tab lens, positive chips |
| gold | `#F5B321` | Points, passes, accents in icons, primary CTA on dark |
| goldTint / goldInk | `#FDF1D3` / `#6B4700` | Points chips and offer text |
| ink | `#0D1714` | Body text |
| ink3 | `#4A5752` | Secondary text (≥4.5:1 on paper) |
| paper | `#F4F3EE` | App background |
| white | `#FFFFFF` | Cards, inputs |
| badge | `#C8352E` | Unread counts only |
| sos | `#B53832` | Log out, destructive |

**Rules:**
- Text on paper uses ink or ink3 only.
- On night green, text uses `#F4F3EE`, `#CFE0D8` or `#A9C4B9`.
- Gold text appears only on night or as goldInk on goldTint.
- Status never relies on colour alone: always pair it with a word or icon.

## Type

| Style | Font | Size/Line | Weight | Use |
|---|---|---|---|---|
| display-xl | Bricolage | 44/44 | 700 | Place name over the hero photo |
| display-l | Bricolage | 34/38 | 600 | Tab-level page titles (Passes, Chat, Lane Vibes) |
| title-1 | Bricolage | 28/32 | 600 | Greeting, sheet titles |
| title-2 | Bricolage | 22/26 | 600 | Section titles on content pages |
| title-3 | Bricolage | 20/24 | 600 | Section titles on Home |
| quote | Bricolage | 24/31 | 500 | Friend quotes |
| body-l / body / body-s | Geist | 16/24, 15/22, 14/20 | 400 | Text |
| label | Geist | 13/18 | 600 | Labels, chips |
| caption | Geist | 12/16 | 400 | Meta lines |
| overline | Geist | 12/16 | 700, +8% tracking, caps | "CLOSEST TO A PASS", "RECENT" |
| tab | Geist | 11/14 | 500 (600 active) | Tab labels |

**Rules:**
- **Big numbers:** points and times use Bricolage 700.
- **Inputs:** always 16 pt or larger.
- **Scaling:** support Dynamic Type / font scale up to 200%, and let layouts wrap.
- **Odia:** use Noto Sans Oriya for Odia text.

## Spacing and layout

- **Grid:** 4 pt base, 8 pt rhythm.
- **Margins and section gaps:**
  - screen side margin 20
  - gap between sections 32 on Home, 40 on content pages
  - section header row is 24 tall, 12 above its content
- **Safe areas:**
  - top inset 59 (Dynamic Island); nothing tappable above it
  - bottom inset 34 (home indicator)
- **Bottom padding:** scrollable content ends with 128 pt so the last item clears the floating tab bar.
- **Touch targets:** at least 44 × 44 pt (48 dp on Android), with at least 8 pt between targets.

## Radius

| Token | Value | Used on |
|---|---|---|
| xs | 8 | Small tags inside cards |
| s | 12 | Icon tiles 32–40, small map controls |
| m | 16 | Inputs, buttons, list photos |
| l | 20 | Standard cards, category tiles (64 pt tile) |
| xl | 24 | Feature cards, pass card, map previews |
| xxl | 28 | Sheets, hero cards |
| full | 999 | Pills: tab bar, chips, segmented controls, avatars |

## Elevation

Use these four levels, and never stack two shadows of the same level:

1. **card:** hairline only.
2. **raised:** hairline plus a soft 14/32 shadow. For cards that overlap a photo, like the quick-facts strip.
3. **floating:** for the tab bar, action dock and map controls.
4. **passCard:** a deep shadow, only for pass cards.

## Glass

| Variant | Fill | Blur | Used on |
|---|---|---|---|
| light | white 62% | 24 + saturate 180% | Tab bar, action dock |
| lightControl | white 70% | 24 | Map search, map chips, map buttons |
| onPhoto | white 22% + white edge 25% | 20 | Buttons on hero photos |
| dark | night 58% | 24 | Tab bar and controls on the night map |
| fallback | paper 96%, no blur | none | Reduce Transparency, low-end Android |

**Implementation:**
- **iOS:** `UIGlassEffect` or `.glassEffect()` on iOS 26+, otherwise `UIVisualEffectView(.systemThinMaterial)` tinted.
- **Android:** `RenderEffect.createBlurEffect` on API 31+, otherwise use the fallback.
- **Flutter:** `BackdropFilter(ImageFilter.blur(24,24))`.
- **React Native:** `@react-native-community/blur` or `expo-blur`.
