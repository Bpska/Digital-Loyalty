# 01 · Product truth

This file is the source of truth. If copy anywhere conflicts with it, this file wins.

## What HeyLane is

HeyLane is a neighbourhood super-app from Logisaar Technologies Pvt Ltd, starting in **Bhubaneswar, Odisha**.

- **Customers** discover local places, see opinions from their own contacts first, chat with businesses, and collect points that each business turns into member passes.
- **Businesses** run billing and stock, get found locally, chat with customers and keep regulars coming back.

**Rollout:** Bhubaneswar now → across Odisha **within one year** → other Indian states next. No launch dates are confirmed.

**Domains:**
- `heylane.in` is the customer site.
- `business.heylane.in` is the business site.
- `app.heylane.in` is the business dashboard. It is a separate app and is not built here.

## The seven categories

| Category | Customer line | Business line |
|---|---|---|
| Cafés | Your coffee spot. Your kind of people | From the first coffee to a familiar face |
| Restaurants | Good food, with people who get you | Keep service moving. Keep guests coming back |
| Stays (Hotels · Guest houses · Homestays) | Find a stay that feels right | One place for the stay. More reasons to return |
| Grocery & Kirana | Everyday essentials. Familiar faces | Everyday shopping. Lasting relationships |
| Pharmacies | Know your local pharmacy before you go | Keep your pharmacy organised and connected |
| Clinics | Find a clinic. Start a conversation | Help people find your clinic and reach your team |
| Salons (Men's · Women's · Unisex) | Find your look. Find your people | Make a great first visit the start of many |

- There is no vegetable-shop category and no village or stall imagery. Businesses shown are modern and urban.
- Stays is the parent category. Hotel, Guest house and Homestay are chosen at registration.
- Salons must show men's, women's and unisex businesses.

The 3-step business workflows for each category are in `content` (see `02-COPY.md` → Industries).

## Modules

- **Lane Maps:** find participating places nearby on a map, open a place, chat with it. Map data in marketing visuals is illustrative.
- **Lane Vibes:** your contacts' opinions come first. All community reviews stay accessible. If nobody you know has been, show community reviews and invite you to be the first in your circle. Rewards are never conditional on a positive review. Never show a percentage "match" score.
- **HeyLane Chat:** the WhatsApp Business alternative. Customers message the business from the HeyLane app. Chat, billing and loyalty live in one product.
  - Included from **Lane Growth**.
  - On **Lane Pro**, every chat shows the customer's **visit count** and whether they are a **member** (premium customer).
- **Points and member passes:**
  - Points are **business-specific**. They are not a global currency and not money.
  - Each business sets the points required, the benefit, the validity and the minimum bill.
  - The customer **actively exchanges** points to start a pass. Reaching a threshold never activates a pass automatically.
  - Sample programme (always labelled "Sample"): 1,000 points, 12 months, 10% off eligible bills, minimum bill ₹300.
- **Local offers:** visible up to **5 km** on Growth and **15 km** on Pro. This means visibility, not guaranteed footfall.
- **Business tools:** billing/POS, inventory, sales reports and industry tools. Grocery adds preorders and accounts; Stays adds reservations. Don't claim GST filing, hardware, KDS, EHR or channel managers.
- **Performance dashboard (Pro):** repeat customers, repeat members and growth. Use illustrative data only.

## Planned services ("Coming soon", never live)

- **Rides:**
  - Auto and bike rides with the fare shown before you confirm and **no added booking fee**.
  - Drivers pay **one fixed monthly platform fee** and **no per-trip commission**. The amount is not decided, so don't show a number.
  - No return-fare feature. No free unlimited rides for passengers.
- **Wallet:** customer-funded balance, promotional credits and loyalty points stay separate. No payment claims.
- **Safety:** SOS, trip sharing and trusted contacts. Website demos never request GPS, contacts or messaging permissions. No "100% safe" claims.

## Plans and pricing (business site)

All plans are per business, per year, **plus applicable taxes** (tax treatment is not yet confirmed: `TODO(owner)`).

| | **Lane Base** | **Lane Growth** | **Lane Pro** ★ | **Custom** |
|---|---|---|---|---|
| Price / year | **₹8,500** | **₹10,899** | **₹12,000** | Let's talk |
| Per day (show as "about") | ₹23 | ₹30 | ₹33 | — |
| Positioning | Run your counter | Start your loyalty programme | Turn customers into regulars | Built around you |
| Billing and POS | ✓ | ✓ | ✓ | Your choice |
| Inventory and sales reports | ✓ | ✓ | ✓ | Your choice |
| Tools for your industry | ✓ | ✓ | ✓ | Your choice |
| Listed on Lane Maps and Lane Vibes | ✓ | ✓ | ✓ | ✓ |
| HeyLane Chat | — | ✓ | ✓ | Your choice |
| Customer profiles and purchase history | — | ✓ | ✓ | Your choice |
| Points, rewards and member passes | — | ✓ | ✓ | Your choice |
| Loyalty customers | — | 200 | **1,000 (5×)** | Your capacity |
| Members | — | 50 | **200 (4×)** | Your capacity |
| Local offers reach | — | 5 km | **15 km (3×)** | Your choice |
| Visit count and member badge in every chat | — | — | ✓ | Your choice |
| Full performance dashboard | — | — | ✓ | Your choice |

**Pricing presentation rules (decoy strategy, approved by the owner):**

- **Each plan must feel worth it:**
  - Base reads as complete for running the counter.
  - Growth is clearly better.
  - Pro is the obvious choice.
- **Make Pro stand out:** Pro is the visually dominant card, labelled "Best value", with the line "Only ₹1,101 more than Growth". Show the 5×, 4× and 3× tags. On mobile, Pro is shown first.
- **Upgrade strip:** "Growth to Pro is only ₹1,101 more a year. That's 5× the loyalty customers, 4× the members, 3× the offer reach, every customer's visits inside chat and the full dashboard."
- **What not to say:** no "most popular" (we have no data). No fake strikethrough prices.
- **Add-ons:** paid add-ons for more loyalty customers and members are *planned*. Write "Rates will be confirmed". Capacity counting rules are undecided.

- **Bill limits (owner decision, not final):**
  - Billing is free and has no bill limit in the first year.
  - From year 2, a plan includes up to 1,000 bills free; anything beyond that is to be decided.
  - `TODO(owner): bill limits after year 1 (draft: 1,000 bills included)`
  - Until the owner finalises it, the site says nothing about bill counts: no "unlimited" and no "1,000 bills".

## Contacts and legal

Support email and phone, address, social handles and app-store links are **not decided**. Use `TODO(owner)` placeholders and no fake contact details. Forms submit to a configurable endpoint. With no endpoint, the form says plainly that nothing was sent.

## Marketing hooks that need the owner's approval before launch

- "Get early access" (customer email capture)
- "Be one of the first businesses on the lane" (founding businesses)

Both are in the design. Keep them, but wire them to `NEXT_PUBLIC_EARLY_ACCESS_ENDPOINT` and `NEXT_PUBLIC_DEMO_ENDPOINT`.
