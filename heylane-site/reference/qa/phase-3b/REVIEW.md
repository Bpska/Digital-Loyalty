# Phase 3b review: content fixes and the QA pass (Claude Code)

**Verdict:** the 28 pages are well structured and mostly on-voice. The category and industry pages respect the "do not claim" lists: no delivery, no medical advice, no booking promises.

Fix the issues below, then run the full QA pass. **None of the 3b work is committed yet.** Commit it first as received, so the fixes show up as their own diff.

## Must fix

### 1. TODO comments leak into visible text

`// TODO(owner): …` was written **inside** rendered strings in 7 places, so it would show on the live page. Move each one to a real code comment above the string. Where the sentence needs a value, render a neutral placeholder like "Contact details will be published before launch" instead.
- `business-privacy.ts` lines 24 and 54
- `business-terms.ts` lines 24, 39 and 53
- `terms.ts` lines 24 and 52
- `partners-riders.ts` line 37
- `pricing.ts` line 34

Also add a QA check that fails the build if any rendered string contains `TODO`.

### 2. Claims not supported by `01-PRODUCT.md`

- `pricing.ts:13`: "no surprise add-on fees" contradicts the planned paid capacity add-ons. Use: "Four plans, priced per year. Compare Lane Base at ₹8,500 to Lane Pro at ₹12,000."
- `pricing.ts:29`: "zero hidden transaction commissions" is not confirmed for businesses. Remove it.
- `pricing.ts:43`: "bill unlimited walk-in transactions": avoid "unlimited". Use: "Loyalty customer and member counts are plan capacities. They don't limit how many bills you raise."
- `pricing.ts:34` and `business-terms.ts:37`: "per business **location**". Multi-location rules are undecided, so write "per business".
- **Phone-number privacy is not a confirmed feature.** Remove these four:
  - `industries-pharmacies.ts:48` ("without sharing personal phone numbers")
  - `lane-maps.ts:37` ("without searching for an external phone number"); say "right from the map pin" instead
  - `platform.ts:54` ("eliminating personal phone number clutter")
  - The customer homepage's "not a stranger's number" line is approved copy and stays.
- `partners-riders.ts`:
  - Keep "no per-trip platform commission".
  - Replace "HeyLane takes 0% cut… Drivers retain the full passenger fare" with: "No per-trip platform commission. You pay one monthly platform fee." Taxes and charges aren't confirmed.
  - Make sure "Start driving… direct earnings" doesn't imply guaranteed income.

### 3. Leaked brief text and hype words

- `safety.ts:46`: "Planned features with no false 100% safety claims" is instruction text. Replace with "You decide what you share and with whom".
- `safety.ts:43`: "Honest tools and privacy by design" → "Your controls, your choice".
- `solutions-inventory-management.ts:45`: drop "seamlessly" and "burdensome": "Track item movements and daily stock across shifts without manual tallying."
- `rewards.ts:46`: "needed to unlock the pass" → "needed to start the pass". The customer actively exchanges; nothing unlocks by itself.
- `discover-accommodation.ts:34`: drop "with complete transparency".
- `discover-accommodation.ts:44`: "with no middleman" → "with the team running the stay".
- `partners-riders.ts:28`: "A transparent partnership model" → "How the partner model works".

### 4. Privacy pages must match the code

Check the actual form fields in the demo and get-started forms. The privacy pages list "optional phone number"; if the forms don't have that field, remove it from the text, and vice versa. Same for the analytics and cookies statements.

## Full QA pass (all 40 pages)

- **Every page against `reference/sitemap.csv`:** title, H1 and description. Exactly one h1, a canonical URL, and noindex where required (privacy, terms, forms, get-app).
- **No 404s:** crawl every internal link and footer link on both builds (customer and business).
- **Posters:** every page at 1440 and 390, in `reference/qa/phase-3b/posters/`.
- **Rendering:** no horizontal scroll at 360, at most 2 demos playing at once, and the reduced-motion version is complete.
- **Copy:** grep for banned words (`seamless|effortless|unlock|unlimited|guarantee|best|!`) in rendered text, and for `TODO` (must be 0).
- **Pages Antigravity edited outside content:**
  - Review the SafetyPhone demo against stageshow.
  - The `rides` section block: check it renders correctly on `/rides/` and `/partners/riders/` (business build: the cross-audience section must not break).
  - `Blocks.tsx` was reformatted wholesale (402 lines changed, 2 real). Run prettier or eslint so the diff is clean.

Commit as `phase-3b-fixes`, tag `phase-3b-done`, and write `reference/qa/phase-3b/SUMMARY.md` with the owner TODO list collected from all pages.
