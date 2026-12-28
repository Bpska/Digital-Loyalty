# HeyLane animation system
Version 1.0 | 15 October 2026 | SVG + GSAP 3.13.0

This package turns the approved HeyLane vector artwork into a reusable web opening animation. The standard sequence lasts 1.2 seconds and ends on the approved black-and-emerald logo. Four compositions are provided: horizontal, wordmark, Business and symbol. A white reverse treatment is available for dark backgrounds.

## Open the preview first
Extract the ZIP, then open preview/HeyLane-Animation-Preview.html in a browser. No server, internet connection, Canva account or npm installation is required. Replay starts a new run. Pause/Play controls playback. The slider shows any frame without triggering application navigation. Background, artwork, phone layout and speed controls let you review the same animation in different contexts.

## Choose your integration path
| Your project | Files to use |
| --- | --- |
| Plain HTML or an existing website | dist/heylane-motion.global.js and examples/plain-html.html |
| React / Next.js / Vite | src/ and src/react/, plus gsap@3.13.0 |
| Bundler using compiled modules | dist/heylane-motion.js or dist/heylane-react.js |
| Designer reviewing motion | preview/HeyLane-Animation-Preview.html |
| Flutter / native React Native | Use this as the visual specification; a native implementation is still needed. |

The package does not change your domain, host an application, connect a backend or deploy a website. It supplies the artwork, animation, reusable browser components and integration examples.

## Artwork retained
Hey is #000000. Lane and the symbol are #007F5F. The H bridge, y descender, a pin counter and ribbon knockout come from the approved v2.0 master. These remain actual filled paths and transparent negative spaces. No logo font is needed at runtime.

---
# How the animation was constructed

The approved paths were copied into src/artwork.ts. Their coordinates were preserved. src/svg.ts creates SVG groups for the ribbon, each of the seven letters and the Business descriptor. Unique clip-path IDs prevent one instance from affecting another on the same page.

The ribbon is revealed through an expanding rounded clip rectangle. This reveals the existing filled silhouette; it does not redraw it as an outline. Each letter is revealed from bottom to top while moving upward by only 10 SVG units and fading into view. The movement is roughly one twentieth of the 200-unit capital height.

## Timeline at the default 1.2 seconds
| Element | Start | Finish | Treatment |
| --- | --- | --- | --- |
| Ribbon | 0.040 s | 0.590 s | Rounded reveal, power2.inOut; opacity settles by 0.220 s. |
| H | 0.220 s | 0.650 s | 0.430 s reveal and rise, power3.out. |
| e | 0.265 s | 0.695 s | Same treatment, staggered 45 ms. |
| y | 0.310 s | 0.740 s | Same treatment. |
| L | 0.355 s | 0.785 s | Emerald lettering begins. |
| a | 0.400 s | 0.830 s | Pin counter appears with its original letter. |
| n | 0.445 s | 0.875 s | Same treatment. |
| e | 0.490 s | 0.920 s | Final letter arrives. |
| Business descriptor | 0.720 s | 0.940 s | Opacity reveal, power1.out. |
| Final settle | 0.940 s | 1.200 s | Holds the completed artwork; then signals completion. |

The wordmark-only variant starts its lettering at 0.080 s, with the same 45 ms stagger. The symbol-only version reveals by 0.590 s and holds until the end. Changing duration scales the entire timeline proportionally; playback speed is a separate review control.

At completion, temporary clip attributes, letter translations and opacity styles are removed. Replay restores the clips. The source path coordinates and final layout remain unchanged. The sequence does not include sound, a permanent loop, or a forced transition into a specific application page.

---
# Plain JavaScript integration

The global bundle includes GSAP and the artwork. Copy it into your application's static assets. Add a host element, keep a static SVG image inside it as a no-JavaScript fallback, and initialize the controller after those elements exist.

```html
<div id="brand" style="width:min(90vw,600px)">
  <img src="/brand/HeyLane-Horizontal.svg"
       alt="HeyLane" style="width:100%">
</div>
<script src="/brand/heylane-motion.global.js"></script>
<script>
  const logo = HeyLaneMotion.createHeyLaneAnimation(
    document.querySelector('#brand'),
    {
      variant: 'horizontal',
      theme: 'brand',
      duration: 1.2,
      onComplete: () => console.log('Motion complete')
    }
  );
  // Connect these methods to your own UI if needed:
  // logo.replay(); logo.pause(); logo.seek(0.5);
  // On route teardown: logo.destroy();
</script>
```

For a strict Content Security Policy, put initialization code in an external JavaScript file and apply your site's script policy. The production bundle does not fetch remote fonts, images or scripts. The standalone review HTML intentionally embeds its scripts and styles for offline portability.

## ES module alternative
```js
import { createHeyLaneAnimation }
  from './heylane-motion.js';

const logo = createHeyLaneAnimation(host, {
  variant: 'wordmark'
});
```

Serve ES modules over your development server or HTTPS. Opening an ES-module example directly through file:// may be blocked by browser module security. The standalone preview and classic-script example avoid this restriction.

---
# Controller API

createHeyLaneAnimation(host, options) creates one animation instance inside an existing HTML element. Keep its returned controller and destroy it when that host is removed or repurposed. Do not create a second controller on the same host without destroying the first.

| Option | Default and meaning |
| --- | --- |
| variant | horizontal; also wordmark, business or symbol. |
| theme | brand; reverse makes all artwork white. Set the host background yourself. |
| duration | 1.2 seconds; finite numbers are clamped to 0.6-3 seconds. |
| autoplay | true. False prepares the first frame without playing. |
| reducedMotion | system; also always or never. Keep system in production. |
| idPrefix | Optional prefix for generated SVG IDs. Must be unique per instance. |
| onComplete | Called once per completed run, including finish() and reduced-motion completion. |
| onUpdate | Receives progress from 0 to 1. Use for a scrubber, not heavy application work. |

| Controller member | Behaviour |
| --- | --- |
| play() | Resumes; starts over if already at the end. |
| replay() | Starts a new run from the beginning. |
| pause() | Holds the current frame. |
| seek(progress) | Pauses at a clamped 0-1 frame. Does not call onComplete. |
| finish() | Displays the approved final frame and calls onComplete once. |
| setPlaybackRate(rate) | Changes speed; finite values are clamped to 0.25-3. |
| destroy() | Kills the timeline, removes the motion listener and restores the original fallback nodes. |
| svg / duration / reducedMotion | Read the owned SVG, configured duration and current effective motion preference. |

If reduced motion is requested, the completed logo is shown immediately, even with autoplay:false. The initial completion notification is queued so the caller can store the controller first. A preference change to reduced motion also completes an active animation. Switching back does not automatically restart it.

---
# React and Next.js integration

Copy this kit's src/ contents into your application's src/heylane-motion/ folder. Keep artwork.ts, svg.ts, index.ts and react/ together so the relative imports remain correct. In your existing application install gsap@3.13.0. Do not replace your application's package.json with this kit's development package.

```bash
npm install gsap@3.13.0
```

The example below belongs in your application's src/ folder. In Next.js, the interactive parent must also be a client component.

```tsx
'use client';
import { useRef } from 'react';
import { HeyLaneLogo, type HeyLaneLogoHandle }
  from './heylane-motion/react';

export default function BrandIntro() {
  const logo = useRef<HeyLaneLogoHandle>(null);
  return <div style={{ maxWidth: 600 }}>
    <HeyLaneLogo ref={logo} variant="horizontal"
      duration={1.2} theme="brand" />
    <button onClick={() => logo.current?.replay()}>
      Replay
    </button>
  </div>;
}
```

HeyLaneLogo accepts the controller options except idPrefix, plus className and style. React useId supplies instance IDs. Its ref exposes play, replay, pause, seek, finish and setPlaybackRate. Changing variant, theme, duration, autoplay or reducedMotion rebuilds the instance; changing callback functions does not restart it.

The component renders a static SVG on the server. On client mount it starts the animation; on unmount it removes its timeline and listener. React Strict Mode's development mount/cleanup cycle is supported. For server-rendered pages, the static logo can be visible before hydration; avoid mounting a splash on every route if that flash is undesirable. React 18.3.1 was exercised in this package. Next.js-specific deployment and React 19 have not been run here.

---
# Connect it to application startup

Animation completion and application readiness are separate states. Authentication, configuration and initial data loading must remain your application's responsibility. Do not navigate to a protected home screen merely because the animation ended.

HeyLaneSplash is a reusable screen wrapper. It displays the logo while ready is false, surfaces an error and retry action if supplied, and shows children when startup is ready. The wrapper dismisses once and does not reappear because a later request sets ready to false.

```tsx
import { HeyLaneSplash }
  from './heylane-motion/react';

<HeyLaneSplash
  ready={startupReady}
  error={startupError}
  onRetry={retryStartup}
>
  <ApplicationRoutes />
</HeyLaneSplash>
```

Use examples/StartupExample.tsx for a complete asynchronous pattern. Pass a stable initialize(signal) function that performs your real bootstrap work and honours AbortSignal. The example cancels stale results when unmounted or retried, catches initialization errors and exposes a retry action. It contains no pretend login or placeholder navigation.

## Timing and failure behaviour
- By default, ready=true opens the application immediately, even if the animation is unfinished.
- Set waitForAnimation={true} only if you intentionally want the complete short intro. With normal motion, opening then waits for both readiness and animation completion.
- If motion finishes while initialization is still pending, the logo holds still. It does not restart or loop.
- After eight seconds, the wrapper changes its status message to acknowledge a slow connection. It does not bypass authentication or pretend the app is ready.
- Your initializer must enforce its own request timeouts and report failures. Pass error and onRetry to provide recovery.
- Use the intro on a fresh application load. Avoid replaying it on every navigation, tab switch or return from the background.

The wrapper contains no persistent storage or analytics. Session-based display policies can be added by your application if needed.

---
# Customisation, testing and handoff

## Make changes in the right files
| File | What to edit |
| --- | --- |
| src/index.ts | Timing, easing, reveal distances, API behaviour and cleanup. |
| src/svg.ts | Composition groups, variants, SVG viewBoxes and colour selection. |
| src/artwork.ts | Approved path data. Preserve this unless a new logo is approved. |
| src/react/HeyLaneLogo.tsx | React lifecycle, props, ref controls and server fallback. |
| src/react/HeyLaneSplash.tsx | Startup layout, status messages and readiness handling. |
| tools/preview-template.html | Review UI, controls and layout; not the production logo geometry. |

Rebuild with npm ci, npm run typecheck, then npm run build. The build regenerates JavaScript bundles, source maps, layered SVGs and the offline preview. The compiled bundles include GSAP. Applications using the readable source resolve GSAP from their own installed dependency. Do not load both the global bundle and another controller onto the same host.

## Accessibility and performance
SVG titles identify the logo to assistive technology. Preview controls have labels and keyboard focus styles. Production honours prefers-reduced-motion and keeps startup status messages separate from frame-by-frame progress. There is no sound, remote asset fetch or continuous animation loop. Size the host proportionally; the SVG scales to its width. Use the wordmark variant where a combined icon and wordmark would become too small.

---
# Validation and platform scope
See validation.json for the completed browser checks. The package was tested in Chromium 134 with React 18.3.1, including autoplay, replay, pause, seeking, reverse colours, reduced motion, multiple instances, SSR, Strict Mode, unmount cleanup, startup error display and readiness dismissal. SVG path data was compared against the approved masters. Internal desktop and phone renders were visually reviewed. Safari, Firefox, native mobile runtimes and your actual backend have not been exercised here.

This handoff targets web applications, PWAs and browser-based views. GSAP/SVG JavaScript is not a Flutter widget, native React Native component, Android AnimatedVectorDrawable or iOS launch storyboard. A WebView can host web code, but adding one solely for a logo is not the recommended next step. If you choose a native stack, reuse the artwork and timing specification in a native animation implementation.

GSAP 3.13.0 is included with its copyright notices. See THIRD-PARTY-NOTICES.md and the official license. The package does not claim exclusive rights to the underlying animation library.

References: https://gsap.com/docs/v3/GSAP/Timeline/ | https://gsap.com/standard-license | https://developer.android.com/develop/ui/views/launch/splash-screen | https://developer.apple.com/documentation/xcode/specifying-your-apps-launch-screen
