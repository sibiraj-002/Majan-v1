/* Majan homepage: plain JavaScript, no dependencies */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

  /* Every picture ships with the project. Where Majan's own photo or a client logo is
     available online, it is loaded in the background and swapped in only once it is ready. */
  const upgrade = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target, live = new Image();
    upgrade.unobserve(el);
    live.onload = () => {
      if (el.tagName === 'IMG') { el.src = live.src; el.alt = el.dataset.liveAlt; el.classList.add('is-live'); }
      else { live.alt = el.dataset.name; el.replaceChildren(live); }
    };
    live.src = el.dataset.live;
  }), { rootMargin: '150% 0px' });
  $$('[data-live]').forEach((el) => upgrade.observe(el));

  /* Header */
  const header = $('[data-header]');
  const alwaysSolid = header.classList.contains('is-solid');
  const burger = $('.burger');
  const setNav = (open) => {
    root.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  burger.addEventListener('click', () => setNav(!root.classList.contains('nav-open')));
  const closeMenus = (except) => $$('.has-menu.is-open').forEach((li) => {
    if (li === except) return;
    li.classList.remove('is-open');
    $('.menu-toggle', li).setAttribute('aria-expanded', 'false');
  });
  $$('.menu-toggle').forEach((btn) => btn.addEventListener('click', () => {
    const li = btn.parentElement;
    closeMenus(li);
    btn.setAttribute('aria-expanded', li.classList.toggle('is-open'));
  }));
  document.addEventListener('click', (e) => { if (!e.target.closest('.has-menu')) closeMenus(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = $('.has-menu.is-open .menu-toggle');
    if (open) { closeMenus(); open.focus(); } else if (root.classList.contains('nav-open')) { setNav(false); burger.focus(); }
  });
  $$('.nav a').forEach((a) => a.addEventListener('click', () => { setNav(false); closeMenus(); }));
  matchMedia('(min-width: 1101px)').addEventListener('change', () => { setNav(false); closeMenus(); });

  /* Clipped images do not trigger native lazy loading, so start them one screen early */
  const near = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    $$('img[loading="lazy"]', e.target).forEach((img) => { img.loading = 'eager'; });
    near.unobserve(e.target);
  }), { rootMargin: '100% 0px' });
  $$('[data-wipe], .industry-stage, .cap-strip').forEach((el) => near.observe(el));

  /* Reveal on scroll */
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); }
  }), { threshold: 0.04 });
  $$('[data-reveal], [data-wipe]').forEach((el) => seen.observe(el));

  /* Industries: one open at a time, image follows */
  const industries = $$('.industry');
  const stage = $$('.industry-stage img');
  const openIndustry = (i) => {
    if (industries[i].classList.contains('is-open')) return;
    industries.forEach((li, n) => {
      li.classList.toggle('is-open', n === i);
      $('button', li).setAttribute('aria-expanded', n === i);
    });
    stage.forEach((img) => { img.classList.toggle('was-on', img.classList.contains('is-on')); img.classList.remove('is-on'); });
    if (stage[i]) { void stage[i].offsetWidth; stage[i].classList.remove('was-on'); stage[i].classList.add('is-on'); }
  };
  industries.forEach((li, i) => $('button', li).addEventListener('click', () => openIndustry(i)));
  const openFromHash = () => {
    const i = industries.findIndex((li) => '#' + li.id === location.hash);
    if (i > -1) openIndustry(i);
  };
  addEventListener('hashchange', openFromHash); openFromHash();

  /* Capabilities strip */
  const strip = $('.cap-strip');
  if (strip) {
    const arrows = $$('[data-strip]');
    const update = () => {
      arrows[0].disabled = strip.scrollLeft < 8;
      arrows[1].disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 8;
    };
    arrows.forEach((b) => b.addEventListener('click', () => {
      const step = strip.children[1].offsetLeft - strip.children[0].offsetLeft;
      strip.scrollBy({ left: step * b.dataset.strip, behavior: calm ? 'auto' : 'smooth' });
    }));
    strip.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update); update();
  }

  /* Process: a flat sheet is drawn, cut, printed, folded and closed as the page scrolls.
     Scrolling sets a target; the playhead eases towards it every screen refresh and
     neighbouring frames are blended, so the motion stays fluid with any mouse or trackpad.
     On phones the section is not pinned: tapping a step plays the animation to that point. */
  const process = $('[data-process]');
  let updateProcess = () => {};
  if (process) {
    const steps = $$('.step', process), list = $('.steps', process);
    const canvas = $('.process-canvas', process), ctx = canvas.getContext('2d');
    const pinned = matchMedia('(min-width: 901px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)');
    const COUNT = 120;
    // [frame, progress]: the fastest movements get the most frames
    const KEYS = [[0, 0.0], [20, 0.3333], [21, 0.3452], [43, 0.4762], [45, 0.5], [59, 0.6667], [65, 0.7059], [83, 0.7647], [119, 1.0]];
    const REST = [0.155, 0.325, 0.495, 0.662, 0.832, 1]; // where each step is complete
    const frames = [];
    let active = 0, target = 0, head = 0, last = 0, running = false, painted = '', held = false;

    const show = (i) => {
      if (i === active) return;
      active = i;
      steps.forEach((s, n) => {
        s.classList.toggle('is-on', n === i);
        if (n === i) $('button', s).setAttribute('aria-current', 'step'); else $('button', s).removeAttribute('aria-current');
      });
      list.style.setProperty('--at', i);
    };

    const ready = (i) => frames[i] && frames[i].ok;
    const nearest = (i) => {
      for (let d = 0; d < COUNT; d++) { if (ready(i - d)) return i - d; if (ready(i + d)) return i + d; }
      return -1;
    };
    // convert between progress (1) and frame number (0)
    const map = (v, from) => {
      const k = Math.max(1, KEYS.findIndex((key) => v <= key[from] + 1e-6)), a = KEYS[k - 1], b = KEYS[k];
      return a[1 - from] + (b[1 - from] - a[1 - from]) * clamp((v - a[from]) / (b[from] - a[from]));
    };
    const paint = () => {
      const f = map(head, 1);
      let i = Math.floor(f + 0.001), mix = Math.round(clamp((f - i - 0.2) / 0.6) * 20) / 20;
      if (!ready(i) || (mix && !ready(i + 1))) { i = nearest(Math.round(f)); mix = 0; }
      if (i < 0 || painted === i + ':' + mix) return;
      painted = i + ':' + mix;
      ctx.globalAlpha = 1;
      ctx.drawImage(frames[i], 0, 0, canvas.width, canvas.height);
      if (mix) { ctx.globalAlpha = mix; ctx.drawImage(frames[i + 1], 0, 0, canvas.width, canvas.height); }
      // decode a few frames ahead in the direction of travel
      const dir = target >= head ? 1 : -1;
      for (let n = 2; n < 6; n++) if (ready(i + n * dir)) frames[i + n * dir].decode().catch(() => {});
    };

    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const gap = target - head;
      // ease out, with a speed limit so a long jump plays as a fold instead of a cut
      const step = clamp(gap * (1 - Math.exp(-8 * dt)), -0.75 * dt, 0.75 * dt);
      head = Math.abs(gap) < 0.0004 ? target : head + step;
      paint();
      running = head !== target;
      if (running) requestAnimationFrame(tick);
    };
    const go = (p) => {
      target = map(Math.round(map(clamp(p), 1)), 0); // always come to rest on a whole, sharp frame
      if (calm) { head = target; paint(); return; }
      if (!running && head !== target) { running = true; last = performance.now(); requestAnimationFrame(tick); }
    };

    updateProcess = () => {
      if (!pinned.matches || held) return;
      const r = process.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - innerHeight));
      show(Math.min(5, Math.floor(p * 6)));
      go(p);
    };
    const rest = () => { if (!pinned.matches) go(REST[active]); else updateProcess(); };
    pinned.addEventListener('change', rest);

    steps.forEach((s, i) => $('button', s).addEventListener('click', () => {
      show(i);
      go(REST[i]);
      if (!pinned.matches) return;
      // Move the scroll position to match. While pinned this cannot be seen; the fold plays instead.
      const r = process.getBoundingClientRect(), inside = r.top <= 1 && r.bottom >= innerHeight - 1;
      held = true;
      scrollTo({ top: r.top + scrollY + (r.height - innerHeight) * Math.min(REST[i], 0.985), behavior: inside ? 'instant' : 'smooth' });
      const release = () => { held = false; updateProcess(); };
      if (inside) requestAnimationFrame(() => requestAnimationFrame(release)); else setTimeout(release, 900);
    }));

    // Load well before the section arrives: a coarse pass first, then every frame in between
    const src = (i) => (window.MAJAN_FRAMES ? window.MAJAN_FRAMES[i] : `assets/images/process/f${String(i).padStart(3, '0')}.webp`);
    new IntersectionObserver((entries, o) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      o.disconnect();
      const order = [...Array(COUNT).keys()].sort((x, y) => (x % 9 ? 1 : 0) - (y % 9 ? 1 : 0));
      order.forEach((i) => {
        const im = new Image();
        frames[i] = im;
        im.onload = () => { im.ok = true; if (!running) paint(); };
        im.src = src(i);
      });
    }, { rootMargin: '250% 0px' }).observe(process);
    // Phones: the first drawing plays when the picture comes into view
    new IntersectionObserver((entries, o) => { if (entries[0].isIntersecting) { o.disconnect(); rest(); } }, { threshold: 0.4 }).observe(canvas);
  }

  /* One scroll loop for header, drift and process */
  const heroMedia = $('[data-hero]');
  const drift = $('[data-drift] img'), closing = $('[data-drift-img]');
  const slide = (img, box, range) => {
    const r = box.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = clamp((innerHeight - r.top) / (innerHeight + r.height));
    img.style.transform = `translate3d(0, ${(-range * p).toFixed(2)}%, 0)`;
  };
  let queued = false;
  const onScroll = () => {
    queued = false;
    if (!alwaysSolid) header.classList.toggle('is-solid', scrollY > 60);
    if (!calm) {
      if (heroMedia && scrollY < innerHeight) heroMedia.style.transform = `scale(${(1 + scrollY / innerHeight * 0.07).toFixed(4)})`;
      if (drift) slide(drift, drift.parentElement, 13);
      if (closing) slide(closing, closing.parentElement, 6);
    }
    updateProcess();
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  onScroll();

  /* Dialogs */
  $$('dialog').forEach((d) => {
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  });
  const quote = $('#quote-dialog');
  if (quote) {
    $$('[data-quote]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); setNav(false); quote.showModal(); }));
    const form = $('form', quote), error = $('.quote-error', quote);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = form.elements;
      const bad = [f.name, f.email].filter((x) => !x.checkValidity());
      [f.name, f.email].forEach((x) => x.setAttribute('aria-invalid', bad.includes(x)));
      error.hidden = !bad.length;
      if (bad.length) {
        error.textContent = bad[0] === f.name ? 'Enter your name so the team knows who to reply to.' : 'Enter a complete email address, such as name@company.com.';
        bad[0].focus(); return;
      }
      const lines = [['Name', f.name], ['Company', f.company], ['Email', f.email], ['Phone', f.phone], ['Packaging type', f.type], ['Quantity', f.quantity], ['Project', f.details]]
        .filter(([, x]) => x.value.trim()).map(([k, x]) => `${k}: ${x.value.trim()}`);
      location.href = `mailto:info@majan.ae?subject=${encodeURIComponent('Quotation request: ' + f.type.value)}&body=${encodeURIComponent(lines.join('\n'))}`;
    });
  }
  const film = $('#film-dialog');
  if (film) {
    const v = $('video', film), msg = $('.film-error', film);
    v.addEventListener('error', () => { msg.hidden = false; v.hidden = true; });
    $('[data-film]').addEventListener('click', () => { if (!v.src) v.src = v.dataset.src; film.showModal(); v.play().catch(() => {}); });
    film.addEventListener('close', () => v.pause());
  }
})();
