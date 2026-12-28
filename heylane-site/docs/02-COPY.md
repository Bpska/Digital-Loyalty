# 02 · Approved copy

The owner approved this wording in mock v3. Use it as written. Only adjust it to fix a fact against `01-PRODUCT.md`, or to shorten a line that doesn't fit on mobile (and say so in your phase summary).

**Copy rules:**
- Plain, warm and specific.
- No exclamation marks.
- No trailing periods on headings, labels or buttons.
- No hype words ("seamless", "supercharge", "unlock").
- Sentence case everywhere.

## Section order

**Customer homepage:**
1. Hero: "Your city remembers you"
2. Manifesto (words light up as you read)
3. "One app for every place you love": pinned phone, 3 steps, with the pin landing on the map
4. "Seven kinds of places. One app"
5. Lane Vibes: "Strangers give stars. Friends give reasons"
6. Passes: "Collect places, not just points"
7. Rides (coming soon)
8. "Made in Bhubaneswar. Starting here", with the rollout
9. Finale wordmark and early access
10. Footer

**Business homepage:**
1. Hero: "First visit. Fifth visit. Fiftieth."
2. The question (words light up)
3. Industries tabs
4. Pass builder ("Design the pass they'll come back for")
5. HeyLane Chat
6. "Be found. Stay in their circle"
7. Pricing with the comparison table
8. Founding CTA
9. Footer

## Data blocks (move these into `content/*.ts`)

Categories. Each entry is: name, customer line, image key, business headline, then three workflow steps:

```js
const CATS = [
  ['Cafés', 'Your coffee spot. Your kind of people.', 'cafe', 'From the first coffee to a familiar face', ['Take the order', 'Counter orders and billing in one place'], ['Know your regulars', 'Customer profiles and purchase history'], ['Give a reason to return', 'Points, member benefits and local offers']],
  ['Restaurants', 'Good food, with people who get you.', 'restaurant', 'Keep service moving. Keep guests coming back', ['Run the day', 'Billing, inventory and sales reports'], ['Stay in touch', 'Answer guests in the HeyLane inbox'], ['Bring back familiar faces', 'Offers and memberships on your terms']],
  ['Stays', 'Hotels, guest houses and homestays.', 'hotel', 'One place for the stay. More reasons to return', ['Choose your property type', 'Hotel, guest house or homestay'], ['Manage the stay', 'Reservations, billing and sales reports'], ['Build the guest relationship', 'Guest history, enquiries and member benefits']],
  ['Grocery & Kirana', 'Everyday essentials. Familiar faces.', 'grocery-modern', 'Everyday shopping. Lasting relationships', ['Take preorders', 'Customers plan their next shop with you'], ['Manage the shop', 'Billing, inventory, accounts and reports'], ['Reward the next visit', 'A loyalty programme for your neighbourhood']],
  ['Pharmacies', 'Know your local pharmacy before you go.', 'pharmacy', 'Keep your pharmacy organised and connected', ['Run the counter', 'Billing, stock and sales reports'], ['Answer enquiries', 'Customers ask your team inside HeyLane'], ['Build familiarity', 'Customer history and permitted offers']],
  ['Clinics', 'Find a clinic. Start a conversation.', 'clinic', 'Help people find your clinic and reach your team', ['Be discoverable', 'Your clinic and services on Lane Maps'], ['Keep enquiries together', 'Visit and service questions in one inbox'], ['See the business clearly', 'Billing and reports in one workspace']],
  ['Salons', 'Men’s, women’s and unisex.', 'salon-unisex', 'Make a great first visit the start of many', ['Be found locally', 'Your salon and services on Lane Maps'], ['Connect with clients', 'Enquiries, history and billing together'], ['Make regulars feel recognised', 'Points that turn into your member pass']]
];
```

Plans. These must match `01-PRODUCT.md`:

```js
const PLANS = [
  { n: 'Lane Base', h: 'Run your counter', p: '₹8,500', d: 'About ₹23 a day', inc: '', items: ['Billing and POS', 'Inventory and sales reports', 'Tools for your industry', 'Listed on Lane Maps and Lane Vibes'], cta: 'Start with Base' },
  { n: 'Lane Growth', h: 'Start your loyalty programme', p: '₹10,899', d: 'About ₹30 a day', inc: 'Everything in Base, plus', items: ['HeyLane Chat', 'Customer profiles and purchase history', 'Points, rewards and member passes', '200 loyalty customers and 50 members', 'Local offers up to 5 km'], cta: 'Choose Growth' },
  { n: 'Lane Pro', h: 'Turn customers into regulars', p: '₹12,000', d: 'About ₹33 a day', inc: 'Everything in Growth, plus', items: ['1,000 loyalty customers <em>5×</em>', '200 members <em>4×</em>', 'Local offers up to 15 km <em>3×</em>', 'Visit count and member badge in every chat', 'Full performance dashboard'], cta: 'Choose Lane Pro', pro: 1 },
  { n: 'Custom', h: 'Built around you', p: 'Let’s talk', d: 'Priced for your needs', inc: '', items: ['Pick only the tools you need', 'Set your own capacity', 'Plan it with the HeyLane team'], cta: 'Talk to us' }
];
```

## Every visible string in mock v3, by section

The list is extracted automatically, so you'll see some duplicates where a `li` contains its own `h3` and `p`. Phone UI strings are sample data.

## Customer site (heylane.in)


### Section: hero

- `p` Launching in Bhubaneswar
- `h1` Your city remembers you
- `p` The cafés, salons, stays and shops you keep going back to, finally treating you like a regular. Points that become member perks, opinions from people you actually know, and a direct line to every place.
- `a` Get early access
- `a` See how it works
- `p` Scroll
- `p` The HeyLane symbol, in 3D. Move your cursor

### Section: manifesto

- `p` You’ve had the same order at the same café twenty times. You know the name of the person who makes it. It’s time your city knew yours.
- `p` makes every regular count

### Section: how

- `h2` One app for every place you love
- `li` 1 Drop a pin. Find your place Lane Maps shows every participating café, salon, stay, pharmacy and shop around you.
- `h3` Drop a pin. Find your place
- `p` Lane Maps shows every participating café, salon, stay, pharmacy and shop around you.
- `li` 2 Ask your people, then chat See what your own contacts thought, then chat with the place on HeyLane Chat. No switching apps.
- `h3` Ask your people, then chat
- `p` See what your own contacts thought, then chat with the place on HeyLane Chat. No switching apps.
- `li` 3 Come back. Get rewarded Points stay with each place. Swap them for a member pass when you choose.
- `h3` Come back. Get rewarded
- `p` Points stay with each place. Swap them for a member pass when you choose.
- `span` 9:41
- `span` Near you
- `span` Cafés
- `span` Salons
- `span` Stays
- `span` Grocery
- `span` Example Café 3 friends have been
- `small` 3 friends have been
- `b` Salon
- `b` Stay
- `h4` Near you in Patia
- `b` Example Café
- `small` Café · 650 m
- `span` AR
- `span` KS
- `b` Example Salon
- `small` Men’s salon · 1.2 km
- `p` Café · Patia · Open till 11 pm
- `span` PM
- `q` Quiet before 10, and the filter coffee is the reason I go.
- `small` Ananya · your contact · Lane Vibes
- `span` Message
- `span` Directions
- `h4` Your passes
- `p` Member pass · 12 months
- `p` 10% off eligible bills Minimum bill ₹300
- `span` Active
- `span` Points here
- `p` Sample programme. Each business sets its own points, validity, benefits and minimum bill. A pass starts only when you choose to use your points.

### Section: places

- `h2` Seven kinds of places. One app
- `p` Your morning coffee, your barber, a weekend stay and the late-night pharmacy run. Hover to look inside.

### Section: vibes

- `h2` Strangers give stars. Friends give reasons
- `p` Everywhere else
- `p` 4.3 ★
- `p` An average from thousands of people you’ll never meet, who may not like what you like.
- `p` On Lane Vibes
- `span` AR
- `span` KS
- `span` PM
- `p` Ananya, Kunal and Priya have been here
- `p` Ask for the window table. Quietest spot to work. Kunal · your contact
- `p` The member pass paid for itself in a month. Priya · your contact
- `p` Nobody you know has been yet? Every community review is still there, and you can be the first in your circle. Illustrative preview

### Section: passes

- `p` Example Stay
- `p` Homestay · member pass
- `p` Late checkout for members
- `span` Sample
- `span` 2,000 pts
- `p` Example Salon
- `p` Unisex salon · member pass
- `p` Priority booking every visit
- `span` 500 pts
- `p` Example Café
- `p` Café · member pass
- `p` 10% off eligible bills
- `span` 1,000 pts
- `h2` Collect places, not just points
- `p` Every place runs its own programme. Your points stay there, and you decide when they become a pass.
- `li` Set by the place you love Each business chooses the points, benefits, validity and minimum bill.
- `li` Your choice, always A pass starts only when you exchange your points. Nothing happens on its own.
- `li` Points are not money They belong to that business and are kept separate from any wallet balance.

### Section: rides

- `span` Coming soon
- `h2` Found your spot? Get there
- `li` Auto and bike rides around Bhubaneswar
- `li` The fare up front, with no added booking fee
- `li` Share your trip and reach trusted contacts from the ride screen
- `li` Drivers pay one monthly fee, with no commission on their trips

### Section: local

- `h2` Made in Bhubaneswar. Starting here
- `p` We’re building HeyLane with the businesses of our own city first, then taking it across Odisha.
- `li` Now Bhubaneswar
- `li` Within one year Across Odisha
- `li` Next Other Indian states

### Section: early

- `h2` Be one of the first regulars
- `button` Get early access

## Business site (business.heylane.in)


### Section: bhero

- `p` For local businesses in Bhubaneswar
- `h1` First visit. Fifth visit. Fiftieth.
- `p` Billing, stock, local discovery and loyalty in one place, built so customers keep coming back. And so you can see who does.
- `a` Book a demo
- `a` See plans
- `span` Today
- `span` Billing
- `span` Stock
- `span` Customers
- `span` Inbox
- `span` Loyalty
- `span` Reports
- `b` Today at your café
- `span` Illustrative data
- `small` Bills
- `small` Came back
- `small` Members
- `span` Returning customers, last 8 weeks
- `span` Sample
- `span` AR
- `small` 5th visit · pass active
- `span` VK
- `small` 2nd visit
- `span` MS
- `small` First visit

### Section: question

- `p` A new customer walks in. They like it. They pay and leave. Will they come back? HeyLane gives them a reason, and shows you who did.

### Section: industries

- `h2` Built for how your business works

### Section: builder

- `h2` Design the pass they’ll come back for
- `p` You choose the points, the benefit, how long it lasts and the minimum bill. Customers exchange eligible points to start it.
- `button` 500
- `button` 1,000
- `button` 2,000
- `button` 3 mo
- `button` 6 mo
- `button` 12 mo
- `button` 10% off
- `button` Free dessert
- `button` Priority
- `button` None
- `button` ₹300
- `button` ₹500
- `p` Your café
- `p` Member pass · 12 months
- `p` 10% off eligible bills
- `span` Minimum bill ₹300
- `span` 1,000 pts

### Section: chat

- `span` HeyLane Chat
- `h2` Your WhatsApp Business alternative, built for regulars
- `p` Customers message you from the HeyLane app. Answer questions about tables, slots and stock, and see who you’re talking to while you reply.
- `th` A regular chat app
- `td` Messages from customers
- `td` Their points and member pass
- `td` Billing and stock in the same app
- `td` How many times they’ve visited
- `td` Lane Pro
- `td` Member or not, right in the chat
- `span` AR
- `b` Ananya R.
- `small` Window table for four?
- `span` VK
- `b` Vikram K.
- `small` Do you take preorders?
- `span` MS
- `b` Meera S.
- `small` Is parking available?
- `span` 12 visits
- `span` Member · Café pass
- `p` Hi, any window table for four around 8 tonight?
- `p` Yes, we’ll keep one for you till 8:15
- `p` Perfect. Can I use my member pass?
- `p` Of course, 10% off as always. See you, Ananya
- `span` Send

### Section: connect

- `h2` Be found. Stay in their circle
- `h3` Lane Maps and Lane Vibes
- `p` People nearby find you on the map and see what their own contacts thought of you. Included in every plan.
- `p` Contacts first
- `h3` Points and member passes
- `p` You set the points, benefit, validity and minimum bill. Customers choose when to use their points.
- `h3` Local offers
- `p` Show offers to people nearby. Visibility, not guaranteed footfall.
- `p` 5 km Growth 15 km Pro

### Section: plans

- `h2` Lane Pro works out to about ₹33 a day
- `p` Every plan runs your counter and puts you on Lane Maps. Pick the one that matches how many regulars you want to keep.
- `p` Growth to Pro is only ₹1,101 more a year. That’s 5× the loyalty customers, 4× the members, 3× the offer reach, every customer’s visits inside chat and the full dashboard.
- `a` Choose Lane Pro
- `th` Compare plans
- `th` Lane Base
- `th` Lane Growth
- `th` Lane Pro
- `th` Custom
- `td` Price per year
- `td` ₹8,500
- `td` ₹10,899
- `td` ₹12,000
- `td` Let’s talk
- `td` Billing and POS
- `td` Your choice
- `td` Inventory and sales reports
- `td` Tools for your industry
- `td` Listed on Lane Maps and Lane Vibes
- `td` HeyLane Chat
- `td` Customer profiles and purchase history
- `td` Points, rewards and member passes
- `td` Loyalty customers
- `td` 200
- `td` 1,000
- `td` Your capacity
- `td` Members
- `td` 50
- `td` Local offers reach
- `td` 5 km
- `td` 15 km
- `td` Visit count and member badge in every chat
- `td` Full performance dashboard
- `p` Prices are per business, per year, plus applicable taxes. Paid add-ons for more loyalty customers and members are planned. Rates will be confirmed.

### Section: founding

- `h2` Be one of the first businesses on the lane
- `p` We’re onboarding businesses in Bhubaneswar first. Book a demo and we’ll set up your billing, stock and loyalty with you.
- `a` Book a demo
