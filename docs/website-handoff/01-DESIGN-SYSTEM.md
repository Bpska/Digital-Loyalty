# HeyLane website design system

## Palette and surface rules

| Role | Value | Rule |
| --- | --- | --- |
| Page canvas | `#FAF8F2` | Every normal page, header and footer canvas |
| Card surface | `#F3F0E8` | Consistent quiet cards; do not alternate between pure white and ivory |
| Raised product/form panel | `#FDFBF6` | A slightly lighter warm surface, used consistently |
| Pale green feature panel | `#E7F1E9` | Messaging spotlight and selective emphasis |
| Emerald | `#007F5F` | Primary buttons, links, icon strokes and lanes |
| Emerald hover | `#005D46` | Button hover/active colour |
| Text | `#172820` | Main UI typography |
| Muted text | `#516058` | Supporting copy, never faint grey body text |
| Decorative border | `#D8D9CE` | Card separators; not a sole input affordance |
| Control border | `#708076` | Visible form boundaries |
| Error | `#A52E2E` | Error text plus an icon/message; never colour alone |
| Inverse text | `#FAF8F2` | Text on emerald bands |

The body, navigation and ordinary footer stay off-white on every route. Emerald CTA bands and pale-green feature panels are intentional accents. Pure-white page or card classes are not part of this system. Approved reverse logo artwork is an unchanged brand exception. Shadows must be subtle and warm; avoid dark floating-card stacks and gradients.

Use only the shared tokens in CSS or the project's equivalent token configuration. Remove default component-library white backgrounds. Check selects, inputs, accordions, mobile menus, loading states and empty states, not just the main body.

## Brand handling

Use the supplied outlined master, not font text. The approved source recommends a 240 px minimum visible wordmark width. Use the 240 px desktop master; on narrow navigation, use the supplied small symbol at 40 px with the accessible link label “HeyLane Business home”. The wordmark remains available in wider mobile compositions where it fits. Preserve SVG aspect ratios and built-in clear space. Do not recolour the black Hey or emerald Lane paths. The supplied Business lockup is for larger placements, not a squeezed navigation logo.

## Typography

Use Inter if the project has a licensed/self-hosted copy. Otherwise use the system stack in tokens; the handoff includes no Inter font download. Obtain an official licensed WOFF2 distribution before self-hosting it. The bundled DejaVu font sources reproduce outlined SVG signage only; they are not the recommended webfont.

| Style | Mobile | Desktop | Treatment |
| --- | --- | --- | --- |
| H1 | 38 px | up to 68 px | 800; line-height 1.06; tracking −0.045em |
| H2 | 30 px | up to 44 px | 700–750; line-height 1.14 |
| H3/card title | 20–24 px | 20–24 px | 650–700; avoid tiny bold titles |
| Body | 16 px minimum | 16–19 px | 400; line-height about 1.6 |
| Navigation/button | 16 px | 16 px | 500–650 |
| Eyebrow | 13 px | 13 px | 700; 0.1em tracking, short text |

Use real HTML headings and text. No fixed-height text boxes, text truncation for explanatory copy or forced desktop line breaks on phones. Maximum body line length about 55–70 characters is a design target, not a search-engine rule.

## Layout and responsive behaviour

- Maximum content width: 1240 px. Gutters: 20 px mobile, 32 px tablet, 48 px wide desktop.
- Section spacing: 48 / 64 / 88 px. Normal grid gap: 24 px.
- Below 768 px: hero copy → CTA → mobile artwork; one-column feature cards. Keep small decorative illustrations optional, never essential information.
- At 768 px: two-column sections can appear if content fits. Use desktop artwork at this breakpoint.
- At 1120 px: full navigation and three-column feature cards. Below this, use a labelled mobile menu.
- Adapt content if it collides at intermediate widths; breakpoints are implementation defaults, not device categories.
- No horizontal overflow at 320 px. Collapse or recompose wide UI previews rather than shrinking their text.
- Use the real mobile source in `picture`, not both desktop and mobile images hidden with CSS. Reserve each variant's aspect ratio.

## Asset density

Each page has at most one substantial architectural hero scene. Lower sections use live text, a small number of product fragments and line icons. Do not add every supplied asset to one page. The homepage has six feature explanations, a messaging spotlight, billing-to-loyalty story, six industry links, availability, three setup stages, FAQ and final CTA.

The three setup stages describe the proposed onboarding structure; they are not setup-time or ease-of-completion guarantees. The six-industry count must change if the product's supported list changes.

## Components and states

| Component | Required behaviour |
| --- | --- |
| Header | 76–88 px desktop, about 64 px mobile; home link, clear navigation, working CTA; no login link until destination is verified |
| Mobile menu | Native button; name and expanded state; Escape closes; focus returns; no focus behind modal drawer |
| Primary CTA | Get started; verified signup URL or documented guided-demo fallback |
| Secondary CTA | Book a demo; points to real enquiry page |
| Cards | 16 px radius, 24 px padding; consistent border/surface; optional full-card link with one clear accessible name |
| Form | Visible labels; 48 px controls; clear required/optional labels; preserve values after failure |
| FAQ | Real button/accordion state; keyboard access; answers exist as HTML |
| Availability | Verified live cities only; honest interest fallback when empty |
| Product preview | Synthetic data and non-interactive sample state; important benefit text outside the preview |
| Footer | Off-white; real destinations only; Privacy and Terms use approved content |

Include default, hover, focus, pressed, loading, success, error, empty and disabled states where relevant. Disable duplicate submissions only while sending; restore retry after failure. Success requires an actual successful server response.

## Accessibility and motion

Target WCAG 2.2 AA. Verify normal text at 4.5:1 or better and large text at 3:1 or better. Use visible input boundaries and focus styles. The supplied validation report calculates the actual token pairs. Our 44 px interaction target is a design standard; WCAG 2.2's minimum criterion has a 24 px threshold with exceptions, not a blanket 44 px requirement.

Provide a skip link, semantic landmarks, meaningful link text and accessible form errors. Empty alt is correct for decorative architectural artwork whose meaning is in nearby text. Give meaningful screenshots a concise explanation. Honour reduced motion. Do not block marketing content with an application-style logo splash. Optional route/hover motion should be brief and support comprehension.
