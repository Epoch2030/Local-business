# Uğur Mermer: Multilingual Business Website

[![Website](https://img.shields.io/badge/live-mermerugur.com.tr-2ea44f)](https://mermerugur.com.tr)
![Languages](https://img.shields.io/badge/languages-6-blue)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?logo=githubpages&logoColor=white)
![No tracking](https://img.shields.io/badge/cookies%20%26%20tracking-none-lightgrey)

**Production website for an Istanbul gravestone and marble business (est. 1969), built and maintained as a freelance project.** Live at **[mermerugur.com.tr](https://mermerugur.com.tr)**.

## Highlights

- **6 languages**: Turkish, English, German, Russian, Chinese and Arabic with a full right-to-left layout
- **Static site generator from scratch**: a dependency-free Node.js script builds 79 pages from JSON content files; GitHub Actions deploys to GitHub Pages on a custom domain
- **Project gallery**: 121 photos with category filters, a full-screen swipeable viewer and shareable links
- **Lead capture**: WhatsApp inquiry form and a live open/closed indicator based on business hours
- **Technical SEO for search engines and AI assistants**: hreflang, XML sitemap, Schema.org structured data (`LocalBusiness`, `FAQPage`, `Service`), a 27-question FAQ in every language, `llms.txt` and IndexNow
- **Performance**: AVIF/WebP images (hero image cut from 1.5 MB to 60 KB)
- **Security and privacy**: Content Security Policy, no cookies, no tracking
- **Accessibility**: keyboard navigation and screen-reader support
- Refined over **five releases** (see [Changelog](#changelog))

## How it works

```text
src/i18n/*.json  ─┐
src/site.json     ├──▶ tools/build.mjs ──▶ 79 HTML pages + sitemap + robots + llms.txt
src/gallery.json ─┘                         │
images/  ──▶ tools/images.mjs ──▶ AVIF/WebP  │
                                            ▼
                         GitHub Actions ──▶ GitHub Pages (custom domain)
                                            │
                                            ▼
                         tools/indexnow.mjs ──▶ Bing / Yandex
```

Turkish pages live at the root; the other languages live in `/en/`, `/ar/`, `/de/`, `/ru/` and `/zh/`.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html`, `gallery.html`, `services.html`, `contact.html` | Turkish main pages (**generated**) |
| `sss.html`, `mezar-fiyatlari.html`, `karacaahmet-mezar-yapimi.html`, `mezar-tasi-yazilari.html` | Turkish guides: FAQ, price guide, Karacaahmet guide, headstone inscription guide (**generated**) |
| `mezar-tasi-yapimi.html`, `komple-mezar-yapimi.html`, `mezar-onarimi.html`, `mezar-temizligi.html`, `lahit-yapimi.html`, `hayrat-cesme-yapimi.html` | One page per service (**generated**) |
| `en/`, `ar/`, `de/`, `ru/`, `zh/` | Pages in the other languages: home, gallery, services, contact, FAQ (`faq.html`), price and Karacaahmet guides and 6 service pages (**generated**) |
| `404.html`, `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, `site.webmanifest`, `<IndexNow key>.txt` | **Generated** |
| `src/i18n/*.json` | All copy, one file per language |
| `src/site.json` | Phone, WhatsApp and the **opening line of every WhatsApp message** (`whatsappFirstLine`), address, location, opening hours, map, per-language page slugs, service photos, search engine verification codes (`verification`), IndexNow key, **last-updated date** (`updated`) |
| `src/gallery.json` | Gallery order, categories and featured work on the home page |
| `src/images.json` | Image dimensions (written by `npm run images`, do not edit by hand) |
| `assets/css/site.css` | All styles |
| `assets/js/site.js` | Menu, language switcher, gallery, photo viewer, WhatsApp form, map |
| `assets/img/` | Web-optimised images (AVIF + WebP), logo, social sharing image |
| `assets/fonts/` | Self-hosted fonts: Commissioner and Noto Naskh Arabic (SIL OFL) |
| `images/` | Original photos, kept as the source and so old links keep working |
| `tools/` | `build.mjs` generates the pages, `images.mjs` generates the images, `indexnow.mjs` notifies Bing and Yandex after each deploy |
| `yayinla.sh` | Publishes the whole folder to GitHub in one command (see [Publishing](#publishing)) |

> Do not edit the generated `.html` files by hand. They are rebuilt from `src/` on every deploy.

## Common tasks

Requires [Node.js](https://nodejs.org) 18 or later.

### Change some text
1. Edit the text in `src/i18n/tr.json` (and in the other language files if needed).
2. `npm run build`
3. Publish with `sh yayinla.sh`. The live site updates within a few minutes.

> Editing a JSON file under `src/` directly in the GitHub web editor also works: the pages are regenerated during the deploy.

### WhatsApp messages
**Every** WhatsApp link on the site (header, footer, mobile bar, floating button, service and guide pages, the gallery's "Ask about this model", the contact form, inline links, structured data and `llms.txt`) opens a message that starts with the same Turkish opening line ("Hello, I am contacting you from your website"), so the business can tell at a glance that the inquiry came from the website. On Turkish pages the rest of the message follows on the same line; in other languages the first line is the Turkish sentence and the second line is in the visitor's language.
- Change the opening line in `src/site.json` → `whatsappFirstLine`.
- The rest of each message lives in the language files: `waText` (general), `services.askText` (per service), `gallery.lightbox.askText` (gallery model), `contact.composer` (contact form). Do not repeat the opening line there; it is added automatically.
- For an inline WhatsApp link in body text, write `[WhatsApp](@whatsapp)`.
- `assets/js/site.js` also has a safety net: if a WhatsApp link without the opening line is ever added, it prepends the line on click.

### Search engine verification (Bing, Yandex, Baidu)
When Bing Webmaster Tools, Yandex Webmaster or Baidu gives you a `<meta name="…" content="CODE">` tag, put only the `CODE` value in the matching field under `src/site.json` → `verification` (`bing`, `yandex`, `baidu`) and run `npm run build`. The tag is added to every page.
Google verification uses the `googleb79c9e8686ce4cd4.html` file.

### Add a FAQ question
Add an entry to the matching topic under `faqPage.groups` in `src/i18n/tr.json`:
```json
{ "id": "short-id", "q": "Question?", "a": "Answer. The first sentence should answer the question directly." }
```
Answers support `**bold**`, internal links such as `[link](@page)` (e.g. `@prices`, `@svc-onarim`, `@faq#izin`) and normal links.
Questions are shown on the page and marked up as `FAQPage` for search engines and AI assistants.
The FAQ exists in every language: add the same question to the `en`, `ar`, `de`, `ru` and `zh` files **with the same `id`** (the language switcher uses these ids to jump to the same question).

### Change a service page
Copy lives under `servicePages` in each language file; slugs and photos live under `src/site.json` → `services`.
Slugs are set per language: `{ "tr": "mezar-tasi-yapimi.html", "de": "grabsteine.html", "*": "headstones.html" }` (`*` = any language not listed).
Never change a live slug: old links and search engine entries would break.
Each section is made of `h` (heading), `p` (paragraphs), `ul`/`ol` (lists), `table` and `after`.

### After updating content
Change the `"updated"` date in `src/site.json`. It is used for the "Last updated" line on pages, in the sitemap and in the structured data.

### Phone, address or opening hours change
Update `src/site.json`. The displayed address and hours also appear in each language file (`address`, `hours`, `facts`).

### Add a photo to the gallery
1. Put the photo in `images/` with a new number, e.g. `images/photo130.jpg`.
2. Add an entry to the `items` list in `src/gallery.json` (list order = gallery order):
   ```json
   { "id": 228, "code": "TK52", "cat": "grave", "size": "single", "mat": "marble" }
   ```
   - `cat`: `grave`, `vault` (burial vault, lahit), `headstone`, `renovation` (before/after), `fountain`
   - `code`: the permanent work code shown on the site (TK single graves, ÇK double graves, MT headstones, LH burial vaults, YN restoration, ÇŞ fountains + a number within the section, no dash). Give a new photo the next free number in its section and never renumber existing codes, because customers ask about photos by these codes. The gallery lists each section by this number, so a lower number appears earlier.
   - `size` (graves only): `single`, `double` (double or wider); decides which gallery filter the photo appears under
   - `mat`: `marble`, `granite`, `mixed`
3. Run `npm install` once, then `npm run images` and `npm run build`.

The six works featured on the home page (one per gallery section, in the gallery's order) are chosen in the `featured` list in `src/gallery.json`, by `id`. Clicking a sample photo on the home page or on a service page enlarges it on that same page; the link behind it still points to the photo in the gallery (new tab, search engines, no JavaScript).
Visitors can ask on WhatsApp about a specific piece by its number (e.g. "model 41"); the number is the photo's file number.

### Preview locally
```bash
npm run build
python3 -m http.server 8080
```
Then open `http://localhost:8080`. Use this instead of double-clicking the HTML files.

## Publishing

Publish the whole folder with one command from the site folder:
```bash
sh yayinla.sh
```
The script fetches the latest state from GitHub, **lists what will change** (modified / new / deleted files) and asks for confirmation before pushing. There is no file-count limit (the GitHub web uploader accepts at most 100 files at a time), and GitHub Desktop is not needed.

**One-time setup (access token):** GitHub no longer accepts account passwords in the terminal.
1. github.com → profile picture → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)** → **Generate new token (classic)**.
2. Note: `Mac`, Expiration: as you like, scopes **repo** and **workflow** → **Generate token** → copy the `ghp_…` token.
3. When `sh yayinla.sh` asks for a username, enter your GitHub username; when it asks for a password, paste the token (nothing is shown while pasting, that is normal). macOS remembers it for next time.

Every push to `main` runs `.github/workflows/static.yml`, which regenerates the pages from `src/` (`node tools/build.mjs`) and deploys them to GitHub Pages. After the deploy, `tools/indexnow.mjs` sends the current page list to Bing, Yandex and other IndexNow search engines (a failure here does not affect the deploy).
`src/`, `tools/`, `README.md` and `package.json` are blocked for crawlers in `robots.txt`.
The repository must have **Settings → Pages → Source: GitHub Actions** selected.
Do not delete `CNAME`, `googleb79c9e8686ce4cd4.html` (Google Search Console verification) or the IndexNow key file at the root (`src/site.json` → `indexNowKey` + `.txt`).

## Changelog

### Version 5.2: home introduction and "abroad on request" (11 December 2026)
- **Home hero:** the first introduction paragraph is the owner's new text (Turkish, verbatim) and its translations in the 5 other languages; the second paragraph is unchanged.
- **Abroad on request:** across the site, work abroad is presented as "on request" rather than a standard service area (summary, "About", services intro, `llms` files, FAQ answers); meta descriptions mention Istanbul and all of Türkiye only; the "arranging remotely" answer no longer says the grave can be abroad.
- **Structured data:** `Worldwide` removed from `areaServed`; Istanbul, Üsküdar, Karacaahmet and `Country: Türkiye` remain.

### Version 5.1: opening hours and service area (10 December 2026)
- **Opening hours:** every day 07:00–19:00 (previously 08:00–18:00) in `src/site.json`, all 6 languages, the open/closed indicator, structured data and `llms.txt`.
- **Service area:** the copy no longer limits the business to Istanbul cemeteries. Karacaahmet is presented as the base, with work across Istanbul, all of Türkiye and for clients abroad (summary, home hero and "About", services intro, meta descriptions, `llms.txt` / `llms-full.txt`).
- **FAQ:** "Which cemeteries do you work in?" now covers cities and countries; new question on graves outside Istanbul or abroad (`sehir-disi-yurt-disi`) in 6 languages; the "arranging remotely" answer says the grave can be anywhere. The home and services pages now also show the service-area question.
- **Structured data:** `areaServed` of the business and of each service now includes `Country: Türkiye` and `Worldwide` in addition to Istanbul, Üsküdar and Karacaahmet.

### Version 5: WhatsApp source, Turkish SEO, AEO / GEO (4 December 2026)
- **WhatsApp:** every WhatsApp message, in all 6 languages and on every page (including inline links in the FAQ and guides), now starts with the website opening line. Previously some links (price and Karacaahmet guides, contact form, gallery) opened without it.
- **New Turkish guide:** headstone inscriptions and examples (`mezar-tasi-yazilari.html`): inscription order, example table, meaning of common prayers and phrases, poems and sayings, length and things to watch out for, plus 4 questions. Linked from the footer, FAQ, headstone page and sitemap.
- **Turkish titles and descriptions** rewritten for high-intent local searches (grave models, headstone prices, grave repair, grave care, family graves, grave fountains, Karacaahmet marble workshop).
- **Content:** grave model types in the gallery in 6 languages; 2 new FAQ questions in 6 languages; new questions in the Karacaahmet guide.
- **Other languages:** country names in home page titles; German and Russian grave-care keywords.
- **Structured data:** questions on service and guide pages marked up as `FAQPage`; `alternateName` and `additionalType`.
- **Meta tags:** location (`geo.region`, `geo.position`, `ICBM`) and optional Bing / Yandex / Baidu verification tags.
- **AI and search crawlers:** `llms.txt` now has a short summary per language; new `llms-full.txt` covers every service and question in 6 languages. More AI crawlers allowed in `robots.txt`; source folders blocked.
- **IndexNow:** key file and post-deploy notification (`tools/indexnow.mjs`) so Bing (also used by ChatGPT search and Copilot) and Yandex pick up new pages quickly.
- **Publishing:** `yayinla.sh` added to publish the whole folder in one command.
- **Note (Chinese / Baidu):** GitHub blocks Baidu's crawler, so while the site is hosted on GitHub Pages it will not appear in Baidu. Chinese pages are found through Google and Bing.

### Version 4: multilingual completion, SEO / AEO / GEO (December 2026)
- **Home page hero:** new headline and two-paragraph introduction in 6 languages; Karacaahmet presented as the business's base rather than its only area.
- **FAQ in every language:** 24-question FAQ added in Arabic, German, Russian and Chinese, linked from the menu, footer, home and services pages.
- **Service and guide pages in every language:** 6 service pages plus the price and Karacaahmet guides generated in all languages (German slugs for German, English slugs elsewhere). The language switcher opens the matching page and section.
- **Consistent business information** across languages, with a `summary` and `knowsAbout` in each.
- **Structured data:** `LocalBusiness` + `Organization`, `logo` and `contactPoint`; each service and guide page uses its own photo as the main image. English summary in `llms.txt`.
- **Fixes:** direction of phone numbers and Latin terms in Arabic text; hero text readability on tablets and small laptops; language links on the 404 page; unused keys and styles removed.
- **Publishing:** GitHub Actions now builds from `src/` and publishes only the site files. `.gitignore` added.

### Version 3: AEO / GEO and copy improvements (December 2026)
- **Plain language:** ornate wording removed; copy updated in 6 languages.
- **New pages:** FAQ (23 questions by topic), 6 service pages, grave price guide, Karacaahmet guide, English FAQ.
- **Answer-first writing:** every page answers its question in the first sentence, with question-style headings, tables and step lists.
- **Structured data:** `FAQPage`, `Service` per service, 3-level `BreadcrumbList`, `hasOfferCatalog`, `knowsAbout`, `slogan`, `Cemetery`, `dateModified`.
- **AI crawlers:** explicit access for ChatGPT, Claude, Perplexity, Google, Apple and others in `robots.txt`; business summary in `llms.txt`.
- **Sitemap:** new pages, image entries and content-based `lastmod`.
- **Internal links:** FAQ sections on home and services pages, "Other services" on service pages, services column in the footer.
- **Publishing:** pages regenerated on every deploy; source files no longer published.

### Version 2
- **Multilingual SEO:** separate crawlable pages per language; `hreflang`, canonical URLs, per-language titles and descriptions, `sitemap.xml`, `robots.txt`.
- **Structured data:** business (address, location, hours, founding year, services), page types, FAQ and breadcrumbs.
- **Speed:** AVIF/WebP images sized per device (hero image 1.5 MB → 60 KB); self-hosted fonts with no layout shift.
- **Design:** colours taken from marble, granite and gilding; flared lettering in the Optima tradition (which grew out of stone inscriptions); image frames shaped like headstone shoulders; full right-to-left layout for Arabic.
- **Gallery:** categories (grave, headstone, renovation, fountain), full-screen viewer with swipe and keyboard support, shareable model links (`gallery.html#m41`), "Ask about this model on WhatsApp".
- **Contact:** WhatsApp message form, open/closed status in Istanbul time, directions. The map loads only on click, so nothing connects to Google before that.
- **Accessibility:** keyboard use, screen-reader labels, sufficient contrast, reduced-motion support.
- **Security:** Content Security Policy; no cookies or tracking.
- **Cleanup:** missing and duplicate photos and unused files removed.
