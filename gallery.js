{
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const COLORS = { Building: '#1f4fd6', Scripting: '#123a9c', Interface: '#2c6cf0', Effects: '#0d2870', Animation: '#1a5fc4' };
  const items = window.WORK.map((w, i) => ({ ...w, i }));
  let filter = 'All', shown = items, open = 0;

  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const morph = fn => document.startViewTransition && !calm.matches ? document.startViewTransition(fn) : (fn(), null);

  function media(w, full) {   // full: the big version inside the viewer
    if (/\.(mp4|webm)$/i.test(w.file)) {
      const v = el('video', { src: 'work/' + w.file, muted: !full, loop: true, playsInline: true, controls: full, preload: full ? 'auto' : 'metadata' });
      if (w.poster) v.poster = 'work/' + w.poster;
      if (!full) { v.tabIndex = -1; if (!calm.matches) watch.observe(v); }
      return v;
    }
    return el('img', { src: 'work/' + w.file, alt: w.alt || w.title || w.skill, loading: full ? 'eager' : 'lazy', decoding: 'async' });
  }
  // Clips play only while they are on screen.
  const watch = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .35 });

  function draw() {
    shown = items.filter(w => filter === 'All' || w.skill === filter);
    watch.disconnect();
    $('grid').replaceChildren(...shown.map((w, n) => {
      const li = el('li');
      // Wide and narrow alternate so each row reads 7 + 5, then 5 + 7. With an odd count the first tile takes a whole row.
      const m = n - shown.length % 2;
      li.className = m < 0 ? 'solo' : m % 4 === 0 || m % 4 === 3 ? 'wide' : '';
      li.style.viewTransitionName = 'w' + w.i;
      let t;
      if (w.file) {
        t = el('button', { className: 'tile', type: 'button' }, media(w), el('span', { textContent: w.title || w.skill }, ...(w.closeups ? [el('small', { textContent: ` ${w.closeups.length + 1} photos` })] : [])));
        if (w.skill === 'Scripting') t.classList.add('code');
        t.onclick = () => show(w);
      } else {
        t = el('div', { className: 'tile plate' }, el('span', { textContent: w.skill }));
        t.style.setProperty('--c', COLORS[w.skill] || '#1f4fd6');
      }
      li.append(t);
      return li;
    }));
    $('note').hidden = shown.every(w => w.file);
    [...$('filters').children].forEach(b => b.setAttribute('aria-pressed', b.textContent === filter));
  }

  for (const f of ['All', ...new Set(items.map(w => w.skill))]) {
    $('filters').append(el('button', { type: 'button', textContent: f, onclick: () => morph(() => { filter = f; draw(); }) }));
  }

  const real = () => shown.filter(w => w.file);
  function fill(w) {
    open = real().indexOf(w);
    const views = [w, ...(w.closeups || []).map((file, n) => ({ file, alt: `${w.title}, close-up ${n + 1}` }))];
    const thumbs = views.length < 2 ? [] : views.map((v, n) => el('button', { type: 'button', ariaLabel: n ? `Close-up ${n}` : 'Whole piece', onclick: () => look(n) }, el('img', { src: 'work/' + v.file, alt: '' })));
    const look = n => { $('stage').replaceChildren(media(views[n], true)); if (!calm.matches) $('stage').querySelector('video')?.play().catch(() => {}); thumbs.forEach((b, k) => b.ariaCurrent = k === n ? 'true' : null); };
    $('thumbs').replaceChildren(...thumbs);
    look(0);
    $('box-t').textContent = w.title || w.skill;
    $('box-s').textContent = w.say || '';
    $('prev').hidden = $('next').hidden = real().length < 2;
  }
  const show = w => { fill(w); lenis?.stop(); $('box').showModal(); };
  const step = d => { const r = real(); if (r.length > 1) fill(r[(open + d + r.length) % r.length]); };
  $('prev').onclick = () => step(-1);
  $('next').onclick = () => step(1);
  $('close').onclick = () => $('box').close();
  $('box').onclick = e => { if (e.target === $('box')) $('box').close(); };
  $('box').onclose = () => { lenis?.start(); $('stage').replaceChildren(); $('thumbs').replaceChildren(); };
  $('box').onkeydown = e => { if (e.target.tagName !== 'VIDEO' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) step(e.key === 'ArrowLeft' ? -1 : 1); };

  $('links').append(...(window.CONTACT.length ? window.CONTACT.map(c => {
    const small = el('small', { textContent: c.href ? c.label : c.label + ', click to copy' });
    const n = el(c.href ? 'a' : 'button', { className: 'id glass' }, small, c.text);
    if (c.href) { n.href = c.href; n.rel = 'noopener'; }
    else {
      n.type = 'button'; small.ariaLive = 'polite';
      n.onclick = () => navigator.clipboard.writeText(c.text).then(() => { small.textContent = 'Copied'; }, () => { small.textContent = c.label + ', select to copy'; getSelection().selectAllChildren(n); });
    }
    return n;
  }) : [el('p', { textContent: 'Contact links are being added.' })]));

  draw();

  // Starts after draw() so it measures the full page, or an early click on Contact stops short.
  // Wheel and menu scrolling glide. Touch and keyboard stay native, and reduced motion turns it off.
  const lenis = window.Lenis && new Lenis({ autoRaf: true, anchors: { duration: 1.4 }, lerp: .09 });

  // Light and a slight tilt follow the pointer across a tile.
  $('grid').addEventListener('pointermove', e => {
    const t = e.pointerType === 'mouse' && !calm.matches && e.target.closest('.tile');
    if (!t) return;
    const r = t.parentNode.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (const [k, v] of [['--x', x + 'px'], ['--y', y + 'px'], ['--rx', (.5 - y / r.height) * 5 + 'deg'], ['--ry', (x / r.width - .5) * 5 + 'deg']]) t.style.setProperty(k, v);
  }, { passive: true });

  // Mark the part of the page you are in, and slide the light in the menu to it.
  const nav = [...document.querySelectorAll('nav a')], pill = document.querySelector('nav i');
  function slide() {
    const a = nav.find(a => a.ariaCurrent && a.offsetWidth);
    pill.style.opacity = a ? 1 : 0;
    if (a) { pill.style.width = a.offsetWidth + 'px'; pill.style.transform = `translateX(${a.offsetLeft}px)`; }
  }
  const mark = new IntersectionObserver(es => { es.forEach(e => {
    const a = nav.find(a => a.hash === '#' + e.target.id);
    e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  }); slide(); }, { rootMargin: '-45% 0px -54% 0px' });
  addEventListener('resize', slide);
  document.fonts.ready.then(slide);
  nav.forEach(a => mark.observe(document.querySelector(a.hash)));
}
