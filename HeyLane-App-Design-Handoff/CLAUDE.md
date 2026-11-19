# CLAUDE.md: HeyLane customer app (drop this in the app repo root)

## Project

HeyLane is a neighbourhood super-app for Bhubaneswar, built by Logisaar Technologies. Customers:
- discover places on Lane Maps
- read friends' Lane Vibes
- chat with businesses (HeyLane Chat)
- build points at each place towards that place's pass

Framework: **<Flutter | React Native: fill in>**

## Design source of truth

The `design/` folder (this handoff). Read only what the current task needs:

| Need | Read |
|---|---|
| Any UI | `design/docs/01-design-language.md`, `design/docs/02-foundations.md`, `design/01-design-tokens/tokens.json` |
| Tab bar / navigation | `design/docs/03-navigation-tab-bar.md` |
| Components | `design/docs/04-components.md` |
| A specific screen | `design/docs/05-screens.md` + its PNG in `design/02-screens-png/` + its source in `design/09-source-reference/` |
| Map | `design/docs/06-lane-maps.md`, `design/07-maps/*.style.json`, `design/05-map-pins/` |
| Pass card / points | `design/docs/07-pass-card-and-points.md` |
| Motion / splash | `design/docs/08-motion-and-opening-animation.md`, `design/08-motion/` |
| Icons | `design/docs/09-icons.md`, `design/04-icons/` |
| Copy / claims | `design/docs/10-content-and-honesty-rules.md` |
| QA | `design/docs/11-accessibility-and-qa.md` |

## Non-negotiables

1. Use tokens only. No new colours, fonts, radii or shadows.
2. Use the HeyLane icon set only (`design/04-icons`). No Material, SF Symbols or emoji for these concepts.
3. Floating glass tab bar: 4 tabs, always visible except in full-screen flows. Use the fallback when Reduce Transparency is on.
4. Respect safe areas (59 top / 34 bottom). Touch targets ≥ 44 pt / 48 dp. Inputs ≥ 16 pt.
5. Glass only on floating chrome; content cards are solid.
6. Never show star ratings, review counts, a rupee-to-points rate, a wallet balance, delivery, notifications or reminders, or free rides. Rides shows "Coming soon".
7. Example data is labelled "Sample". Proposed features (menu, structured chat cards, live pass) sit behind feature flags until the owner approves them.
8. Every list has loading (skeleton), empty, error and offline states.
9. Reduce Motion: no sheen, spin or circle reveal; cross-fades only.
10. Compare every finished screen with its PNG at 390 × 844 before calling it done.

## Working rules

- Work one phase at a time (`design/docs/12-claude-code-playbook.md`). Commit and tag after each phase.
- Build a component once, preview it, then reuse it.
- When the design and these rules disagree, these rules win. Ask before inventing UI that isn't in `design/`.
