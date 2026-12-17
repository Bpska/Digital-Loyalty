# Category listing image loading

## Cause and changes

Restaurant, Hotel/Stays, Salon and the other generic category directories loaded
logos with raw `Image.network`. The separate Café directory did the same for
cover photos, and the shared category header did it for banners. Those paths
bypassed the shared image widget, decoded original-resolution files, and relied
on Flutter's decoded memory cache rather than a persistent download cache.

All these paths now use `HeyLaneNetworkImage`, including the existing shared
avatar. The shared loader uses the already-installed `cached_network_image`
provider and its default file cache. It retains origin resolution, embedded
images and failure fallbacks. The active API origin takes precedence over an
older image origin, and an old failed request cannot advance a newer source.

Decode dimensions come from actual layout constraints and the existing
`AppImageCacheConfig` device-pixel-ratio cap. Aspect ratio is preserved. Supported
CDNs (Unsplash, Googleusercontent and Cloudinary) receive thumbnail dimensions.
Unknown hosts, local uploads and signed URLs remain intact: the local storage
service has no image transformation endpoint, so adding arbitrary `w`/`h`
parameters would not reduce transferred bytes. Local originals are still
downloaded once when needed, then reused from the cache while fresh.

Both directory implementations retain lazy slivers and use a 160-logical-pixel
prefetch area, allowing visible images to start immediately and nearby cards to
start before they enter the viewport. Stable branch keys and URL-specific image
keys prevent an old image from carrying over to another card. Placeholders,
missing-image initials/icons, and error states use the same fixed card geometry.

## Verification and measurements

Tests run on the Windows Flutter test renderer on December 12, 2026. A controlled
file-service fixture withholds all image responses for at least 600 ms of test
clock time. The real cache manager writes image bytes to temporary files; only
its metadata repository and network service are test substitutes. Repeat visits
clear Flutter's decoded and live-image caches, then reopen the page using the
same file cache. This exercises file reuse within an app session, not a process
restart or a real mobile network.

| Listing with 80 cards | Initial downloads | Repeat downloads | Image layout shift during delay |
| --- | ---: | ---: | ---: |
| Restaurant | 6 | 0 | 0 |
| Hotel/Stays | 6 | 0 | 0 |
| Salon | 6 | 0 | 0 |
| Café | 4 | 0 | 0 |

Scrolling 1,400 logical pixels starts additional downloads without fetching the
entire list. Tests check that each built card's image provider uses that card's
URL, and cover missing and failed images. Carousel regression coverage uses
server-provided banners and verifies the current three-second rotation.

For a generated 1200×800 image displayed in a 54×54 slot, the renderer measured
3,840,000 decoded bytes with the original unsized provider, versus 48,600 with
the bounded provider (135×90 pixels), a 98.7% reduction. This is a decoded-memory
measurement, not a measured network transfer reduction.

No real-device frame-time/FPS, production download-size, or end-to-end latency
comparison was captured. Automated scrolling and reduced decode work support
the smooth-scrolling goal, but physical-device performance still needs profiling.

Run the focused checks from `mobile/customer_app`:

```powershell
flutter test --no-pub test/screens/category_images_test.dart test/screens/home_restaurant_test.dart test/screens/home_location_test.dart test/core/image_and_list_optimization_test.dart test/theme/appearance_and_avatar_test.dart test/cafe_banner_autoplay_test.dart test/forward_banner_slide_test.dart
```
