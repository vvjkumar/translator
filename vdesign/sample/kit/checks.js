/* vdesign round 4 kit: measurable checks. Loaded on demand by V.check(names).
   window.VChecks.run(names?) -> Promise<{ pass, results: [{ id, pass, count, detail }] }>
   Every check looks only at the visible phone (main[data-surface="mobile"]:not([hidden]) .phone): its active
   screen(s), the tab bar, the snackbar host, and any open sheet, dialog or menu inside the phone screen. Sizes are
   phone px. On a page with no [data-surface] (the gallery) it checks every visible .phone[data-phone] and merges.
   Checks: tap, type (tab bar labels may be 11px; the 15px median is weighted by characters), stuck, overflow, luminary,
   contrast, chrome.
   Before contrast or luminary, running colour transitions in the phone are finished, so colours read as they settle.
   type has no upper bound, so the display numerals (56, 84) pass. luminary counts every element filled with the
   luminary, so a .btn.primary inside a .hero-head.feature or a .feature.promo is the screen's one luminary control.
   It counts elements 32px tall or more (more than one fails) and thin fills 40px wide or more (a meter or a bar; any
   one fails, since a fill is never the one luminary action). [data-earned] on the element or an ancestor exempts it. */
(() => {
  const PHONE = 'main[data-surface="mobile"]:not([hidden]) .phone';
  const MAX_DETAIL = 12;
  const TAPPABLE = 'button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], label.check, label.radio, .switch, [data-go], [data-tab-go], [data-press]';

  /* ───────── Helpers ───────── */
  const isVisible = p => p.getClientRects().length && p.checkVisibility({ visibilityProperty: true });
  /* On an app page: the phone of the visible mobile surface. On a page with no surfaces (the gallery): every visible
     interactive phone, and the results are merged. */
  const visiblePhones = () => {
    const app = [...document.querySelectorAll(PHONE)].find(isVisible);
    if (app) return [app];
    if (document.querySelector('[data-surface]')) return [];
    return [...document.querySelectorAll('.phone[data-phone]')].filter(isVisible);
  };
  const zoomOf = phone => parseFloat(getComputedStyle(phone).zoom) || 1;

  function roots(phone) {
    const screen = phone.querySelector('.phone-screen') || phone;
    const list = [...screen.querySelectorAll(':scope > [data-screen][data-active], :scope > .screen[data-active]')];
    const bar = screen.querySelector(':scope > .tabbar');
    if (bar && screen.dataset.depth !== '1') list.push(bar);
    screen.querySelectorAll(':scope > .toasts, .sheet[data-open], .dialog[data-open], .menu[data-open], .popover[data-open]').forEach(o => list.push(o));
    return list.filter((r, i) => !list.some((o, j) => j !== i && o !== r && o.contains(r)));
  }
  const shown = el => el.getClientRects().length > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true });
  const label = el => {
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    const txt = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    return `${el.tagName.toLowerCase()}${cls}${txt ? ` "${txt}"` : ''}`;
  };
  const r1 = n => Math.round(n * 10) / 10;

  function textNodes(rootsList, skip) {
    const out = [];
    rootsList.forEach(root => {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: n => n.nodeValue.trim() && n.parentElement && !(skip && n.parentElement.closest(skip)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
      });
      let n; while ((n = w.nextNode())) {
        const el = n.parentElement;
        if (!shown(el)) continue;
        if (['SCRIPT', 'STYLE', 'TEMPLATE'].includes(el.tagName)) continue;
        const range = document.createRange(); range.selectNodeContents(n);
        const r = range.getBoundingClientRect();
        if (r.width < 0.5 || r.height < 0.5) continue;
        out.push({ node: n, el });
      }
    });
    return out;
  }

  /* Colors are resolved by drawing them to a 1x1 canvas, so oklch() and color-mix() come back as sRGB. */
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  /* Draw the color over opaque black and over opaque white; the two results give both RGB and alpha. */
  function rgba(css) {
    if (!css) return [0, 0, 0, 0];
    if (cache.has(css)) return cache.get(css);
    const on = base => { cx.globalCompositeOperation = 'source-over'; cx.fillStyle = base; cx.fillRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = css; cx.fillRect(0, 0, 1, 1); return cx.getImageData(0, 0, 1, 1).data; };
    const B = on('#000'), W = on('#fff');
    const a = Math.max(0, Math.min(1, 1 - ((W[0] - B[0]) + (W[1] - B[1]) + (W[2] - B[2])) / (3 * 255)));
    const out = a < 0.004 ? [0, 0, 0, 0] : [B[0] / a, B[1] / a, B[2] / a, a > 0.996 ? 1 : a].map((v, k) => k < 3 ? Math.min(255, v) : v);
    cache.set(css, out); return out;
  }
  const over = (top, under) => { const a = top[3]; return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /* Background behind el: translucent layers composited down to the nearest opaque ancestor. */
  function backdrop(el) {
    const layers = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const c = rgba(getComputedStyle(n).backgroundColor);
      if (c[3] > 0) { layers.push(c); if (c[3] >= 0.999) break; }
    }
    let base = [255, 255, 255, 1];
    if (!layers.length || layers.at(-1)[3] < 0.999) base = rgba(getComputedStyle(document.body).backgroundColor);
    for (let i = layers.length - 1; i >= 0; i--) base = layers[i][3] >= 0.999 ? layers[i] : over(layers[i], base);
    return base;
  }

  /* ───────── Checks ───────── */
  const CHECKS = {
    tap(phone) {
      const z = zoomOf(phone), items = [];
      roots(phone).forEach(root => {
        if (root.matches(TAPPABLE)) items.push(root);
        root.querySelectorAll(TAPPABLE).forEach(el => items.push(el));
      });
      const uniq = [...new Set(items)].filter(shown);
      const size = el => {
        const r = el.getBoundingClientRect();
        let w = r.width / z, h = r.height / z;
        /* A pseudo-element counts as hit area only when it takes pointer events and fully contains the
           control's own box (an absolutely positioned pseudo on a positioned control, or on a static one placed
           against its positioned ancestor). Occlusion is not detected: a stretched link whose pseudo is covered by
           another positioned element still counts. */
        const ecs = getComputedStyle(el), ew = el.offsetWidth || r.width / z, eh = el.offsetHeight || r.height / z;
        ['::before', '::after'].forEach(p => {
          const cs = getComputedStyle(el, p);
          if (!cs.content || cs.content === 'none' || cs.content === 'normal' || cs.display === 'none') return;
          if (cs.pointerEvents === 'none' || !/^(absolute|fixed)$/.test(cs.position)) return;
          const pw = parseFloat(cs.width), ph = parseFloat(cs.height);
          /* A static control's pseudo is placed against its positioned ancestor (a stretched link over a tile): it
             counts when it covers the control's own box; its size is the hit area. */
          if (ecs.position === 'static') {
            const cb = el.offsetParent; if (!cb || !(pw > 0 && ph > 0)) return;
            const cr = cb.getBoundingClientRect(), ccs = getComputedStyle(cb), num = v => (v === 'auto' ? null : parseFloat(v));
            const px = (cr.left - r.left) / z + (parseFloat(ccs.borderLeftWidth) || 0) + (num(cs.left) ?? 0);
            const py = (cr.top - r.top) / z + (parseFloat(ccs.borderTopWidth) || 0) + (num(cs.top) ?? 0);
            if (px <= 0.5 && py <= 0.5 && px + pw >= r.width / z - 0.5 && py + ph >= r.height / z - 0.5 && pw * ph > w * h) { w = pw; h = ph; }
            return;
          }
          if (!(pw > 0 && ph > 0)) return;
          const num = v => (v === 'auto' ? null : parseFloat(v));
          const bl = parseFloat(ecs.borderLeftWidth) || 0, bt = parseFloat(ecs.borderTopWidth) || 0;
          const pad = { w: ew - bl - (parseFloat(ecs.borderRightWidth) || 0), h: eh - bt - (parseFloat(ecs.borderBottomWidth) || 0) };
          const L = num(cs.left) ?? (num(cs.right) != null ? pad.w - num(cs.right) - pw : 0);
          const T = num(cs.top) ?? (num(cs.bottom) != null ? pad.h - num(cs.bottom) - ph : 0);
          const x0 = L + bl, y0 = T + bt;
          const contains = x0 <= 0.5 && y0 <= 0.5 && x0 + pw >= ew - 0.5 && y0 + ph >= eh - 0.5;
          if (contains && pw * ph > w * h) { w = pw; h = ph; }
        });
        return { w, h, ok: w >= 44 - 0.5 && h >= 44 - 0.5 };
      };
      const res = new Map(uniq.map(el => [el, size(el)]));
      const bad = uniq.filter(el => {
        if (res.get(el).ok) return false;
        for (let a = el.parentElement; a && a !== phone; a = a.parentElement) if (res.has(a) && res.get(a).ok) return false;
        return true;
      });
      return { pass: !bad.length, count: bad.length, detail: bad.map(el => { const s = res.get(el); return `${label(el)} ${r1(s.w)}x${r1(s.h)}`; }) };
    },

    type(phone) {
      const nodes = textNodes(roots(phone), '.statusbar');
      const sizes = nodes.map(t => ({ ...t, px: parseFloat(getComputedStyle(t.el).fontSize) }));
      /* The tab bar button label is the one exception to the 12px floor: it may be 11px. Badges in the bar are not
         exempt. Tab labels are left out of the median, so a sparse screen is judged on its own text. */
      const tabLabel = t => { const b = t.el.closest('.tabbar > button'); return !!b && !t.el.closest('.tab-badge, .tab-dot'); };
      const small = sizes.filter(t => t.px < (tabLabel(t) ? 11 : 12) - 0.01);
      /* The median is weighted by each node's character count, so short labels under large values (a 13px "Distance"
         under a 20px figure) do not decide it, and running text does. */
      const sorted = sizes.filter(t => !tabLabel(t)).map(t => ({ px: t.px, w: Math.max(1, t.node.nodeValue.trim().length) })).sort((a, b) => a.px - b.px);
      const total = sorted.reduce((n, t) => n + t.w, 0);
      let median = 16;
      if (total) { let acc = 0; for (const t of sorted) { acc += t.w; if (acc >= total / 2) { median = t.px; break; } } }
      const detail = [`median ${r1(median)}px over ${sorted.length} text nodes (${total} characters)`].concat(small.map(t => `${label(t.el)} ${r1(t.px)}px "${t.node.nodeValue.trim().slice(0, 20)}"`));
      const pass = !small.length && median >= 15;
      return { pass, count: small.length + (median >= 15 ? 0 : 1), detail };
    },

    stuck(phone) {
      const bad = [...phone.querySelectorAll('[data-screen]')].filter(s => {
        const t = s.style.transform, o = s.style.opacity;
        return (t && t !== 'none') || (o && o !== '1');
      });
      return { pass: !bad.length, count: bad.length, detail: bad.map(s => `[data-screen="${s.dataset.screen}"] transform: ${s.style.transform || 'none'}, opacity: ${s.style.opacity || '1'}`) };
    },

    overflow(phone) {
      const bad = [...phone.querySelectorAll('.screen-body')].filter(b => !b.hasAttribute('data-hscroll') && b.getClientRects().length && b.scrollWidth > b.clientWidth + 1);
      return { pass: !bad.length, count: bad.length, detail: bad.map(b => `${b.closest('[data-screen]') ? `[data-screen="${b.closest('[data-screen]').dataset.screen}"] ` : ''}.screen-body ${b.scrollWidth} > ${b.clientWidth}`) };
    },

    luminary(phone) {
      const host = phone.querySelector('.phone-screen') || phone, cs = getComputedStyle(host);
      const L = rgba(cs.getPropertyValue('--luminary').trim()), P = rgba(cs.getPropertyValue('--primary').trim());
      const same = (a, b) => a[3] > 0.99 && b[3] > 0.99 && Math.abs(a[0] - b[0]) <= 1 && Math.abs(a[1] - b[1]) <= 1 && Math.abs(a[2] - b[2]) <= 1;
      if (same(L, P)) return { pass: true, count: 0, detail: ['skipped: --luminary resolves to --primary'] };
      const z = zoomOf(phone), hits = [], thin = [];
      roots(phone).forEach(root => [root, ...root.querySelectorAll('*')].forEach(el => {
        if (el.closest('[data-earned]') || !shown(el)) return;
        /* Controls (32px tall or more): at most one. Thin fills (under 32px tall, 40px wide or more: a meter or a bar)
           are never the one luminary action, so any that is not [data-earned] fails. A fill's width is its layout width
           too, so a meter fill that is still scaling in (scaleX) is not missed. */
        const r = el.getBoundingClientRect(), w = Math.max(r.width / z, el.offsetWidth || 0), tall = r.height / z >= 32;
        if (!tall && w < 40) return;
        if (same(rgba(getComputedStyle(el).backgroundColor), L)) (tall ? hits : thin).push(el);
      }));
      return { pass: hits.length <= 1 && !thin.length, count: hits.length + thin.length, detail: [...hits.map(label), ...thin.map(el => `${label(el)} (thin fill, not earned)`)] };
    },

    contrast(phone) {
      const bad = [];
      let n = 0;
      textNodes(roots(phone)).forEach(({ el, node }) => {
        const cs = getComputedStyle(el), px = parseFloat(cs.fontSize);
        const fg = rgba(cs.color);
        if (fg[3] === 0) return;
        n++;
        const bg = backdrop(el), col = fg[3] < 1 ? over(fg, bg) : fg;
        const r = ratio(col, bg), need = px >= 24 ? 3 : 4.5;
        if (r < need) bad.push(`${label(el)} ${r.toFixed(2)}:1 (needs ${need}) "${node.nodeValue.trim().slice(0, 20)}"`);
      });
      return { pass: !bad.length, count: bad.length, detail: bad };
    },

    /* Phone chrome: no snackbar in the top half of the screen, and no round 3 .dialog-foot showing in a phone sheet
       without the phone restyle (sticky, with 54px buttons). */
    chrome(phone) {
      const screen = phone.querySelector('.phone-screen') || phone, z = zoomOf(phone), sr = screen.getBoundingClientRect(), bad = [];
      /* A connected toast counts even while it fades in (opacity 0); only a host that is not rendered is skipped. */
      screen.querySelectorAll('.toast').forEach(t => {
        if (!t.isConnected || !t.getClientRects().length) return;
        const r = t.getBoundingClientRect(), mid = (r.top + r.height / 2 - sr.top) / z;
        if (mid < sr.height / z / 2) bad.push(`${label(t)} centre at ${r1(mid)}px, in the top half`);
      });
      screen.querySelectorAll('.sheet[data-open] .dialog-foot').forEach(f => {
        if (!shown(f)) return;
        const cs = getComputedStyle(f), short = [...f.querySelectorAll('.btn')].filter(b => shown(b) && b.getBoundingClientRect().height / z < 53.5);
        if (cs.position !== 'sticky' || short.length) bad.push(`${label(f)} not restyled (position ${cs.position}, ${short.length} button(s) under 54px)`);
      });
      return { pass: !bad.length, count: bad.length, detail: bad };
    }
  };

  const NONE = { pass: true, count: 0, detail: ['no phone visible'] };
  async function run(names) {
    const start = performance.now();
    const ids = (names && names.length ? [].concat(names) : Object.keys(CHECKS));
    const unknown = ids.filter(id => !CHECKS[id]);
    if (unknown.length) throw new Error(`Unknown check: ${unknown.join(', ')}. Known: ${Object.keys(CHECKS).join(', ')}`);
    /* Colour transitions (theme or palette switch, tab selection) are measured at their end value: a hidden or
       background tab never advances them, which would otherwise read the colour from before the switch. */
    if (ids.some(id => id === 'contrast' || id === 'luminary')) visiblePhones().forEach(p => p.getAnimations({ subtree: true }).forEach(a => {
      if (a instanceof CSSTransition && /color|fill|stroke/.test(a.transitionProperty) && a.playState === 'running') a.finish();
    }));
    const results = {};
    const one = (id, phone) => {
      try {
        const r = CHECKS[id](phone);
        return { pass: r.pass, count: r.count, detail: r.detail };
      } catch (e) { return { pass: false, count: 1, detail: [`check threw: ${e.message}`] }; }
    };
    const exec = id => {
      const phones = visiblePhones();
      if (!phones.length) return { id, ...NONE };
      if (phones.length === 1) { const r = one(id, phones[0]); return { id, ...r, detail: r.detail.slice(0, MAX_DETAIL) }; }
      /* Several phones (the gallery): merge, prefixing each detail with the phone's number. */
      const rs = phones.map(p => one(id, p));
      return { id, pass: rs.every(r => r.pass), count: rs.reduce((n, r) => n + r.count, 0), detail: rs.flatMap((r, i) => r.detail.map(d => `phone ${i + 1}: ${d}`)).slice(0, MAX_DETAIL) };
    };
    ids.filter(id => id !== 'stuck').forEach(id => { results[id] = exec(id); });
    if (ids.includes('stuck')) {
      const wait = 800 - (performance.now() - start);
      if (wait > 0) await new Promise(r => setTimeout(r, wait));
      results.stuck = exec('stuck');
    }
    const list = ids.map(id => results[id]);
    return { pass: list.every(r => r.pass), results: list };
  }

  window.VChecks = { run, checks: Object.keys(CHECKS) };
})();
