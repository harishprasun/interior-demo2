# Mayura Interiors: multi-customer interior design website

A premium, mobile-first interior design website built with plain HTML5, CSS3 and vanilla JavaScript. It runs on GitHub Pages with no build step. One copy of the site serves many customers: each customer gets a unique demo URL with their own name, contact details, colours, fonts, menu and content.

"Mayura Interiors" and all contact details are placeholders.

---

## 1. What is included

| Item | Where |
|---|---|
| 67 pages (home, about, 3 service hubs, 41 service pages, projects + 6 project pages, gallery, portfolio, process, pricing, testimonials, FAQ, contact, all services, 5 legal pages, HTML sitemap) | folders at the root |
| Custom 404 page that also handles pretty customer URLs | `404.html` |
| Shared styles | `assets/css/styles.css`, `assets/css/responsive.css` |
| Central configuration | `assets/js/site-config.js` |
| Customer sheet (Excel + the CSV the site reads) | `data/tenants.xlsx`, `data/tenants.csv` |
| Published content per customer | `data/tenants/<customer-id>.json` |
| Admin dashboard and visual editor | `admin/index.html`, `admin/editor.html` |
| Services data, image manifest, page/section list | `data/services.json`, `data/image-manifest.json`, `data/pages.json` |
| Photos (mobile, tablet, desktop, card and large sizes) | `assets/images/photos/` |
| Showreel (separate mobile 720x1280 and desktop 1280x720 cuts) | `assets/media/` |
| SEO | `sitemap.xml`, `robots.txt`, canonical, Open Graph, Twitter, LocalBusiness + ProfessionalService, Breadcrumb and FAQ schema |
| Security checklist and test results | `SECURITY-CHECKLIST.md` |
| Image credits | `IMAGE-CREDITS.md` |
| Generator scripts used to build the pages (not needed for hosting) | `_source-tools/` |

## 2. Publish on GitHub Pages (5 minutes)

1. Create a repository on GitHub (it can be private if your plan allows Pages for private repos, otherwise public).
2. Upload the **contents** of this folder (not the ZIP itself) to the repository root. Keep the `.nojekyll` file.
3. Repository **Settings > Pages**: Source "Deploy from a branch", branch `main`, folder `/ (root)`. Save.
4. After about a minute the site is live at `https://<username>.github.io/<repo>/`.
5. Open `assets/js/site-config.js` and set:
   * `siteUrl` to your live address (used for canonical and social tags).
   * `github.owner` and `github.repo` (pre-fills the publish screen).
   * `protection.allowedHosts`: keep `*.github.io`, add your custom domain if you use one.
   * `protection.allowFile` to `false` once you have finished testing locally (see section 8).
6. In `sitemap.xml` and `robots.txt` replace `https://YOUR-GITHUB-USERNAME.github.io/YOUR-REPO/` with your address.

The site uses relative links everywhere, so it works at the domain root, inside a repository subfolder, and when `index.html` is opened directly from disk.

## 3. Customers and unique demo URLs (multi-tenancy)

Each row in `data/tenants.xlsx` is one customer. The `id` column becomes the URL:

* `https://<username>.github.io/<repo>/?c=chennai-luxe`
* or the pretty form `https://<username>.github.io/<repo>/chennai-luxe/` (redirected by `404.html`)

The ID stays attached while the visitor browses, so every page shows that customer's branding.

**Columns:** business name, tagline, phone, WhatsApp, email, address, city, state, PIN, areas served, map search text, hours, social links, theme colours, font pair, `menu_pages`, `hidden_sections`, up to 4 trust-strip stats, media quota, admin password hash, status (active / inactive).

**Updating the sheet:** edit `data/tenants.xlsx` in Excel, then either save it as CSV (UTF-8) named `tenants.csv` into `data/`, or open Admin > Owner tools > "Import the customer Excel sheet" to convert it in the browser. Commit `data/tenants.csv`.

Three sample customers are included:

| ID | What it shows | Admin password |
|---|---|---|
| `demo` | Full site, default theme | `Demo@2026` |
| `chennai-luxe` | Only 10 pages in the menu, pricing hidden, plum theme, Playfair + Inter | `Luxe@2026` |
| `kovai-homes` | Full site, terracotta theme, Marcellus + Mulish | `Kovai@2026` |

Change these passwords before showing the site to anyone (Admin > Owner tools > Password hash).

### Choosing which menu pages a demo shows
Put page IDs in `menu_pages`, separated by `;` (or `all`). Example: `home;about;home-interior;home-interior/modular-kitchen-design;projects;gallery;contact`. Hidden pages disappear from the header, drawer, footer and service lists, and visiting them redirects to the home page (`strictMenu` in the config). Legal pages and the sitemap always stay available. Admin > Owner tools has a tick-box builder that produces this value for you.

## 4. Admin dashboard (for your customers)

Open `/admin/` (there is also a small "Owner login" link in the footer). Customers sign in with their ID and password.

* **Business details**: phone, WhatsApp, email, address, map, social links, hours and more. Used on every page.
* **Show / hide sections**: every section of every page has a switch, with its own undo / redo (3 steps each).
* **Pages and editor**: all 67 pages with Edit and View buttons.
* **Visual editor** (Elementor-style): pick a page, preview as Mobile / Tablet / Desktop, click any text to type over it, click any image or video to replace it, toggle sections, and undo or redo up to 3 changes per section.
* **Colours and fonts**: 6 colour pickers, 5 presets, 8 font pairs, live preview.
* **Media library**: upload images and videos with usage meters for the plan (200 images, 30 videos, 1 GB by default; change per customer in the sheet). Uploads beyond the plan are blocked with a "billed extra, contact your provider" message.
* **Save and publish**: changes are kept as a draft in the browser. "Preview draft" shows them on the real site only to the signed-in admin. "Publish" uploads the media and content to GitHub so everyone sees it about a minute later.

### Media sizes and automatic checks
Every image slot has fixed sizes, and banners have separate files for each device:

| Slot | Mobile | Tablet | Laptop / desktop |
|---|---|---|---|
| Hero and page banners | 828 x 1104 (3:4) | 1280 x 960 (4:3) | 1920 x 1080 (16:9) |
| Gallery and card images | 800 x 600 (4:3) | same | same |
| Showreel video (MP4, H.264) | 720 x 1280 (9:16) | uses desktop | 1280 x 720 (16:9) |

When a customer uploads a file of the wrong shape or size, the editor explains what is wrong (for example "your file is 1080 x 1350 (4:5), the laptop version must be 1920 x 1080 (16:9)") and offers two fixes: **"Crop and resize for me"** (choose top, centre or bottom to keep), or step-by-step instructions for Canva, squoosh.app or Photopea. For videos it gives CapCut, Clipchamp and HandBrake settings. Limits: images up to 8 MB, videos up to 50 MB and 60 seconds.

### How publishing works
Publishing uses the GitHub Contents API with a **fine-grained personal access token** limited to this repository with "Contents: read and write". The token is typed in at publish time, is only kept for the browser tab if the customer ticks "remember", and is never written to any file. New media goes to `media/<customer-id>/` and content to `data/tenants/<customer-id>.json`.

If you do not want customers to hold a token, they can use "Download draft file" and send it to you; you import and publish it from your own login.

## 5. Contact form
The form validates the fields and opens WhatsApp with a pre-filled enquiry (name, phone, service, preferred site-visit date, location, message). Nothing is stored and the site does not pretend to send email. To also receive the enquiry by email, create a free form at a service such as Formspree, copy its endpoint URL (`https://formspree.io/f/xxxx`) into the `form_endpoint` column for that customer (or `business.formEndpoint` in the config). The form then posts to it as well. Call, WhatsApp and email buttons work immediately.

## 6. Editing the default content and images
* Text and images are best edited through the visual editor.
* To change the starting template for all customers, edit the generator in `_source-tools/` and run `python3 _source-tools/build.py <site-folder> <image-cache>`, or edit the HTML directly.
* Replace stock photos with real project photography whenever possible. Each image has descriptive alt text.

## 7. Decisions on conflicting requirements
The brief contained a few instructions that contradict each other. This is what was done:

| Conflict | Decision |
|---|---|
| Lazy-loaded images (homepage brief) vs "do not implement lazy loading, use eager" (section 4) | Followed the stricter, later rule: every image uses `loading="eager"` with explicit width and height and responsive `srcset` / `<picture>` sources. The hero uses `fetchpriority="high"` for fast mobile LCP. |
| Image sources: "use Unsplash or Pexels" vs "do not use Unsplash, Pexels..." vs "only my image website" (no URL was given) | Used freely licensed Unsplash photos, downloaded and stored locally in `assets/images/`. No hotlinked or invented image URLs. All sources are listed in `data/image-manifest.json` and `IMAGE-CREDITS.md`. Pooja images are closest-available matches. |
| ZIP name `[BUSINESS-NAME]-petclinic-static-site.zip` | Treated "petclinic" as a copy-paste slip: named `mayura-interiors-interior-static-site.zip`. |
| "Photographer's name" and "Preferred event date" fields | Kept as a photography-credit field and renamed the form field "Preferred site-visit date". |
| Same font as the reference site | Matched. The reference site uses Source Sans Pro for headings and body text, with Montserrat for labels and the menu. Both are now the default and are self-hosted (no Google request). The other 8 font pairs stay switchable per customer in the admin. |
| Static GitHub hosting vs admin login, publishing and quotas | No server or database is used. Login checks a salted PBKDF2 hash from the customer sheet in the browser; real write protection comes from the GitHub token needed to publish. See the limits below. |
| No fabricated testimonials, counts or awards | Testimonials are clearly labelled placeholders. The trust strip shows facts that are true by construction (number of services) until real stats are added in the sheet. Pricing is labelled "indicative" and is editable. Projects are labelled "concept showcases". |

## 8. Protection against copying: what it does and does not do
No website can be made impossible to copy. Anything a browser can display can be saved, screenshotted or re-typed by a determined person. What is built in are strong deterrents:

* **Domain lock**: the site only renders on the hosts listed in `allowedHosts`. A mirrored copy opened anywhere else (HTTrack, wget, "Save page as" uploaded to another host) shows a blurred page with a licence notice. Set `allowFile: false` after testing so local copies are locked too.
* **Frame protection**: if another site embeds the page in an iframe, the content locks.
* **Right-click, drag and save shortcuts** (Ctrl/Cmd+S, U, P, Ctrl+Shift+I/J/C, F12) are disabled; images have a transparent shield, cannot be dragged, and are hidden when printing. Videos hide the download option.
* **AI and copier crawlers** are blocked in `robots.txt` (GPTBot, CCBot, ClaudeBot, Google-Extended, PerplexityBot, Bytespider, HTTrack and others) and pages carry `noai, noimageai` meta tags. Google and Bing can still index the site. Note: `robots.txt` is only read at the domain root, so it is fully effective with a custom domain or a `<username>.github.io` repository.
* **Content is assembled at runtime** for each customer, so a raw copy of the HTML does not contain the customer's branding.

These measures stop casual copying and automated tools that respect the rules. They cannot stop screenshots, a person with developer skills, or crawlers that ignore `robots.txt`. Watermarking your own project photos is the most reliable way to protect them.

## 9. Known limits of static hosting
* **Storage**: GitHub Pages sites should stay under 1 GB in total and files under 100 MB. A 1 GB allowance for every customer in a single repository will not fit once you have several active customers. Options: one repository per customer (same files, one row each), host videos on YouTube or Vimeo and paste the link, or move media to a storage service later.
* **Login**: the customer sheet, including password hashes, is publicly downloadable. Strong passwords keep the hashes safe in practice, but the login screen is a convenience gate. Publishing always needs a valid GitHub token, so nobody can change the live site without one.
* **Shared token**: a token for a shared repository can change any customer's files. For strict separation give each customer their own repository, or publish for them using their draft file.
* **Maps**: the Google Map uses the free embed (no API key). It shows the location from the "map search text" field.

## 10. Testing that was done
See `SECURITY-CHECKLIST.md` for the full list. In summary: all 70 HTML files checked for missing files, broken links, duplicate titles and descriptions, one H1 per page, no inline scripts or styles, no `loading="lazy"` and no external image domains; layout checked for horizontal overflow and header fit at 320, 360, 375, 390, 393, 414, 430, 768, 820, 1024, 1180, 1280, 1366, 1440 and 1920 px; zero console errors across all 67 pages; mega menu (click, hover, keyboard, Escape, click outside), mobile drawer (open, accordions, scroll lock and restore, close on link) and lightbox tested; WCAG 2 AA automated checks pass on key pages; injection and tampering tests pass.

## 11. Local preview
Double-click `index.html` to browse the default demo. To test customers, the admin and publishing, use a local web server, for example `python3 -m http.server 8080` in this folder, then open `http://localhost:8080/?c=chennai-luxe`.
