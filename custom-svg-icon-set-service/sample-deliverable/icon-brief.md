# Icon Brief & Metaphor List — Saltmarsh Supply Co.

**Sample deliverable · fictional client scenario.** Saltmarsh Supply Co. is a made-up coastal outdoor-goods shop used to show exactly what a finished 20-icon set looks like. No real business, customer or brand is represented.

## Client brief

| Field | Value |
| --- | --- |
| Client | Saltmarsh Supply Co. (fictional sample brand) |
| Business | Small coastal outdoor-goods shop selling canvas totes, tide-chart caps, camp mugs and waxed jackets online and from one harbourside store |
| Audience | Shoppers aged 25–55 browsing on mobile; a small in-house storefront team maintaining the site |
| Tone | Calm, practical, slightly weathered; teal and sand palette with a serif headline face |
| Where the icons appear | Storefront navigation, product cards, cart and checkout buttons, order-status alerts, store footer, packaging inserts and the store's printed field guide |
| Technical constraints | 24×24 px grid, 2 px stroke, round caps and joins, stroke-only (no fills), `currentColor` so icons inherit text color, single-path SVGs for easy inline use, legible at 16 px, crisp at 48 px |
| Deliverable | 20 icons in 4 categories, each a standalone `.svg` file, plus `icons.json`, a preview sheet (`preview-sheet.html` / `.png`) and `usage-examples.html` |
| Exclusions | No filled or duotone variants, no brand logo, no custom typeface, no app-store icon exports |

## Design rules applied

- **Grid:** every coordinate is placed on a 24×24 px artboard at 0.5 px precision, with a 2 px safe margin from the artboard edge. Round dot terminals use a 0.01 px round-cap dot so a single path can draw both strokes and dots.
- **Stroke:** `stroke="currentColor"`, `stroke-width="2"`, `stroke-linecap="round"`, `stroke-linejoin="round"`, `fill="none"`.
- **Simplicity:** one `<path>` per icon, no `<text>`, no `<style>`, no raster images, no external references, no `id` attributes that could collide when inlined.
- **Consistency:** navigation icons share a 4–20 px optical box; commerce icons share the same visual weight; the outdoor set uses the same rounded geometry.
- **Accessibility:** each icon is marked `aria-hidden="true"` when decorative; pair it with visible text or an `aria-label` on the parent control. Icons never carry meaning by color alone.

## Metaphor list (20 icons)

| # | Name | File | Category | Metaphor / meaning | Where it is used |
| --- | --- | --- | --- | --- | --- |
| 1 | `menu` | `icons/menu.svg` | Navigation | Three horizontal lines = open navigation | Mobile header menu button |
| 2 | `search` | `icons/search.svg` | Navigation | Magnifier = find a product | Header search, empty search state |
| 3 | `home` | `icons/home.svg` | Navigation | House with door = storefront home | Primary navigation |
| 4 | `account` | `icons/account.svg` | Navigation | Person bust = customer account | Account menu, sign-in prompt |
| 5 | `bag` | `icons/bag.svg` | Commerce | Shopping bag with handle = cart summary | Header bag link, empty bag |
| 6 | `cart` | `icons/cart.svg` | Commerce | Cart with two wheels = add to bag | Add-to-bag button, checkout |
| 7 | `tag` | `icons/tag.svg` | Commerce | Price tag with hole = sale or price | Sale badge, price note |
| 8 | `heart` | `icons/heart.svg` | Commerce | Heart outline = saved item | Wishlist toggle |
| 9 | `star` | `icons/star.svg` | Commerce | Five-point star = featured or favourite | Featured product flag |
| 10 | `gift` | `icons/gift.svg` | Commerce | Wrapped box with bow = gift card | Gift card page, footer |
| 11 | `truck` | `icons/truck.svg` | Shipping & support | Delivery truck = shipping and tracking | Shipping banner, order tracking |
| 12 | `package` | `icons/package.svg` | Shipping & support | Parcel box = order or packing | Order status, packaging insert |
| 13 | `calendar` | `icons/calendar.svg` | Shipping & support | Calendar page = delivery window | Delivery estimate |
| 14 | `clock` | `icons/clock.svg` | Shipping & support | Clock face = time or stock urgency | Dispatch cutoff, low-stock alert |
| 15 | `chat` | `icons/chat.svg` | Shipping & support | Speech bubble = customer support | Help link, product question |
| 16 | `map-pin` | `icons/map-pin.svg` | Outdoors & trust | Location pin = visit the shop | Store locator, footer |
| 17 | `compass` | `icons/compass.svg` | Outdoors & trust | Compass rose = field guide or explore | Field guide, collection page |
| 18 | `leaf` | `icons/leaf.svg` | Outdoors & trust | Leaf with vein = low-impact materials | Materials note, product card |
| 19 | `shield-check` | `icons/shield-check.svg` | Outdoors & trust | Shield with check = guarantee or confirmation | Guarantee page, order confirmed |
| 20 | `sun` | `icons/sun.svg` | Outdoors & trust | Sun with rays = tide times or season | Tide times, summer collection |

## Review notes

- All 20 metaphors were checked against the client's storefront navigation and product-card copy supplied in the intake form (sample data); none of the icons reuse a third-party icon library's paths.
- The `bag` and `cart` icons are intentionally distinct: `bag` is the header summary, `cart` is the action button inside product and checkout flows.
- `star` is drawn as an outline to match the stroke-only style; a filled star is not part of this set.
- Each of the four categories uses 5 icons, keeping the set balanced across the storefront's navigation groups.
