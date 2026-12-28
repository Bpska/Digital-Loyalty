// heylane.in home page copy, approved in mock v3 (docs/02-COPY.md).
// Phone UI strings are sample data and are labelled as such where shown.

/** Sample contacts shown in the illustrations. Initials only, never photos of real people. */
export const samplePeople = {
  AR: { initials: 'AR', tone: 'emerald' },
  KS: { initials: 'KS', tone: 'gold' },
  PM: { initials: 'PM', tone: 'ink' },
} as const;

export const customerHome = {
  hero: {
    eyebrow: 'Launching in Bhubaneswar',
    // One entry per line: headlines break by phrase, never mid-phrase (REVIEW phase 0, item 4)
    title: ['Your city', 'remembers you'],
    lead: 'The cafés, salons, stays and shops you keep going back to, finally treating you like a regular. Points that become member perks, opinions from people you actually know, and a direct line to every place.',
    primaryCta: { label: 'Get early access', href: '#early' },
    secondaryCta: { label: 'See how it works', href: '#how' },
    // Scroll cue and cursor note are dropped on touch devices (07-KNOWN-ISSUES.md)
    scrollCue: 'Scroll',
    logoNote: 'The HeyLane symbol, in 3D. Move your cursor',
  },
  manifesto: {
    text: 'You’ve had the same order at the same café twenty times. You know the name of the person who makes it. It’s time your city knew yours.',
    signoff: 'makes every regular count',
  },
  how: {
    title: 'One app for every place you love',
    steps: [
      {
        title: 'Drop a pin. Find your place',
        body: 'Lane Maps shows every participating café, salon, stay, pharmacy and shop around you.',
      },
      {
        title: 'Ask your people, then chat',
        body: 'See what your own contacts thought, then chat with the place on HeyLane Chat. No switching apps.',
      },
      {
        title: 'Come back. Get rewarded',
        body: 'Points stay with each place. Swap them for a member pass when you choose.',
      },
    ],
    // Phone UI strings are sample data (Example Café, Ananya, …): the phone is labelled illustrative
    phone: {
      label: 'Illustrative app screens',
      time: '9:41',
      search: 'Search cafés, salons, stays',
      chips: ['Near you', 'Cafés', 'Salons', 'Stays', 'Grocery'],
      pinLabel: 'Example Café',
      pinSub: '3 friends have been',
      mapPins: { salon: 'Salon', stay: 'Stay' },
      listTitle: 'Near you in Patia',
      places: [
        { name: 'Example Café', meta: 'Café · 650 m', photo: 'cafes', friends: '3 friends', avatars: ['AR', 'KS'] },
        { name: 'Example Salon', meta: 'Men’s salon · 1.2 km', photo: 'salons-men', friends: '1 friend', avatars: [] },
      ],
      placeName: 'Example Café',
      placeMeta: 'Café · Patia · Open till 11 pm',
      placeFriends: 'Ananya, Kunal and Priya have been',
      quote: 'Quiet before 10, and the filter coffee is the reason I go.',
      quoteBy: 'Ananya · your contact · Lane Vibes',
      actions: ['Message', 'Directions'],
      passesTitle: 'Your passes',
      passKind: 'Member pass · 12 months',
      passBenefit: '10% off eligible bills',
      passMin: 'Minimum bill ₹300',
      passActive: 'Active',
      pointsLabel: 'Points here',
      pointsBefore: 1200,
      pointsAfter: 200,
      useLabel: 'Use 1,000 points',
    },
    sampleNote:
      'Sample programme. Each business sets its own points, validity, benefits and minimum bill. A pass starts only when you choose to use your points.',
  },
  places: {
    title: 'Seven kinds of places. One app',
    lead: 'Your morning coffee, your barber, a weekend stay and the late-night pharmacy run. Hover to look inside.',
    // On touch devices there is no hover (the row nearest the centre activates instead)
    leadTouch: 'Your morning coffee, your barber, a weekend stay and the late-night pharmacy run.',
  },
  vibes: {
    title: 'Strangers give stars. Friends give reasons',
    elsewhere: {
      label: 'Everywhere else',
      rating: '4.3 ★',
      body: 'An average from thousands of people you’ll never meet, who may not like what you like.',
    },
    lane: {
      label: 'On Lane Vibes',
      summary: 'Ananya, Kunal and Priya have been here',
      reviews: [
        { text: 'Ask for the window table. Quietest spot to work.', by: 'Kunal · your contact' },
        { text: 'The member pass paid for itself in a month.', by: 'Priya · your contact' },
      ],
    },
    footnote: 'Nobody you know has been yet? Every community review is still there, and you can be the first in your circle.',
    illustrative: 'Illustrative preview',
    // Phase 2.5 (docs/08): the tab demo. Sample people and sample vibes, labelled inside the frame.
    demo: {
      label: 'Illustrative Lane Vibes screen: your contacts first, then the community',
      time: '9:41',
      place: 'Example Café',
      placeMeta: 'Café · Patia',
      tabs: ['Your circle', 'Community'],
      circleNote: '3 people you know have been',
      contactWord: 'your contact',
      circle: [
        { initials: 'AR', name: 'Ananya', text: 'Quiet before 10, and the filter coffee is the reason I go.' },
        { initials: 'KS', name: 'Kunal', text: 'Ask for the window table. Quietest spot to work.' },
        { initials: 'PM', name: 'Priya', text: 'The member pass paid for itself in a month.' },
      ],
      communityNote: 'Every community vibe stays open to you',
      community: [
        { text: 'Good coffee. It gets busy after 6 on weekends.' },
        { text: 'Friendly staff, and the sandwiches are fresh.' },
        { text: 'Plenty of plug points if you’re working.' },
      ],
      communityBy: 'Community member',
      tag: 'Illustrative',
    },
  },
  // Phase 2.5 (docs/08 → Customer homepage, 6). TODO(owner): approve this new section's copy.
  chat: {
    tag: 'HeyLane Chat',
    title: 'Chat with the place, not a stranger’s number',
    lead: 'Ask about a table, a slot or what’s in stock from the place’s own page. The reply comes back in HeyLane, with your pass right there in the thread.',
    points: [
      { title: 'Straight from the place’s page', body: 'Find it on Lane Maps, read your contacts’ vibes, then tap Message.' },
      { title: 'Your pass in the conversation', body: 'When you hold that place’s member pass, the chat shows it.' },
    ],
    demo: {
      label: 'Illustrative HeyLane Chat: a customer asks a café about a table',
      time: '9:41',
      place: 'Example Café',
      placeMeta: 'Café · Patia',
      ask: 'Hi, any table for two around 8 tonight?',
      reply: 'Yes, we’ll keep the window table for you till 8:15',
      pass: 'Café pass active · 10% off eligible bills',
      thanks: 'Perfect, see you then',
      input: 'Message Example Café',
      today: 'Today',
      shared: 'Shared from Lane Maps',
      tag: 'Illustrative',
    },
  },
  passes: {
    // docs/08 → Hook Model: the Passes section becomes the return-visit loop
    title: 'Come back. It adds up',
    lead: 'Every place runs its own programme. Your points stay there, and you decide when they become a pass.',
    cards: [
      { variant: 'stay', name: 'Example Stay', kind: 'Homestay · member pass', benefit: 'Late checkout for members', points: '2,000 pts' },
      { variant: 'salon', name: 'Example Salon', kind: 'Unisex salon · member pass', benefit: 'Priority booking every visit', points: '500 pts' },
      { variant: 'cafe', name: 'Example Café', kind: 'Café · member pass', benefit: '10% off eligible bills', points: '1,000 pts' },
    ],
    sample: 'Sample',
    loop: {
      label: 'Illustrative: a visit earns points at that place, points become its pass, the pass brings perks to the next visit',
      steps: [
        { key: 'visit', name: 'Visit', line: 'You go back to a place you like' },
        { key: 'points', name: 'Points', line: 'Points build up at that place' },
        { key: 'pass', name: 'Pass', line: 'You choose when they become its pass' },
        { key: 'perks', name: 'Perks', line: 'Member perks on eligible bills' },
        { key: 'next', name: 'Next visit', line: 'And the next visit adds up again' },
      ],
    },
    points: [
      { title: 'Set by the place you love', body: 'Each business chooses the points, benefits, validity and minimum bill.' },
      { title: 'Your choice, always', body: 'A pass starts only when you exchange your points. Nothing happens on its own.' },
      { title: 'Points are not money', body: 'They belong to that business and are kept separate from any wallet balance.' },
    ],
  },
  rides: {
    tag: 'Coming soon',
    mapLabel: 'Illustrative route',
    title: 'Found your spot? Get there',
    points: [
      'Auto and bike rides around Bhubaneswar',
      'The fare up front, with no added booking fee',
      'Share your trip and reach trusted contacts from the ride screen',
      'Drivers pay one monthly fee, with no commission on their trips',
    ],
  },
  local: {
    title: 'Made in Bhubaneswar. Starting here',
    lead: 'We’re building HeyLane with the businesses of our own city first, then taking it across Odisha.',
    steps: [
      { when: 'Now', where: 'Bhubaneswar' },
      { when: 'Within one year', where: 'Across Odisha' },
      { when: 'Next', where: 'Other Indian states' },
    ],
  },
  early: {
    title: 'Be one of the first regulars',
    cta: 'Get early access',
    emailLabel: 'Email',
    placeholder: 'Your email',
    // 07-KNOWN-ISSUES.md: keep saying plainly that nothing was sent until the endpoint exists
    notSent: 'This is a design preview, so nothing was sent. The live site will connect this form.',
    // TODO(owner): approve the confirmation and error wording
    sent: 'Thanks. We’ll email you when early access opens in Bhubaneswar.',
    failed: 'That didn’t go through. Please try again in a moment.',
    invalid: 'Please enter a valid email address.',
  },
} as const;
