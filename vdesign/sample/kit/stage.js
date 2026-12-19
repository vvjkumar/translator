/* vdesign round 3 kit: stage.js, scroll and pointer motion for landing pages.
   Load after vendor/motion.js and kit/kit.js. Pairs with kit/stage.css. Everything is off under prefers-reduced-motion.

   On view (plays once):
     [data-split]            headline words rise out of a mask, staggered. data-split="chars" for letters.
                             data-delay="0.2" to wait. Keeps inline tags (<em>, <span class="hl">).
     [data-rise]             children rise, sharpen out of a light blur and fade in, staggered ("self" animates the element).
     [data-unveil]           an image frame opens from the bottom while its <img> settles from 1.14 to 1.
     [data-draw]             SVG strokes inside draw themselves (paths, lines, circles, rects, polylines).
   Scroll linked (continuous):
     [data-progress]         writes --p (0 to 1) on the element. Modes: data-progress="through" (default: from entering
                             the bottom to leaving the top), "pin" (a tall wrapper with a sticky child: 0 when the wrapper's
                             top hits the viewport top, 1 when its bottom hits the viewport bottom), "enter" (0 entering
                             the bottom, 1 when its top reaches 30% of the viewport). With data-steps="4" it also sets
                             data-step="0..3" and fires "v:step" {step}. Build any effect in CSS with var(--p).
     [data-scrub-text]       words go from faint to full ink as the paragraph scrolls through the middle of the screen.
     [data-parallax="-0.12"] drifts by that fraction of the viewport height while it crosses the screen.
     [data-zoom]             a media frame grows from an inset card to full bleed as it scrolls in ("out" reverses it).
     [data-hscroll]          tall wrapper > .hs-sticky > .hs-track: vertical scroll moves the track sideways.
     [data-stack]            > .stack-card children stick and the covered ones sink back (scale and dim).
   Pointer:
     [data-tilt]             tilts toward the pointer (max 6deg, data-tilt="3" to change).
     [data-magnetic]         leans a few pixels toward the pointer.
   Other:
     [data-marquee]          endless row: its children are cloned once and loop. data-speed="40" seconds per loop.
     [data-smart-nav]        hides while scrolling down, comes back on the way up, gets .is-scrolled past 8px.
   API: window.Stage.refresh() after injecting HTML or showing a hidden surface; Stage.split(el); Stage.reduce. */
(() => {
  const M = window.Motion || {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = [0.16, 1, 0.3, 1];
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const visible = el => el.offsetParent !== null || getComputedStyle(el).position === 'fixed';
  document.documentElement.classList.toggle('stage-reduce', reduce);

  /* ───────── Splitting ───────── */
  function split(el, mode = 'words') {
    if (el._split) return el._split;
    const out = [];
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(document.createTextNode(' ')); return; }
            const pieces = mode === 'chars' ? [...part] : [part];
            const wordWrap = document.createElement('span'); wordWrap.className = 'sw';
            pieces.forEach(p => {
              const m = document.createElement('span'); m.className = 'sm';
              const i = document.createElement('span'); i.className = 'si'; i.textContent = p;
              m.append(i); wordWrap.append(m); out.push(i);
            });
            frag.append(wordWrap);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.matches('svg, img, i[class^="ri-"]')) walk(n);
      });
    };
    walk(el);
    el._split = out;
    return out;
  }

  /* ───────── On view ───────── */
  function onView(el, fn, amount = 0.2) {
    if (reduce || !M.inView) return;
    /* Already on screen at load (a hero): start on the next frame instead of waiting for the observer's
       first callback, which can lag a second behind while photos load. */
    const r = el.getBoundingClientRect();
    if (visible(el) && r.top < innerHeight * 0.9 && r.bottom > 0) { requestAnimationFrame(() => fn()); return; }
    M.inView(el, () => { fn(); }, { amount });
  }

  function initOnce(scope) {
    $$('.ph > img', scope).forEach(img => {
      if (img._st) return; img._st = 1;
      const ok = () => img.classList.add('is-loaded');
      if (img.complete && img.naturalWidth) ok();
      else { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', () => { img.style.display = 'none'; }, { once: true }); }
    });

    $$('[data-split]', scope).forEach(el => {
      if (el._st) return; el._st = 1;
      const parts = split(el, el.dataset.split === 'chars' ? 'chars' : 'words');
      if (reduce || !M.animate) return;
      parts.forEach(p => { p.style.transform = 'translateY(105%)'; });
      const delay = +(el.dataset.delay || 0), per = el.dataset.split === 'chars' ? 0.022 : 0.055;
      onView(el, () => {
        M.animate(parts, { transform: ['translateY(105%) rotate(4deg)', 'translateY(0%) rotate(0deg)'] },
          { duration: 0.95, ease: EASE, delay: M.stagger(per, { startDelay: delay }) });
      }, 0.3);
    });

    $$('[data-rise]', scope).forEach(g => {
      if (g._st) return; g._st = 1;
      if (reduce || !M.animate) return;
      const kids = g.dataset.rise === 'self' ? [g] : [...g.children];
      kids.forEach(k => { k.style.opacity = '0'; });
      const delay = +(g.dataset.delay || 0);
      onView(g, () => {
        M.animate(kids, { opacity: [0, 1], y: [28, 0], filter: ['blur(6px)', 'blur(0px)'] },
          { duration: 0.9, ease: EASE, delay: M.stagger(0.08, { startDelay: delay }) });
      }, 0.15);
    });

    $$('[data-unveil]', scope).forEach(f => {
      if (f._st) return; f._st = 1;
      if (reduce || !M.animate) return;
      const img = f.querySelector('img, video, .unveil-inner');
      const rr = (getComputedStyle(f).getPropertyValue('--unveil-r').trim() || getComputedStyle(f).borderTopLeftRadius || '22px');
      f.style.clipPath = `inset(100% 0% 0% 0% round ${rr})`;
      if (img) img.style.transform = 'scale(1.14)';
      /* Watch the parent: Chrome counts the frame's own clip-path, so a fully clipped frame never reports as visible. */
      onView(f.parentElement || f, () => {
        const a = M.animate(f, { clipPath: [`inset(100% 0% 0% 0% round ${rr})`, `inset(0% 0% 0% 0% round ${rr})`] }, { duration: 1.15, ease: EASE, delay: +(f.dataset.delay || 0) });
        Promise.resolve(a && (a.finished || a)).then(() => { f.style.clipPath = ''; }).catch(() => {});
        if (img) M.animate(img, { transform: ['scale(1.14)', 'scale(1)'] }, { duration: 1.6, ease: EASE, delay: +(f.dataset.delay || 0) });
      }, 0.15);
    });

    $$('[data-draw]', scope).forEach(svg => {
      if (svg._st) return; svg._st = 1;
      const shapes = $$('path, line, polyline, circle, rect, ellipse', svg).filter(s => getComputedStyle(s).stroke !== 'none');
      if (reduce || !M.animate) return;
      shapes.forEach(s => { const l = s.getTotalLength ? s.getTotalLength() : 400; s.style.strokeDasharray = l; s.style.strokeDashoffset = l; s._len = l; });
      onView(svg, () => {
        shapes.forEach((s, i) => M.animate(s, { strokeDashoffset: [s._len, 0] }, { duration: 1.3, ease: EASE, delay: +(svg.dataset.delay || 0) + i * 0.12 }));
      }, 0.4);
    });

    $$('[data-scrub-text]', scope).forEach(el => { if (!el._split) split(el); });

    $$('[data-marquee]', scope).forEach(m => {
      if (m._st) return; m._st = 1;
      const track = document.createElement('div'); track.className = 'mq-track';
      track.append(...m.children);
      const clone = track.cloneNode(true); clone.setAttribute('aria-hidden', 'true');
      [...clone.children].forEach(c => track.append(c));
      m.append(track);
      m.style.setProperty('--mq-dur', (m.dataset.speed || 40) + 's');
    });

    $$('[data-tilt]', scope).forEach(el => {
      if (el._st || reduce) return; el._st = 1;
      const max = +(el.dataset.tilt || 6);
      el.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(1000px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg)`;
        el.style.setProperty('--mx', `${(x + 0.5) * 100}%`); el.style.setProperty('--my', `${(y + 0.5) * 100}%`);
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
      el.classList.add('tilt');
    });

    $$('[data-magnetic]', scope).forEach(el => {
      if (el._st || reduce) return; el._st = 1;
      el.classList.add('magnetic');
      el.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = el.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
        el.style.translate = `${(x * 0.18).toFixed(1)}px ${(y * 0.28).toFixed(1)}px`;
      });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  /* ───────── Scroll loop ───────── */
  let live = [];
  function collect() {
    live = $$('[data-progress], [data-scrub-text], [data-parallax], [data-zoom], [data-hscroll], [data-stack]');
  }
  function progress(el, mode) {
    const r = el.getBoundingClientRect(), vh = innerHeight;
    if (mode === 'pin') return { p: clamp(-r.top / Math.max(1, r.height - vh)), r };
    if (mode === 'enter') return { p: clamp((vh - r.top) / (vh * 0.7)), r };
    if (mode === 'center') return { p: clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35)), r };
    return { p: clamp((vh - r.top) / (vh + r.height)), r };
  }
  function frame() {
    ticking = false;
    const vh = innerHeight;
    live.forEach(el => {
      if (!visible(el)) return;
      const box = el.getBoundingClientRect();
      if (box.bottom < -vh * 0.5 || box.top > vh * 1.5) return;

      if (el.hasAttribute('data-progress')) {
        const { p } = progress(el, el.dataset.progress || 'through');
        el.style.setProperty('--p', p.toFixed(4));
        const n = +el.dataset.steps;
        if (n) {
          const s = String(Math.min(n - 1, Math.floor(p * n)));
          if (el.dataset.step !== s) { el.dataset.step = s; el.dispatchEvent(new CustomEvent('v:step', { detail: { step: +s }, bubbles: true })); }
        }
      }
      if (el.hasAttribute('data-scrub-text')) {
        const { p } = progress(el, 'center'), words = el._split || [], n = words.length;
        words.forEach((w, i) => { w.style.opacity = (0.16 + 0.84 * clamp(p * n * 1.15 - i)).toFixed(3); });
      }
      if (el.hasAttribute('data-parallax')) {
        const { p } = progress(el, 'through');
        el.style.translate = `0 ${((p - 0.5) * +el.dataset.parallax * vh).toFixed(1)}px`;
      }
      if (el.hasAttribute('data-zoom')) {
        let { p } = progress(el, 'enter');
        if (el.dataset.zoom === 'out') p = 1 - p;
        const e = 1 - Math.pow(1 - p, 3);
        const inset = (1 - e) * 7, round = 22 + (1 - e) * 10;
        el.style.clipPath = `inset(${(inset * 0.6).toFixed(2)}% ${inset.toFixed(2)}% round ${round.toFixed(1)}px)`;
        const inner = el.querySelector('img, video, .zoom-inner');
        if (inner) inner.style.transform = `scale(${(1.18 - 0.18 * e).toFixed(4)})`;
      }
      if (el.hasAttribute('data-hscroll')) {
        const { p } = progress(el, 'pin'), track = el.querySelector('.hs-track');
        if (track) {
          const dist = Math.max(0, track.scrollWidth - track.parentElement.clientWidth);
          track.style.transform = `translate3d(${(-p * dist).toFixed(1)}px,0,0)`;
          el.style.setProperty('--p', p.toFixed(4));
        }
      }
      if (el.hasAttribute('data-stack')) {
        const cards = $$(':scope > .stack-card', el);
        cards.forEach((c, i) => {
          const next = cards[i + 1];
          if (!next) { c.style.setProperty('--sink', 0); return; }
          const a = c.getBoundingClientRect(), b = next.getBoundingClientRect();
          c.style.setProperty('--sink', clamp(1 - (b.top - a.top) / Math.max(1, a.height)).toFixed(4));
        });
      }
    });
  }
  let ticking = false;
  const schedule = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };

  /* ───────── Smart nav ───────── */
  let lastY = scrollY;
  function navTick() {
    const y = scrollY, d = y - lastY;
    $$('[data-smart-nav]').forEach(n => {
      n.classList.toggle('is-scrolled', y > 8);
      if (Math.abs(d) > 4) n.classList.toggle('is-hidden', d > 0 && y > 160);
    });
    lastY = y;
  }

  function refresh(scope = document) {
    initOnce(scope); collect();
    if (!reduce) schedule();
  }

  if (!reduce) {
    addEventListener('scroll', () => { schedule(); navTick(); }, { passive: true });
    addEventListener('resize', schedule);
  } else {
    addEventListener('scroll', navTick, { passive: true });
  }
  new MutationObserver(() => setTimeout(() => refresh(), 30)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-surface'] });

  window.Stage = { refresh, split, reduce };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => refresh());
  else refresh();
})();
