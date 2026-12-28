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



01-SVG — editable logos that stay sharp at any size
Use these for your website, app interface, banners, signage, or when giving the logo to a designer. The lettering is already converted into shapes, so no font installation is needed.
| File | What it contains / when to use it |
|---|---|
| `HeyLane-Master.svg` | Your main black-and-green **HeyLane text logo**. Start with this for most uses. |
| `HeyLane-Wordmark.svg` | The same text artwork, explicitly named “Wordmark” for designers. |
| `HeyLane-Horizontal.svg` | Symbol on the left, HeyLane text on the right. Useful for website headers and letterheads. |
| `HeyLane-Stacked.svg` | Symbol above the text. Useful for square or taller spaces. |
| `HeyLane-Business.svg` | Symbol, HeyLane text and **Business** underneath. For the business management product. |
| `HeyLane-Symbol.svg` | Only the green ribbon symbol, including its location pin. |
| `HeyLane-Symbol-Small.svg` | Simplified symbol with the tiny pin removed. For small placements where details could disappear. |
| `HeyLane-App-Icon.svg` | White symbol inside a rounded green square. For app icons and profile images. |
| `HeyLane-Monochrome.svg` | Entire text logo in black. For single-colour printing, stamps or invoices. |
| `HeyLane-Reverse.svg` | Entire text logo in white. Place it on a dark background. |
| `HeyLane-Horizontal-Monochrome.svg` | Horizontal symbol-and-text layout, entirely black. |
| `HeyLane-Horizontal-Reverse.svg` | Horizontal layout, entirely white for dark backgrounds. |
| `HeyLane-Business-Monochrome.svg` | Business layout, entirely black. |
| `HeyLane-Business-Reverse.svg` | Business layout, entirely white. |
| `HeyLane-Symbol-Monochrome.svg` | Symbol only, entirely black. |
| `HeyLane-Symbol-Reverse.svg` | Symbol only, entirely white. |

White Reverse files may look blank when opened on a white background.
02-PNG — ready-to-upload image versions
Every PNG with a matching name has the same design and purpose as its SVG above. Use PNGs in WhatsApp, social media posts, presentations, documents and services that do not accept SVG.
Most have transparent backgrounds, allowing you to place them over another background. Unlike SVG, PNG can become blurry if enlarged beyond its resolution.
These are the additional PNG files:
| File | Purpose |
|---|---|
| `HeyLane-Master-White.png` | Main logo with a solid white background. Convenient for quick sharing and previews. |
| `HeyLane-App-Icon.png` | Large **1024 × 1024 px** app icon. |
| `HeyLane-App-Icon-16.png` | Tiny 16 px icon, useful for a browser favicon. |
| `HeyLane-App-Icon-24.png` | 24 px version for small interface placements. |
| `HeyLane-App-Icon-32.png` | 32 px version for browser and interface icons. |
| `HeyLane-App-Icon-48.png` | 48 px version for compact interface placements. |
| `HeyLane-App-Icon-64.png` | 64 px version for larger interface icons. |
| `HeyLane-App-Icon-128.png` | 128 px version for thumbnails and icon previews. |
| `HeyLane-App-Icon-256.png` | 256 px version for larger icon placements. |
| `HeyLane-App-Icon-512.png` | 512 px version for large icon placements or a platform requesting that size. |

Choose the size requested by the website or developer.
03-PDF — vector artwork for printing and sharing
These PDFs preserve sharp vector shapes when enlarged.
| File | Purpose |
|---|---|
| `HeyLane-Master.pdf` | Main text logo for a printer or designer. |
| `HeyLane-Horizontal.pdf` | Symbol beside the text, suitable for horizontal layouts. |
| `HeyLane-Stacked.pdf` | Symbol above the text, suitable for vertical layouts. |
| `HeyLane-Business.pdf` | Complete Business logo for business stationery and promotional material. |


These contain the logo artwork. A printer or designer can place them into a business card, brochure or other finished layout.
04-Guidelines — instructions for using the identity consistently
| File | Purpose |
|---|---|
| `HeyLane-Construction-Guide.pdf` | Explains proportions, colours, spacing, optical adjustments, minimum sizes and approved layouts. Give this to designers and developers. |
| `HeyLane-Construction-Grid.svg` | Shows the symbol’s construction grid and measurements. It is a technical reference, rather than artwork to place in advertisements. |
| `HeyLane-Proof-Sheet.png` | Shows the logo and symbol at different sizes so you can see when small details become difficult to read. |.


05-Source — technical records of the artwork
You generally won’t need to open these during everyday use.
| File | Purpose |
|---|---|
| `geometry.json` | Stores exact dimensions, colours, spacing, layout positions and minimum-size recommendations. |
| `letterforms-and-symbol.json` | Stores the vector path coordinates for each letter and the symbol. Useful for precise reconstruction or future animation work. |
| `manifest.json` | Lists the package’s files, sizes and digital fingerprints, helping verify that files are complete and unchanged. |
| `validation.json` | Records the checks performed, including the comparison with the approved image and checks that production artwork contains vector paths. |


06-Reference — the approved visual reference
HeyLane-Approved-Concept.png is the image you approved. Keep it as a visual record for comparing future changes.
README.md — the package’s instruction sheet
This is a text document explaining the folders, recommended files, colour details and basic usage.
