{
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const COLORS = { Building: '#1e78e6', Scripting: '#ffc629', Interface: '#ff8fb2', Effects: '#e0352b', Animation: '#ff7f4a' };
  const items = window.WORK.map((w, i) => ({ ...w, i }));
  let filter = 'All', shown = items, open = 0;

  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const morph = fn => document.startViewTransition && !calm.matches ? document.startViewTransition(fn) : (fn(), null);

  function media(w, full) {
    if (/\.(mp4|webm)$/i.test(w.file)) {
      const v = el('video', { src: 'work/' + w.file, muted: !full, loop: true, playsInline: true, controls: full, preload: full ? 'auto' : 'metadata' });
      if (w.poster) v.poster = 'work/' + w.poster;
      if (!full) { v.tabIndex = -1; if (!calm.matches) watch.observe(v); }
      return v;
    }
    return el('img', { src: 'work/' + w.file, alt: w.title || w.skill, loading: full ? 'eager' : 'lazy', decoding: 'async' });
  }
  // Clips play only while they are on screen.
  const watch = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .35 });

  function draw() {
    shown = items.filter(w => filter === 'All' || w.skill === filter);
    watch.disconnect();
    $('grid').replaceChildren(...shown.map((w, n) => {
      const li = el('li');
      // Wide and narrow alternate so each row reads 7 + 5, then 5 + 7. A lone last tile fills its row.
      li.className = n === shown.length - 1 && n % 2 === 0 ? 'solo' : n % 4 === 0 || n % 4 === 3 ? 'wide' : '';
      li.style.viewTransitionName = 'w' + w.i;
      let t;
      if (w.file) {
        t = el('button', { className: 'tile', type: 'button' }, media(w), el('span', { textContent: w.title || w.skill }));
        t.onclick = () => show(w);
      } else {
        t = el('div', { className: 'tile plate' }, el('span', { textContent: w.skill }));
        t.style.setProperty('--c', COLORS[w.skill] || '#35a645');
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
    $('stage').replaceChildren(media(w, true));
    $('box-t').textContent = w.title || w.skill;
    $('box-s').textContent = w.say || '';
    $('prev').hidden = $('next').hidden = real().length < 2;
  }
  const show = w => { fill(w); $('box').showModal(); };
  const step = d => { const r = real(); if (r.length > 1) fill(r[(open + d + r.length) % r.length]); };
  $('prev').onclick = () => step(-1);
  $('next').onclick = () => step(1);
  $('close').onclick = () => $('box').close();
  $('box').onclick = e => { if (e.target === $('box')) $('box').close(); };
  $('box').onclose = () => $('stage').replaceChildren();
  $('box').onkeydown = e => { if (e.target.tagName !== 'VIDEO' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) step(e.key === 'ArrowLeft' ? -1 : 1); };

  $('links').append(...(window.CONTACT.length ? window.CONTACT.map(c => {
    const small = el('small', { textContent: c.href ? c.label : c.label + ', click to copy' });
    const n = el(c.href ? 'a' : 'button', { className: 'id' }, small, c.text);
    if (c.href) { n.href = c.href; n.rel = 'noopener'; }
    else {
      n.type = 'button'; small.ariaLive = 'polite';
      n.onclick = () => navigator.clipboard.writeText(c.text).then(() => { small.textContent = 'Copied'; }, () => { small.textContent = c.label + ', select to copy'; getSelection().selectAllChildren(n); });
    }
    return n;
  }) : [el('p', { textContent: 'Contact links are being added.' })]));

  draw();

  // Mark the part of the page you are in.
  const nav = [...document.querySelectorAll('nav a')];
  const mark = new IntersectionObserver(es => es.forEach(e => {
    const a = nav.find(a => a.hash === '#' + e.target.id);
    e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  nav.forEach(a => mark.observe(document.querySelector(a.hash)));
}
