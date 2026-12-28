# Apollo Coffee: EasyStore theme

This is the EasyStore theme for the Apollo Coffee website (Chua Hup Huat Sdn. Bhd., Melaka, since 1969). It turns the approved website design into EasyStore Liquid.

It is built on EasyStore's default **Koji** theme. Koji's cart, customer account, blog and checkout plumbing are kept. Every storefront page uses the Apollo design.

## What is in the theme

| Folder | Contents |
| --- | --- |
| `layout/theme.liquid` | The page frame: fonts, Apollo CSS and JS, header, footer, toast, and EasyStore's required scripts |
| `templates/` | One template per EasyStore page type (see below) |
| `sections/` | Header, footer, the 10 home page sections, shop, product and page sections. All of them can be edited in the theme editor. |
| `snippets/` | Product card, stars, review card, shophouse skyline and other shared pieces |
| `assets/` | `apollo.css` (the design), `apollo-easystore.css` (styles for live store data), `apollo-platform.css` (Apollo look on Koji's cart, account and blog pages), `apollo.js`, plus all images, videos and the Apollo Bookman font |
| `config/` | `settings_schema.json` (theme settings, with a new **Apollo** group) and `settings_data.json` (all section content from the approved design) |
| `editor_assets/`, `editor_config/` | Copies of `assets/` and `config/` for the theme editor preview, as EasyStore themes ship them |
| `docs/` | Product and collection set-up data taken from the design: not part of the theme upload |

### Pages

| Store URL | Template | Built from the design page |
| --- | --- | --- |
| `/` | `home.liquid`. The sections are listed in `settings_data.json` and can be reordered in the editor. | Home |
| `/collections/all` and `/collections/<handle>` | `collection.liquid` → `apollo-shop-banners`, `main-collection` | All Products and the category pages |
| `/products/<handle>` | `product.liquid` → `main-product`, `apollo-sub-band`, `apollo-related`, `apollo-product-reviews` | Product pages |
| `/pages/our-story` | `page.no-heading.liquid` → `apollo-page-our-story` | Our Story |
| `/pages/where-to-buy` | → `apollo-page-where-to-buy` | Where to Buy |
| `/pages/be-a-distributor` | → `apollo-page-distributor` | Be A Distributor |
| `/pages/talk-to-us` | → `apollo-page-talk-to-us` | Talk to Us |
| `/pages/subscription` | → `apollo-page-subscription` | Subscription |
| any other page (privacy, terms…) | Apollo heading plus the page text typed in the admin | |
| `/search` | `search.liquid` | Shop search |
| `/collections` | `list-collections.liquid` | |
| `/cart`, `/account/*`, `/blogs/*` | Koji's templates, restyled by `apollo-platform.css` | |

`page.no-heading.liquid` chooses the page design from the page **handle**. It also accepts these alternative handles:
- `about` and `about-us` → Our Story
- `find-our-products` → Where to Buy
- `distributor` and `partner` → Be A Distributor
- `contact`, `contact-us` and `find-us` → Talk to Us

## Setting up the store

1. **Upload the theme.**
   - EasyStore expects every file inside one top-level folder, as in its own theme zips (`Koji/assets/...`). It removes that first folder when it reads the zip. Without the folder, only `templates/customers/*` gets uploaded.
   - Put the theme folders `assets config editor_assets editor_config layout sections snippets templates` inside a folder named `Apollo`, and zip that folder. Don't include `docs/` or this README.
   - In EasyStore, go to Online Store → Themes and upload the zip.
   - To build the zip from this repo:
     ```bash
     mkdir -p /tmp/theme/Apollo && cp -r assets config editor_assets editor_config layout sections snippets templates /tmp/theme/Apollo/ && (cd /tmp/theme && zip -r apollo-theme.zip Apollo)
     ```
2. **Create the pages** with these handles: `our-story`, `where-to-buy`, `be-a-distributor`, `talk-to-us`, `subscription`, `privacy-policy`, `terms`. The page text can stay empty because the design is in the theme. Text typed into a page is shown only when the section's "Also show the text typed into this page in the admin" setting is on.
3. **Create the collections** with these handles: `kopi-o` (Coffee), `belacan`, `kacang-kisar`, `local-beverage` (Drinks), `local-snacks` (Snacks) and `grocery-items` (Groceries).
   - Titles and descriptions are in `docs/collections.csv`.
   - EasyStore provides `all` itself.
4. **Add the products.** `docs/products.csv` lists all 50 products from the design. Each row has the handle, title, brand, price, compare-at price, collections, tags and image file names.
   - Paste each product's description from `docs/product-descriptions/<handle>.html` into the HTML view of the description editor. It holds:
     - the red lead line (`<p class="lead-line">`);
     - the "What is Kopi-O?" box (`<p class="explain">`);
     - the text (`<p class="desc">`);
     - the accordions (`<div class="acc">` with `<details>`). The theme shows the accordions under the buy box and adds the icons itself.
   - Product images are in `assets/` under the file names listed in the CSV.
   - Give products the tag **`best-seller`** to show the yellow Best seller badge. `best seller` and `bestseller` also work.
   - For products sold in several sizes, create one product with a **Size** option. The theme shows the sizes as pill buttons, with the price for each.
5. **Create the menus** (Online Store → Navigation):

   | Handle | Used for | Links in the design |
   | --- | --- | --- |
   | `main-menu` | Header | Our Story · Shop Online (sub-menu: All Products, Subscription) · Where to Buy · Be A Distributor · Talk to Us |
   | `footer` | Footer "Explore" column | Same as the header |
   | `footer-products` | Footer "Products" column | the six collections |
   | `shop-categories` | Category pills above the shop grid | All products plus the six collections |
   | `terms-policy` | Footer legal links | Privacy Policy · Terms |

   A menu that is missing or empty falls back to the links from the design, so the site works before the menus exist.
6. **Fill in Theme settings → Apollo:**
   - enquiry email and phone;
   - an optional WhatsApp number (when it is set, the forms open WhatsApp);
   - an optional newsletter form URL;
   - the Shopee, TikTok Shop and Lazada store links;
   - the BM and 中文 site links (an empty link shows a "coming soon" message).
7. **Edit content in the theme editor.** Every heading, text, image, video, slide, award, stat, category tile, brand, review and banner hotspot from the design is a section setting or a block, so the team can change them without code.
   - Images and videos default to the files in `assets/`. Uploading a new one replaces the default.

## How the design maps to EasyStore

- **Cart and checkout are EasyStore's own.**
  - "Add to cart" uses `EasyStore.Action.addToCart` and shows the Apollo toast with a "View cart" link. Without JavaScript it falls back to a normal `/cart/add` form post.
  - The header cart button opens `/cart`.
  - Payment, shipping and order confirmation run on EasyStore's hosted checkout. The custom checkout page from the design can't replace it, because EasyStore doesn't let themes build checkout pages. The delivery and payment wording from the design is kept as product page settings.
- **Sorting** uses EasyStore's `?sort=` URLs (Featured, Price: low to high, Price: high to low, Name: A to Z, Newest).
- The **shop search box and format chips** filter the products on the current page, as in the design. Pressing Enter searches the whole store.
- **Pagination** uses EasyStore's pagination snippet.
- **"You may also like"** shows products from the same collection. It switches to EasyStore's product recommendations when they are available.
- **Forms** (Talk to Us, Be A Distributor, the subscription enquiry) open WhatsApp when a number is set, otherwise an email to the enquiry address, with all the answers filled in. EasyStore themes have no form back end.
- **Newsletter** posts to the newsletter form URL when one is set (for example, Mailchimp), otherwise it opens an email.
- **Reviews** on the home page and product pages are section blocks: name, platform, stars, text and up to three photos or videos. Marketplace reviews can't be pulled in automatically.
- **Wishlist hearts** are saved in the visitor's browser.
- **Language switch:** EN is this theme. BM and 中文 go to the links set in Theme settings.

## Rebuilding from the design

The theme was generated from the approved HTML design with build scripts. Later edits can be made directly in these Liquid files, or in the theme editor.
