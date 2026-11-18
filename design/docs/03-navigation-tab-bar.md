# 03 · Navigation and the floating glass tab bar

References:
- `03-components-png/tab-bar-*.png`
- `03-components-png/tab-bar-spec-glass-variants.png`
- `09-source-reference/V4Nav.dc.html`

## App structure

```
Opening → (new user) Welcome → Onboarding → Phone → Code → Location → Profile setup → Home
        → (returning) Home

Tabs:  Home  ·  Lane Maps  ·  Chat  ·  Passes
Pushed from Home:      Profile (avatar), Lane Vibes, Rides (coming soon), Search
Pushed from Lane Maps: Place page, Search
Pushed from Chat:      Chat thread (full screen)
Pushed from Passes:    Pass at the counter (full screen)
```

- Profile is not a tab. It opens from the avatar on Home and on the map search bar.
- Search is not a tab. It is the search field on Home and on Lane Maps, which opens the same search screen.

## The bar

| Property | Value |
|---|---|
| Shape | Full pill, height 64, inner padding 6 |
| Position | Floats 16 from left and right and 20 above the bottom safe edge (the home indicator) |
| Fill | white 62%, blur 24, saturate 180% |
| Edges | inner top highlight `rgba(255,255,255,.9)`, inner edge `rgba(255,255,255,.55)`, outer hairline `rgba(11,51,40,.08)` |
| Shadow | `0 14 34 rgba(11,51,40,.20)` |
| Items | 4 equal columns. Icon 24 above label 11 pt, gap 2 |
| Active | Emerald `#007F5F` icon (with the gold fill part) and label weight 600, inside a lens pill `rgba(0,127,95,.13)` that fills the column |
| Inactive | Icon outline only, colour `#3E4A45`, label 500 |
| Badge | Red `#C8352E`, 16 tall, 10 pt bold white, top-right of the icon. Unread chat only |
| Night | fill `rgba(18,51,42,.58)`, inactive `#C9DCD3`, active gold `#F5B321` with lens `rgba(245,179,33,.16)` |
| Fallback | paper 96%, no blur, same geometry |

## Behaviour

- Always visible on tab roots and on pushed screens (place page, Vibes, Profile, Rides).
- Hidden only by full-screen flows: onboarding and sign-in, the chat thread (its composer takes the bottom), and the pass at the counter.
- Content scrolls **under** the bar and is visible through the blur. Give every scroll view 128 pt bottom padding.
- Tapping the active tab scrolls to top, then pops to the root.
- **Switching tabs:**
  - the lens slides between tabs (240 ms, standard ease)
  - the icon fill crossfades
  - a light haptic plays on selection
- On Lane Maps the bar sits over the map. Nothing important may live in the bottom 104 pt of the map except the card carousel, which sits above the bar.

## Floating action dock (place page)

On the place page, a second glass pill sits **12 pt above the tab bar**. It holds the main action (emerald "Message <place>") and a round night-green Directions button. It uses the same glass recipe and the same 64 height.

## Platform notes

- **iOS 26+:** prefer the system `TabView` with Liquid Glass, and style the tint to match.
- **Below iOS 26 and on Android:** build the custom bar described above.
- **Android:** respect gesture insets (`WindowInsets.navigationBars`).
- **Both:** with Reduce Transparency on, use the fallback.
