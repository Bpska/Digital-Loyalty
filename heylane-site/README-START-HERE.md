# HeyLane website: start here

This folder is ready for Claude Code. Nothing has been built yet. The approved design is in `reference/mock-v3/`; open `heylane-mock-v3.html` in Chrome to see it.

## What's inside

| Path | What it is |
|---|---|
| `CLAUDE.md` | Rules Claude Code reads automatically every session |
| `docs/01-PRODUCT.md` | Product facts, prices and plan structure (the source of truth) |
| `docs/02-COPY.md` | All approved wording |
| `docs/03-DESIGN.md` | Colours, type, layout, logo usage and the visual quality bar |
| `docs/04-MOTION.md` | 3D logo, pin flight, scroll animations (smoothness fixes) |
| `docs/05-BUILD-PLAN.md` | Phases, checklists and the prompts to paste |
| `docs/06-ASSET-PROMPTS.md` | ChatGPT image prompts and file names |
| `docs/07-KNOWN-ISSUES.md` | Everything to fix from the mock |
| `brand/` | Official logo files (SVG and PDF), geometry and construction guide |
| `public/fonts/` | Bricolage Grotesque and Geist font files |
| `reference/` | Mock v3, sitemap, 3D source, logo animation kit, issue screenshots |

## How to start

1. Open this folder in a terminal and run `claude`.
2. Paste the **"Claude Code: first session"** prompt from `docs/05-BUILD-PLAN.md`.
3. When Phase 0 is done (tag `phase-0-done`), come back to the Cowork chat and say **"phase 0 done"**. I'll review the code and screenshots and give you a fix list.
4. Repeat for each phase. Phase 3 (inner pages) goes to Antigravity using the prompt in the same file.
5. Meanwhile, generate the images in ChatGPT using `docs/06-ASSET-PROMPTS.md` and save them to `public/images/raw/` with the listed file names.

## Saving tokens

- Use `/clear` between phases. Everything Claude Code needs is in these files, not in chat history.
- Give one phase per session. Don't ask for "the whole website" in one go.
