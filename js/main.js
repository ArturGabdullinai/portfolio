(() => {
  const root = document.documentElement;
  const motion = root.classList.contains('mo');
  const $ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v) => Math.min(1, Math.max(0, v));

  /* ---------- lightbox: the only place with sound ---------- */
  const lb = document.querySelector('.lb');
  const lbbox = lb.querySelector('.lbbox');
  let opener = null;

  function open(link) {
    opener = link;
    lbbox.style.setProperty('--ar', link.dataset.ratio);
    lbbox.style.setProperty('--mw', 'img' in link.dataset ? '1200px' : '9999px');
    let el;
    if ('full' in link.dataset) {
      el = document.createElement('video');
      el.controls = true;
      el.playsInline = true;
      el.src = link.href;
    } else {
      el = new Image();
      el.src = link.href;
      el.alt = link.getAttribute('aria-label') || '';
    }
    lbbox.replaceChildren(el);
    const bar = innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    if (bar) document.body.style.paddingRight = bar + 'px';
    lb.showModal();
    previews.forEach((p) => p.video && p.video.pause());
    if (el.play) el.play().catch(() => {});
  }
  function closed() {
    const v = lbbox.querySelector('video');
    if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    lbbox.replaceChildren();
    root.style.overflow = '';
    document.body.style.paddingRight = '';
    if (opener) opener.focus({ preventScroll: true });
    opener = null;
    previews.forEach((p) => p.near && start(p));
  }
  lb.addEventListener('close', closed);
  lb.addEventListener('click', (e) => { if (!lbbox.contains(e.target)) lb.close(); });

  $('a[data-full],a[data-img]').forEach((a) => {
    a.setAttribute('role', 'button');
    a.setAttribute('aria-haspopup', 'dialog');
    a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      open(a);
    });
    a.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); open(a); } });
  });

  /* ---------- silent previews: load and play only near the screen ---------- */
  const previews = new Map();
  function start(p) {
    if (lb.open) return;
    if (!p.video) {
      const v = p.video = document.createElement('video');
      v.className = 'pre';
      v.muted = v.defaultMuted = v.loop = v.playsInline = true;
      v.preload = 'none';
      v.tabIndex = -1;
      v.setAttribute('aria-hidden', 'true');
      v.disablePictureInPicture = true;
      v.addEventListener('playing', () => v.classList.add('on'), { once: true });
      v.src = p.el.dataset.preview;
      p.el.querySelector('img').after(v);
    }
    p.video.play().catch(() => {});
  }
  if (motion) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const p = previews.get(e.target);
      p.near = e.isIntersecting;
      if (p.near) start(p); else if (p.video) p.video.pause();
    }), { rootMargin: '15% 0px' });
    $('[data-preview]').forEach((el) => { previews.set(el, { el, near: false, video: null }); io.observe(el); });
  }
  if (!motion) return;

  /* ---------- titles, letter by letter ---------- */
  $('[data-split]').forEach((el) => {
    const text = el.textContent;
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    let i = 0;
    text.split(' ').forEach((word, n) => {
      if (n) vis.append(' ');
      const w = document.createElement('span');
      w.className = 'w';
      for (const c of word) {
        const s = document.createElement('span');
        s.className = 'ch';
        s.style.setProperty('--i', i++);
        s.textContent = c;
        w.append(s);
      }
      vis.append(w);
    });
    const sr = document.createElement('span');
    sr.className = 'sr';
    sr.textContent = text;
    el.replaceChildren(sr, vis);
  });
  const heads = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('go'); heads.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px' });
  $('.head,.txt,h1,.end h2').forEach((h) => heads.observe(h));

  /* ---------- cards fly in one after another with an RGB split ---------- */
  const cards = new IntersectionObserver((es) => {
    es.filter((e) => e.isIntersecting).forEach(({ target: t }, i) => {
      cards.unobserve(t);
      t.style.setProperty('--d', i * 0.085 + 's');
      const card = t.querySelector('.card');
      const img = card.querySelector('img');
      const fx = document.createElement('span');
      fx.className = 'fx';
      for (let n = 0; n < 2; n++) {
        const c = document.createElement('i');
        c.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
        fx.append(c);
      }
      card.append(fx);
      t.classList.add('in');
      setTimeout(() => { fx.remove(); t.classList.remove('rise', 'in'); }, i * 85 + 700);
    });
  }, { rootMargin: '0px 0px -9% 0px' });
  $('.rise').forEach((c) => cards.observe(c));

  /* ---------- things tied to the scroll position ---------- */
  const phone = matchMedia('(max-width:760px)');
  const parts = [];
  const add = (target, draw) => parts.push({ target, draw, now: null });

  $('.stage').forEach((st) => {
    const box = st.querySelector('.box');
    add(() => {
      const r = st.getBoundingClientRect(), h = innerHeight;
      return phone.matches
        ? clamp((h - box.getBoundingClientRect().top) / (h * 0.62))
        : clamp((h * 0.75 - r.top) / (h * 1.2));
    }, (p) => {
      const q = 1 - p;
      box.style.clipPath = p > 0.999 ? 'none' : phone.matches
        ? `inset(${q * 14}% ${q * 26}% round ${q * 22}px)`
        : `inset(${q * 12}% ${q * 30}% ${q * 34}% round ${q * 40}px)`;
      const s = `scale(${1 + q * 0.28})`;
      box.querySelectorAll('img,video').forEach((m) => { m.style.transition = 'none'; m.style.transform = s; });
    });
  });

  const k = document.querySelector('[data-count]');
  add(() => {
    const r = k.parentNode.getBoundingClientRect();
    return clamp((innerHeight * 0.95 - r.top) / (innerHeight * 0.5));
  }, (p) => { k.textContent = Math.round(p * k.dataset.count) + 'K'; });

  const rows = document.querySelector('.rows');
  const tracks = $('.row').map((r) => ({ el: r.firstElementChild, dir: +r.dataset.row }));
  add(() => {
    const r = rows.getBoundingClientRect(), h = innerHeight;
    // starts a little before the block is pinned and ends a little after
    return clamp((h * 0.5 - r.top) / (r.height));
  }, (p) => tracks.forEach(({ el, dir }) => {
    const span = Math.max(0, el.offsetWidth - root.clientWidth);
    el.style.transform = `translate3d(${-span * (dir > 0 ? p : 1 - p)}px,0,0)`;
  }));
  // sideways images are clipped, so lazy loading would notice them too late
  new IntersectionObserver((es, o) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    $('img', rows).forEach((i) => { i.loading = 'eager'; });
    o.disconnect();
  }), { rootMargin: '150% 0px' }).observe(rows);

  let raf = 0, last = 0;
  function frame(t) {
    const f = 1 - Math.exp(-Math.min(50, t - last || 16) / 70);
    last = t;
    let moving = false;
    // read everything first, then write
    const goals = parts.map((p) => p.target());
    parts.forEach((p, i) => {
      const g = goals[i];
      if (p.now === g && !p.dirty) return;
      p.now = p.now === null || Math.abs(g - p.now) < 0.0006 ? g : p.now + (g - p.now) * f;
      p.dirty = false;
      p.draw(p.now);
      if (p.now !== g) moving = true;
    });
    raf = moving ? requestAnimationFrame(frame) : 0;
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { parts.forEach((p) => { p.dirty = true; }); kick(); });
  kick();
})();
