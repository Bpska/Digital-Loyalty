# HeyLane — final vector system v2.0

Start with **01-SVG/HeyLane-Master.svg**. This is the final black-and-emerald wordmark approved in the concept image. Hey is black #000000; Lane and the ribbon symbol are emerald #007F5F. The primary mark is the wordmark. Stacked, horizontal and Business layouts are supporting lockups.

## What is included

- 01-SVG: primary wordmark, horizontal, stacked, Business, full and small symbols, app icon, black and white reverse versions.
- 02-PNG: high-resolution transparent counterparts, a white-background master, and app icons from 16 to 1024 px.
- 03-PDF: vector versions of the primary, horizontal, stacked and Business artwork.
- 04-Guidelines: five-page construction guide, symbol construction grid and a 1:1 small-size proof sheet.
- 05-Source: all outlined paths, exact coordinates, colour definitions, layout rules and a file manifest.
- 06-Reference: the approved concept used for this reconstruction.

## Construction and optical treatment

This is a measured vector reconstruction, not a Fibonacci construction. The wordmark contours were fitted from the approved concept to cubic Bezier paths and normalised to a nominal 200-unit cap height. Raster texture has been removed in favour of solid colour. Each letter is a named, editable path. The bridge in H, the curved y and L, the location-pin counter in a and the approved pair spacing are retained. The two e contours are fitted separately; the artwork is not a newly substituted typeface.

The existing precisely drawn ribbon symbol is retained. The pin is a real transparent knockout. The small symbol omits the pin. Variable stem widths, rounded overshoots and asymmetry are intentional. The stacked symbol shifts 20 units right of geometric centring. The Business descriptor is centred beneath the wordmark with a 33.98-unit gap below the descending y; its paths are outlined too.

## Usage

Production SVG files contain no live text, embedded raster, external fonts, filters or linked assets. Edit them in an SVG-capable vector editor. Keep the aspect ratio and the included clear-space padding. Path IDs support later animation; this package is static artwork.

Use HeyLane-Reverse.svg for a white wordmark on dark backgrounds. It is white on transparency and can look blank on a white canvas. Horizontal and Business reverse files are also supplied. The PNG files have the same transparent padding as the SVGs. HeyLane-Master-White.png is the opaque white-background preview.

Recommended minimum visible widths: wordmark 240 px, horizontal 400 px, stacked 320 px, Business 480 px. Full symbol: 80 px and above. Responsive symbol: 16–79 px. Measurements exclude the transparent clear-space margins. These are practical recommendations, not audience-test results; inspect at the final output size.

The masters and PDFs use sRGB colour targets. Emerald RGB is 0/127/95. An unprofiled mathematical CMYK starting point is 100/0/25/50, not an approved press match. Process black starts at 0/0/0/100. A print supplier should colour-manage and proof the final substrate. No unverified Pantone match is assigned.

The construction-grid SVG is an annotated reference and contains guide text; all artwork in 01-SVG is outlined. Exact measured bounds and transforms are in 05-Source/geometry.json. Small decimal differences reflect measured contours, not a universal grid or golden-ratio claim.
