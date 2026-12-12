// Fathom interaction test. One animation engine (GSAP). Everything here is progressive enhancement:
// without JS, or with reduced motion, the page is a complete static document.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches && matchMedia('(hover: hover)').matches;
  const state = (window.__fathom = { reduced: reduce, fine, cursor: false, magnetic: 0, header: 'shown' });

  // ---- header: hides when scrolling down, returns on scroll up or focus ----
  const bar = $('#top-bar');
  if (bar) {
    let last = scrollY;
    addEventListener('scroll', () => {
      const y = scrollY;
      if (y > last + 8 && y > 240) { bar.classList.add('is-hidden'); state.header = 'hidden'; }
      else if (y < last - 8 || y < 80) { bar.classList.remove('is-hidden'); state.header = 'shown'; }
      last = y;
    }, { passive: true });
    bar.addEventListener('focusin', () => { bar.classList.remove('is-hidden'); state.header = 'shown'; });
  }

  // ---- project preview (works with hover AND keyboard focus; inline thumbnails on touch) ----
  const prev = $('#preview');
  const rows = $$('.row');
  rows.forEach((r) => r.addEventListener('click', () => { const h = $('h3', r); if (h) h.style.viewTransitionName = 'case-title'; }));
  addEventListener('pageshow', () => $$('.row h3').forEach((h) => (h.style.viewTransitionName = '')));

  if (prev && fine && rows.length) {
    const pos = { x: 0, y: 0 };
    const place = (x, y) => {
      const w = prev.offsetWidth, h = prev.offsetHeight;
      pos.x = Math.min(innerWidth - w - 16, Math.max(16, x + 28)); pos.y = Math.min(innerHeight - h - 16, Math.max(16, y - h / 2));
    };
    const show = (row) => { prev.style.background = getComputedStyle(row).getPropertyValue('--g'); prev.style.opacity = '1'; };
    const hide = () => { prev.style.opacity = '0'; };
    if (window.gsap && !reduce) {
      gsap.set(prev, { xPercent: 0, scale: .9 });
      const qx = gsap.quickTo(prev, 'x', { duration: .5, ease: 'power3' }), qy = gsap.quickTo(prev, 'y', { duration: .5, ease: 'power3' });
      const apply = () => { qx(pos.x); qy(pos.y); };
      rows.forEach((r) => {
        r.addEventListener('pointerenter', (e) => { show(r); place(e.clientX, e.clientY); gsap.set(prev, { x: pos.x, y: pos.y }); gsap.to(prev, { scale: 1, duration: .45, ease: 'power3.out', overwrite: 'auto' }); });
        r.addEventListener('pointermove', (e) => { place(e.clientX, e.clientY); apply(); });
        r.addEventListener('pointerleave', () => { hide(); gsap.to(prev, { scale: .9, duration: .3, overwrite: 'auto' }); });
      });
    } else {                                                        // reduced motion: appear in place, no following
      rows.forEach((r) => {
        r.addEventListener('pointerenter', (e) => { show(r); place(e.clientX, e.clientY); prev.style.transform = `translate(${pos.x}px,${pos.y}px)`; });
        r.addEventListener('pointerleave', hide);
      });
    }
    rows.forEach((r) => {                                           // keyboard: preview docks beside the focused row
      r.addEventListener('focus', () => { if (!r.matches(':hover')) { const b = r.getBoundingClientRect(); show(r); place(b.right - 340, b.top + b.height / 2); prev.style.transform = `translate(${pos.x}px,${pos.y}px)`; if (window.gsap) gsap.set(prev, { x: pos.x, y: pos.y, scale: 1 }); } });
      r.addEventListener('blur', hide);
    });
    state.preview = true;
  }

  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);

  // ---- custom cursor + magnetic buttons: fine pointer and motion allowed only; native cursor stays ----
  if (fine && !reduce) {
    const dot = document.createElement('div'), ring = document.createElement('div');
    dot.className = 'cur'; ring.className = 'cur-ring'; ring.innerHTML = '<span></span>';
    [dot, ring].forEach((e) => { e.setAttribute('aria-hidden', 'true'); e.style.opacity = '0'; document.body.appendChild(e); });
    const label = $('span', ring);
    const dx = gsap.quickTo(dot, 'x', { duration: .1 }), dy = gsap.quickTo(dot, 'y', { duration: .1 });
    const rx = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3' });
    let seen = false;
    addEventListener('pointermove', (e) => {
      if (!seen) { seen = true; gsap.set([dot, ring], { x: e.clientX, y: e.clientY, opacity: 1 }); state.cursor = true; }
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-cursor], a, button');
      const view = t && t.dataset.cursor === 'view';
      ring.classList.toggle('is-view', !!view); ring.classList.toggle('is-link', !!t && !view);
      label.textContent = view ? (t.dataset.label || 'View') : '';
    });
    document.documentElement.addEventListener('pointerleave', () => gsap.to([dot, ring], { opacity: 0, duration: .2 }));
    document.documentElement.addEventListener('pointerenter', () => seen && gsap.to([dot, ring], { opacity: 1, duration: .2 }));

    $$('[data-magnetic]').forEach((el) => {
      const mx = gsap.quickTo(el, 'x', { duration: .5, ease: 'power3' }), my = gsap.quickTo(el, 'y', { duration: .5, ease: 'power3' });
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); mx((e.clientX - (r.left + r.width / 2)) * .35); my((e.clientY - (r.top + r.height / 2)) * .35); });
      el.addEventListener('pointerleave', () => { mx(0); my(0); });
      state.magnetic++;
    });
  }

  if (reduce) return;                                               // static, readable page below this line

  // ---- home page scroll choreography ----
  if ($('.hero')) {
    gsap.from('.hero h1 .line > span', { yPercent: 105, duration: 1.15, ease: 'power4.out', stagger: .1, delay: .05 });
    gsap.from('.hero .row2', { opacity: 0, y: 20, duration: .9, ease: 'power3.out', delay: .6 });
    // CSS animation drives the marquee; GSAP only adds a velocity skew on the inner lists
    const skew = gsap.quickTo('.marquee ul', 'skewX', { duration: .5, ease: 'power3' });
    ScrollTrigger.create({ onUpdate: (s) => skew(gsap.utils.clamp(-8, 8, s.getVelocity() / -300)) });

    const mm = gsap.matchMedia();
    mm.add('(min-width: 48.0625rem)', () => {
      const cards = $$('.sc');                                      // stacking cards: previous one recedes as the next covers it
      cards.forEach((c, i) => {
        const next = cards[i + 1]; if (!next) return;
        gsap.to(c, { scale: .93, '--dim': .35, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 20%', scrub: true } });
      });
      const t = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.about .frame', start: 'top 85%', end: 'top 10%', scrub: true } });
      t.fromTo('#photo', { clipPath: 'inset(22% 24% round 14px)' }, { clipPath: 'inset(0% 0% round 14px)', duration: 1 }, 0)
       .fromTo('#photo p', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .4 }, .6);        // text appears only once the frame has opened
    });
    mm.add('(max-width: 48rem)', () => {
      const t = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.about .frame', start: 'top 90%', end: 'top 25%', scrub: true } });
      t.fromTo('#photo', { clipPath: 'inset(12% 8% round 14px)' }, { clipPath: 'inset(0% 0% round 14px)', duration: 1 }, 0).fromTo('#photo p', { opacity: 0 }, { opacity: 1, duration: .4 }, .6);
    });
  }

  // ---- case page ----
  if ($('#ct')) {
    $$('.shot .inner').forEach((el) => gsap.fromTo(el, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  }
  addEventListener('load', () => ScrollTrigger.refresh());
})();

// ---- case page content from ?p= (placeholder data; no-JS shows project one) ----
(() => {
  const ct = document.getElementById('ct'); if (!ct) return;
  const P = [['northlight', 'identity + motion', '2025', 'linear-gradient(150deg,#ff6a3d,#7a1d0a)'], ['fieldnotes', 'product film', '2025', 'linear-gradient(150deg,#10b981,#052e22)'], ['loom & co', 'brand system', '2024', 'linear-gradient(150deg,#e4ff4a,#4a5a00)'], ['tidemark', 'title sequence', '2024', 'linear-gradient(150deg,#7c8cff,#10163f)'], ['paper plane', 'interface motion', '2023', 'linear-gradient(150deg,#ff9ecb,#5c0f33)'], ['quiet hours', 'identity', '2023', 'linear-gradient(150deg,#ffd27a,#5a3600)']];
  const n = Math.min(6, Math.max(1, parseInt(new URLSearchParams(location.search).get('p'), 10) || 1)) - 1, p = P[n], nx = P[(n + 1) % 6];
  ct.textContent = p[0]; document.getElementById('cc').textContent = p[1]; document.getElementById('cy').textContent = p[2];
  document.title = `${p[0]} — Fathom (placeholder case study)`;
  document.getElementById('shot1').style.setProperty('--g', p[3]);
  document.getElementById('nt').textContent = nx[0]; document.getElementById('next').href = `case.html?p=${((n + 1) % 6) + 1}`;
})();
