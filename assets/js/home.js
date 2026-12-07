/* ==========================================================================
   Crown Point Construction — home page behaviour
   (shared header, reveals and progress live in site.js)
   services explorer tabs · projects gallery · hero title fits two lines ·
   hero photo opens on scroll · section titles hold to two lines ·
   services icons draw in · FAQ accordion · "View Our Services" glide
   ========================================================================== */
'use strict';

(() => {
  const items = [...document.querySelectorAll('.p-ex__item')];
  const btns = items.map((it) => it.querySelector('.p-ex__btn'));
  const wide = matchMedia('(min-width: 64rem)');
  const open = (i, focus) => {
    const isOpen = items[i].classList.contains('is-active');
    items.forEach((it, j) => {
      const on = j === i ? (wide.matches ? true : !isOpen) : false;
      it.classList.toggle('is-active', on); btns[j].setAttribute('aria-expanded', on);
    });
    if (focus) btns[i].focus();
    if (!wide.matches && items[i].classList.contains('is-active')) {
      const top = btns[i].getBoundingClientRect().top;
      if (top < 80) scrollBy({ top: top - 96, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  };
  btns.forEach((b, i) => {
    b.addEventListener('click', () => open(i));
    b.addEventListener('keydown', (e) => {
      if (!wide.matches) return;
      const k = e.key; let n = null;
      if (k === 'ArrowDown') n = (i + 1) % btns.length; else if (k === 'ArrowUp') n = (i - 1 + btns.length) % btns.length;
      else if (k === 'Home') n = 0; else if (k === 'End') n = btns.length - 1;
      if (n !== null) { e.preventDefault(); open(n, true); }
    });
  });
  /* desktop always shows one panel; menu links to a service open it */
  const ensureOne = () => { if (wide.matches && !items.some((it) => it.classList.contains('is-active'))) open(0); };
  wide.addEventListener('change', ensureOne);
  const fromHash = () => { const i = items.findIndex((it) => '#' + it.id === location.hash); if (i > -1) { items.forEach((it, j) => { it.classList.toggle('is-active', j === i); btns[j].setAttribute('aria-expanded', j === i); }); } };
  addEventListener('hashchange', fromHash); fromHash();
  document.querySelectorAll('a[href^="#svc-"]').forEach((a) => a.addEventListener('click', () => setTimeout(fromHash, 0)));
})();

(() => {
  const track = document.querySelector('.p-gal__track'); if (!track) return;
  const slides = [...track.querySelectorAll('.p-slide')];
  const [prev, next] = document.querySelectorAll('.p-gal__btn');
  const countEl = document.querySelector('.p-gal__count b'), bar = document.querySelector('.p-gal__prog i');
  const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const current = () => { const pad = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
    let best = 0, d = Infinity; slides.forEach((s, i) => { const x = Math.abs(s.offsetLeft - pad - track.scrollLeft); if (x < d) { d = x; best = i; } }); return best; };
  const update = () => { const i = current(); countEl.textContent = i + 1; bar.style.width = ((i + 1) / slides.length * 100) + '%';
    prev.disabled = track.scrollLeft < 4; next.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 4; };
  const go = (i) => { const pad = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
    const s = slides[Math.max(0, Math.min(slides.length - 1, i))]; track.scrollTo({ left: s.offsetLeft - pad, behavior: smooth }); };
  prev.addEventListener('click', () => go(current() - 1)); next.addEventListener('click', () => go(current() + 1));
  track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); } });
  let t; track.addEventListener('scroll', () => { cancelAnimationFrame(t); t = requestAnimationFrame(update); }, { passive: true });
  addEventListener('resize', update); update();
})();

(() => {
  /* hero title: size each sentence to fill its line, so it always sits on exactly two lines (tablet and up) */
  const h1 = document.querySelector('.hz h1'); if (!h1) return;
  const lines = [...h1.querySelectorAll('.p-hl')];
  const fit = () => {
    h1.style.fontSize = '';
    if (innerWidth < 640) return;
    const fs = parseFloat(getComputedStyle(h1).fontSize);
    const widest = Math.max(...lines.map((l) => { const c = l.children; return c[c.length - 1].getBoundingClientRect().right - c[0].getBoundingClientRect().left; }));
    const cap = parseFloat(getComputedStyle(document.documentElement).fontSize) * 4.5;
    if (widest > 0) h1.style.fontSize = Math.min(cap, fs * (h1.clientWidth / widest) * 0.98) + 'px';
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(fit);
  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fit, 80); });
})();

(() => {
  /* hero photo: the stage pins under the header; the photo grows from the content column (cropped)
     to the largest 3:2 box that fits the screen, so the whole photo is visible at the end */
  const hz = document.querySelector('.hz'), m = hz && hz.querySelector('.hz__media'); if (!m) return;
  const wide = matchMedia('(min-width: 64rem)'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const RATIO = 1.5;
  let g = null, tick = false;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * (2 - t);
  const measure = () => {
    hz.classList.remove('is-pin'); g = null;
    if (!wide.matches || still.matches) return;
    const bar = document.querySelector('.sh__bar'); const top = bar ? bar.offsetHeight : 80;
    const stage = innerHeight - top;
    const vw = document.documentElement.clientWidth;
    const shell = document.querySelector('.hz .wrap').clientWidth - 2 * parseFloat(getComputedStyle(document.querySelector('.hz .wrap')).paddingLeft);
    const endW = vw, endH = Math.min(vw / RATIO, stage);   /* edge to edge; trims a little when the screen is shorter than 3:2 */
    const startW = Math.min(shell, endW), startH = Math.min(endH, Math.max(startW / 2.4, stage * .55));
    const run = 0;   /* no dead pin: the photo is whole the moment it reaches the header, then scrolls on */
    g = { top, stage, startW, startH, endW, endH, run, start: 0 };
    hz.classList.add('is-pin'); g.start = m.getBoundingClientRect().top + scrollY - 40;   /* growth begins with the first bit of scroll */
    hz.style.setProperty('--hz-stage', stage + 'px'); hz.style.setProperty('--hz-run', run + 'px');
    hz.classList.add('is-pin'); upd();
  };
  const upd = () => { tick = false; if (!g) return;
    const r = m.getBoundingClientRect();
    const from = g.start, to = g.top - g.run;          /* starts as the photo rises, ends when the pin releases */
    const p = ease(Math.min(1, Math.max(0, (from - r.top) / (from - to))));
    hz.style.setProperty('--hz-w', lerp(g.startW, g.endW, p).toFixed(1) + 'px');
    hz.style.setProperty('--hz-h', lerp(g.startH, g.endH, p).toFixed(1) + 'px');
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener('resize', measure); wide.addEventListener('change', measure);
  measure();
})();

(() => {
  /* every section title holds to two lines (tablet and up): step the size down only if a title would run to a third line */
  const titles = [...document.querySelectorAll('main h2')].filter((t) => t.id !== 'who-title' && t.id !== 'why-title' && t.id !== 'svc-title');   /* this one is allowed three lines in its narrow column */
  const MIN = 28;
  const run = () => titles.forEach((t) => {
    t.style.fontSize = '';
    if (innerWidth < 600) return;
    const lh = () => parseFloat(getComputedStyle(t).lineHeight);
    let fs = parseFloat(getComputedStyle(t).fontSize);
    let guard = 40;
    while (Math.round(t.getBoundingClientRect().height / lh()) > 2 && fs > MIN && guard--) { fs -= 1; t.style.fontSize = fs + 'px'; }
  });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(run);
  let tm; addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(run, 100); });
})();

(() => {
  /* replay the icon draw whenever a panel opens, and when the section first comes into view */
  const panels = [...document.querySelectorAll('.p-ex__panel')];
  const play = (p) => { p.classList.remove('ico-play'); void p.offsetWidth; p.classList.add('ico-play'); };
  const active = () => document.querySelector('.p-ex__item.is-active .p-ex__panel');
  document.querySelectorAll('.p-ex__btn').forEach((b) => b.addEventListener('click', () => requestAnimationFrame(() => { const p = active(); if (p) play(p); })));
  const ex = document.querySelector('.p-ex');
  if (ex) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { const p = active(); if (p) play(p); o.disconnect(); } }, { threshold: .3 }).observe(ex);
})();

(() => {
  /* FAQ dropdowns: smooth open/close, one open at a time */
  const list = [...document.querySelectorAll('.p-ac__item')]; if (!list.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = 'cubic-bezier(.22,.61,.36,1)';
  const toggle = (d, open) => {
    const a = d.querySelector('.p-ac__a');
    if (reduced) { d.open = open; return; }
    if (open) { d.open = true; const hgt = a.scrollHeight;
      a.animate([{ height: '0px', opacity: 0 }, { height: hgt + 'px', opacity: 1 }], { duration: 380, easing: ease }); }
    else { const hgt = a.scrollHeight;
      const an = a.animate([{ height: hgt + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 300, easing: ease });
      an.onfinish = () => { d.open = false; }; }
  };
  list.forEach((d) => d.querySelector('summary').addEventListener('click', (e) => {
    e.preventDefault(); const willOpen = !d.open;
    if (willOpen) list.forEach((o) => { if (o !== d && o.open) toggle(o, false); });
    toggle(d, willOpen);
  }));
})();

(() => {
  /* "View Our Services": an eased glide (not a jump) down to the menu, then the tabs and first panel settle in */
  const link = document.querySelector('.p-jump'); const target = document.getElementById('service-list');
  const ex = document.querySelector('.p-ex'); if (!link || !target || !ex) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = (t) => 1 - Math.pow(1 - t, 4);
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const header = document.querySelector('.sh__bar');
    const y = target.getBoundingClientRect().top + scrollY - (header ? header.offsetHeight : 0);
    const arrive = () => {
      ex.classList.remove('is-arrived'); void ex.offsetWidth; ex.classList.add('is-arrived');
      const p = document.querySelector('.p-ex__item.is-active .p-ex__panel'); if (p) { p.classList.remove('ico-play'); void p.offsetWidth; p.classList.add('ico-play'); }
      const first = document.querySelector('.p-ex__item.is-active .p-ex__btn'); if (first) first.focus({ preventScroll: true });
    };
    if (reduced) { scrollTo(0, y); return; }
    /* tabs wait out of sight while the page glides, then settle in during the last stretch of the glide — no pop after landing */
    ex.classList.remove('is-arrived'); ex.classList.add('is-pre');
    document.documentElement.style.scrollBehavior = 'auto';
    const start = scrollY, dist = y - start, dur = Math.min(1100, Math.max(600, Math.abs(dist) * .9)); let t0 = null, fired = false;
    const step = (t) => { if (t0 === null) t0 = t; const k = Math.min(1, (t - t0) / dur); scrollTo(0, start + dist * ease(k));
      if (!fired && k >= .45) { fired = true; ex.classList.remove('is-pre'); arrive(); }
      if (k < 1) requestAnimationFrame(step); else { document.documentElement.style.scrollBehavior = ''; } };
    requestAnimationFrame(step);
  });
})();
