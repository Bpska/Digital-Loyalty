# Phase 3b follow-up (Cowork poster review) — do these first in Phase 4

## A. Owner decision on bill limits (new, record in docs/01-PRODUCT.md)
- **What the owner said:**
  - Billing is free and has no bill limit in the first year.
  - From year 2, a plan includes up to 1,000 bills free; anything beyond that is to be decided.
  - **Final rules are still undecided.**
- Add this to 01-PRODUCT under Plans as `TODO(owner): bill limits after year 1 (draft: 1,000 bills included)`.
- **Until the owner finalises it, the site says nothing about bill counts**: no "unlimited" and no "1,000".
- `content/pages/pricing.ts:45`: delete the sentence "They don’t limit how many bills you raise." The rest of the line stays.
- Grep every page for any claim about bill counts or limits and remove it.
- Add the item to the owner TODO list in SUMMARY.md.

## B. Demo content must match the page it sits on
- On `/discover/restaurants/`, the chat and vibes phones show "Example Café", a café photo card and "table for two", but the copy says "table for four".
- Demos need props for the place name, category, thumbnail and first message. Set them per category page, for example:
  - Restaurants: "Example Restaurant", the restaurants photo, "table for four around 8 tonight?"
  - Salons: "Example Salon", "any slot after 6 today?"
  - Stays: "Example Stay", "a room for two this Saturday?"
  - Clinics and pharmacies: use availability questions only, with no medical content.
- Check every category and industry page for the same mismatch.

## C. Collisions in the posters
- **customer-safety-390:** the "Trip shared with 1 contact" toast covers the phone's "HeyLane Ride" header and its "Coming soon" chip. Move the toast below the header, or put the header's label inside the sheet only.
- **Chat thread (customer pages):** about 90px of empty thread sits above the "Today" bubble. Anchor the conversation to the bottom with one earlier message, or crop the phone. Per stageshow, there should be no void in the frame.
- **business-industries-* 1440:**
  - The sample UI card hangs off the photo's right edge onto a grey band, so the frame ends at the photo.
  - Either overlap the card inside the photo's right third, as 08-DIRECTION specifies, or extend the photo to full width.
  - Also replace the generic subhead "Explore relevant daily tools, local discovery and customer relationships" with a line specific to each industry.
- **Pricing poster:** the "5th visit" toast covers the second bill row. Offset the toast so both rows stay readable in the poster frame.
