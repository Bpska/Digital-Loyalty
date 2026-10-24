# Route-to-asset map

Copy assets to `public/assets/`. Keep the filename and aspect ratio. The JSON form is `asset-map.json`. Product previews are available fragments, not an instruction to display all of them. Essential copy is HTML.

| Route | Desktop hero | Mobile hero | Relevant product panels |
| --- | --- | --- | --- |
| `/` | `connected-street-desktop.svg` | `connected-street-mobile.svg` | billing, customers, inbox, inventory, loyalty, reports |
| `/platform` | `platform-desktop.svg` | `platform-mobile.svg` | billing, customers, inbox, inventory, loyalty, reports |
| `/platform/customer-inbox` | `inbox-desktop.svg` | `inbox-mobile.svg` | inbox |
| `/industries` | `connected-street-desktop.svg` | `connected-street-mobile.svg` |  |
| `/industries/grocery-kirana` | `grocery-desktop.svg` | `grocery-mobile.svg` | billing, inbox, inventory, loyalty |
| `/industries/retail` | `retail-desktop.svg` | `retail-mobile.svg` | billing, customers, inbox, inventory, reports |
| `/industries/restaurants` | `restaurant-desktop.svg` | `restaurant-mobile.svg` | billing, inbox, kitchen, loyalty, tables |
| `/industries/hotels` | `hotel-desktop.svg` | `hotel-mobile.svg` | folio, housekeeping, inbox, reservations |
| `/industries/pharmacies` | `pharmacy-desktop.svg` | `pharmacy-mobile.svg` | batches, billing, inbox, inventory |
| `/industries/clinics` | `clinic-desktop.svg` | `clinic-mobile.svg` | billing, customers, inbox, reports, visits |
| `/about` | `connected-street-desktop.svg` | `connected-street-mobile.svg` | inbox |
| `/customer-app` | `customer-app-desktop.svg` | `customer-app-mobile.svg` | inbox, loyalty |
| `/book-demo` | `onboarding-desktop.svg` | `onboarding-mobile.svg` |  |
| `/get-started` | `onboarding-desktop.svg` | `onboarding-mobile.svg` |  |

## Shared artwork

About and Industries reuse the connected street. Demo and Get Started reuse the onboarding scene. This keeps one coherent library rather than unrelated illustrations for every route. The individual SVGs are transparent and inherit the surrounding off-white page colour visually, not through a baked-in raster background.

## Source preference

Use desktop/mobile picture art direction for scenes. Use HTML `ProductPreview` components when product text needs reflow. The SVG product panels are secondary concept artwork and contain synthetic sample data. The social source must be rendered to PNG for the supplied social metadata. Keep brand masters unchanged.
