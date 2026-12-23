/* Uğur Mermer – etkileşimler (bağımlılık yok) */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* gizli mod */ } },
  };
  const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  const isRtl = () => root.dir === 'rtl';
  const mq = (q) => window.matchMedia(q);

  /* ---------- Üst bar: kaydırınca dolgun arka plan ---------- */
  const header = $('[data-header]');
  if (header) {
    const onScroll = () => header.classList.toggle('is-solid', window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Mobil menü ---------- */
  const toggle = $('.menu-toggle');
  const nav = $('#site-nav');
  if (toggle && nav && header) {
    const outside = () => $$('main, .site-footer, .action-bar, .wa-float');
    const setMenu = (open, { focus = true } = {}) => {
      header.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      root.classList.toggle('menu-locked', open);
      outside().forEach((el) => { el.inert = open; });
      if (open && focus) $('a', nav)?.focus();
      if (!open && focus) toggle.focus();
    };
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false, { focus: false }); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setMenu(false);
    });
    mq('(min-width: 48rem)').addEventListener('change', (e) => { if (e.matches) setMenu(false, { focus: false }); });
  }

  /* ---------- Dil menüsü ---------- */
  $$('[data-lang-menu]').forEach((d) => {
    document.addEventListener('click', (e) => { if (d.open && !d.contains(e.target)) d.open = false; });
    d.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && d.open) { d.open = false; $('summary', d).focus(); }
    });
  });
  // Dil değişince aynı sayfanın o dildeki karşılığına, aynı bölüme gidilir (#onarim, #m41 gibi).
  // Bölüm adları bütün dillerde aynıdır.
  $$('a[data-lang]').forEach((a) => a.addEventListener('click', () => {
    store.set('siteLanguage', a.dataset.lang);
    if (!a.hash && /^#[\w-]+$/.test(location.hash)) a.hash = location.hash;
  }));

  /* ---------- Açık / kapalı bilgisi (İstanbul saatiyle) ---------- */
  const statuses = $$('[data-open-status]');
  if (statuses.length) {
    const minutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
    const update = () => {
      statuses.forEach((el) => {
        let now;
        try {
          const parts = new Intl.DateTimeFormat('en-GB', { timeZone: el.dataset.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
          const get = (type) => Number(parts.find((p) => p.type === type).value);
          now = get('hour') * 60 + get('minute');
        } catch (e) { return; }
        const opens = minutes(el.dataset.opens);
        const closes = minutes(el.dataset.closes);
        const open = now >= opens && now < closes;
        el.classList.toggle('is-open', open);
        el.classList.toggle('is-closed', !open);
        el.textContent = open ? el.dataset.textOpen : (now < opens ? el.dataset.textBefore : el.dataset.textAfter);
      });
    };
    update();
    window.setInterval(update, 60 * 1000);
  }

  /* ---------- Mobil iletişim çubuğu ve WhatsApp düğmesi ---------- */
  const bar = $('[data-action-bar]');
  const float = $('[data-wa-float]');
  const top = $('.hero, .page-hero');
  if ((bar || float) && top && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(([entry]) => {
      const show = !entry.isIntersecting;
      bar?.classList.toggle('is-visible', show);
      float?.classList.toggle('is-visible', show);
    }, { rootMargin: '-64px 0px 0px 0px' });
    io.observe(top);
  } else {
    bar?.classList.add('is-visible');
    float?.classList.add('is-visible');
  }

  /* ---------- Fotoğraf görüntüleyici (galeri, anasayfa ve hizmet sayfaları ortak) ---------- */
  // Bağlantıyı yeni sekmede ya da pencerede açmak isteyene karışmaz
  const onPlainClick = (a, fn) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    fn();
  });
  // links: ileri/geri gezilecek küçük resim bağlantılarını sırasıyla verir
  // inUrl: açık fotoğrafın kodu adreste görünsün mü (#mt42). Galeride evet; diğer sayfalarda adres değişmez
  const createViewer = (links, { inUrl = false } = {}) => {
    const dlg = $('[data-lightbox]');
    if (!dlg || typeof dlg.showModal !== 'function') return null;
    const img = $('[data-lb-img]', dlg);
    const srcAvif = $('[data-lb-avif]', dlg);
    const srcWebp = $('[data-lb-webp]', dlg);
    const counter = $('[data-lb-counter]', dlg);
    const caption = $('[data-lb-caption]', dlg);
    const ask = $('[data-lb-ask]', dlg);
    const stage = $('[data-lb-stage]', dlg);
    let list = [];
    let index = 0;
    let opener = null; // görüntüleyicinin açıldığı küçük resim
    let place = null; // açılış anında ekran genişliği ve küçük resmin ekrandaki yeri
    let arriving = false; // bağlantıyla gelindi, sayfa henüz tam yüklenmedi

    const isPhotoHash = (h) => /^#(m\d+|[a-z]{2}\d+)$/i.test(h);
    const openPhotoInHistory = () => (history.state && history.state.lb) || null;
    const record = (method, hash) => history[method]({ lb: hash }, '', inUrl ? `#${hash}` : location.href);
    const fallbackOf = (a) => $('img', a).getAttribute('src');
    const setsOf = (a) => {
      const [av, wb] = $$('source', a);
      return { avif: av ? av.srcset : '', webp: wb ? wb.srcset : '' };
    };
    const pre = document.createElement('div');
    pre.hidden = true;
    pre.innerHTML = '<picture><source type="image/avif" sizes="100vw"><source type="image/webp" sizes="100vw"><img alt=""></picture>'.repeat(2);
    dlg.append(pre);
    const slots = $$('picture', pre);
    const preload = (a, slot) => {
      const [av, wb] = $$('source', slots[slot]);
      const sets = setsOf(a);
      av.srcset = sets.avif;
      wb.srcset = sets.webp;
      $('img', slots[slot]).src = fallbackOf(a);
    };
    const show = (i) => {
      index = (i + list.length) % list.length;
      const a = list[index];
      const sets = setsOf(a);
      srcAvif.srcset = sets.avif;
      srcWebp.srcset = sets.webp;
      img.removeAttribute('src');
      img.width = Number(a.dataset.w);
      img.height = Number(a.dataset.h);
      img.src = fallbackOf(a);
      const full = `${a.dataset.caption} – ${fill(dlg.dataset.work, { code: a.dataset.code })}`;
      img.alt = full;
      caption.textContent = full;
      counter.textContent = fill(dlg.dataset.counter, { i: index + 1, n: list.length });
      // WhatsApp mesajı çalışmanın kodunu ve fotoğrafın galerideki bağlantısını içerir
      const url = `${dlg.dataset.pageUrl}#${a.dataset.hash}`;
      ask.href = `${dlg.dataset.ask}?text=${encodeURIComponent(fill(dlg.dataset.askText, { code: a.dataset.code, url }))}`;
      preload(list[(index + 1) % list.length], 0);
      preload(list[(index - 1 + list.length) % list.length], 1);
      if (openPhotoInHistory() !== a.dataset.hash) record('replaceState', a.dataset.hash);
    };
    // Açıkken arkadaki sayfa kaydırılamaz (dialog bunu kendisi engellemiyor). Kaydırma çubuğu yer
    // kaplıyorsa genişliği --sbw ile boş bırakılır (site.css); çubuk gizlenince sayfa genişleyip kaymaz.
    const lock = () => {
      const probe = document.createElement('div'); // 100vw çubuğu da içerir, sayfa genişliği içermez
      probe.style.cssText = 'position:fixed;width:100vw;visibility:hidden';
      document.body.append(probe);
      const bar = probe.getBoundingClientRect().width - root.getBoundingClientRect().width;
      probe.remove();
      root.style.setProperty('--sbw', `${Math.max(0, bar)}px`);
      root.classList.add('lb-open');
    };
    const unlock = () => root.classList.remove('lb-open');
    // Küçük resmin tamamı ekranda değilse ortaya getirir; ekrandaysa sayfaya dokunmaz
    const bringIntoView = (a) => {
      const r = a.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) a.scrollIntoView({ block: 'center', behavior: 'instant' });
    };
    // Fotoğraf açıkken telefon döndürülür ya da pencere boyutu değişirse sayfa yeniden dizilir.
    // Genişlik aynıysa küçük resim ekranda tam eski yerine, değilse ekrana getirilir. Olağan
    // kapatmada fark sıfırdır ve hiçbir kaydırma yapılmaz.
    const takePlace = () => { place = { width: window.innerWidth, top: opener.getBoundingClientRect().top }; };
    const keepPlace = () => {
      if (window.innerWidth !== place.width) { bringIntoView(opener); return; }
      const moved = opener.getBoundingClientRect().top - place.top;
      if (Math.abs(moved) >= 1) window.scrollBy({ top: moved, behavior: 'instant' });
    };

    // Temel kural: görüntüleyici açılıp kapanırken arkadaki sayfa hiç değişmez. Böylece kapatınca
    // geri yüklenecek bir şey olmaz, ziyaretçi kaldığı yerdedir.
    // arrive: sayfaya bu fotoğrafla yeni gelindi (kalınmış bir yer yok), önce küçük resmin yerine gidilir
    // push: geçmişe kayıt eklenir; Geri düğmesi sayfadan çıkmak yerine fotoğrafı kapatır
    const open = (a, { arrive = false, push = true } = {}) => {
      list = links();
      opener = a;
      if (arrive) bringIntoView(a);
      takePlace();
      arriving = arrive && document.readyState !== 'complete';
      // Sayfa yerinden oynamadığı için geri dönüşte tarayıcının konumu "geri yüklemesi" de istenmez
      history.scrollRestoration = 'manual';
      if (push) record('pushState', a.dataset.hash);
      show(list.indexOf(a));
      if (!dlg.open) { lock(); dlg.showModal(); dlg.focus({ preventScroll: true }); }
    };
    const close = () => { if (dlg.open) { unlock(); dlg.close(); } };
    dlg.addEventListener('close', () => {
      unlock(); // Esc ile tarayıcı dialog'u kendisi kapatır
      if (openPhotoInHistory()) history.back();
      else if (inUrl && isPhotoHash(location.hash)) history.replaceState(null, '', location.pathname + location.search);
      // Başka fotoğraflara geçilmiş olsa da odak, açılan küçük resme döner; sayfa kaydırılmaz
      opener.focus({ preventScroll: true });
      if (arriving) { arriving = false; bringIntoView(opener); } else keepPlace();
    });
    // Safari bu betiği stil dosyasından önce çalıştırabilir; o anda sayfa dizilmemiş olduğundan
    // bağlantıyla gelenin yeri yanlış alınır. Sayfa tam yüklenince yer bir kez daha alınır.
    window.addEventListener('load', () => {
      if (!arriving) return;
      arriving = false;
      bringIntoView(opener);
      takePlace();
    });
    window.addEventListener('popstate', () => {
      const photo = openPhotoInHistory();
      if (photo || (inUrl && isPhotoHash(location.hash))) {
        // Tarayıcının İleri düğmesi: kapatılan fotoğraf, geçmişe yeni kayıt eklenmeden yeniden açılır
        const a = photo && !dlg.open && links().find((x) => x.dataset.hash === photo);
        if (a) open(a, { push: false });
        return;
      }
      close();
      // Tarayıcı, sayfa konumunu bu olayın hemen ardından geri yükler. Sonraki karede olağan ayara
      // dönülür; sayfalar arasında gezinirken konumu yine tarayıcı hatırlar.
      requestAnimationFrame(() => { if (!dlg.open) history.scrollRestoration = 'auto'; });
    });
    $('[data-lb-close]', dlg).addEventListener('click', close);
    $('[data-lb-prev]', dlg).addEventListener('click', () => show(index - 1));
    $('[data-lb-next]', dlg).addEventListener('click', () => show(index + 1));
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(index + (isRtl() ? 1 : -1)); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(index + (isRtl() ? -1 : 1)); }
    });
    // boş alana dokununca kapat
    stage.addEventListener('click', (e) => { if (e.target === stage) close(); });
    // kaydırma hareketi
    let sx = null; let sy = null;
    stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } });
    stage.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx; const dy = e.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) show(index + ((dx < 0) !== isRtl() ? 1 : -1));
    });
    stage.addEventListener('pointercancel', () => { sx = null; });

    // Adreste kod yokken (galeri dışında) fotoğraf açıkken sayfa yenilenirse ya da telefon, WhatsApp'tan
    // dönüşte sekmeyi baştan yüklerse aynı fotoğraf yeniden açılır
    const resume = () => {
      const photo = openPhotoInHistory();
      if (!photo) return;
      const a = links().find((x) => x.dataset.hash === photo);
      if (a) open(a, { arrive: true, push: false });
      else history.replaceState(null, '', location.href);
    };
    return { open, resume, isOpen: () => dlg.open };
  };

  /* ---------- Anasayfa ve hizmet sayfaları: örnek fotoğraflar ---------- */
  // Fotoğraf bulunulan sayfadan çıkmadan büyür. Bağlantının adresi yine galeridedir: yeni sekmede açanlar,
  // arama motorları ve betik çalışmayan tarayıcılar galerideki fotoğrafa gider.
  const showcase = $('[data-photos]');
  if (showcase) {
    const photos = $$('a', showcase);
    const viewer = createViewer(() => photos);
    if (viewer) {
      photos.forEach((a) => {
        a.setAttribute('aria-haspopup', 'dialog');
        onPlainClick(a, () => viewer.open(a));
      });
      viewer.resume();
    }
  }

  /* ---------- Galeri: süzgeç, daha fazla ---------- */
  const grid = $('[data-gallery]');
  if (grid) {
    const items = $$('li', grid);
    const linkOf = (li) => $('a', li);
    const pageSize = Number(grid.dataset.pageSize) || 24;
    const status = $('[data-gallery-status]');
    const more = $('[data-more]');
    const buttons = $$('[data-filter]');
    const search = $('[data-gallery-search]');
    const clearBtn = $('[data-search-clear]');
    const first = grid.dataset.default || buttons[0]?.dataset.filter;
    let filter = first;
    let limit = pageSize;
    let query = null; // aramadayken { code, words }: tüm bölümlerde arar

    // Arama için metni sadeleştir: Türkçe büyük/küçük harf (İ→i, I→ı), sonra harf işaretleri kalkar
    // (ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u…). Böylece "MERMER", "Mermer" ve "mermer" aynı sonucu verir;
    // Türkçe klavyesi olmayan biri "cift" yazsa da "çift"i bulur.
    const norm = (x) => String(x).toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/\p{M}/gu, '');
    items.forEach((li) => {
      li._code = norm($('a', li).dataset.code || '');
      li._text = norm(li.dataset.search || '').replace(/\s+/g, '');
    });
    const parse = (raw) => {
      const q = norm(raw).trim();
      if (!q) return null;
      const compact = q.replace(/\s+/g, '');
      // "tk12", "TK 12", "çk3" → doğrudan o kod; başka her şey kelime araması
      if (/^[a-z]{2}\d+$/.test(compact)) return { code: compact };
      return { words: q.split(/\s+/) };
    };
    const hit = (li) => (query.code ? li._code === query.code : query.words.every((w) => li._text.includes(w)));
    // "Tümü"de fotoğraflar her bölümden sırayla birer tane gelecek şekilde dizilir (data-rank)
    const allOrder = [...items].sort((a, b) => Number(a.dataset.rank) - Number(b.dataset.rank));
    let arranged = items;
    const arrange = (order) => { if (arranged !== order) { grid.append(...order); arranged = order; } };
    const matching = () => {
      if (query) return items.filter(hit);
      if (filter === 'all') return allOrder;
      return items.filter((li) => li.dataset.cat === filter);
    };
    const render = () => {
      arrange(!query && filter === 'all' ? allOrder : items);
      const list = matching();
      items.forEach((li) => li.classList.add('is-hidden'));
      list.slice(0, limit).forEach((li) => li.classList.remove('is-hidden'));
      const shown = Math.min(limit, list.length);
      if (status) status.textContent = list.length ? fill(grid.dataset.shown, { shown, total: list.length }) : grid.dataset.empty;
      if (more) more.hidden = shown >= list.length;
      // aramadayken hiçbir bölüm seçili görünmez; arama silinince seçili bölüm geri gelir
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(!query && b.dataset.filter === filter)));
      if (clearBtn) clearBtn.hidden = !query;
    };
    const setQuery = (raw) => {
      query = parse(raw);
      limit = pageSize;
      render();
    };
    const clearSearch = () => {
      if (search) search.value = '';
      query = null;
    };
    const setFilter = (f, { scroll = false } = {}) => {
      if (!buttons.some((b) => b.dataset.filter === f)) f = first;
      filter = f;
      limit = pageSize;
      clearSearch();
      render();
      if (scroll) grid.closest('section')?.scrollIntoView({ block: 'start' });
    };
    buttons.forEach((b) => b.addEventListener('click', () => {
      setFilter(b.dataset.filter);
      history.replaceState(history.state, '', b.dataset.filter === first ? location.pathname + location.search : `#${b.dataset.filter}`);
    }));
    search?.addEventListener('input', () => setQuery(search.value));
    search?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); search.blur(); } });
    clearBtn?.addEventListener('click', () => { clearSearch(); render(); search?.focus(); });
    more?.addEventListener('click', () => {
      const firstNew = matching()[limit];
      limit += pageSize;
      render();
      firstNew?.querySelector('a')?.focus({ preventScroll: true });
    });

    /* Fotoğrafı büyütme */
    const viewer = createViewer(() => matching().map(linkOf), { inUrl: true });
    if (viewer) {
      const openPhoto = (li, { arrive = false } = {}) => {
        if (!matching().includes(li)) setFilter(li.dataset.cat);
        // Bağlantıyla gelindiyse fotoğrafın küçük resmi de yüklenir; kapatınca galeride onun yerinde olunur
        const n = matching().indexOf(li) + 1;
        if (arrive && n > limit) { limit = n; render(); }
        viewer.open(linkOf(li), { arrive });
      };
      items.forEach((li) => onPlainClick(linkOf(li), () => openPhoto(li)));

      // Bağlantıyla gelen fotoğraf (#tk12; eski bağlantılar için #m41) ya da bölüm (#renovation)
      const fromHash = ({ arrive }) => {
        const h = location.hash.slice(1).toLowerCase();
        const old = /^m(\d+)$/.exec(h);
        const li = items.find((x) => (old ? linkOf(x).dataset.id === old[1] : linkOf(x).dataset.hash === h));
        if (li) { history.replaceState(null, '', location.pathname + location.search); openPhoto(li, { arrive }); return; }
        // Adresteki bölüm zaten açıksa galeriye dokunulmaz. Fotoğraf kapatılınca adres #mt42'den
        // #headstone'a döner ve buraya gelinir; setFilter burada yeniden çağrılırsa yüklenen fotoğraflar
        // ve arama sıfırlanır, sayfa kısalır ve ekran en alta (footer'a) düşer.
        const f = location.hash.slice(1);
        if (f && f !== filter && buttons.some((b) => b.dataset.filter === f)) setFilter(f);
      };
      fromHash({ arrive: true });
      window.addEventListener('hashchange', () => {
        // Tarayıcının İleri düğmesiyle fotoğrafa dönüldüyse (lb) galeri olduğu yerde kalır
        if (!viewer.isOpen()) fromHash({ arrive: !(history.state && history.state.lb) });
      });
    } else {
      const f = location.hash.slice(1);
      if (f) setFilter(f);
    }
    // geri gelindiğinde tarayıcı arama kutusunu doldurmuşsa sonuçlar da ona uysun
    if (search && search.value.trim()) query = parse(search.value);
    render();
  }

  /* ---------- WhatsApp mesaj hazırlayıcı ---------- */
  const form = $('[data-composer]');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = form.dataset;
      const val = (id) => ($(`#${id}`, form)?.value || '').trim();
      const name = val('f-name');
      const topic = val('f-topic');
      const cemetery = val('f-cem');
      const msg = val('f-msg');
      const lines = [d.greeting];
      if (name) lines.push(fill(d.nameLine, { name }));
      if (topic) lines.push(fill(d.topicLine, { topic }));
      if (cemetery) lines.push(fill(d.cemeteryLine, { cemetery }));
      if (msg) lines.push('', msg);
      const link = document.createElement('a');
      link.href = `${d.wa}?text=${encodeURIComponent(lines.join('\n'))}`;
      link.target = '_blank';
      link.rel = 'noopener';
      document.body.append(link);
      link.click();
      link.remove();
    });
  }

  /* ---------- WhatsApp: her mesaj aynı cümleyle başlar ---------- */
  // Bütün WhatsApp bağlantıları "Merhaba, websitenizden size ulaşıyorum." (<html data-wa-first>) cümlesiyle üretilir.
  // Bu kod bir güvenlik ağıdır: sonradan eklenen bir bağlantıda cümle unutulursa, tıklanınca mesajın başına ekler.
  const waFirst = root.dataset.waFirst;
  if (waFirst) {
    document.addEventListener('click', (e) => {
      const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!a || !/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(a.href)) return;
      try {
        const url = new URL(a.href);
        const text = (url.searchParams.get('text') || '').trim();
        if (text.startsWith(waFirst)) return;
        const params = [...url.searchParams].filter(([k]) => k !== 'text').map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
        params.push(`text=${encodeURIComponent(text ? `${waFirst}\n${text}` : waFirst)}`);
        a.href = `${url.origin}${url.pathname}?${params.join('&')}`;
      } catch (err) { /* geçersiz adres: olduğu gibi bırak */ }
    }, true);
  }

  /* ---------- Harita: tıklanınca yüklenir ---------- */
  const map = $('[data-map]');
  if (map) {
    $('[data-map-load]', map)?.addEventListener('click', () => {
      const frame = document.createElement('iframe');
      frame.src = map.dataset.src;
      frame.title = map.dataset.title;
      frame.loading = 'eager';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allowFullscreen = true;
      map.replaceChildren(frame);
      frame.focus();
    });
  }

  /* ---------- Dil önerisi ---------- */
  const SUGGEST = {
    tr: ['Bu site Türkçe olarak da görüntülenebilir.', 'Türkçeye geç', 'Kapat'],
    en: ['This site is also available in English.', 'Switch to English', 'Close'],
    ar: ['هذا الموقع متاح أيضاً باللغة العربية.', 'التحويل إلى العربية', 'إغلاق'],
    de: ['Diese Website gibt es auch auf Deutsch.', 'Auf Deutsch ansehen', 'Schließen'],
    ru: ['Этот сайт доступен и на русском языке.', 'Перейти на русский', 'Закрыть'],
    zh: ['本网站也提供简体中文版。', '切换到中文', '关闭'],
  };
  const current = root.dataset.lang;
  if (SUGGEST[current] && !store.get('siteLanguage') && !store.get('langHintDone')) {
    const wanted = (navigator.languages || [navigator.language || ''])
      .map((l) => String(l).toLowerCase().split('-')[0])
      .find((l) => SUGGEST[l]);
    // Sayfadaki dil menüsü bağlantısı göreli olduğu için site bir alt klasörde yayınlansa da doğru adrese gider
    const alt = wanted && wanted !== current && $(`.lang-menu a[data-lang="${wanted}"]`);
    if (alt) {
      const [text, action, dismiss] = SUGGEST[wanted];
      const box = document.createElement('div');
      box.className = 'lang-toast';
      box.setAttribute('role', 'region');
      box.setAttribute('aria-label', text);
      box.lang = wanted === 'zh' ? 'zh-Hans' : wanted;
      box.dir = wanted === 'ar' ? 'rtl' : 'ltr';
      const p = document.createElement('p');
      p.textContent = `${text} `;
      const a = document.createElement('a');
      a.href = alt.href.split('#')[0] + location.hash;
      a.textContent = action;
      a.addEventListener('click', () => store.set('siteLanguage', wanted));
      p.append(a);
      const x = document.createElement('button');
      x.type = 'button';
      x.setAttribute('aria-label', dismiss);
      x.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-close"/></svg>';
      x.addEventListener('click', () => { store.set('langHintDone', '1'); box.remove(); });
      box.append(p, x);
      window.setTimeout(() => document.body.append(box), 1200);
    }
  }

  /* ---------- Yıl ---------- */
  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
