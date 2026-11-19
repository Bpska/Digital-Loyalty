# 07 · The pass card and points

References:
- `03-components-png/pass-card-active.png`
- `03-components-png/pass-card-progress.png`
- `09-source-reference/V4PassCard.dc.html`

## The idea

Points build up **separately at each place**. There is no global wallet yet.

The signature visual is the **Konark wheel**, Odisha's sun wheel, with 24 spokes. Each spoke lights up gold as points build. A full wheel means the customer can start that place's pass. This turns "640 / 1,000 points" into something you can see at a glance and feel proud of.

## Card spec (343 × 216, credit-card ratio)

| Part | Spec |
|---|---|
| Shape | Radius 24, clipped |
| Background (active) | radial gradient `#145A45` → `#0B3328` → `#082920` (light from the top right) |
| Background (progress) | radial `#12392F` → `#0D2A23` → `#0A231D` |
| Edge | Active: 1.5 pt gold foil `#E8B547` plus a top highlight. Progress: 1 pt white 14% |
| Wheel | Centre (268, 118). Rims r70 / r62. 24 spokes from r24 to r58, 3 pt round caps. Lit spokes gold `#F5B321`, unlit white 14%. Hub r20 with a gold edge, centre dot r5 |
| Lit spokes | `round(points / needed × 24)`, starting at 12 o'clock and going clockwise. Active = all 24 |
| Header | Place photo 36 circle (gold ring when active), place name 15/600, kind in caps 11.5 (e.g. "CAFÉ PASS"), HeyLane symbol in white at the top right |
| Main | Active: "MEMBER" (gold, caps, +16% tracking), member name in Bricolage 22/700, "Pass active". Progress: "BUILDING UP", points in Bricolage 40/700, "of 1,000 points" |
| Footer | "BENEFIT" plus the benefit. Right side: validity (active) or "N to go" (progress) |
| Sheen (active only) | A 70 pt diagonal light band sweeps across every 3.6 s. Turn it off with Reduce Motion |
| Shadow | `0 20 40 rgba(11,51,40,.35)` (active), lighter when in progress |

## Where it appears

- **Place page:** "Your pass here" (progress state) plus an explanation line.
- **Passes tab:** a wallet stack with the active card in front. Cards behind are scaled to 0.97 and 0.94 and offset 56–64 pt, so their headers show. Tapping a card brings it forward; tapping the active card opens the counter screen.
- **Pass at the counter:** the active card at 1.04 scale on a night-deep background.
  - A large wheel turns slowly behind it (24 s per turn).
  - A "Live · hh:mm:ss" chip ticks every second.
  - These show staff it is not a screenshot (proposed).

## Mini wheel (lists, chat)

- **Size:** 56 (lists) or 30 (chat header), on a night disc.
- **Spokes:** from r10 to r22 (or scaled down), using the same lit/unlit rule.
- **Rings:** the chat-list avatar ring uses the same progress as an emerald conic arc, and turns full gold when the pass is active.

## Copy and data rules

- Show only what the business set: points needed, benefit, validity and minimum bill. Mark example programmes "Sample programme".
- **Never** show a rupee-to-points rate. Say "Points added · 5th visit".
- "Use 1,000 points to start the pass": the customer starts it; nothing unlocks automatically.
- Rewards never depend on reviews.
