# 05 · Screens

Each screen below lists its PNG and its exact source in `09-source-reference/`. All screens are designed at 390 × 844 (iPhone 14/15). Long screens are drawn at full scroll length.

## 1. Opening and welcome · `01-opening-*.png` · `V4Splash`

- **Sequence:** the logo builds, then the tagline, then the pin opens into a night-green circle, then the Welcome screen. See doc 08.
- **Welcome screen:**
  - language switch (English · ଓଡ଼ିଆ)
  - white HeyLane symbol
  - "Your city remembers you."
  - the value line
  - gold **Get started** button and an outline **I already have an account** button
- **Background:** the night map at 55% under a gradient.

## 2. Onboarding · `02-onboarding.png` · `V4Onboarding`

- 3 swipeable slides with Back and Skip. Slide 2 is shown ("Your circle first").
- The illustration is built from real app cards, not drawings.
- A pill page indicator, then **Next**.
- **Slide 1:** the places and Lane Maps idea.
- **Slide 3:** points and passes ("Fill the wheel").

## 3. Phone login · `03-login-phone.png` · `V4Login`

- Symbol, then "What's your number?".
- Phone field with an IN +91 picker, then **Send code**, then **Continue with Google**, then the Terms/Privacy line.
- The numeric keypad is visible.

## 4. Verify code · `04-verify-code.png` · `V4Otp`

- 6 code boxes, "Reading the code from SMS…", "Resend in 0:24", **Verify**.
- Verify automatically once 6 digits are entered.

## 5. Location permission · `05-location-permission.png` · `V4Location`

- Map preview with the 5 km ring.
- The reason: "within 5 km, only while the app is open".
- **Allow location**, then the system prompt.
- **Choose my area instead** keeps the app usable without location.

## 6. Profile setup · `06-profile-setup.png` · `V4Setup`

- Progress, name, photo, area.
- The optional **Find friends on HeyLane** switch (contacts), with a reason.
- **Start exploring**.

## 7. Home · `07-home-with-booking.png`, `07b-home-no-booking.png` · `HomeV3`

**Sections, in order:**

1. header: symbol, "Showing places near / Patia ⌄", profile avatar
2. greeting
3. search entry, which opens the search screen
4. 8 category tiles (Rides marked SOON)
5. **Upcoming**, only when a real booking exists
6. **Your points & passes**:
   - "Closest to a pass" with progress
   - 2 other places
   - View all
7. **Around you**: map preview that opens Lane Maps
8. **From your circle**: photo vibe cards

With no booking, the section is not rendered at all and nothing replaces it.

## 8. Lane Maps · `08*-lane-maps-*.png` · `MapV3` (mode explore / search / place, night)

See doc 06.

- **Explore:**
  - glass search bar with avatar
  - filter chips
  - pins and cluster
  - "you" location marker
  - map controls
  - "List · 12 places"
  - photo card carousel above the tab bar
- **Search:** recent searches, picked-for-you (each with a reason) and browse categories.
- **Place selected:** route, sheet at mid height with photos, facts chips and Message/Go/Save.
- **Night:** follows the system dark mode.

## 9. Place page · `09-place-page.png` · `V4Place`

**Sections, top to bottom:**

1. 500 pt hero photo with glass back/share/save buttons, category eyebrow, name (display-xl) and photo dots
2. quick-facts strip (walk time, Open, your points)
3. friend pull-quote, then "3 people you know have been"
4. **Your pass here** (wheel card, progress state)
5. **People order** menu (proposed feature)
6. offer ticket
7. **Getting there** (map, route, hours, address)

A floating glass action dock (Message, Directions) sits above the tab bar.

## 10. Lane Vibes · `10-lane-vibes.png` · `V4Vibes`

**Sections, top to bottom:**

1. title and Share a vibe
2. Your circle / Community tabs (with a "3 new" count)
3. friends row with new-vibe rings
4. featured photo vibe
5. alternating quote cards with place strips
6. "Your circle keeps going back" photo row
7. the trust line: "rewards never depend on a positive review"

## 11. Rides (coming soon) · `11-rides-coming-soon.png` · `V4Rides`

- **Content:**
  - night screen with a gold auto icon
  - COMING SOON
  - "one monthly fee, not a cut of every trip"
  - a planned trip-share note
  - Join the early list
- **Do not** show booking UI until launch.

## 12. Chat list · `12-chat-list.png` · `V4Chats`

- Title with search and new-chat buttons.
- **Your places** row: avatars with points rings.
- All / Unread / Bookings tabs.
- Rows: photo, name, time, last message, unread dot, status tag.

## 13. Chat thread · `13-chat-thread.png` · `V4Thread`

- Glass header: back, place avatar with points ring, name, open status, info button.
- Pinned points bar with a mini wheel.
- Shared place card, user bubbles (night).
- **Structured reply card** from the place, "Table held: 4 · 8:00 · held till 8:15", with Directions and Running late (proposed feature).
- Quick replies, composer.
- The tab bar is hidden here.

## 14. Passes · `14-passes.png` · `V4Passes`

- Title and summary.
- **Wallet stack:** two progress cards behind the active pass card.
- "Tap a card to show it at the counter".
- **Filling up:** mini wheel rows.
- "Fill the wheel, get the pass" (3 steps).
- **Recent** timeline.

## 15. Pass at the counter · `15-pass-at-counter.png` · `V4PassDetail`

- Night-deep background with a slowly turning wheel.
- "Live · time" chip.
- The active pass card, then "Show this at billing".
- Facts: visits, minimum bill, time left.
- Message the place, Pass terms.
- **Proposed:** raise screen brightness while open.

## 16. Profile · `16-profile.png` · `V4Me`

- Avatar, name, area, member since.
- 3 stat tiles.
- **Activity:** saved places, your vibes, points history.
- **Settings:** language, contacts, location, phone.
- **Help:** support, terms.
- "Run a business?" link to HeyLane Business, Log out, version line.

## States every screen needs

- **Loading:** skeletons matching the layout, for anything over 1 s.
- **Empty:**
  - no passes: "Visit a place on HeyLane to start filling a wheel" plus Find places
  - no chats: "Message a place from its page or the map"
  - no circle vibes: "Turn on contacts to see what friends say", or show Community
- **Error:** say what happened and offer a retry. Never blame the user.
- **Offline:** a banner at the top. Cached content stays readable.
