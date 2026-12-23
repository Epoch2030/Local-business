// Uğur Mermer – statik site üreticisi (bağımlılık yok, Node 18+)
//
//   node tools/build.mjs        ya da   npm run build
//
// İçerik:      src/i18n/*.json   (her dil için metinler)
// İşletme:     src/site.json     (telefon, adres, saatler, harita, sayfa adresleri, güncelleme tarihi)
// Galeri:      src/gallery.json  (fotoğraf sırası ve kategorileri)
// Görseller:   src/images.json   (npm run images tarafından yazılır)
//
// Çıktı: depo kökündeki .html dosyaları (Türkçe), /en /ar /de /ru /zh klasörleri,
// sitemap.xml, robots.txt, llms.txt ve site.webmanifest. Bu dosyaları elle düzenlemeyin.
//
// Ana sayfa, galeri, hizmetler ve iletişim her dilde üretilir. Bilgi sayfaları (SSS, fiyat,
// Karacaahmet, mezar taşı yazıları) ve hizmet sayfaları, metni o dilin dosyasında varsa üretilir (faqPage, pricePage,
// karacaahmetPage, inscriptionPage, servicePages). Metni olmayan dillerde bağlantılar en yakın sayfaya gider.
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { sprite, SERVICE_ICON, VAULT_DIAGRAM } from './icons.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(ROOT, ...p);
const readJSON = async (p) => JSON.parse(await fs.readFile(at(p), 'utf8'));

/* ---------- küçük şablon yardımcıları ---------- */
class Raw { constructor(v) { this.v = v; } toString() { return this.v; } }
const raw = (v) => new Raw(v);
// Tüm öznitelikler çift tırnaklı yazıldığı için kesme işareti (') kaçırılmaz: 1969'dan
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ESC[c]);
const out = (v) => (v == null || v === false ? '' : v instanceof Raw ? v.v : Array.isArray(v) ? v.map(out).join('') : esc(v));
const html = (strings, ...vals) => raw(strings.reduce((acc, s, i) => acc + s + (i < vals.length ? out(vals[i]) : ''), ''));
const fmt = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
const hash = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);
const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
// Yapılandırılmış veri ve llms.txt için düz metin: bağlantı ve kalın yazı işaretlerini kaldırır
const plain = (s) => String(s).replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1');

/* ---------- veriler ---------- */
const site = await readJSON('src/site.json');
const gallery = await readJSON('src/gallery.json');
if (!existsSync(at('src/images.json'))) throw new Error('src/images.json yok. Önce "npm run images" çalıştırın.');
const images = await readJSON('src/images.json');
const LANGS = site.languages;
const DEFAULT = site.defaultLanguage;
const T = Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, await readJSON(`src/i18n/${l}.json`)])));
const LOGO_PATH = (await fs.readFile(at('src/logo-path.txt'), 'utf8')).trim();
const YEAR = new Date().getFullYear();
// İçeriğin son güncellendiği gün: site haritası ve "Son güncelleme" satırı bunu kullanır.
// Metinlerde önemli bir değişiklik yaptığınızda src/site.json içindeki "updated" alanını güncelleyin.
const UPDATED = site.updated || new Date().toISOString().slice(0, 10);

const photoIds = [
  ...gallery.items.map((i) => i.id),
  ...Object.values(site.services).flatMap((s) => [s.image, ...list(s.photos)]),
  ...Object.values(site.pages).flatMap((p) => list(p.photos)),
].filter((id) => id != null);
for (const id of photoIds) {
  if (!images.work[id] || !images.work[id].webp) throw new Error(`Fotoğraf ${id} için görsel yok. "npm run images" çalıştırın.`);
}

/* ---------- sayfa listesi ---------- */
const PAGES = {
  home: { slug: '', file: 'index.html' },
  gallery: { slug: 'gallery.html' },
  services: { slug: 'services.html' },
  contact: { slug: 'contact.html' },
  faq: { slug: site.pages.faq.slug, key: 'faqPage', fallback: 'services' },
  prices: { slug: site.pages.prices.slug, key: 'pricePage', fallback: 'services' },
  karacaahmet: { slug: site.pages.karacaahmet.slug, key: 'karacaahmetPage', fallback: 'contact' },
  inscriptions: { slug: site.pages.inscriptions.slug, key: 'inscriptionPage', fallback: 'svc-mezar-tasi' },
};
const SERVICE_IDS = Object.keys(site.services);
for (const id of SERVICE_IDS) PAGES[`svc-${id}`] = { slug: site.services[id].slug, service: id, fallback: 'services' };
const GUIDES = ['faq', 'prices', 'karacaahmet', 'inscriptions'];
const NAV = ['home', 'gallery', 'services', 'faq', 'contact'];

// Adres: tüm dillerde aynı ("services.html") ya da dile göre ({ "tr": "sss.html", "de": "...", "*": "faq.html" });
// "*" listede adı geçmeyen diller içindir.
const slugOf = (lang, page) => { const s = PAGES[page].slug; return typeof s === 'string' ? s : (s[lang] ?? s['*'] ?? s[DEFAULT]); };
const fileOf = (lang, page) => PAGES[page].file || slugOf(lang, page);
const dataOf = (t, page) => {
  const p = PAGES[page];
  if (p.key) return t[p.key];
  if (p.service) return t.servicePages?.[p.service];
  return null;
};
const has = (lang, page) => (PAGES[page].key || PAGES[page].service ? Boolean(dataOf(T[lang], page)) : true);
const resolve = (lang, page) => (has(lang, page) ? page : resolve(lang, PAGES[page].fallback || 'home'));
const langsOf = (page) => LANGS.filter((l) => has(l, page));
const navOf = (lang) => NAV.filter((p) => has(lang, p));
const serviceOf = (t, id) => t.serviceList.find((s) => s.id === id);
const labelOf = (t, page) => {
  const p = PAGES[page];
  if (p.service) return dataOf(t, page)?.crumb || serviceOf(t, p.service).title;
  if (p.key) return dataOf(t, page).crumb;
  return t.nav[page];
};
const metaOf = (t, page) => dataOf(t, page)?.meta || t.meta[page];

const dirOf = (lang) => (lang === DEFAULT ? '' : `${lang}/`);
const absUrl = (lang, page) => `${site.domain}/${dirOf(lang)}${slugOf(lang, page)}`;
const hrefTo = (from, to, page) => {
  const p = resolve(to, page);
  if (from === to) return slugOf(to, p) || './';
  return ((from === DEFAULT ? '' : '../') + dirOf(to) + slugOf(to, p)) || './';
};
const link = (ctx, page) => {
  if (!PAGES[page]) throw new Error(`Bilinmeyen sayfa bağlantısı: @${page}`);
  return hrefTo(ctx.lang, ctx.lang, page);
};
const svcLink = (ctx, id) => (has(ctx.lang, `svc-${id}`) ? link(ctx, `svc-${id}`) : `${link(ctx, 'services')}#${id}`);
const svcUrl = (lang, id) => (has(lang, `svc-${id}`) ? absUrl(lang, `svc-${id}`) : `${absUrl(lang, 'services')}#${id}`);
const tel = `tel:${site.phoneE164}`;

/* ---------- WhatsApp ---------- */
// Sitedeki bütün WhatsApp mesajları, her dilde ve her sayfada, src/site.json içindeki "whatsappFirstLine"
// cümlesiyle başlar ("Merhaba, websitenizden size ulaşıyorum."). Böylece gelen mesajın web sitesinden geldiği anlaşılır.
// Türkçede mesajın devamı aynı satırda gelir; diğer dillerde ilk satır bu cümle, ikinci satır o dildeki metindir.
// Yeni bir WhatsApp bağlantısı eklerken her zaman wa() kullanın; metin içinde [WhatsApp](@whatsapp) yazın.
const WA_FIRST = String(site.whatsappFirstLine || '').trim();
if (!WA_FIRST) throw new Error('src/site.json içinde "whatsappFirstLine" (WhatsApp mesajlarının ilk cümlesi) yok.');
const waMessage = (lang, text = '') => {
  const rest = String(text || '').trim();
  if (!rest) return WA_FIRST;
  if (rest.startsWith(WA_FIRST)) return rest;
  return `${WA_FIRST}${lang === DEFAULT ? ' ' : '\n'}${rest}`;
};
const waUrl = (text) => `https://wa.me/${site.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
// wa(t): genel mesaj (t.waText), wa(t, metin): konuya özel mesaj. İkisi de WA_FIRST ile başlar.
const wa = (t, text = t.waText) => waUrl(waMessage(t.lang, text));
// Metin içindeki WhatsApp bağlantısı: @whatsapp ya da wa.me adresi (adresteki ?text= korunur, başına WA_FIRST eklenir)
const waFromHref = (t, href) => {
  if (href === '@whatsapp') return wa(t);
  try {
    const own = new URL(href.replace(/&amp;/g, '&')).searchParams.get('text');
    return wa(t, own || t.waText);
  } catch (e) {
    return wa(t);
  }
};
const isWaHref = (h) => h === '@whatsapp' || /^https?:\/\/(wa\.me|api\.whatsapp\.com)\//.test(h);
// data-* özniteliklerinde satır sonu korunsun (JS mesajı bu metinle başlatır)
const attrText = (s) => raw(esc(s).replace(/\n/g, '&#10;'));
const mapsEmbed = (lang) => site.maps.embed.replace('!1str!2str', `!1s${lang === 'zh' ? 'zh-CN' : lang}!2str`);

// Metin içi işaretler: [yazı](adres), [yazı](@sayfa#bölüm) ve **kalın**
function rich(ctx, s) {
  return raw(esc(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, href) => {
      let h = href;
      if (isWaHref(h)) {
        h = esc(waFromHref(ctx.t, h));
      } else if (h.startsWith('@')) {
        const [page, frag] = h.slice(1).split('#');
        h = link(ctx, page) + (frag ? `#${frag}` : '');
      }
      const ext = /^https?:/.test(h);
      // Telefon numarası satır sonunda bölünmesin ve sağdan sola metinde (Arapça) doğru sırada kalsın
      const isTel = h.startsWith('tel:');
      const label = isTel ? txt.replace(/ /g, '\u00a0') : txt;
      return `<a class="tlink" href="${h}"${isTel ? ' dir="ltr"' : ''}${ext ? ' target="_blank" rel="noopener"' : ''}>${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'));
}

const dateText = (t) => new Intl.DateTimeFormat(t.lang === 'zh' ? 'zh-CN' : t.hreflang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  .format(new Date(`${UPDATED}T00:00:00Z`));
const updatedLine = (t) => (t.ui.updated ? html`<p class="updated">${t.ui.updated} <time datetime="${UPDATED}">${dateText(t)}</time></p>` : '');

/* ---------- varlık sürümleri (önbellek kırma) ---------- */
const CSS = await fs.readFile(at('assets/css/site.css'), 'utf8');
const JS = await fs.readFile(at('assets/js/site.js'), 'utf8');
const V = { css: hash(CSS), js: hash(JS) };

/* ---------- satır içi başlık betiği (CSP özetiyle izinli) ---------- */
// js sınıfını ekler; daha önce başka bir dil seçmiş ziyaretçiyi Türkçe sayfadan o dile taşır.
// Hedef yol, sitenin kök adresine göre hesaplanır: site hem alan adının kökünde
// (mermerugur.com.tr/) hem de bir alt klasörde (kullanici.github.io/depo/) doğru çalışır.
// Yalnızca o dilde karşılığı olan sayfalarda yönlendirir (hreflang bağlantısı yoksa durur).
const INLINE = "(function(d){var h=d.documentElement;h.className=h.className.replace('no-js','js');try{var s=localStorage.getItem('siteLanguage');if(h.getAttribute('data-lang')==='" + DEFAULT + "'&&s&&s!=='" + DEFAULT + "'){var r=d.referrer;if(!r||r.indexOf(location.origin)!==0){var l=d.querySelector('link[rel=\"alternate\"][data-lang=\"'+s+'\"]'),c=d.querySelector('link[rel=\"canonical\"]');if(l&&c){var n=function(p){return p.replace(/(index)?\\.html$/,'')},cp=n(new URL(c.href).pathname),cur=n(location.pathname);if(cur.slice(-cp.length)===cp){location.replace(cur.slice(0,cur.length-cp.length)+new URL(l.href).pathname+location.hash)}}}}}catch(e){}})(document);";
const INLINE_HASH = crypto.createHash('sha256').update(INLINE).digest('base64');
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'sha256-${INLINE_HASH}'`,
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  'frame-src https://www.google.com',
  "connect-src 'self'",
  "form-action https://wa.me https://api.whatsapp.com https://web.whatsapp.com",
  "base-uri 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');

/* ---------- görsel yardımcıları ---------- */
function srcset(ctx, id, ext) {
  const m = images.work[id];
  return (ext === 'webp' ? m.webp : m.sizes).map((w) => `${ctx.asset}assets/img/work/${id}-${w}.${ext} ${w}w`).join(', ');
}
const largestWebp = (id) => images.work[id].webp[images.work[id].webp.length - 1];
const imageUrl = (id) => `${site.domain}/assets/img/work/${id}-${largestWebp(id)}.webp`;
function picture(ctx, id, { sizes, alt, loading = 'lazy', priority = false }) {
  const m = images.work[id];
  const fallback = largestWebp(id);
  return html`<picture><source type="image/avif" srcset="${srcset(ctx, id, 'avif')}" sizes="${sizes}"><source type="image/webp" srcset="${srcset(ctx, id, 'webp')}" sizes="${sizes}"><img src="${ctx.asset}assets/img/work/${id}-${fallback}.webp" width="${m.w}" height="${m.h}" alt="${alt}" loading="${priority ? 'eager' : loading}"${raw(priority ? ' fetchpriority="high"' : ' decoding="async"')}></picture>`;
}
const itemOf = (id) => gallery.items.find((i) => i.id === id);
const captionOf = (t, id) => { const it = itemOf(id); return it ? t.captions[it.cat][it.mat] : ''; };
// Galeri bölümleri ve çalışma kodları (src/gallery.json → code). Mezarlar kişi sayısına göre ayrılır (size).
// Sıra = galerideki menü sırası
const GROUPS = { single: 'TK', double: 'ÇK', headstone: 'MT', vault: 'LH', renovation: 'YN', fountain: 'ÇŞ' };
const groupOf = (i) => i.size || i.cat;
const codeNo = (i) => Number(i.code.slice(GROUPS[groupOf(i)].length));
{
  const seen = new Set();
  for (const i of gallery.items) {
    const pre = GROUPS[groupOf(i)];
    if (!pre) throw new Error(`gallery.json: ${i.id} numaralı fotoğrafın bölümü tanınmıyor.`);
    if (!i.code || !i.code.startsWith(pre) || !/^\d+$/.test(i.code.slice(pre.length))) throw new Error(`gallery.json: ${i.id} numaralı fotoğrafın kodu "${pre}" ile başlayıp sayıyla bitmeli (örnek: ${pre}12), şu an: ${i.code}`);
    if (seen.has(i.code)) throw new Error(`gallery.json: ${i.code} kodu iki kez kullanılmış.`);
    seen.add(i.code);
  }
}
// Galeride görünme sırası: bölüm sırası, bölüm içinde kod numarası
const galleryOrder = [...gallery.items].sort((a, b) => Object.keys(GROUPS).indexOf(groupOf(a)) - Object.keys(GROUPS).indexOf(groupOf(b)) || codeNo(a) - codeNo(b));
// Bağlantı adresindeki kod: Türkçe harfsiz, küçük harf (ÇK3 → #ck3)
const codeHash = (code) => code.toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ş/g, 's');
const workOf = (t, id) => fmt(t.gallery.work, { code: itemOf(id).code });
const photoAlt = (t, id) => `${captionOf(t, id)} – ${workOf(t, id)}`;
const galleryLink = (ctx, id) => `${link(ctx, 'gallery')}#${codeHash(itemOf(id).code)}`;

const icon = (name, cls = 'icon') => raw(`<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`);
const waIcon = (cls = 'icon icon--fill') => raw(`<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-wa"/></svg>`);
const logo = (label) => raw(`<svg viewBox="0 0 1938 248" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"'}><path fill-rule="evenodd" d="${LOGO_PATH}"/></svg>`);
// Telefon numaraları satır sonunda bölünmesin ve sağdan sola metinde doğru yönde kalsın
const ltr = (s) => html`<span class="ltr-num" dir="ltr">${String(s).replace(/ /g, ' ')}</span>`;
const addressLines = (t) => t.address.lines.map((l, i) => html`${i ? raw('<br>') : ''}${l}`);

/* ---------- ortak parçalar ---------- */
function header(ctx) {
  const { t, lang, page } = ctx;
  const section = PAGES[page].service ? 'services' : null;
  const current = (p) => (p === page ? ' aria-current="page"' : p === section ? ' aria-current="true"' : '');
  return html`<header class="site-header" data-header>
<div class="wrap header-inner">
<a class="brand" href="${link(ctx, 'home')}" aria-label="${t.ui.homeLabel}">${logo()}</a>
<nav class="primary-nav" id="site-nav" aria-label="${t.ui.mainNav}">
<ul>${navOf(lang).map((p) => html`<li><a href="${link(ctx, p)}"${raw(current(p))}>${t.nav[p]}</a></li>`)}</ul>
<div class="nav-extra">
<a class="btn btn--gilt" href="${wa(t)}" target="_blank" rel="noopener">${waIcon()}${t.ui.writeWhatsapp}</a>
<a class="btn btn--ghost" href="${tel}">${icon('phone')}${ltr(t.phone)}</a>
<p>${t.facts.hours}</p>
</div>
</nav>
<div class="header-tools">
<details class="lang" data-lang-menu>
<summary>${icon('globe')}<span class="visually-hidden">${t.ui.chooseLanguage}, ${t.name}: </span>${t.code}${icon('chevD', 'icon chev')}</summary>
<ul class="lang-menu">${LANGS.map((l) => html`<li><a href="${hrefTo(lang, l, page)}" hreflang="${T[l].hreflang}" lang="${T[l].hreflang}" data-lang="${l}"${raw(l === lang ? ' aria-current="true"' : '')}>${T[l].name}</a></li>`)}</ul>
</details>
<a class="header-call" href="${tel}">${icon('phone')}${ltr(t.phone)}</a>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">${icon('menu', 'icon icon-menu')}${icon('close', 'icon icon-close')}<span class="visually-hidden">${t.ui.menu}</span></button>
</div>
</div>
</header>`;
}

function hoursStatus(t, cls = 'status') {
  const h = t.hours;
  return html`<span class="${cls}" data-open-status data-opens="${site.hours.opens}" data-closes="${site.hours.closes}" data-tz="${site.hours.timeZone}" data-text-open="${h.open + h.sep + h.closesAt}" data-text-before="${h.closed + h.sep + h.opensAt}" data-text-after="${h.closed + h.sep + h.opensTomorrow}" aria-live="polite"></span>`;
}

function contactBand(ctx) {
  const { t } = ctx;
  const cb = t.contactBand;
  return html`<section class="contact-band on-dark" aria-labelledby="cb-title">
<div class="wrap">
<h2 id="cb-title" class="display">${cb.title}</h2>
<p class="intro">${cb.text}</p>
<dl class="contact-grid">
<div><dt>${icon('phone')}${cb.phoneLabel}</dt><dd><a class="big" href="${tel}">${ltr(t.phone)}</a></dd></div>
<div><dt>${waIcon('icon icon--fill')}${cb.waLabel}</dt><dd><a class="big" href="${wa(t)}" target="_blank" rel="noopener">${cb.waAction}</a></dd></div>
<div><dt>${icon('pin')}${t.address.label}</dt><dd><address>${addressLines(t)}</address><div class="acts"><a class="link" href="${site.maps.directions}" target="_blank" rel="noopener">${t.ui.directions}</a><a class="link" href="${site.maps.place}" target="_blank" rel="noopener">${t.ui.openMaps}</a></div></dd></div>
<div><dt>${icon('clock')}${t.hours.label}</dt><dd>${t.hours.value}<br>${hoursStatus(t)}</dd></div>
</dl>
</div>
</section>`;
}

function footer(ctx) {
  const { t, lang, page } = ctx;
  const svc = SERVICE_IDS.filter((id) => has(lang, `svc-${id}`));
  const pages = [...navOf(lang), ...GUIDES.filter((g) => g !== 'faq' && has(lang, g))];
  return html`<footer class="site-footer">
<div class="wrap">
<div class="footer-top${svc.length ? ' footer-top--wide' : ''}">
<div class="footer-brand">${logo(t.brand)}<p>${t.footer.tagline}</p></div>
<nav aria-labelledby="ft-pages"><h2 id="ft-pages">${t.footer.pages}</h2><ul>${pages.map((p) => html`<li><a href="${link(ctx, p)}">${p === 'faq' ? labelOf(t, p) : t.nav[p] || labelOf(t, p)}</a></li>`)}</ul></nav>
${svc.length ? html`<nav aria-labelledby="ft-svc"><h2 id="ft-svc">${t.footer.services}</h2><ul>${svc.map((id) => html`<li><a href="${link(ctx, `svc-${id}`)}">${serviceOf(t, id).title}</a></li>`)}</ul></nav>` : ''}
<div><h2>${t.footer.contact}</h2><address><a href="${tel}">${ltr(t.phone)}</a><br><a href="${wa(t)}" target="_blank" rel="noopener">WhatsApp</a><br>${addressLines(t)}<br>${t.hours.value}</address></div>
<nav class="footer-langs" aria-labelledby="ft-langs"><h2 id="ft-langs">${t.footer.languages}</h2><ul>${LANGS.map((l) => html`<li><a href="${hrefTo(lang, l, page)}" hreflang="${T[l].hreflang}" lang="${T[l].hreflang}" data-lang="${l}"${raw(l === lang ? ' aria-current="true"' : '')}>${T[l].name}</a></li>`)}</ul></nav>
</div>
<div class="footer-bottom"><p>© <span data-year>${YEAR}</span> ${t.brand}. ${t.footer.rights}</p></div>
</div>
</footer>`;
}

function chrome(ctx) {
  const { t } = ctx;
  return html`<aside aria-label="${t.ui.quickContact}">
<div class="action-bar" data-action-bar>
<a class="btn btn--ghost" href="${tel}">${icon('phone')}${t.ui.call}</a>
<a class="btn btn--gilt" href="${wa(t)}" target="_blank" rel="noopener">${waIcon()}${t.ui.whatsapp}</a>
</div>
<a class="wa-float" data-wa-float href="${wa(t)}" target="_blank" rel="noopener" aria-label="${t.ui.whatsappFloat}">${waIcon()}</a>
</aside>`;
}

// Sayfa konumu: Ana sayfa / (Hizmetler /) Sayfa
function trailOf(ctx) {
  const { t, page } = ctx;
  const home = { label: t.nav.home, page: 'home' };
  if (page === 'home') return [home];
  if (PAGES[page].service) return [home, { label: t.nav.services, page: 'services' }, { label: labelOf(t, page), page }];
  return [home, { label: labelOf(t, page), page }];
}

function crumbs(ctx) {
  const { t } = ctx;
  const trail = trailOf(ctx);
  return html`<nav class="crumbs" aria-label="${t.ui.breadcrumb}"><ol>${trail.map((c, i) => (i < trail.length - 1 ? html`<li><a href="${link(ctx, c.page)}">${c.label}</a></li>` : html`<li aria-current="page">${c.label}</li>`))}</ol></nav>`;
}

function pageHero(ctx, { title, lead, extra = '' }) {
  return html`<section class="page-hero" aria-labelledby="page-title">
<div class="wrap">
${crumbs(ctx)}
<h1 id="page-title" class="display">${title}</h1>
<p class="lead">${lead}</p>
${extra}
</div>
</section>`;
}

const contactActions = (t) => html`<div class="hero-actions page-actions">
<a class="btn btn--gilt" href="${wa(t)}" target="_blank" rel="noopener">${waIcon()}${t.ui.writeWhatsapp}</a>
<a class="btn btn--ghost" href="${tel}">${icon('phone')}<span>${t.ui.call}</span> <span class="num">${ltr(t.phone)}</span></a>
</div>`;

// Görünür soru-cevap listesi (sorular başlık, cevaplar paragraf)
const qaList = (ctx, items) => html`<div class="qa-list">${items.map((q) => html`<div class="qa"${raw(q.id ? ` id="${esc(q.id)}"` : '')}><h3>${q.q}</h3>${list(q.a).map((p) => html`<p>${rich(ctx, p)}</p>`)}</div>`)}</div>`;

const allQuestions = (t) => (t.faqPage ? t.faqPage.groups.flatMap((g) => g.items) : []);

// Ana sayfa ve hizmetler sayfasında SSS'den seçilmiş birkaç soru (açılır kapanır)
function faqTeaser(ctx, cls = '') {
  const { t, lang } = ctx;
  const tz = t.faqTeaser;
  if (!tz || !has(lang, 'faq')) return '';
  const all = allQuestions(t);
  const items = tz.ids.map((id) => {
    const q = all.find((x) => x.id === id);
    if (!q) throw new Error(`faqTeaser: "${id}" sorusu faqPage içinde yok (${lang}).`);
    return q;
  });
  const guides = GUIDES.filter((g) => g !== 'faq' && has(lang, g));
  return html`<section class="section${cls}" aria-labelledby="fq-title">
<div class="wrap">
<div class="section-head section-head--split"><h2 id="fq-title" class="display">${tz.title}</h2><div><p>${tz.text}</p><a class="link" href="${link(ctx, 'faq')}">${tz.more}</a></div></div>
<div class="faq">${items.map((q) => html`<details><summary>${q.q}${icon('plus')}</summary><div class="answer">${list(q.a).map((p) => html`<p>${rich(ctx, p)}</p>`)}</div></details>`)}</div>
${guides.length ? html`<ul class="guide-links">${guides.map((g) => html`<li><a class="link" href="${link(ctx, g)}">${labelOf(t, g)}</a></li>`)}</ul>` : ''}
</div>
</section>`;
}

/* ---------- konum ve doğrulama etiketleri ---------- */
// Konum etiketleri (Bing ve bazı yerel arama araçları kullanır)
const GEO_META = [
  `<meta name="geo.region" content="${site.address.country}-34">`,
  `<meta name="geo.placename" content="${esc(`${site.address.district}, ${site.address.city}`)}">`,
  `<meta name="geo.position" content="${site.geo.lat};${site.geo.lng}">`,
  `<meta name="ICBM" content="${site.geo.lat}, ${site.geo.lng}">`,
].join('\n');
// Arama motoru doğrulama kodları: src/site.json → verification (boş olanlar yazılmaz)
const VERIFY_TAGS = { google: 'google-site-verification', bing: 'msvalidate.01', yandex: 'yandex-verification', baidu: 'baidu-site-verification' };
const VERIFY_META = Object.entries(VERIFY_TAGS)
  .filter(([k]) => site.verification && String(site.verification[k] || '').trim())
  .map(([k, name]) => `<meta name="${name}" content="${esc(String(site.verification[k]).trim())}">`)
  .join('\n');

/* ---------- yapılandırılmış veri ---------- */
// İstanbul dışındaki hizmet bölgesi: Türkiye'nin tamamı (işletme ve hizmetlerin areaServed alanı).
// Yurt dışı yalnızca talep doğrultusunda yapıldığı için burada bölge olarak sayılmaz; metinlerde anlatılır.
const AREA_WIDE = [{ '@type': 'Country', name: 'Türkiye', alternateName: 'Turkey' }];
function jsonLd(ctx) {
  const { t, lang, page } = ctx;
  const id = (s) => `${site.domain}/#${s}`;
  const pageUrl = absUrl(lang, page);
  const meta = metaOf(t, page);
  const cem = site.cemetery;
  const cemetery = {
    '@type': 'Cemetery',
    '@id': id('karacaahmet'),
    name: cem.name,
    alternateName: cem.alternateName,
    address: { '@type': 'PostalAddress', addressLocality: cem.district, addressRegion: cem.city, addressCountry: 'TR' },
    sameAs: cem.sameAs,
  };
  // LocalBusiness, schema.org'da Organization'ın alt türüdür; iki tür birlikte yazılır
  const business = {
    '@type': ['LocalBusiness', 'Organization'],
    '@id': id('business'),
    name: site.name,
    // Aramalarda Türkçe karakter olmadan da yazılır ("Ugur Mermer"); Arapçada marka adı Arap harfleriyle
    alternateName: [...new Set([...list(site.alternateNames), t.brand].filter((n) => n && n !== site.name))],
    additionalType: ['http://www.productontology.org/id/Headstone', 'http://www.productontology.org/id/Stonemasonry'],
    description: plain(t.summary || t.meta.home.description),
    slogan: t.home.hero.title,
    url: `${site.domain}/`,
    telephone: site.phoneE164,
    image: [`${site.domain}/assets/img/og-image.jpg`, imageUrl(41), imageUrl(7)],
    logo: { '@type': 'ImageObject', '@id': id('logo'), url: `${site.domain}/assets/icons/icon-512.png`, width: 512, height: 512 },
    foundingDate: String(site.founded),
    contactPoint: { '@type': 'ContactPoint', telephone: site.phoneE164, contactType: 'customer service', url: wa(t) },
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.address.street,
      addressLocality: site.address.district,
      addressRegion: site.address.city,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng },
    hasMap: site.maps.place,
    sameAs: [site.maps.place],
    openingHoursSpecification: [{
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: site.hours.opens,
      closes: site.hours.closes,
    }],
    // Merkez Karacaahmet (Üsküdar, İstanbul); hizmet bölgesi Türkiye'nin her yeri ve yurt dışı
    areaServed: [
      { '@type': 'City', name: 'İstanbul' },
      { '@type': 'AdministrativeArea', name: 'Üsküdar' },
      { '@id': id('karacaahmet') },
      ...AREA_WIDE,
    ],
    ...(t.knowsAbout ? { knowsAbout: t.knowsAbout } : {}),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: t.nav.services,
      itemListElement: t.serviceList.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title, description: s.short, url: svcUrl(lang, s.id) } })),
    },
  };
  const website = {
    '@type': 'WebSite',
    '@id': id('website'),
    url: `${site.domain}/`,
    name: site.name,
    alternateName: [...list(site.alternateNames), site.domain.replace(/^https?:\/\//, '')],
    description: t.footer.tagline,
    inLanguage: LANGS.map((l) => T[l].hreflang),
    publisher: { '@id': id('business') },
  };
  // Sayfanın ana görseli: hizmet ve bilgi sayfalarında o sayfanın kendi fotoğrafı
  const pageConf = PAGES[page].service ? site.services[PAGES[page].service] : site.pages[page];
  const mainPhoto = pageConf ? [pageConf.image, ...list(pageConf.photos)].find((x) => x != null) : null;
  const primaryImage = mainPhoto != null
    ? { '@type': 'ImageObject', url: imageUrl(mainPhoto), width: largestWebp(mainPhoto), height: Math.round((images.work[mainPhoto].h * largestWebp(mainPhoto)) / images.work[mainPhoto].w) }
    : { '@type': 'ImageObject', url: `${site.domain}/assets/img/og-image.jpg`, width: 1200, height: 630 };
  const typeByPage = {
    home: 'WebPage',
    gallery: 'ImageGallery',
    services: has(lang, 'faq') || !t.services.faq ? 'CollectionPage' : 'FAQPage',
    contact: 'ContactPage',
    faq: 'FAQPage',
    prices: 'WebPage',
    karacaahmet: 'WebPage',
  };
  const webpage = {
    '@type': typeByPage[page] || 'WebPage',
    '@id': `${pageUrl}#webpage`,
    url: pageUrl,
    name: meta.title,
    description: meta.description,
    inLanguage: t.hreflang,
    isPartOf: { '@id': id('website') },
    about: { '@id': id('business') },
    primaryImageOfPage: primaryImage,
    dateModified: UPDATED,
  };
  const graph = [business, cemetery, website, webpage];
  if (page === 'home') webpage.mainEntity = { '@id': id('business') };
  if (page !== 'home') {
    webpage.breadcrumb = { '@id': `${pageUrl}#breadcrumb` };
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
      itemListElement: trailOf(ctx).map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, item: absUrl(lang, c.page) })),
    });
  }
  const question = (q) => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: list(q.a).map(plain).join(' ') } });
  if (page === 'services' && !has(lang, 'faq') && t.services.faq) webpage.mainEntity = t.services.faq.items.map(question);
  if (page === 'faq') webpage.mainEntity = allQuestions(t).map(question);
  // Hizmet ve rehber sayfalarının altındaki "Sık sorulanlar" bölümü (yalnızca o sayfaya özgü sorular)
  const pageData = dataOf(t, page);
  if (page !== 'faq' && pageData && Array.isArray(pageData.faq) && pageData.faq.length) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${pageUrl}#sorular`,
      url: pageUrl,
      name: pageData.faqTitle || t.ui.questions,
      inLanguage: t.hreflang,
      isPartOf: { '@id': `${pageUrl}#webpage` },
      about: { '@id': id('business') },
      mainEntity: pageData.faq.map(question),
    });
  }
  if (page === 'karacaahmet') webpage.about = [{ '@id': id('business') }, { '@id': id('karacaahmet') }];
  const svcId = PAGES[page].service;
  if (svcId) {
    const s = serviceOf(t, svcId);
    const d = dataOf(t, page);
    const conf = site.services[svcId];
    const photos = [conf.image, ...list(conf.photos)].filter((x) => x != null);
    graph.push({
      '@type': 'Service',
      '@id': `${pageUrl}#service`,
      name: s.title,
      serviceType: s.title,
      description: plain(d.lead),
      url: pageUrl,
      provider: { '@id': id('business') },
      areaServed: [{ '@type': 'City', name: 'İstanbul' }, { '@id': id('karacaahmet') }, ...AREA_WIDE],
      ...(photos.length ? { image: [...new Set(photos)].map(imageUrl) } : {}),
    });
    webpage.mainEntity = { '@id': `${pageUrl}#service` };
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

/* ---------- sayfa iskeleti ---------- */
function layout(ctx, body, { extraEnd = '' } = {}) {
  const { t, lang, page, asset } = ctx;
  const meta = metaOf(t, page);
  const canonical = absUrl(lang, page);
  const preloads = [];
  if (lang === 'ar') preloads.push('noto-naskh-arabic.woff2');
  else if (lang !== 'zh') preloads.push('commissioner-latin.woff2');
  if (lang === 'ru') preloads.push('commissioner-cyrillic.woff2');
  const alts = langsOf(page);
  const ogLocales = alts.filter((l) => l !== lang).map((l) => T[l].locale);
  const bodyClass = PAGES[page].service || (GUIDES.includes(page) && page !== 'faq') ? `page-${page} page-article` : `page-${page}`;
  return `<!doctype html>
<!-- Website designed by Burak Efe & burakefecontact@gmail.com -->
<html lang="${t.hreflang}" dir="${t.dir}" data-lang="${lang}" data-wa-first="${esc(WA_FIRST)}" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
<link rel="canonical" href="${canonical}">
${alts.length > 1 ? alts.map((l) => `<link rel="alternate" hreflang="${T[l].hreflang}" data-lang="${l}" href="${absUrl(l, page)}">`).join('\n') : `<link rel="alternate" hreflang="${t.hreflang}" data-lang="${lang}" href="${canonical}">`}
${alts.includes(DEFAULT) ? `<link rel="alternate" hreflang="x-default" href="${absUrl(DEFAULT, page)}">` : ''}
<meta name="theme-color" content="#17191b">
${GEO_META}
${VERIFY_META}
<script>${INLINE}</script>
${preloads.map((f) => `<link rel="preload" href="${asset}assets/fonts/${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="${asset}assets/css/site.css?v=${V.css}">
<script src="${asset}assets/js/site.js?v=${V.js}" defer></script>
<link rel="icon" href="${asset}favicon.ico" sizes="32x32">
<link rel="icon" href="${asset}assets/icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${asset}assets/icons/apple-touch-icon.png">
<link rel="manifest" href="${asset}site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:locale" content="${t.locale}">
${ogLocales.map((l) => `<meta property="og:locale:alternate" content="${l}">`).join('\n')}
<meta property="og:image" content="${site.domain}/assets/img/og-image.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.meta.ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${jsonLd(ctx)}</script>
</head>
<body class="${bodyClass}">
${sprite(['phone', 'clock', 'pin', 'layers', 'globe', 'menu', 'close', 'chevL', 'chevR', 'chevD', 'plus', 'route', 'map', 'headstone', 'grave', 'repair', 'clean', 'vault', 'fountain'])}
<a class="skip" href="#main">${esc(t.ui.skip)}</a>
${out(header(ctx))}
<main id="main" tabindex="-1">
${out(body)}
</main>
${out(footer(ctx))}
${out(chrome(ctx))}
${out(extraEnd)}
</body>
</html>
`.replace(/\n{2,}/g, '\n');
}

/* ---------- sayfalar ---------- */
// Fotoğraf görüntüleyici: galeri, anasayfa ve hizmet sayfaları ortak (site.js → createViewer)
function lightbox(ctx) {
  const { t } = ctx;
  const g = t.gallery;
  const lb = g.lightbox;
  return html`<dialog class="lightbox" data-lightbox tabindex="-1" aria-label="${lb.label}" data-counter="${lb.counter}" data-work="${g.work}" data-page-url="${absUrl(t.lang, 'gallery')}" data-ask="${waUrl('')}" data-ask-text="${attrText(waMessage(t.lang, lb.askText))}">
<div class="lb-top"><span class="lb-counter" data-lb-counter></span><button class="lb-btn" type="button" data-lb-close aria-label="${lb.close}">${icon('close')}</button></div>
<div class="lb-stage" data-lb-stage>
<picture><source type="image/avif" data-lb-avif sizes="100vw"><source type="image/webp" data-lb-webp sizes="100vw"><img data-lb-img src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt=""></picture>
<button class="lb-btn lb-prev" type="button" data-lb-prev aria-label="${lb.prev}">${icon('chevL')}</button>
<button class="lb-btn lb-next" type="button" data-lb-next aria-label="${lb.next}">${icon('chevR')}</button>
</div>
<div class="lb-bottom"><p class="lb-caption"><strong data-lb-caption></strong></p><a class="btn btn--gilt" data-lb-ask href="${wa(t)}" target="_blank" rel="noopener">${waIcon()}${lb.ask}</a></div>
</dialog>`;
}
// Görüntüleyicinin küçük resmin bağlantısından okuduğu bilgiler
const viewerData = (t, id) => html`data-id="${id}" data-code="${itemOf(id).code}" data-hash="${codeHash(itemOf(id).code)}" data-caption="${captionOf(t, id)}" data-w="${images.work[id].w}" data-h="${images.work[id].h}"`;

function homePage(ctx) {
  const { t, asset } = ctx;
  const h = t.home;
  const hero = images.hero;
  const heroSet = (name, ext) => hero[name].sizes.map((w) => `${asset}assets/img/hero/${name}-${w}.${ext} ${w}w`).join(', ');
  const featured = gallery.featured;
  return html`<section class="hero" aria-labelledby="hero-title">
<picture class="hero-media">
<source media="(max-width: 47.99rem)" type="image/avif" srcset="${heroSet('hero-mobile', 'avif')}" sizes="100vw">
<source media="(max-width: 47.99rem)" type="image/webp" srcset="${heroSet('hero-mobile', 'webp')}" sizes="100vw">
<source type="image/avif" srcset="${heroSet('hero', 'avif')}" sizes="100vw">
<source type="image/webp" srcset="${heroSet('hero', 'webp')}" sizes="100vw">
<img src="${asset}assets/img/hero/hero-1280.webp" width="${hero.hero.w}" height="${hero.hero.h}" alt="${h.hero.imageAlt}" fetchpriority="high">
</picture>
<div class="wrap">
<div class="hero-content">
<p class="hero-kicker">${h.hero.kicker}</p>
<h1 id="hero-title" class="hero-title display">${h.hero.title}</h1>
<div class="hero-lead">${list(h.hero.lead).map((p) => html`<p>${rich(ctx, p)}</p>`)}</div>
<div class="hero-actions">
<a class="btn btn--gilt" href="${wa(t)}" target="_blank" rel="noopener">${waIcon()}${t.ui.writeWhatsapp}</a>
<a class="btn btn--ghost" href="${tel}">${icon('phone')}<span>${t.ui.call}</span> <span class="num">${ltr(t.phone)}</span></a>
</div>
<ul class="hero-facts">
<li>${icon('clock')}${t.facts.hours}</li>
<li>${icon('pin')}${t.facts.place}</li>
<li>${icon('layers')}${t.facts.stone}</li>
</ul>
</div>
</div>
</section>

<section class="section" aria-labelledby="work-title">
<div class="wrap">
<div class="section-head section-head--split">
<h2 id="work-title" class="display">${h.work.title}</h2>
<div><p>${h.work.text}</p></div>
</div>
<ul class="work-grid" data-photos>
${featured.map((id) => html`<li class="work-item"><a href="${galleryLink(ctx, id)}" ${viewerData(t, id)}><span class="frame tablet cover">${picture(ctx, id, { sizes: '(min-width: 76rem) 390px, (min-width: 48rem) calc(33vw - 2.25rem), calc(50vw - 1.75rem)', alt: photoAlt(t, id) })}</span><span class="cap"><b>${t.gallery.filters[groupOf(itemOf(id))]}</b> <span class="cap-code" aria-hidden="true">${workOf(t, id)}</span></span></a></li>`)}
</ul>
<p class="work-foot"><a class="link" href="${link(ctx, 'gallery')}">${h.work.more} (${fmt(h.work.count, { n: gallery.items.length })})</a></p>
</div>
</section>

<section class="section section--raised" aria-labelledby="svc-title">
<div class="wrap">
<div class="section-head section-head--split">
<h2 id="svc-title" class="display">${h.services.title}</h2>
<div><p>${h.services.text}</p><a class="link" href="${link(ctx, 'services')}">${h.services.more}</a></div>
</div>
<ul class="svc-grid">
${t.serviceList.map((s) => html`<li><a class="svc-card" href="${svcLink(ctx, s.id)}"><span class="badge tablet" aria-hidden="true">${icon(SERVICE_ICON[s.id])}</span><h3>${s.title}</h3><p>${s.short}</p></a></li>`)}
</ul>
</div>
</section>

<section class="section" aria-labelledby="about-title">
<div class="wrap about">
<div class="about-media tablet cover">${picture(ctx, site.aboutImage, { sizes: '(min-width: 34rem) 480px, calc(100vw - 2.5rem)', alt: h.about.imageAlt })}</div>
<div class="about-text">
<h2 id="about-title" class="display">${h.about.title}</h2>
${h.about.paragraphs.map((p) => html`<p>${rich(ctx, p)}</p>`)}
<dl class="points">${h.about.points.map((p) => html`<div><dt>${p.title}</dt><dd>${p.text}</dd></div>`)}</dl>
</div>
</div>
</section>

${faqTeaser(ctx, ' section--raised')}

<section class="section${has(ctx.lang, 'faq') ? '' : ' section--raised'}" aria-labelledby="process-title">
<div class="wrap">
<div class="section-head"><h2 id="process-title" class="display">${h.process.title}</h2></div>
<ol class="steps">${h.process.steps.map((s) => html`<li><h3>${s.title}</h3><p>${s.text}</p></li>`)}</ol>
</div>
</section>

${contactBand(ctx)}`;
}

// Hizmetler sayfasında her hizmetin "Galeride örnekleri görün" bağlantısının açtığı galeri bölümü
const SERVICE_GALLERY = { 'mezar-tasi': 'headstone', 'komple-mezar': 'single', onarim: 'renovation', temizlik: 'renovation', lahit: 'vault', cesme: 'fountain' };

function servicesPage(ctx) {
  const { t, lang } = ctx;
  const s = t.services;
  const jump = html`<nav aria-label="${s.jump}"><ul class="jump">${t.serviceList.map((x) => html`<li><a href="#${x.id}">${x.title}</a></li>`)}</ul></nav>`;
  const media = (x, i) => {
    const conf = site.services[x.id] || {};
    if (!conf.image) {
      return html`<figure class="svc-media"><div class="frame tablet diagram">${raw(VAULT_DIAGRAM.replace('%TITLE%', esc(x.imageAlt)))}</div></figure>`;
    }
    const ba = itemOf(conf.image)?.cat === 'renovation';
    return html`<figure class="svc-media"><div class="frame tablet">${picture(ctx, conf.image, { sizes: '(min-width: 34rem) 480px, calc(100vw - 2.5rem)', alt: x.imageAlt, priority: i === 0 })}</div>${ba ? html`<figcaption>${s.beforeAfter}</figcaption>` : ''}</figure>`;
  };
  // SSS sayfası olan dillerde seçilmiş sorular; olmayanlarda (yeni eklenen bir dil gibi) services.faq listesi
  const faqBlock = has(lang, 'faq')
    ? faqTeaser(ctx)
    : !s.faq ? '' : html`<section class="section" aria-labelledby="faq-title">
<div class="wrap">
<div class="section-head"><h2 id="faq-title" class="display">${s.faq.title}</h2></div>
<div class="faq">${s.faq.items.map((f) => html`<details><summary>${f.q}${icon('plus')}</summary><div class="answer"><p>${rich(ctx, f.a)}</p></div></details>`)}</div>
</div>
</section>`;
  return html`${pageHero(ctx, { title: s.title, lead: s.lead, extra: html`${updatedLine(t)}${jump}` })}

<section class="section">
<div class="wrap svc-rows">
${t.serviceList.map((x, i) => html`<article class="svc-row" id="${x.id}" aria-labelledby="${x.id}-title">
${media(x, i)}
<div class="svc-body">
<h2 id="${x.id}-title" class="display">${x.title}</h2>
<p>${x.text}</p>
<ul class="ticks">${x.points.map((p) => html`<li>${p}</li>`)}</ul>
<div class="svc-links">${has(lang, `svc-${x.id}`) ? html`<a class="link" href="${link(ctx, `svc-${x.id}`)}">${fmt(t.ui.detailsFor, { service: x.title })}</a>` : ''}${SERVICE_GALLERY[x.id] && s.galleryLink ? html`<a class="link" href="${link(ctx, 'gallery')}#${SERVICE_GALLERY[x.id]}">${s.galleryLink}</a>` : ''}<a class="link" href="${wa(t, fmt(s.askText, { service: x.title }))}" target="_blank" rel="noopener">${waIcon()}${s.ask}</a></div>
</div>
</article>`)}
</div>
</section>

<section class="section section--raised" aria-labelledby="mat-title">
<div class="wrap">
<div class="section-head"><h2 id="mat-title" class="display">${s.materials.title}</h2><p>${s.materials.text}</p></div>
<div class="materials">${s.materials.items.map((m, i) => html`<div class="material"><div class="swatch tablet cover">${picture(ctx, site.materialImages[i], { sizes: '144px', alt: captionOf(t, site.materialImages[i]) })}</div><div><h3>${m.name}</h3><p>${m.text}</p></div></div>`)}</div>
</div>
</section>

${faqBlock}

${contactBand(ctx)}`;
}

function galleryPage(ctx) {
  const { t, asset } = ctx;
  const g = t.gallery;
  const PAGE = 24;
  // "Tümü" en sağda; sayfa açılınca seçili bölüm yine en soldaki (Tek kişilik mezarlar)
  const filters = [...Object.keys(GROUPS), 'all'];
  const first = filters[0];
  const count = (f) => (f === 'all' ? gallery.items.length : gallery.items.filter((i) => groupOf(i) === f).length);
  // "Tümü" sırası: her bölümden sırayla birer fotoğraf (TK1, ÇK1, MT1, LH1, YN1, ÇŞ1, TK2, ÇK2…);
  // fotoğrafı biten bölüm atlanır. Bölüm içinde önem sırası = kod numarası.
  const groupKeys = Object.keys(GROUPS);
  const allRank = (it) => {
    const k = gallery.items.filter((x) => groupOf(x) === groupOf(it) && codeNo(x) < codeNo(it)).length;
    return k * groupKeys.length + groupKeys.indexOf(groupOf(it));
  };
  const firstPage = Math.min(PAGE, count(first));
  const body = html`${pageHero(ctx, { title: g.title, lead: g.lead })}

<section class="section section--tight">
<div class="wrap">
<div class="gallery-search">
<label class="visually-hidden" for="gallery-q">${g.searchLabel}</label>
<span class="gallery-search-icon" aria-hidden="true">${raw('<svg class="icon" viewBox="0 0 24 24" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m15.5 15.5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>')}</span>
<input id="gallery-q" type="search" data-gallery-search placeholder="${g.searchPlaceholder}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
<button class="gallery-search-clear" type="button" data-search-clear hidden aria-label="${g.clearSearch}">${icon('close')}</button>
</div>
<div class="filters" role="group" aria-label="${g.filterLabel}">
${filters.map((f) => html`<button type="button" data-filter="${f}" aria-pressed="${f === first ? 'true' : 'false'}">${g.filters[f]}<span class="count">${count(f)}</span></button>`)}
</div>
<p class="gallery-note">${waIcon()}<span>${g.note}</span></p>
<ul class="gallery-grid" data-gallery data-default="${first}" data-page-size="${PAGE}" data-shown="${g.shown}" data-empty="${g.noResults}">
${galleryOrder.map((it) => {
    const cap = t.captions[it.cat][it.mat];
    const work = fmt(g.work, { code: it.code });
    const full = `${cap} – ${work}`;
    const big = largestWebp(it.id);
    const k = gallery.items.filter((x) => groupOf(x) === groupOf(it) && codeNo(x) < codeNo(it)).length; // bölüm içindeki sırası
    const shownFirst = groupOf(it) === first && k < PAGE;
    return html`<li data-cat="${groupOf(it)}" data-rank="${allRank(it)}" data-search="${it.code} ${cap} ${g.filters[groupOf(it)]} ${g.keywords?.[groupOf(it)] || ''}"${raw(shownFirst ? '' : ' class="is-hidden"')}><a class="g-item cover" href="${asset}assets/img/work/${it.id}-${big}.webp" ${viewerData(t, it.id)} aria-label="${fmt(g.open, { caption: full })}">${picture(ctx, it.id, { sizes: '(min-width: 76rem) 290px, (min-width: 72rem) calc(25vw - 2rem), (min-width: 48rem) calc(33vw - 2rem), calc(50vw - 1.5rem)', alt: full, loading: shownFirst && k < 4 ? 'eager' : 'lazy', priority: shownFirst && k === 0 })}<span class="no" aria-hidden="true">${work}</span></a></li>`;
  })}
</ul>
<div class="gallery-foot"><p data-gallery-status aria-live="polite">${fmt(g.shown, { shown: firstPage, total: count(first) })}</p><button class="btn btn--line" type="button" data-more>${g.loadMore}</button></div>
${g.about ? html`<div class="gallery-about">${list(g.about).map((p) => html`<p>${rich(ctx, fmt(p, { n: gallery.items.length }))}</p>`)}</div>` : ''}
</div>
</section>

${contactBand(ctx)}`;
  return { body, extraEnd: lightbox(ctx) };
}

function contactPage(ctx) {
  const { t, lang } = ctx;
  const c = t.contact;
  const cp = c.composer;
  const m = c.map;
  return html`${pageHero(ctx, { title: c.title, lead: c.lead })}

<section class="section">
<div class="wrap">
<div class="contact-layout">
<dl class="contact-list">
<div><dt>${icon('phone')}${c.phone.label}</dt><dd><a class="big" href="${tel}">${ltr(t.phone)}</a></dd><dd><a class="link" href="${tel}">${c.phone.action}</a></dd></div>
<div><dt>${waIcon()}${c.whatsapp.label}</dt><dd><a class="big" href="${wa(t)}" target="_blank" rel="noopener">${ltr(site.phoneIntl)}</a></dd><dd><a class="link" href="${wa(t)}" target="_blank" rel="noopener">${c.whatsapp.action}</a></dd></div>
<div><dt>${icon('pin')}${t.address.label}</dt><dd><address>${addressLines(t)}</address><div class="acts"><a class="link" href="${site.maps.directions}" target="_blank" rel="noopener">${t.ui.directions}</a><a class="link" href="${site.maps.place}" target="_blank" rel="noopener">${t.ui.openMaps}</a></div></dd></div>
<div><dt>${icon('clock')}${t.hours.label}</dt><dd class="value">${t.hours.value}</dd><dd>${hoursStatus(t)}</dd></div>
</dl>

<form class="composer" action="https://wa.me/${site.whatsapp}" method="get" target="_blank" data-composer data-wa="https://wa.me/${site.whatsapp}" data-greeting="${attrText(waMessage(lang, cp.greeting))}" data-name-line="${cp.nameLine}" data-topic-line="${cp.topicLine}" data-cemetery-line="${cp.cemeteryLine}">
<h2 class="display">${cp.title}</h2>
<p>${cp.text}</p>
<div class="field-row">
<div class="field"><label for="f-name">${cp.name} <span class="opt">(${cp.optional})</span></label><input id="f-name" type="text" autocomplete="name" maxlength="80"></div>
<div class="field"><label for="f-topic">${cp.topic}</label><select id="f-topic"><option value="">—</option>${t.serviceList.map((s) => html`<option>${s.title}</option>`)}<option value="">${cp.topicOther}</option></select></div>
</div>
<div class="field"><label for="f-cem">${cp.cemetery} <span class="opt">(${cp.optional})</span></label><input id="f-cem" type="text" maxlength="120" placeholder="${cp.cemeteryPlaceholder}"></div>
<div class="field"><label for="f-msg">${cp.message}</label><textarea id="f-msg" name="text" rows="4" maxlength="1200" placeholder="${cp.messagePlaceholder}"></textarea></div>
<button class="btn btn--gilt" type="submit">${waIcon()}${cp.submit}</button>
</form>
</div>

<section class="map-block" aria-labelledby="map-title">
<h2 id="map-title" class="display">${m.title}</h2>
<p>${rich(ctx, m.text)}</p>
<div class="map-frame" data-map data-src="${mapsEmbed(lang)}" data-title="${m.frameTitle}">
<div class="map-facade">
${icon('pin', 'icon pin')}
<address>${addressLines(t)}</address>
<div class="acts"><button class="btn btn--ink" type="button" data-map-load>${icon('map')}${m.load}</button><a class="btn btn--line" href="${site.maps.directions}" target="_blank" rel="noopener">${icon('route')}${t.ui.directions}</a></div>
<small>${m.note}</small>
</div>
</div>
</section>
</div>
</section>`;
}

/* ---------- SSS sayfası ---------- */
function faqPage(ctx) {
  const { t } = ctx;
  const f = t.faqPage;
  const jump = html`<nav aria-label="${f.jump}"><ul class="jump">${f.groups.map((g) => html`<li><a href="#${g.id}">${g.title}</a></li>`)}</ul></nav>`;
  return html`${pageHero(ctx, { title: f.title, lead: f.lead, extra: html`${updatedLine(t)}${jump}` })}

<div class="section">
<div class="wrap faq-page">
${f.groups.map((g) => html`<section class="qa-group" id="${g.id}" aria-labelledby="${g.id}-h">
<h2 id="${g.id}-h" class="display">${g.title}</h2>
${qaList(ctx, g.items)}
</section>`)}
</div>
</div>

${contactBand(ctx)}`;
}

/* ---------- hizmet ve bilgi sayfaları (makale düzeni) ---------- */
function sectionBlock(ctx, s) {
  const { t } = ctx;
  const figure = s.figure === 'vault'
    ? html`<figure class="diagram-fig"><div class="frame tablet diagram">${raw(VAULT_DIAGRAM.replace('%TITLE%', esc(s.figcaption || '')))}</div>${s.figcaption ? html`<figcaption>${s.figcaption}</figcaption>` : ''}</figure>`
    : '';
  const table = s.table ? html`<div class="table-wrap" tabindex="0" role="region" aria-label="${s.table.caption || s.h}"><table>${s.table.caption ? html`<caption>${s.table.caption}</caption>` : ''}<thead><tr>${s.table.head.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead><tbody>${s.table.rows.map((r) => html`<tr>${r.map((c, j) => (j === 0 ? html`<th scope="row">${rich(ctx, c)}</th>` : html`<td>${rich(ctx, c)}</td>`))}</tr>`)}</tbody></table></div>` : '';
  void t;
  return html`<section class="prose-block" id="${s.id}" aria-labelledby="${s.id}-h">
<h2 id="${s.id}-h" class="display">${s.h}</h2>
${list(s.p).map((p) => html`<p>${rich(ctx, p)}</p>`)}
${s.ul ? html`<ul class="ticks">${s.ul.map((li) => html`<li>${rich(ctx, li)}</li>`)}</ul>` : ''}
${s.ol ? html`<ol class="num-list">${s.ol.map((li) => html`<li>${rich(ctx, li)}</li>`)}</ol>` : ''}
${table}
${list(s.after).map((p) => html`<p>${rich(ctx, p)}</p>`)}
${figure}
</section>`;
}

function photoStrip(ctx, ids, title) {
  const { t } = ctx;
  return html`<section class="section section--raised" aria-labelledby="ph-title">
<div class="wrap">
<div class="section-head section-head--split"><h2 id="ph-title" class="display">${title}</h2><div><p>${t.ui.photosText}</p><a class="link" href="${link(ctx, 'gallery')}">${t.ui.allPhotos}</a></div></div>
<ul class="photo-strip" data-photos>${ids.map((id) => html`<li><a class="frame tablet cover" href="${galleryLink(ctx, id)}" ${viewerData(t, id)}>${picture(ctx, id, { sizes: '(min-width: 76rem) 380px, (min-width: 48rem) calc(33vw - 2rem), calc(50vw - 1.5rem)', alt: photoAlt(t, id) })}</a></li>`)}</ul>
</div>
</section>`;
}

function related(ctx) {
  const { t, lang, page } = ctx;
  const others = t.serviceList.filter((s) => `svc-${s.id}` !== page);
  const guides = GUIDES.filter((g) => g !== page && has(lang, g));
  return html`<section class="section" aria-labelledby="rel-title">
<div class="wrap">
<div class="section-head"><h2 id="rel-title" class="display">${t.ui.related}</h2></div>
<ul class="svc-grid">${others.map((s) => html`<li><a class="svc-card" href="${svcLink(ctx, s.id)}"><span class="badge tablet" aria-hidden="true">${icon(SERVICE_ICON[s.id])}</span><h3>${s.title}</h3><p>${s.short}</p></a></li>`)}</ul>
${guides.length ? html`<ul class="guide-links">${guides.map((g) => html`<li><a class="link" href="${link(ctx, g)}">${labelOf(t, g)}</a></li>`)}</ul>` : ''}
</div>
</section>`;
}

function articlePage(ctx) {
  const { t, page } = ctx;
  const d = dataOf(t, page);
  const svcId = PAGES[page].service;
  const conf = svcId ? site.services[svcId] : site.pages[page];
  const photos = list(conf.photos);
  const sections = d.sections.map((s, i) => ({ ...s, id: s.id || `b${i + 1}` }));
  const toc = [...sections.map((s) => ({ id: s.id, h: s.h })), ...(d.faq ? [{ id: 'sorular', h: d.faqTitle || t.ui.questions }] : [])];
  return html`${pageHero(ctx, { title: d.title, lead: d.lead, extra: html`${updatedLine(t)}${contactActions(t)}` })}

<div class="section">
<div class="wrap article-layout">
<article class="prose">
${sections.map((s) => sectionBlock(ctx, s))}
${d.faq ? html`<section class="prose-block" id="sorular" aria-labelledby="sorular-h"><h2 id="sorular-h" class="display">${d.faqTitle || t.ui.questions}</h2>${qaList(ctx, d.faq)}</section>` : ''}
</article>
<aside class="article-aside" aria-label="${t.ui.onThisPage}">
<nav class="toc" aria-labelledby="toc-h"><h2 id="toc-h">${t.ui.onThisPage}</h2><ol>${toc.map((x) => html`<li><a href="#${x.id}">${x.h}</a></li>`)}</ol></nav>
<div class="aside-card"><p><strong>${t.brand}</strong><br>${t.facts.place} · ${t.facts.hours}</p><a class="btn btn--wa" href="${wa(t, svcId ? fmt(t.services.askText, { service: serviceOf(t, svcId).title }) : t.waText)}" target="_blank" rel="noopener">${waIcon()}${t.ui.writeWhatsapp}</a><a class="btn btn--line" href="${tel}">${icon('phone')}${ltr(t.phone)}</a></div>
</aside>
</div>
</div>

${photos.length ? photoStrip(ctx, photos, d.photosTitle || t.ui.photos) : ''}

${related(ctx)}

${contactBand(ctx)}`;
}

/* ---------- 404 ---------- */
function notFoundPage() {
  const t = T[DEFAULT];
  const en = T.en;
  return `<!doctype html>
<!-- Website designed by Burak Efe & burakefecontact@gmail.com -->
<html lang="${t.hreflang}" dir="ltr" data-lang="404" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="robots" content="noindex">
<title>${esc(t.meta.notFound.title)}</title>
<script>${INLINE}</script>
<link rel="preload" href="/assets/fonts/commissioner-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=${V.css}">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/assets/icons/icon.svg" type="image/svg+xml">
<meta name="theme-color" content="#17191b">
</head>
<body class="page-404 on-dark">
${sprite(['phone', 'menu', 'close', 'globe', 'chevD'])}
<main id="main" class="notfound on-dark">
<div class="wrap">
<a class="brand" href="/" aria-label="${esc(t.ui.homeLabel)}">${out(logo())}</a>
<h1 class="display">${esc(t.notFound.title)}</h1>
<p>${esc(t.notFound.text)}</p>
<div class="acts-row"><a class="btn btn--gilt" href="/">${esc(t.notFound.home)}</a><a class="btn btn--ghost" href="/${slugOf(DEFAULT, 'services')}">${esc(t.nav.services)}</a><a class="btn btn--ghost" href="/${slugOf(DEFAULT, 'gallery')}">${esc(t.notFound.gallery)}</a><a class="btn btn--ghost" href="/${slugOf(DEFAULT, 'contact')}">${esc(t.notFound.contact)}</a></div>
<div class="en" lang="en"><strong>${esc(en.notFound.title)}</strong><p>${esc(en.notFound.text)}</p><a class="link" href="/en/">${esc(en.notFound.home)}</a></div>
<nav class="notfound-langs" aria-label="${esc(t.footer.languages)} / ${esc(en.footer.languages)}"><ul>${LANGS.map((l) => `<li><a href="/${dirOf(l)}" hreflang="${T[l].hreflang}" lang="${T[l].hreflang}">${esc(T[l].name)}</a></li>`).join('')}</ul></nav>
</div>
</main>
</body>
</html>
`;
}

/* ---------- llms.txt ve llms-full.txt: yapay zekâ araçları için işletme bilgisi ---------- */
// llms.txt: kısa özet (Türkçe ayrıntılı, diğer dillerde kısa bölüm). llms-full.txt: bütün dillerde hizmetler,
// bilgi sayfaları ve sık sorulan soruların tamamı. Yapay zekâ asistanları (ChatGPT, Claude, Perplexity, Gemini vb.)
// soruları bu dosyalardan ve sayfalardan cevaplar; WhatsApp bağlantıları burada da ilk cümleyle başlar.
const addressText = () => `${site.address.street}, ${site.address.postalCode} ${site.address.district} / ${site.address.city} (Karacaahmet)`;
const factLines = (l) => {
  const t = T[l];
  return [
    `- ${t.address.label}: ${addressText()}`,
    `- ${t.contact.phone.label}: ${site.phoneIntl}`,
    `- ${t.contact.whatsapp.label}: ${wa(t)}`,
    `- ${t.hours.label}: ${t.hours.value}`,
    ...(t.llms?.area ? [`- ${t.llms.areaLabel || (l === DEFAULT ? 'Hizmet bölgesi' : 'Service area')}: ${t.llms.area}`] : []),
    `- ${t.ui.openMaps}: ${site.maps.place}`,
    `- ${t.nav.home}: ${absUrl(l, 'home')}`,
  ];
};
const serviceLines = (l) => T[l].serviceList.map((s) => `- [${s.title}](${svcUrl(l, s.id)}): ${s.short}`);
const guideLines = (l) => GUIDES.filter((g) => has(l, g)).map((g) => `- [${labelOf(T[l], g)}](${absUrl(l, g)}): ${metaOf(T[l], g).description}`);

function llmsTxt() {
  const t = T[DEFAULT];
  const url = (page) => absUrl(DEFAULT, page);
  const others = LANGS.filter((l) => l !== DEFAULT).flatMap((l) => {
    const o = T[l];
    return [
      '',
      `## ${o.name}`,
      '',
      ...(o.summary ? [`> ${plain(o.summary)}`, ''] : []),
      ...factLines(l),
      '',
      ...serviceLines(l),
      ...guideLines(l),
    ];
  });
  return [
    `# ${site.name}`,
    '',
    `> ${plain(t.summary || t.home.hero.lead)}`,
    '',
    '## İşletme bilgileri',
    `- Ad: ${site.name} (${list(site.alternateNames).join(', ')})`,
    `- Kuruluş yılı: ${site.founded}`,
    `- Adres: ${addressText()}`,
    `- Telefon: ${site.phoneIntl}`,
    `- WhatsApp: ${wa(t)}`,
    `- Çalışma saatleri: ${t.hours.value}`,
    `- Malzeme: ${t.facts.stone.toLowerCase()}`,
    `- Hizmet bölgesi: ${t.llms.area}`,
    `- Harita: ${site.maps.place}`,
    `- Web sitesi: ${site.domain}/`,
    '',
    '## Hizmetler',
    ...serviceLines(DEFAULT),
    '',
    '## Bilgi sayfaları',
    ...guideLines(DEFAULT),
    `- [${t.nav.gallery}](${url('gallery')}): ${metaOf(t, 'gallery').description}`,
    `- [${t.nav.contact}](${url('contact')}): ${metaOf(t, 'contact').description}`,
    '',
    '## Diğer diller / Other languages',
    ...LANGS.filter((l) => l !== DEFAULT).map((l) => `- ${T[l].name}: ${absUrl(l, 'home')}`),
    ...others,
    '',
    `Tüm hizmetler ve sık sorulan sorular, bütün dillerde / Full content in all languages: ${site.domain}/llms-full.txt`,
    '',
    `Son güncelleme / Last updated: ${UPDATED}`,
    '',
  ].join('\n');
}

function llmsFullTxt() {
  const blocks = LANGS.map((l) => {
    const t = T[l];
    const lines = [`# ${site.name} – ${t.name}`, ''];
    if (t.summary) lines.push(`> ${plain(t.summary)}`, '');
    lines.push(...factLines(l), '', `## ${t.footer.services}`, '');
    for (const s of t.serviceList) {
      lines.push(`### ${s.title}`, '', s.text, ...s.points.map((p) => `- ${plain(p)}`), `- ${svcUrl(l, s.id)}`, '');
    }
    const guides = GUIDES.filter((g) => g !== 'faq' && has(l, g));
    if (guides.length) {
      lines.push(`## ${t.footer.pages}`, '');
      for (const g of guides) {
        const d = dataOf(t, g);
        lines.push(`### ${d.title}`, '', plain(d.lead), `- ${absUrl(l, g)}`, '');
      }
    }
    if (t.faqPage) {
      lines.push(`## ${t.faqPage.title}`, '', `${absUrl(l, 'faq')}`, '');
      for (const g of t.faqPage.groups) {
        lines.push(`### ${g.title}`, '');
        for (const q of g.items) lines.push(`**${q.q}**`, list(q.a).map(plain).join(' '), '');
      }
    }
    return lines.join('\n');
  });
  return [...blocks, `Son güncelleme / Last updated: ${UPDATED}`, ''].join('\n\n');
}

/* ---------- yazma ---------- */
const written = [];
async function write(rel, content) {
  const file = at(rel);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, content);
  written.push(rel);
}

for (const lang of LANGS) {
  const t = T[lang];
  const asset = lang === DEFAULT ? '' : '../';
  for (const page of Object.keys(PAGES)) {
    if (!has(lang, page)) continue;
    const ctx = { t, lang, page, asset };
    let body; let extraEnd = '';
    if (page === 'home') body = homePage(ctx);
    else if (page === 'services') body = servicesPage(ctx);
    else if (page === 'contact') body = contactPage(ctx);
    else if (page === 'gallery') ({ body, extraEnd } = galleryPage(ctx));
    else if (page === 'faq') body = faqPage(ctx);
    else body = articlePage(ctx);
    // Sayfada büyütülebilen örnek fotoğraflar varsa görüntüleyici de eklenir
    if (String(body).includes('data-photos')) extraEnd = lightbox(ctx);
    await write(`${dirOf(lang)}${fileOf(lang, page)}`, layout(ctx, body, { extraEnd }));
  }
}
await write('404.html', notFoundPage());

// sitemap.xml – her sayfa, var olan dil karşılıklarıyla; Türkçe sayfalarda görseller de listelenir
const imagesFor = (lang, page) => {
  if (lang !== DEFAULT) return [];
  if (page === 'gallery') return galleryOrder.map((i) => i.id);
  if (page === 'home') return gallery.featured;
  const conf = PAGES[page].service ? site.services[PAGES[page].service] : site.pages[page];
  return conf ? [...new Set([conf.image, ...list(conf.photos)].filter((x) => x != null))] : [];
};
const sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">'];
for (const page of Object.keys(PAGES)) {
  const ls = langsOf(page);
  for (const lang of ls) {
    sm.push('  <url>', `    <loc>${absUrl(lang, page)}</loc>`, `    <lastmod>${UPDATED}</lastmod>`);
    if (ls.length > 1) {
      for (const l of ls) sm.push(`    <xhtml:link rel="alternate" hreflang="${T[l].hreflang}" href="${absUrl(l, page)}"/>`);
      if (ls.includes(DEFAULT)) sm.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${absUrl(DEFAULT, page)}"/>`);
    }
    for (const id of imagesFor(lang, page)) sm.push(`    <image:image><image:loc>${imageUrl(id)}</image:loc></image:image>`);
    sm.push('  </url>');
  }
}
sm.push('</urlset>', '');
await write('sitemap.xml', sm.join('\n'));

// robots.txt – arama motorları ve yapay zekâ botları açıkça serbest; yalnızca kaynak dosyalar (src/, tools/ vb.) taranmaz
const ROBOTS_RULES = ['Allow: /', ...list(site.robotsDisallow).map((p) => `Disallow: ${p}`)];
await write('robots.txt', [
  '# Uğur Mermer – tools/build.mjs tarafından üretilir',
  'User-agent: *',
  ...ROBOTS_RULES,
  '',
  '# Yapay zekâ arama ve asistan botları (ChatGPT, Claude, Perplexity, Gemini, Apple, Copilot vb.)',
  ...site.aiBots.map((b) => `User-agent: ${b}`),
  ...ROBOTS_RULES,
  '',
  `Sitemap: ${site.domain}/sitemap.xml`,
  '',
].join('\n'));

await write('llms.txt', llmsTxt());
await write('llms-full.txt', llmsFullTxt());

// IndexNow anahtar dosyası (Bing, Yandex vb. yeni ve güncellenen sayfaları hızlı öğrenir; bkz. tools/indexnow.mjs)
if (site.indexNowKey) {
  if (!/^[A-Za-z0-9-]{8,128}$/.test(site.indexNowKey)) throw new Error('src/site.json: indexNowKey 8–128 harf, rakam ya da tire olmalı.');
  await write(`${site.indexNowKey}.txt`, site.indexNowKey);
}

await write('site.webmanifest', JSON.stringify({
  name: site.name,
  short_name: site.name,
  description: T[DEFAULT].footer.tagline,
  lang: DEFAULT,
  start_url: '/',
  display: 'browser',
  background_color: '#17191b',
  theme_color: '#17191b',
  icons: [
    { src: '/assets/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/assets/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/assets/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2) + '\n');

console.log(`Site oluşturuldu: ${written.length} dosya (${LANGS.length} dil).`);
