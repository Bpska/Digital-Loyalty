# Phase 3b: Antigravity prompts, one page at a time

There are 28 pages, done in 4 batches. For each page, open a **new Antigravity chat** and paste **the common header + that page's brief** as one message.

After each batch, tell the reviewer (Cowork) **"batch X done"**. I check the pages before the next batch.

## Common header (paste at the top of every prompt)

```
You are filling one inner page of the HeyLane website (Next.js). Read these first: CLAUDE.md, docs/01-PRODUCT.md (facts and prices: the source of truth), docs/02-COPY.md (voice), docs/09-PAGE-RECIPES.md (templates, blocks, demos, checklist). Copy the structure of the named example file. Create ONLY the content file named below and add its one line to content/pages/index.ts. Do not edit components, styles or other pages. Title, H1 and description come from reference/sitemap.csv for this route. Voice: plain, warm, specific, sentence case, no exclamation marks, no hype words, no trailing periods on headings or buttons. Honesty: no invented prices, ratings, user counts, testimonials or dates; never a rupee-to-points rate; planned services are "coming soon". Anything you cannot confirm gets a "// TODO(owner): ..." comment. When done run: pnpm lint && pnpm typecheck, then list the TODO(owner) items you added.
```

---

## Batch A: customer category pages (template: CategoryPage, example `content/pages/discover-cafes.ts`)

**A1 · `discover/restaurants`** → `content/pages/discover-restaurants.ts`
```
PAGE BRIEF: Restaurants category, customer site. Photo key: restaurants. Hero line from 01-PRODUCT: "Good food, with people who get you". Story: find a restaurant your friends liked, ask about a table for four tonight in HeyLane Chat, come back and use a member pass the restaurant sets. Demos: chat-phone (a table question) and vibes-phone. Steps: find it on Lane Maps → ask your people → come back, get rewarded. Do not claim online ordering, delivery or table booking. End with the early-access CTA and the "More places" row like the example.
```

**A2 · `discover/accommodation`** → `content/pages/discover-accommodation.ts`
```
PAGE BRIEF: Stays category (hotels, guest houses, homestays), customer site. Show the sub-types "Hotels · Guest houses · Homestays". Photo key: stays-hotel. Hero line: "Find a stay that feels right". Story: see which stays your contacts liked, ask the host a question (check-in time, a quiet room) in HeyLane Chat, return and enjoy member benefits the stay sets. Demos: chat-phone and vibes-phone. Do NOT claim live online booking, availability or payment (not confirmed). Scenic homestay ideas must not imply current coverage outside Bhubaneswar.
```

**A3 · `discover/grocery-kirana`** → `content/pages/discover-grocery-kirana.ts`
```
PAGE BRIEF: Grocery & Kirana category, customer site. Photo key: grocery-kirana. Hero line: "Everyday essentials. Familiar faces". Story: your regular shop on HeyLane: ask if something is in stock, plan your next shop with the shop (preorders), earn points that stay with that shop. Demos: chat-phone and vibes-phone. Do not claim home delivery, delivery times or price comparisons.
```

**A4 · `discover/pharmacies`** → `content/pages/discover-pharmacies.ts`
```
PAGE BRIEF: Pharmacies category, customer site. Photo key: pharmacies. Hero line: "Know your local pharmacy before you go". Story: find a nearby participating pharmacy, ask the team a question in HeyLane Chat before you go, see what your contacts say. Demos: chat-phone and vibes-phone. Strictly no medical advice, no medicine delivery, no prescription claims, no health outcomes. Offers only "where the pharmacy permits".
```

**A5 · `discover/clinics`** → `content/pages/discover-clinics.ts`
```
PAGE BRIEF: Clinics category, customer site. Photo key: clinics. Hero line: "Find a clinic. Start a conversation". Story: find a nearby clinic on Lane Maps, message the front desk about visit timings or services, see what people you know say. Demos: chat-phone and vibes-phone. No appointment-booking claim, no doctor ratings, no medical claims, no health records.
```

**A6 · `discover/salons`** → `content/pages/discover-salons.ts`
```
PAGE BRIEF: Salons category, customer site. Show sub-types "Men's · Women's · Unisex". Photo key: salons-unisex (salons-men allowed in a second image slot if the template has one). Hero line: "Find your look. Find your people". Story: see the salons your friends go to, ask about a slot in HeyLane Chat, become a regular and use the salon's own member pass (sample benefit: priority booking every visit, labelled sample). Demos: chat-phone and vibes-phone. Do not claim online appointment booking.
```

---

## Batch B: business industry pages (template: IndustryPage, example `content/pages/industries-cafes.ts`)

Use the 3 workflow steps for each industry from `content/categories.ts`, and the `industry-card` demo with that industry's `slug`, plus the `billing` demo.

**B1 · `industries/restaurants`**
```
PAGE BRIEF: Restaurants industry page, business site. Headline from sitemap. Workflow: run the day (billing, inventory, sales reports) → stay in touch (HeyLane Chat) → bring back familiar faces (offers and member passes on your terms). Demos: industry-card (slug restaurants) and billing. Plan note: tools on every plan; chat and loyalty from Lane Growth. Do NOT claim kitchen display, table management, online ordering or delivery integrations.
```

**B2 · `industries/accommodation`**
```
PAGE BRIEF: Accommodation (hotels, guest houses, homestays) industry page, business site. Show the three sub-types. Workflow: choose your property type at registration → manage the stay (reservation management, billing, sales reports) → build the guest relationship (guest history, HeyLane Chat, member benefits). Demos: industry-card (slug accommodation) and billing. Do NOT claim channel manager, OTA sync, online payments or housekeeping modules.
```

**B3 · `industries/grocery-kirana`**
```
PAGE BRIEF: Grocery & Kirana industry page, business site. Workflow: take preorders → manage the shop (billing, inventory, accounts, sales reports) → reward the next visit (loyalty programme). Demos: industry-card (slug grocery-kirana) and billing. Do NOT claim GST filing, supplier marketplaces, barcode hardware bundles or delivery.
```

**B4 · `industries/pharmacies`**
```
PAGE BRIEF: Pharmacies industry page, business site. Workflow: run the counter (billing, stock, sales reports) → answer enquiries in HeyLane Chat → build familiarity (customer history, permitted offers). Demos: industry-card (slug pharmacies) and billing. Do NOT claim batch or expiry compliance, prescription handling, drug databases or regulatory approval.
```

**B5 · `industries/clinics`**
```
PAGE BRIEF: Clinics industry page, business site. Workflow: be discoverable on Lane Maps → keep enquiries together in HeyLane Chat → see the business clearly (billing and reports). Demos: industry-card (slug clinics) and billing. Do NOT claim patient records, EHR, prescribing, telemedicine or appointment scheduling.
```

**B6 · `industries/salons`**
```
PAGE BRIEF: Salons industry page, business site (men's, women's and unisex). Workflow: be found locally → connect with clients (enquiries, history, billing) → make regulars feel recognised (points into your member pass). Demos: industry-card (slug salons) and billing. Do NOT claim staff scheduling or online appointment booking.
```

---

## Before Batch C: one small Claude Code task

The Rides, Safety and Riders pages need a fitting visual that doesn't exist as a page block yet. Paste this in Claude Code:

```
Expose the homepage Rides section as a page block { type: 'section', name: 'rides' } (customer site), and add a small 'safety-phone' demo following stageshow (active ride → ride safety sheet → share trip, all labelled planned/demo, no real permissions). Add both to docs/09-PAGE-RECIPES.md. Lint, typecheck, build, commit "phase-3b: rides section block and safety demo".
```

## Batch C: feature pages (template: FeaturePage, examples `lane-vibes.ts` (customer) and `heylane-chat.ts` (business))

**C1 · `rewards`** (customer)
```
PAGE BRIEF: Points, rewards and member passes, customer site. Explain: points belong to each business (not money, not shared across businesses); each business sets points needed, benefit, validity and minimum bill; you choose when to exchange points to start a pass, nothing activates by itself; rewards never depend on a positive review. Show the sample programme (1,000 points, 12 months, 10% off eligible bills, minimum bill ₹300), labelled sample. Demos: chat-phone (the pass chip). Add a cards block "What a pass can include" with sample benefits labelled sample.
```

**C2 · `lane-maps`** (customer)
```
PAGE BRIEF: Lane Maps, customer site. Explain: find participating cafés, salons, stays, shops, pharmacies and clinics around you in Bhubaneswar; open a place; see what your contacts thought; chat with it. Map visuals are illustrative, not live listings. Demos: chat-phone and vibes-phone. Link to /lane-vibes/ and /discover/.
```

**C3 · `rides`** (customer)
```
PAGE BRIEF: HeyLane Rides, customer site, COMING SOON. Auto and bike rides around Bhubaneswar; see the fare before you confirm; no added booking fee (trip fare and disclosed charges still apply); safety tools on the ride screen (planned). Drivers pay one fixed monthly platform fee with no per-trip commission (amount not announced). No rates, no dates, no free rides, no return-fare feature. Blocks: section "rides", a steps block (request → see fare → ride with safety tools), a link card to /safety/ and to the business riders page (audience business, /partners/riders/). CTA: early access.
```

**C4 · `safety`** (customer)
```
PAGE BRIEF: Ride safety tools, customer site, PLANNED. SOS shortcut during a ride, share your trip, trusted contacts you choose; you control what you share. State clearly these are planned and the website demo never accesses location, contacts or messages and sends no alerts. Never say "100% safe" or promise response times. Demo: safety-phone. Link to /rides/.
```

**C5 · `platform`** (business)
```
PAGE BRIEF: Platform overview, business site. One page that shows every tool: billing and POS, inventory, sales reports, industry tools, Lane Maps and Lane Vibes presence (every plan); HeyLane Chat, customer profiles, points and member passes, local offers 5 km (Lane Growth); visit count and member badge in chat, 15 km offers, full dashboard (Lane Pro). Blocks: section "tour", demo business-chat, a cards block per tool group with "which plan" links to /pricing/. CTA: book a demo.
```

**C6 · `loyalty`** (business)
```
PAGE BRIEF: Customer loyalty, rewards and memberships, business site. You set points needed, benefit, validity and minimum bill; customers exchange eligible points to start the pass; points are specific to your business; Lane Growth includes 200 loyalty customers and 50 members, Lane Pro 1,000 and 200; paid capacity add-ons planned (rates to be confirmed). Never publish an earning formula. Blocks: section "builder", section "return-loop", demo business-chat. CTA: book a demo.
```

**C7 · `pricing`** (business)
```
PAGE BRIEF: Pricing page, business site. Blocks: section "plans" first (it already contains the decoy layout and comparison). Then a cards block "Good to know": prices are per business per year plus applicable taxes (TODO(owner): confirm tax treatment); Custom plans are shaped with the HeyLane team; paid capacity add-ons planned, rates to be confirmed; loyalty customer and member counts are plan capacities, not billing limits. Then a cta to /book-demo/. Use exact prices only from 01-PRODUCT: ₹8,500 / ₹10,899 / ₹12,000 per year.
```

**C8 · `solutions/pos-billing`** (business)
```
PAGE BRIEF: POS and billing software for local businesses in Bhubaneswar. Billing is in every plan, from Lane Base at ₹8,500 a year. Every bill can quietly build a regular (recognition and points on Growth and Pro). Demo: billing (and section "tour" optional). Do NOT claim GST filing, e-invoicing, payment processing or specific hardware compatibility. CTA: book a demo.
```

**C9 · `solutions/inventory-management`** (business)
```
PAGE BRIEF: Inventory management software, business site. Stock, bills and sales reports connected, in every plan. Grocery adds preorders and accounts. Demo: billing and industry-card (slug grocery-kirana). Do NOT claim batch/expiry tracking, supplier ordering, multi-warehouse or barcode hardware bundles. CTA: book a demo.
```

**C10 · `partners/riders`** (business)
```
PAGE BRIEF: Driver partner model, business site, COMING SOON. One fixed monthly platform fee, no per-trip platform commission, keep what you earn from fares (amount not yet announced: TODO(owner)). Auto and bike drivers in Bhubaneswar first. Onboarding and verification requirements will be published before launch. Never guarantee demand or earnings. Blocks: section "rides" (audience customer section is fine to reuse if available, else a steps block), a cards block with the model. CTA: register interest via /get-started/.
```

---

## Batch D: city, forms and legal

**D1 · `get-app`** (customer, template FormPage, example `book-demo.ts`)
```
PAGE BRIEF: App availability, customer site. The app is not available in stores yet (no store badges). Offer the early-access email form (endpoint NEXT_PUBLIC_EARLY_ACCESS_ENDPOINT; without it the form says nothing was sent). Add a rollout block: Bhubaneswar now → across Odisha within one year → other Indian states next. The page stays noindex while app links are absent.
```

**D2 · `terms`** (customer, template LegalPage, example `privacy.ts`)
```
PAGE BRIEF: Website terms, customer site. Cover: this is a marketing website; product previews and sample data are illustrative, not live listings or results; planned services (rides, wallet, safety) are not available yet; no transactions happen on this site; content may change before launch. Add TODO(owner): legal review, effective date, operator name and contact.
```

**D3 · `locations/bhubaneswar`** (business, template CityPage, example `bhubaneswar.ts`)
```
PAGE BRIEF: Business software in Bhubaneswar, Odisha. HeyLane starts with local businesses in Bhubaneswar and expands across Odisha within one year. Built in Bhubaneswar for its cafés, restaurants, stays, kirana stores, pharmacies, clinics and salons. Demo: billing. Rollout block. CTA: be one of the first businesses on the lane → /book-demo/. No addresses, partner names or counts.
```

**D4 · `get-started`** (business, template FormPage, example `book-demo.ts`)
```
PAGE BRIEF: Get started with HeyLane Business. Choose your business category (the seven categories; Accommodation shows Hotel / Guest house / Homestay) and plan of interest (Base / Growth / Pro / Custom), then prepare an onboarding enquiry. Endpoint NEXT_PUBLIC_DEMO_ENDPOINT; without it the form says nothing was sent. Do not pretend an account is created. Demo: billing.
```

**D5 · `privacy`** (business, template LegalPage, example `privacy.ts`)
```
PAGE BRIEF: Website privacy, business site. Same honest basis as the customer privacy page, plus the demo and onboarding enquiry forms: what fields are sent, only when an endpoint is configured, no accounts, no analytics or cookies (match what the code actually does). TODO(owner): legal review, effective date, contact.
```

**D6 · `terms`** (business, template LegalPage)
```
PAGE BRIEF: Website terms, business site. Marketing site only; illustrative previews; plan prices are per business per year plus applicable taxes and are subject to a signed agreement; paid add-on rates to be confirmed; planned services are not live. TODO(owner): legal review, effective date, operator and contact.
```

---

## After all batches

Tell me **"3b done"**. Then Claude Code runs a full QA pass over every page (one h1, sitemap match, no 404 links, 390/1440 posters) and we move to phase 4 (launch readiness).
