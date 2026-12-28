// business.heylane.in home page copy, approved in mock v3 (docs/02-COPY.md).
// Dashboard and chat strings are illustrative and are labelled as such where shown.

export const businessHome = {
  hero: {
    eyebrow: 'For local businesses in Bhubaneswar',
    // One entry per line: headlines break by phrase, never mid-phrase (REVIEW phase 0, item 4)
    title: ['First visit.', 'Fifth visit.', 'Fiftieth.'],
    lead: 'Billing, stock, local discovery and loyalty in one place, built so customers keep coming back. And so you can see who does.',
    primaryCta: { label: 'Book a demo', href: '#founding' },
    secondaryCta: { label: 'See plans', href: '#plans' },
    dashboard: {
      tabs: ['Today', 'Billing', 'Stock', 'Customers', 'Inbox', 'Loyalty', 'Reports'],
      title: 'Today at your café',
      illustrative: 'Illustrative data',
      // Values and notes from mock v3. "31 of 50 on Growth" matches the Growth member cap (01-PRODUCT.md)
      stats: [
        { label: 'Bills', value: 46, note: '₹18,420 in sales' },
        { label: 'Came back', value: 18, note: 'of today’s customers' },
        { label: 'Members', value: 31, note: 'of 50 on Growth' },
      ],
      chartTitle: 'Returning customers, last 8 weeks',
      sample: 'Sample',
      /** Sample series, oldest first (returning customers per week) */
      chart: [18, 21, 24, 28, 31, 38, 42, 49],
      customers: [
        { initials: 'AR', name: 'Ananya R.', note: '5th visit · pass active', visits: 5, tone: 'emerald' },
        { initials: 'VK', name: 'Vikram K.', note: '2nd visit', visits: 2, tone: 'gold' },
        { initials: 'MS', name: 'Meera S.', note: 'First visit', visits: 1, tone: 'ink' },
      ],
      label: 'Illustrative HeyLane Business dashboard',
    },
    // Phase 2.5 hero demo (docs/08 → Trojan Horse): a bill completes, the regular is recognised.
    // Menu items and prices are sample data for an example café, labelled inside the window.
    demo: {
      label: 'Illustrative HeyLane Business: billing a regular. Two items are added, the bill is charged, and the customer shows as a 5th visit with points added',
      window: 'HeyLane Business',
      illustrative: 'Illustrative',
      nav: ['Billing', 'Stock', 'Customers', 'Chat', 'Passes', 'Dashboard'],
      menuTitle: 'Menu',
      search: 'Search items',
      menu: [
        { name: 'Cold coffee', price: 180 },
        { name: 'Paneer sandwich', price: 240 },
        { name: 'Filter coffee', price: 60 },
        { name: 'Masala dosa', price: 140 },
        { name: 'Lemon tea', price: 50 },
        { name: 'Brownie', price: 120 },
      ],
      billTitle: 'Bill #24',
      customer: { initials: 'AR', name: 'Ananya R.', tone: 'emerald' },
      member: 'Café pass',
      total: 'Total',
      charge: 'Charge',
      paid: 'Paid',
      newBill: 'New bill',
      toastTitle: 'Ananya R. · 5th visit',
      toastSub: 'Points added',
    },
  },
  // Phase 2.5 (docs/08 → Blue Ocean). Every line is supported by 01-PRODUCT.md.
  blueOcean: {
    title: 'Stop chasing strangers. Start keeping regulars',
    stopLabel: 'What you stop doing',
    startLabel: 'What you start getting',
    rows: [
      { stop: 'Switching to WhatsApp to talk to customers', start: 'HeyLane Chat, in the same app you bill from' },
      { stop: 'Guessing who your regulars are', start: 'Repeat visits you can see, and regulars you recognise' },
      { stop: 'Juggling separate billing, chat and loyalty tools', start: 'Billing, chat and loyalty in one app, with the visit count inside chat on Lane Pro' },
      { stop: 'Leaning on strangers’ star ratings', start: 'Found on Lane Maps, where people see their own contacts’ vibes first' },
      { stop: 'Blanket discounts to win one-time visitors', start: 'Your own member pass that customers choose to start, and local offers seen up to 5 or 15 km' },
    ],
    line: 'Not a delivery app. Not a review site. Not just billing. HeyLane is how a local business keeps its regulars.',
  },
  // Phase 2.5 (docs/08 → Product tour). Copy approved by the owner in the phase 2.5 review.
  tour: {
    title: 'It starts with billing',
    lead: 'Every bill quietly builds a regular.',
    label: 'Illustrative HeyLane Business, in six steps',
    window: 'HeyLane Business',
    illustrative: 'Illustrative',
    steps: [
      { key: 'billing', name: 'Billing', line: 'Bill at the counter in a few taps', plan: 'Every plan' },
      { key: 'stock', name: 'Stock', line: 'Stock and sales reports beside every bill', plan: 'Every plan' },
      { key: 'customers', name: 'Customers', line: 'Each bill adds to a customer’s history', plan: 'From Growth' },
      { key: 'chat', name: 'HeyLane Chat', line: 'Answer customers where they found you', plan: 'From Growth' },
      { key: 'passes', name: 'Passes', line: 'Points add up to the pass you designed', plan: 'From Growth' },
      { key: 'dashboard', name: 'Dashboard', line: 'See who came back, week by week', plan: 'Lane Pro' },
    ],
    stock: [
      { name: 'Coffee beans', unit: '1 kg bags', qty: 6, low: false },
      { name: 'Milk', unit: 'litres', qty: 18, low: false },
      { name: 'Paneer', unit: 'kg', qty: 2, low: true },
      { name: 'Bread', unit: 'loaves', qty: 14, low: false },
    ],
    low: 'Low',
    customers: [
      { initials: 'AR', name: 'Ananya R.', note: 'Cold coffee, paneer sandwich', visits: 5, tone: 'emerald', member: true },
      { initials: 'VK', name: 'Vikram K.', note: 'Filter coffee', visits: 2, tone: 'gold', member: false },
      { initials: 'MS', name: 'Meera S.', note: 'Masala dosa', visits: 1, tone: 'ink', member: false },
    ],
    visitsWord: 'visits',
    memberWord: 'Member',
    chatAsk: 'Can I use my member pass tonight?',
    chatReply: 'Of course, 10% off as always',
    passName: 'Your café',
    passMembers: 'Members',
    passMembersOf: 'of 50 on Growth',
    passMembersFrom: 30,
    passMembersTo: 31,
    // Moved from the dropped "Be found" section (phase 2.6): offer reach per plan
    offersLine: 'Local offers reach 5 km on Growth and 15 km on Pro',
    dashTitle: 'Returning customers',
    dashSub: 'Last 8 weeks',
    sample: 'Sample',
  },
  // Phase 2.5 (docs/08 → Hook Model, business). Copy approved by the owner in the phase 2.5 review.
  loop: {
    // U+2011 non-breaking hyphen: the heading never breaks after "return-"
    title: 'The return‑visit loop',
    lead: 'Every part of HeyLane feeds the next visit.',
    label: 'Illustrative return-visit loop: a message, a bill, points and recognition, and the next visit on the dashboard',
    steps: [
      { key: 'message', name: 'A message', line: 'Ananya asks for a table in HeyLane Chat' },
      { key: 'bill', name: 'A bill', line: 'She comes in, and you bill her at the counter' },
      { key: 'points', name: 'Points and recognition', line: 'Her points land, and you see it’s her 5th visit' },
      { key: 'next', name: 'The next visit', line: 'When she comes back, your dashboard shows it' },
    ],
    message: 'Window table for two at 8?',
    billTitle: 'Bill #24',
    billTotal: 420,
    pointsTitle: 'Ananya R. · 5th visit',
    pointsSub: 'Points added',
    progressLabel: 'Close to her pass',
    nextTitle: 'Came back this week',
    nextFrom: 17,
    nextTo: 18,
    illustrative: 'Illustrative',
  },
  // Phase 2.5 (docs/08 → Industries): one product UI card per industry, over the photo.
  // Names, items and times are sample data, labelled inside each card.
  industryCards: {
    tag: 'Sample',
    bySlug: {
      cafes: {
        title: 'Counter order #18',
        lines: [
          ['Filter coffee × 2', '₹120'],
          ['Masala dosa', '₹140'],
        ],
        total: ['Total', '₹260'],
        who: { initials: 'AR', name: 'Ananya R.', note: '5th visit · Café pass' },
      },
      restaurants: {
        title: 'Table 6 · 4 guests',
        lines: [
          ['Chicken biryani × 2', '₹560'],
          ['Paneer tikka', '₹280'],
          ['Lime soda × 4', '₹240'],
        ],
        total: ['Total', '₹1,080'],
        who: { initials: 'VK', name: 'Vikram K.', note: 'Asked for the table in HeyLane Chat' },
      },
      accommodation: {
        title: 'Reservation · Room 204',
        lines: [
          ['Check-in', 'Fri, 2 pm'],
          ['Check-out', 'Sun, 11 am'],
          ['Guests', '2 adults'],
        ],
        total: ['Stay', '2 nights'],
        who: { initials: 'RM', name: 'Rahul M.', note: 'Returning guest · member' },
      },
      'grocery-kirana': {
        title: 'Preorder for Saturday',
        lines: [
          ['Atta, 5 kg', '₹260'],
          ['Toor dal, 1 kg', '₹160'],
          ['Mustard oil, 1 L', '₹190'],
        ],
        total: ['Total', '₹610'],
        who: { initials: 'MS', name: 'Meera S.', note: 'Ready by 10 am · on account' },
      },
      pharmacies: {
        title: 'Stock',
        lines: [
          ['ORS sachets', '42'],
          ['Hand sanitiser, 500 ml', '16'],
          ['Digital thermometer', '3 · Low'],
        ],
        total: null,
        who: { initials: 'PK', name: 'Pooja K.', note: 'Asked: open till 10 tonight?' },
      },
      clinics: {
        title: 'Enquiries',
        lines: [
          ['Saturday timings?', 'Replied'],
          ['Follow-up visit', 'New'],
          ['Parking nearby?', 'Replied'],
        ],
        total: null,
        who: { initials: 'SN', name: 'Sanjay N.', note: 'Asked about Saturday timings' },
      },
      salons: {
        title: 'Client · 3rd visit',
        lines: [
          ['Haircut and beard', '₹450'],
          ['Last visit', '4 weeks ago'],
        ],
        total: ['Total', '₹450'],
        who: { initials: 'AP', name: 'Arjun P.', note: 'Points towards the salon pass' },
      },
    },
  },
  question: {
    text: 'A new customer walks in. They like it. They pay and leave. Will they come back? HeyLane gives them a reason, and shows you who did.',
  },
  industries: {
    title: 'Built for how your business works',
  },
  builder: {
    title: 'Design the pass they’ll come back for',
    lead: 'You choose the points, the benefit, how long it lasts and the minimum bill. Customers exchange eligible points to start it.',
    /** Each control: its label, the options (button text) and what the pass prints for each.
        The first `initial` matches the sample programme (01-PRODUCT.md). Outputs from mock v3. */
    controls: [
      {
        key: 'points',
        label: 'Points needed',
        initial: 1,
        options: [
          { label: '500', out: '500 pts' },
          { label: '1,000', out: '1,000 pts' },
          { label: '2,000', out: '2,000 pts' },
        ],
      },
      {
        key: 'validity',
        label: 'Valid for',
        initial: 2,
        options: [
          { label: '3 mo', out: 'Member pass · 3 months' },
          { label: '6 mo', out: 'Member pass · 6 months' },
          { label: '12 mo', out: 'Member pass · 12 months' },
        ],
      },
      {
        key: 'benefit',
        label: 'Benefit',
        initial: 0,
        options: [
          { label: '10% off', out: '10% off eligible bills' },
          { label: 'Free dessert', out: 'A free dessert every visit' },
          { label: 'Priority', out: 'Priority booking every visit' },
        ],
      },
      {
        key: 'minimum',
        label: 'Minimum bill',
        initial: 1,
        options: [
          { label: 'None', out: 'No minimum bill' },
          { label: '₹300', out: 'Minimum bill ₹300' },
          { label: '₹500', out: 'Minimum bill ₹500' },
        ],
      },
    ],
    business: 'Your café',
    previewLabel: 'Your pass',
  },
  chat: {
    tag: 'HeyLane Chat',
    title: 'Your WhatsApp Business alternative, built for regulars',
    lead: 'Customers message you from the HeyLane app. Answer questions about tables, slots and stock, and see who you’re talking to while you reply.',
    window: 'HeyLane Chat',
    illustrative: 'Illustrative',
    label: 'Illustrative HeyLane Chat on Lane Pro',
    proTag: 'Lane Pro',
    reply: 'Reply to Ananya…',
    compare: {
      other: 'A regular chat app',
      ours: 'HeyLane Chat',
      rows: [
        { label: 'Messages from customers', other: true },
        { label: 'Their points and member pass', other: false },
        { label: 'Billing and stock in the same app', other: false },
        { label: 'How many times they’ve visited', other: false, sub: 'Lane Pro' },
        { label: 'Member or not, right in the chat', other: false, sub: 'Lane Pro' },
      ],
    },
    threads: [
      { initials: 'AR', name: 'Ananya R.', preview: 'Window table for four?', tone: 'emerald' },
      { initials: 'VK', name: 'Vikram K.', preview: 'Do you take preorders?', tone: 'gold' },
      { initials: 'MS', name: 'Meera S.', preview: 'Is parking available?', tone: 'ink' },
    ],
    visitCount: 12,
    visitsWord: 'visits',
    member: 'Member · Café pass',
    messages: [
      { from: 'customer', text: 'Hi, any window table for four around 8 tonight?' },
      { from: 'business', text: 'Yes, we’ll keep one for you till 8:15' },
      { from: 'customer', text: 'Perfect. Can I use my member pass?' },
      { from: 'business', text: 'Of course, 10% off as always. See you, Ananya' },
    ],
    send: 'Send',
  },
  plans: {
    title: 'Lane Pro works out to about ₹33 a day',
    lead: 'Every plan runs your counter and puts you on Lane Maps. Pick the one that matches how many regulars you want to keep.',
    compareTitle: 'Compare plans',
    compareToggle: 'Compare every feature',
    perYear: '/ year',
    notIncluded: 'Not included',
    included: 'Included',
  },
  founding: {
    title: 'Be one of the first businesses on the lane',
    lead: 'We’re onboarding businesses in Bhubaneswar first. Book a demo and we’ll set up your billing, stock and loyalty with you.',
    cta: 'Book a demo',
    // The demo enquiry page is built in phase 3 (reference/sitemap.csv → /book-demo/)
    href: '/book-demo/',
  },
} as const;
