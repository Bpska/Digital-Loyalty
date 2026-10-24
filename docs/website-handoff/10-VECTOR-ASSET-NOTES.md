# Vector asset construction and maintenance

## What was built

22 responsive illustration files represent 11 scenes: connected street, grocery, retail, restaurant, hotel, pharmacy, clinic, platform, inbox, customer app and onboarding. Each scene has desktop and genuinely recomposed mobile variants. The set also includes 41 line icons, a symbol sprite, 13 conceptual product panels and a social-share source. Six existing approved brand masters are copied unchanged.

The architecture is new geometric vector work inspired by the approved Concept 04. It is deliberately less painterly and less detailed than the generated raster references. It does not claim pixel-for-pixel reconstruction of every tree, person, texture or perspective artifact. These files are true vectors with paths, polygons and geometric shapes; no embedded PNG/JPEG, linked image, filter trick or SVG wrapper disguises a raster illustration.

## Geometry and layers

- Isometric projection: screen x = 0.8660254 × (world x − world y); screen y = 0.5 × (world x + world y) − height.
- Buildings have separate front/side/roof planes. Awning stripes are projected vector polygons.
- Storefronts are differentiated with signage, industry symbol, roof/storey height, window layout and restrained details.
- Desktop street includes six industry types; mobile street contains a selected three-building composition for clarity.
- File IDs are prefixed per illustration. Source groups such as storefront-grocery remain editable within each asset.
- Signage and UI labels inside decorative SVG previews are outlined paths, so no installed font is required to display them. They are not the website's essential explanatory copy.
- Canvas is transparent. The containing page supplies the shared #FAF8F2 background.
- Scene bounds are normalised with 5% padding inside each declared canvas. Validation checks drawing bounds rather than assuming viewBox means no clipping.

## Responsive rules

Use the desktop/mobile pair from `asset-map.json`. Do not merely set the desktop SVG width to 320 px and call it the mobile asset. The supplied mobile scene has fewer secondary details and a different composition. The website uses one shared route and reflows HTML independently from the illustration.

Recommended display widths: street desktop 500–720 px; individual industry hero 420–620 px; mobile illustration 280–500 px. These are design targets. If a scene loses legibility below its intended size, omit the decorative art or use an icon; the surrounding text must carry the meaning.

## Icons

24 × 24 viewBox, 1.7-unit round-line stroke, currentColor. Prefer 24/32/40 px uses. Use the sprite for repeated icons or individual SVGs when convenient. Maintain one icon style; avoid mixing emoji, unrelated icon libraries and generated bitmap icons. Decorative icons are aria-hidden; interactive icon-only controls need a clear label on the control.

## Product previews

The 13 SVG panels are reusable concept artwork with synthetic data. They are useful as restrained decorative fragments, not evidence that a UI is an actual product screenshot. Prefer `components/ProductPreview.tsx` when readable HTML labels or mobile reflow matter. Keep feature explanations as real text. For a final product screenshot, use the actual app after feature review, remove private data and provide responsive crops.

## SVG editing

Use an SVG-capable editor such as Inkscape, Illustrator or Figma with SVG import. Preserve viewBox/aspect ratio, grouped planes, prefixed IDs and flat palette. Do not flatten to PNG for routine editing. Avoid auto-tracing the old full-page images: it produces heavy geometry and embeds their incorrect text into art.

Do not independently edit generated files and later rerun the generator over them without preserving changes. For repeatable changes, edit `source/generate_assets.py`, regenerate, compare and increment the version.

## Rebuild

Python 3.10+, fontTools and the Inkscape CLI are build-time requirements. The bundled DejaVu fonts reproduce outlined signage; retain their licence. The website itself requires none of these tools.

```bash
python3 -m pip install -r source/requirements.txt
python3 source/generate_assets.py
python3 source/generate_content.py
python3 source/generate_components.py
python3 source/build_review.py
python3 source/validate_package.py
```

Use `source/package_handoff.py` only after validation and updated release notes. Tests verify the handoff files, not the final website. `source/check_launch_config.py` deliberately fails until the missing production inputs are supplied.
