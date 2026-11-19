# 01 · Design language

## What HeyLane should feel like

A neighbourhood app that **remembers you**. It should feel warm, local and premium, never like a coupon app or a generic marketplace.

Every screen should answer one question: *what do the people and places around me mean to me?* That means:
- friends' opinions
- your points at a place
- how close the place is
- whether it's open

## Five principles

1. **Your circle first.** People you know come before strangers: avatars, "3 people you know have been", quotes in large type. Ratings and stars are never used.
2. **The place leads.** Real photos, big names, editorial type. The UI frames the place; it does not compete with it.
3. **Meaning over decoration.** Every mark carries information:
   - gold = you have points or a pass
   - an avatar = someone you know went
   - a red badge = unread
   - a green dot = open

   If a mark means nothing, remove it.
4. **Glass only for floating chrome.** The tab bar, map controls, search bar on maps, and buttons on photos are frosted glass. Content cards are solid. Never put glass on glass.
5. **One loud thing per screen.** Each screen has a single hero: the photo, the pass card or the map. Everything else is quiet.

## The visual recipe

| Ingredient | Rule |
|---|---|
| Base | Warm paper `#F4F3EE`, never pure white backgrounds |
| Surfaces | White cards with a 1 pt hairline (`rgba(11,51,40,.10)`), no heavy shadows |
| Brand moments | Night green `#0B3328` panels with gold `#F5B321` accents (pass, booking, how-it-works) |
| Action colour | Emerald `#007F5F` for the primary action on a light surface; gold for the primary action on dark |
| Type | Bricolage Grotesque for display, titles, numbers and quotes; Geist for everything else |
| Shapes | Soft rounded rectangles (16–28 pt), full pills for chips and bars |
| Icons | The HeyLane duotone set: 1.75 stroke, gold fills only the meaningful part |
| Photos | Real photos, warm grade, never stock-AI people in place of product UI |
| Signature | The **Konark wheel**: 24 spokes that light up as points build at a place |

## Things we never do

- Star ratings, review counts or "best" claims
- Purple, gradient washes, sparkles or emoji in UI
- Glass behind body text or on content cards
- More than one primary button per view
- Hiding the tab bar when moving between sections (only full-screen flows hide it: onboarding, sign-in, the pass at the counter, a chat thread)
- Promising features that aren't confirmed (see doc 10)

## Reference

`00-overview-all-screens.png`, `02-screens-png/` and `03-components-png/`.
