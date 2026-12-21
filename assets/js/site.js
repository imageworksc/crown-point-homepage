/* ==========================================================================
   Crown Point Construction — shared behaviour for every page (home and subpages)
   1. Entrance reveals for [data-reveal]
   2. Header: scrolled state, Services panel, mobile menu, current nav link
   3. Scroll progress line under the header + gentle parallax on [data-parallax]
   4. FAQ dropdowns (.p-ac__item)
   5. Process steps with descriptions keep equal line counts (.sp-steps--text)
   Page-specific scripts stay inline on their own page.
   ========================================================================== */
'use strict';

(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 1. entrance reveals ---------- */
  const targets = [...document.querySelectorAll('[data-reveal]')];
  if (targets.length) {
    /* the stylesheet only hides a target while this flag is on, so a failed script leaves a readable page */
    root.setAttribute('data-anim', 'on');
    if (reduced.matches || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-revealed'));
    } else {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-revealed'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -12% 0px', threshold: .12 });
      targets.forEach((el) => io.observe(el));
      /* anything in the last slice of a fully scrolled page would never trigger: reveal it at the bottom */
      const rest = () => {
        if (innerHeight + scrollY < root.scrollHeight - 2) return;
        targets.forEach((el) => { if (!el.classList.contains('is-revealed')) { el.classList.add('is-revealed'); io.unobserve(el); } });
        removeEventListener('scroll', rest);
      };
      addEventListener('scroll', rest, { passive: true });
      addEventListener('load', rest);
      rest();
    }
  }

  /* ---------- 2. header ---------- */
  const header = document.querySelector('.sh');
  if (header) {
    addEventListener('scroll', () => header.classList.toggle('is-scrolled', scrollY > 8), { passive: true });

    /* Services panel: hover on a mouse, click / keyboard everywhere */
    const dd = header.querySelector('.sh__dd'), btn = header.querySelector('.sh__ddbtn'), panel = document.getElementById('sh-services');
    if (dd && btn && panel) {
      const setPanel = (o) => { btn.setAttribute('aria-expanded', o); panel.classList.toggle('is-open', o); };
      btn.addEventListener('click', () => setPanel(btn.getAttribute('aria-expanded') !== 'true'));
      const fine = matchMedia('(hover: hover) and (pointer: fine)');
      let t;
      dd.addEventListener('mouseenter', () => { if (!fine.matches) return; clearTimeout(t); setPanel(true); });
      dd.addEventListener('mouseleave', () => { if (!fine.matches) return; clearTimeout(t); t = setTimeout(() => setPanel(false), 180); });
      btn.addEventListener('click', (e) => { if (fine.matches && dd.matches(':hover')) { e.stopImmediatePropagation(); setPanel(true); } }, true);
      dd.addEventListener('focusout', (e) => { if (!dd.contains(e.relatedTarget)) setPanel(false); });
      panel.addEventListener('click', (e) => { if (e.target.closest('a')) setPanel(false); });
      document.addEventListener('click', (e) => { if (!e.target.closest('.sh__dd')) setPanel(false); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('is-open')) { setPanel(false); btn.focus(); } });
    }

    /* mobile menu */
    const mBtn = header.querySelector('.sh__menu'), mP = document.getElementById('sh-mobile');
    if (mBtn && mP) {
      const setM = (o) => {
        if (o) mP.style.setProperty('--sh-m-top', header.getBoundingClientRect().bottom + 'px');
        mBtn.setAttribute('aria-expanded', o); mP.classList.toggle('is-open', o); header.classList.toggle('is-open', o);
        document.body.style.overflow = o ? 'hidden' : '';
      };
      mBtn.addEventListener('click', () => setM(mBtn.getAttribute('aria-expanded') !== 'true'));
      mP.addEventListener('click', (e) => { if (e.target.closest('a')) setM(false); });
      matchMedia('(min-width: 64rem)').addEventListener('change', (e) => { if (e.matches) setM(false); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mP.classList.contains('is-open')) { setM(false); mBtn.focus(); } });
    }

    /* current nav link: on a subpage the link with aria-current="page" stays underlined;
       links to sections on this same page (#id) follow the section in view */
    const links = [...header.querySelectorAll('.sh__nav a.sh__link[href^="#"]')];
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const secs = [...map.keys()].map((id) => document.getElementById(id)).filter(Boolean);
    if (secs.length && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) links.forEach((a) => a.classList.toggle('is-current', a === map.get(e.target.id)));
      }), { rootMargin: '-45% 0px -50% 0px' });
      secs.forEach((s) => io.observe(s));
    }
  }

  /* ---------- 3. scroll progress + parallax ---------- */
  const par = [...document.querySelectorAll('[data-parallax]')];
  let ticking = false;
  const frame = () => {
    const max = root.scrollHeight - innerHeight;
    if (header) header.style.setProperty('--p-prog', max > 0 ? (scrollY / max).toFixed(4) : 0);
    if (!reduced.matches) par.forEach((el) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--p-par', ((r.top + r.height / 2 - innerHeight / 2) / innerHeight * -40).toFixed(1) + 'px');
    });
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  addEventListener('resize', frame);
  frame();

  /* ---------- 4. FAQ dropdowns: smooth open/close, one open at a time ---------- */
  {
    const list = [...document.querySelectorAll('.p-ac__item')];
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
  }

  /* ---------- 5. process steps with descriptions: every step ends on the same number of lines ---------- */
  /* columns get widths in proportion to their text, then are nudged until the line counts match */
  document.querySelectorAll('.sp-steps--text').forEach((list) => {
    const items = [...list.children];
    const wide = matchMedia('(min-width: 80rem)');
    const lines = (el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
    const count = (li) => [...li.querySelectorAll('.sp-steps__t, .sp-steps__d')].reduce((n, el) => n + lines(el), 0);
    const balance = () => {
      list.style.gridTemplateColumns = '';
      if (!wide.matches) return;
      const fr = items.map((li) => li.textContent.trim().length);
      let best = null;
      for (let i = 0; i < 60; i++) {
        list.style.gridTemplateColumns = fr.map((f) => f.toFixed(2) + 'fr').join(' ');
        const n = items.map(count), max = Math.max(...n), min = Math.min(...n);
        if (!best || max - min < best.spread) best = { spread: max - min, cols: list.style.gridTemplateColumns };
        if (max === min) break;
        n.forEach((c, j) => { if (c === max) fr[j] *= 1.05; else if (c === min) fr[j] *= .97; });
      }
      list.style.gridTemplateColumns = best.cols;   /* keep the closest match if an exact one is not possible */
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(balance);
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(balance, 120); });
  });

  /* forms are not connected yet: keep them from reloading the page */
  document.querySelectorAll('form.y-form').forEach((f) => f.addEventListener('submit', (e) => e.preventDefault()));
})();
