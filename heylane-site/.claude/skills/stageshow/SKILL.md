---
name: stageshow
description: Build faux product UI that looks like a real product, as a still illustration or an animated demo with a cursor. Browser and app windows, dashboards, phones, notifications, terminals, bento grids and cursor walkthroughs, framed, masked and cropped the way a marketing page, feature card or docs hero needs them. Use whenever someone wants a fake or mocked UI, a product demo or walkthrough animation, a hero or feature-card illustration of an app, a product shot in the style of a polished marketing site, or an animated cursor doing things in an interface, even if they never say "faux UI". React and plain CSS.
metadata:
  version: 1.1.1
---

# Stageshow

> HeyLane note: only this SKILL.md was supplied, not the kit, examples or references folders. If the owner drops in the full stageshow package, use its `kit/` and `examples/`. Until then, build the parts in `components/demos/` following these rules and HeyLane's tokens (`docs/03-DESIGN.md`).

Miniature product UI: a believable interface, framed in its space, as one still or a short animation in which one thing happens. The viewer recognizes the screen and sees the thing happen.

## The one idea

**It reads as a real product, simplified to what the viewer needs, framed with intent, and every motion has a cause.**

Five ways it fails:

- **Too much.** Real text in every row, numbers everywhere, everything packed. The more detail, the more it looks generated.
- **Wireframe.** Two gray blobs and a button. Built too small, or stripped of what made it recognizable.
- **Boxed.** A whole window shrunk into a card with even margins: a screenshot pasted in, not a product shot.
- **Flat.** Every object the same weight in the same bordered card. The eye has nowhere to land.
- **Bland.** A gray window with a cursor, whatever the brief said. The brief's look and energy are the point; take what it asks for and build it to the rules.

The fix: a full, structured screen in quiet grays, real words only on what the story is about, placeholder lines for the rest, room to breathe, a crop that puts the eye where the story is. Simplify the words, not the context. An empty corner, a void under a list, rows spread to fill a pane, a window floating on a plate: unfinished, not calm.

These are authored illustrations, not browser automation: the script draws the cursor pressing and changes the scene.

## How hard to press

Build it the way a product designer builds a launch page they will be judged on. Look at the frame the way the most exacting designer you know would, the one who screenshots the one wrong thing and sends it back with "what is this?": a dot off its avatar, a unit on its own line, a grabber under the island, copy touching a card. If you can picture that screenshot, you have found the next fix.

## Workflow

Most of the quality is decided before any code. Write the plan first: where it sits, the focal object, the action, the payoff, what can be left out.

1. **Medium and place.** Still or animation (loop, once in view, or hover). The page, its ground, its width. Design at the size it will be seen: about 720 × 340 for a hero beside copy, 900 to 1100 wide for a full-width hero, 400 × 300 for a card, shown at 1:1; never under about 320 wide for a demo. Every demo that can sit in a phone column ships a `compact` design at the column's width (358), a redesign not a squeeze.
2. **Look.** Map the product's tokens to the parts. Fidelity: `minimal` is all bars, `standard` is words where they carry meaning and bars elsewhere, `realistic` is real content everywhere. Default standard; go realistic at hero scale or when the subject is a list or page.
3. **The story.** Its shape: how it feels to use, a flow, or what the system does. Three to five beats and a payoff, 10 to 16 seconds. No cursor move you can't explain. Data never rewinds in view without a cause. Between a richer story and a calmer frame, choose the frame.
4. **Frame it.** Crop to the panel the story happens in. One gutter, a full one or well past; only filler bleeds; what opens stays in; windows keep their shape; the page is the ground, so no plate under a hero on a white or dark page and no window whole with air on four sides; no dead corners.
5. **The screen.** Count the real strings, usually 3 to 7: a budget for words, not elements. Fit every control's text before it moves. Mark what the cursor touches with `data-target`; measure positions, never hard-code.
6. **Choreograph.** Keep what appears mounted and toggle it so exits animate. Animate the relationship, not just the object: a new row carries the rows below it, a surface that resizes never stretches its text. Beats overlap, groups stagger, the payoff holds, the loop ends where it began or resets with a visible cause.
7. **Rehearse.** Set `poster` first: most people see only that frame (a thumbnail, reduced motion, a screenshot), so it is the beat that tells the story on its own, never one caught mid-change, with the result left on screen. Film the loop at the shown width and at 390, and step through every press, menu, morph and the loop seam. Read every frame, fix the largest visible fault first (framing, then hierarchy, then motion, then polish), re-film.

Faults that come back every round; check them before handing over:

- **Content that swaps** instead of moving.
- **Gray bars where the eye lands**; filler belongs at the edges.
- **A plate behind the window, or a window floating** with air on four sides; the window or phone fills at least two thirds of the stage and runs off an edge.
- **Empty bands, cut controls and shadows.**
- **Stock AI and made-up logos**: sparkles, purple, a letter in a coloured square.
- **Busy rows and uneven insets.**
- **Long holds and a reset with no cause.**
- **A selection that isn't under the I-beam.**
- **A status bar or home indicator drawn badly**; use one consistent phone component.
- **A centred amount centred with its sign.**

## Parts to have (build once in `components/demos/` if the kit is absent)

- Stage: design size and scale-to-fit, compact variant, playback (play in view, pause out of view), poster frame, reduced motion.
- Frames: Window (with real chrome), Phone (status bar, island, home indicator), Notification, Thread with Bubble, Receipt.
- Motion helpers: Collapse, Roll and Count (number changes roll), Swap, Fly (an element travelling between containers), Stream (text streaming in), Popover, Scroll.
- Small parts: Bar (placeholder line), Text, Row, Card, Avatar, Icon, Menu, Field, Button (label changes animate on the same button), Segmented, Toggle, Tabs, Badge, Chip, Kbd, Chart, Toast, Cursor (arrow, pointer, I-beam, press state).
