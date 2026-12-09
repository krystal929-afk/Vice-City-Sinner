# The Vice City Sinner: Brand Standards

These are the visual and editorial standards for vicecitysinner.com. Every new page, section or department follows them. When this file and the live site disagree, the live approved site wins, and this file gets corrected.

## 1. Approved visual identity

The Vice City Sinner looks like a **tropical noir newspaper**: a South Florida broadsheet printed after dark.

- **Parchment pages on a dark night frame.** Warm paper panels sit inside a near-black, plum-tinted page.
- **Print structure.** Hairline rules, double rules, folio strips, column dividers and inset double borders.
- **Bold, compact, uppercase Georgia headlines.** Italic decks and condensed small-caps labels.
- **Tropical ornaments.** Hibiscus and palm silhouettes (from the masthead art), the ✳ and ✦ marks, and the illustrated Vice City masthead.
- **Restrained colour.** Ink, parchment, wine and plum, with dusty rose as the accent.

Test: hide the masthead. The page should still read as The Vice City Sinner. If it could pass for a fashion boutique, a luxury magazine or a generic blog, it is off-brand.

## 2. Colour values

These values come from the live CSS. Use them, not new colours.

### Page and paper (themes/vice-city-gazette.css, Vice City Gazette edition)

| Role | Value | Source token |
|---|---|---|
| Paper (main) | `#eee0c6` | `--paper` |
| Paper (light panel) | `#f5e9d3` | `--paper-light` |
| Card cream | `#eddcc3` | `--v3-cream` |
| Paper (deep) | `#e6d5bd` | `--v3-paper` |
| Ink | `#25221d` / `#241d1d` | `--ink` / `--v3-ink` |
| Hairline | `#9e8d72` | `--hair` |
| Muted text | `#62564a` | `--muted` |
| Wine | `#572739` / `#67334c` | `--v3-wine` / `--nov-wine` |
| Plum (dark panels) | `#291523` | `--v3-plum` |
| Accent (dusty rose) | `#bb6e83` / `#8d4865` | `--v3-rose` / `--nov-accent` |
| Teal (rare accent) | `#315761` / `#293b46` | `--v3-teal` / `--nov-slate` |
| Gold (on dark) | `#d7ae88` | `--v3-gold` |
| Outer night frame | `#0b090b`, body gradient `#35202c` to `#0a0b10` | `--v3-outer` |

### Department panels (strange-desk.css, used as the reference for departments)

| Role | Value |
|---|---|
| Panel paper | `#ebd9bb` (`--sd-paper`) |
| Cream on dark | `#f0dfc6` (`--sd-cream`) |
| Hairline | `#987f68` (`--sd-hair`) |
| Ink | `#281f22` (`--sd-ink`) |
| Wine | `#613449` (`--sd-wine`) |
| Plum | `#25161e` (`--sd-plum`) |
| Rose | `#b57383` (`--sd-rose`) |
| Kicker/label wine | `#88475e`, `#85455a` |
| Source-link wine | `#682d45` (hover `#9e4b69`) |

### The Vice List (vice-list.css, scoped to links.html)

`--vl-paper:#e9d8bf`, `--vl-dark:#181018`, `--vl-ink:#291d24`, `--vl-wine:#76384e`, `--vl-hair:#a0866e`, `--vl-rose:#b97588`. The collection panel uses the Strange Desk panel paper `#ebd9bb`.

### Differences from the brand kit

The brand kit (`VCS_Brand_Kit/01_Brand_Guide/VCS_Brand_Tokens.json`) lists *recommended* tokens. It says plainly that it is not a CSS audit of the live site. The live site is the standard.

| Kit token | Kit value | Live value | Note |
|---|---|---|---|
| Paper | `#EBD0A4` | `#eee0c6` / `#ebd9bb` | Live paper is lighter and less yellow. |
| Ink | `#191A17` | `#25221d` / `#281f22` | Live ink is warmer. |
| Oxblood | `#801C2C` | `#572739` to `#682d45` | Live wine is plum-leaning, not red. |
| Teal | `#28565A` | `#315761` | Close. Rare on the live site. |
| Hibiscus | `#C66B70` | `#bb6e83` / `#b57383` | Live rose is cooler and dustier. |
| Fonts | Noto Serif Display / EB Garamond / PT Sans Narrow | Georgia / Barlow Condensed (see §3) | Kit fonts are not loaded on the live site. Do not introduce them. |

## 3. Typography and hierarchy

| Level | Live treatment |
|---|---|
| Department title (h1) | Georgia 800, uppercase, tight tracking (−0.05em), `clamp(3.7rem, 6.1vw, 7.2rem)`, line-height ≈ .93. One word may be wine/plum (`em`). |
| Section/file title (h2) | Georgia 800, uppercase, `clamp(2.1rem, 3.5vw, 4.3rem)`, line-height ≈ .98. |
| Story/card head (h3) | Georgia 800, uppercase, −0.03 to −0.04em tracking, `clamp(1.37rem, 1.9vw, 2.35rem)` (cards), larger for a lead. |
| Deck | Georgia italic 700, `clamp(1.07rem, 1.4vw, 1.45rem)`, wine-brown (`#58424a` / `#61354a`). |
| Body | Georgia (gazette edition `--body`), 16–17px, line-height 1.5–1.56. Never below 16px on mobile. |
| Kicker / label / folio | Barlow Condensed 700–800, 10–12px, uppercase, letter-spacing .12–.19em, wine (`#88475e`, `#8d445a`). |
| Links and calls to action | Barlow Condensed 800, 11–12px, uppercase, underlined or with a top hairline, wine (`.vcs-v3-cta`, `.oddity-report-source`). |
| Masthead | The illustrated masthead image. Bodoni Moda is loaded for the masthead system only. |

Not allowed: thin or light display weights, Bodoni or other high-contrast fashion display type in page content, oversized type on black, and centred luxury spreads.

## 4. Approved assets and where they live

| Asset | Repo location | Use |
|---|---|---|
| Illustrated masthead | `assets/november/illustrated-masthead.jpg` | Site masthead (shared header) |
| Hibiscus/palm ornaments | `assets/gazette/masthead-left.svg`, `assets/gazette/masthead-right.svg` | Art plates and department covers, at opacity .75 with `filter: sepia(.25) saturate(.8) brightness(.85)` |
| Bellwether ornament | `assets/gazette/bellwether.svg` | Gazette edition ornament |
| Favicon / touch icon | `assets/favicon.png`, `assets/apple-touch-icon.png` | Site icon. Do not change. |
| Badge (schema logo) | `assets/vcs-badge.png` | Organization schema logo |
| Wordmark / monogram / star | `assets/vcs-wordmark.png`, `assets/vcs-monogram.png`, `assets/vcs-star-icon.png`, `assets/logo.svg` | Brand marks |
| Share cards | `assets/share-card.jpg`, `assets/og-*.jpg` | Social previews |
| Article artwork | `assets/november/illustrated-*.jpg`, `assets/*-satanica*` | Only on the article each was made for |

Brand-kit assets may be added to the repo only when the kit's `ASSET_REGISTER.csv` marks them approved for web use. Assets on **hold** (for example the Vice List shopping-bag icon and the held Vice List artwork) are never used to promote the Vice List outside links.html, and are not used on links.html unless the register clears them.

## 5. Layout principles

- **Frame:** `.newspaper-wrap` parchment sheet with a 1px `#b8a78b` border and a paper-grain overlay. Content sits in `.paper-content`.
- **Panels:** parchment (`#ebd9bb` / `#eddcc3`), 1px border (`#a68a6c` / `#ad8d6e`), and for features an inset double border: `box-shadow: inset 0 0 0 3px #eee0c8, inset 0 0 0 4px #af9179` (cards) or `inset 0 0 0 6px #e9dcc5, inset 0 0 0 7px #af8c70` (department intros).
- **Dark counter-panels:** plum `#21151e`–`#291523`, 2px double `#a67b6b` border, cream text. Use one per section group, for secondary content.
- **Rules:** folio strips (2px solid top, 3px double bottom), 1px hairlines between items, vertical column rules (`1px #99816a`), 3px double rule to close a section.
- **Ornament dividers:** ✳ or ✦ centred between two hairlines.
- **Density:** compact. Images are sized to their real aspect ratio and never stand empty at large size. No big blank areas.
- **Order:** masthead and nav, department intro, then content, then related reading, then the footer.

## 6. Desktop and mobile behaviour

- **Mobile is the primary design target.**
- Mobile (≤600px) is single column. Panel padding is about 21px 16px. Descriptions run full width; never put descriptions in cramped side-by-side columns. A small thumbnail can sit beside a title and price.
- Body text is at least 16px. Every link or button is at least 44px tall.
- No horizontal overflow at 320px (`scrollWidth ≤ clientWidth`).
- Tablet (≤860px): grids collapse to one column, and dark directory panels stack.
- Desktop: up to three columns with vertical rules. A lead item may span two thirds.

## 7. Editorial and commercial presentation

- The site is **editorial, not a storefront.** Commerce is presented like newspaper copy: label, headline, short note, price as listed with a date, and text links.
- **Affiliate disclosure** comes before the first affiliate link on any page that has one.
- **Affiliate links** use the exact merchant tracking URL and `rel="sponsored noopener noreferrer"`. Ordinary product-page links are labelled "not an affiliate link".
- Never invent prices, discounts, tracking parameters or availability. Show the date each price was checked.
- Product notes describe the item plainly. No invented first-hand experience, no generic sales language, no clichés.
- Merchant directories are compact and secondary to the editorial content.
- Product photography is used only with documented permission from the merchant or affiliate program.
- Structured data stays Organization only. No Product, Offer or price markup.

## 8. Prohibited treatments

- Black luxury-fashion spreads, Bodoni or thin display type in content, oversized headlines on black.
- Storefront patterns: product grids with badges, "SALE" or "HOT" tags, numbered rankings, star ratings, countdowns, buy buttons in loud colours.
- Oversized empty image boxes or placeholder art in production.
- New colours, new fonts or kit fonts that aren't on the live site.
- Edits to shared or global theme files for a single page. Scope page CSS to its own file.
- Using held assets (see §4) for promotion.
- Mixing in other brands' content, art or voice.

## 9. Creative approval requirements

- Satanica Lux has final approval on all creative work. Creative direction and briefs come from the creative director.
- Proposed creative work goes into a **draft pull request or preview**. Nothing reaches the live site without explicit approval.
- Every review includes real screenshots at 1440, 768, 390 and 320 wide, side-by-side comparisons with reference pages, and a regression check.
- Promotional holds stay on until they are lifted explicitly.

## 10. Reference pages and reusable components

**Reference pages**
- `index.html`: the December edition front page (lead and cards, dark Strange Desk panel).
- `notices.html`: Strange Desk File 001 (department intro, art plate, folio strip, three-column report grid, source links, filing cabinet).
- `links.html`: The Vice List (department intro, disclosure note, collection panel, merchant directory).

**Reusable CSS components (live)**

| Component | Class / file |
|---|---|
| Lead story and cards | `.vcs-v3-lead`, `.vcs-v3-card`, `.vcs-v3-category`, `.vcs-v3-deck`, `.vcs-v3-cta`, `.vcs-v3-ornament` in `themes/vice-city-gazette.css` |
| Department intro and art plate | `.vcs-sd-cover`, `.vcs-sd-intro`, `.vcs-sd-art-plate`, `.vcs-sd-flower` in `strange-desk.css` |
| Folio strip and file title | `.vcs-sd-file-folio`, `.vcs-sd-file-title` in `strange-desk.css` |
| Report grid and source links | `.vcs-sd-report-grid`, `.oddity-report`, `.oddity-report-source` in `strange-desk.css` |
| Dark filing cabinet | `.vcs-sd-filing-cabinet` in `strange-desk.css` |
| Vice List collection | `.vl-closet`, `.vl-folio`, `.vl-title`, `.vl-lead`, `.vl-pick`, `.vl-pick-links`, `.vl-shops`, `.vl-disclosure` in `vice-list.css` |
