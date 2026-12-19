/* vdesign round 4 kit: charts and flat planes. Load after kit.js.
   Everything is drawn in token colors through CSS classes, so a theme change needs no redraw.
     V.area(svg, { series: [back, mid, front], labels, mark, format })   stacked tonal planes with a luminary marker
     V.bars(svg, values, { labels, on, lum })                             pill bars; on / lum are indexes to emphasise
     V.spark(svg, values, { fill })                                       sparkline
     V.ring(el, { value, size, stroke })  -> { set(value) }               progress ring; put a .ring-label inside el
     V.planes(svg, { seed, layers, amp, base, rough })                    flat layered planes, an abstract of the landscape
     V.redraw(fn)                                                         run fn now and again after the window is resized */
(() => {
  const V = window.V, M = window.Motion || {};
  const NS = 'http://www.w3.org/2000/svg';
  const s = (tag, attrs = {}, cls) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (cls) e.setAttribute('class', cls); return e; };
  const box = svg => { const r = svg.getBoundingClientRect(); const w = Math.max(40, Math.round(r.width)), h = Math.max(30, Math.round(r.height)); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.innerHTML = ''; svg.classList.add('chart'); return { w, h }; };
  const whenSeen = (el, fn) => (V.reduce || !M.inView) ? null : M.inView(el, fn, { amount: 0.2 });

  /* Smooth path through points (monotone-ish cubic). */
  function curve(pts) {
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], mx = (x0 + x1) / 2;
      d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
    }
    return d;
  }

  function area(svg, o) {
    const { w, h } = box(svg);
    const padB = o.labels ? 22 : 0, padT = 14, n = o.series[0].length;
    const max = o.max || Math.max(...o.series.flat()) * 1.08;
    const X = i => (i / (n - 1)) * w, Y = v => padT + (1 - v / max) * (h - padT - padB);
    [0.25, 0.5, 0.75].forEach(f => svg.append(s('line', { x1: 0, x2: w, y1: padT + f * (h - padT - padB), y2: padT + f * (h - padT - padB) }, 'ch-grid')));
    const areas = o.series.map((vals, k) => {
      const pts = vals.map((v, i) => [X(i), Y(v)]);
      const p = s('path', { d: `${curve(pts)} L${w},${h - padB} L0,${h - padB} Z` }, `ch-area ch-a${k + 1}`);
      svg.append(p); return p;
    });
    if (o.labels) o.labels.forEach((t, i) => { if (!t) return; const tx = s('text', { x: X(i), y: h - 5, 'text-anchor': i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' }, 'ch-label'); tx.textContent = t; svg.append(tx); });
    const front = o.series[o.series.length - 1];
    const guide = s('line', { x1: 0, x2: 0, y1: padT, y2: h - padB }, 'ch-guide'); svg.append(guide);
    let mark;
    if (o.mark != null) {
      mark = s('g'); mark.append(s('circle', { r: 9 }, 'ch-mark-halo'), s('circle', { r: 3.5 }, 'ch-mark'));
      mark.setAttribute('transform', `translate(${X(o.mark)},${Y(front[o.mark])})`); svg.append(mark);
    }
    /* Hover: the guide and the marker follow the pointer to the nearest point. */
    if (o.format) {
      const hit = s('rect', { x: 0, y: 0, width: w, height: h, fill: 'transparent' }); svg.append(hit);
      let tip;
      hit.addEventListener('pointermove', e => {
        const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))));
        guide.setAttribute('x1', X(i)); guide.setAttribute('x2', X(i));
        if (mark) mark.setAttribute('transform', `translate(${X(i)},${Y(front[i])})`);
        tip = tip || document.body.appendChild(V.mk('div', 'tip'));
        tip.textContent = o.format(i); tip.style.opacity = 1;
        tip.style.left = `${Math.min(innerWidth - tip.offsetWidth - 6, Math.max(6, r.left + (X(i) / w) * r.width - tip.offsetWidth / 2))}px`;
        tip.style.top = `${r.top + (Y(front[i]) / h) * r.height - 44}px`;
      });
      hit.addEventListener('pointerleave', () => { if (tip) tip.style.opacity = 0; if (mark && o.mark != null) mark.setAttribute('transform', `translate(${X(o.mark)},${Y(front[o.mark])})`); });
    }
    if (!svg._seen) {
      svg._seen = true;
      if (!V.reduce && M.inView) {
        areas.forEach(a => { a.style.transform = 'scaleY(0)'; }); if (mark) mark.style.opacity = 0;
        whenSeen(svg, () => {
          M.animate(svg.querySelectorAll('.ch-area'), { scaleY: [0, 1] }, { type: 'spring', stiffness: 80, damping: 17, delay: M.stagger(0.12) });
          const m = svg.querySelector('g'); if (m) M.animate(m, { opacity: [0, 1] }, { duration: 0.5, delay: 0.7 });
        });
      }
    }
  }

  /* Re-rendering the same chart with new data tweens each bar from its previous value (scaleY, no layout).
     A redraw with the same data (a resize) does not tween. */
  function bars(svg, vals, o = {}) {
    const prev = svg._seen && svg._bars ? svg._bars : null;
    const { w, h } = box(svg);
    const padB = o.labels ? 22 : 0, n = vals.length, max = (o.max || Math.max(...vals)) || 1;
    const heights = [];
    const slot = w / n, bw = Math.min(o.width || 28, slot * 0.62);
    vals.forEach((v, i) => {
      const bh = Math.max(4, (v / max) * (h - padB - 4)), x = i * slot + (slot - bw) / 2;
      heights.push(bh);
      const cls = `ch-bar${[].concat(o.on ?? []).includes(i) ? ' on' : ''}${o.lum === i ? ' lum' : ''}`;
      const r = s('rect', { x, y: h - padB - bh, width: bw, height: bh, rx: Math.min(bw / 2, 8) }, cls);
      if (o.tips) r.setAttribute('data-tip', o.tips[i]);
      svg.append(r);
      if (o.labels && o.labels[i]) { const t = s('text', { x: x + bw / 2, y: h - 5, 'text-anchor': 'middle' }, 'ch-label'); t.textContent = o.labels[i]; svg.append(t); }
    });
    svg._bars = { vals: [...vals], max };
    const changed = prev && prev.vals.length === n && prev.vals.some((v, i) => v !== vals[i]);
    if (changed && !V.reduce && M.animate) {
      const avail = h - padB - 4;
      svg.querySelectorAll('.ch-bar').forEach((b, i) => {
        const from = Math.max(4, (prev.vals[i] / prev.max) * avail);
        if (Math.abs(from - heights[i]) > 0.5) M.animate(b, { scaleY: [from / heights[i], 1] }, V.SPRING.snappy);
      });
    }
    if (!svg._seen) {
      svg._seen = true;
      if (!V.reduce && M.inView) {
        svg.querySelectorAll('.ch-bar').forEach(b => { b.style.transform = 'scaleY(0)'; });
        whenSeen(svg, () => M.animate(svg.querySelectorAll('.ch-bar'), { scaleY: [0, 1] }, { type: 'spring', stiffness: 170, damping: 22, delay: M.stagger(0.035) }));
      }
    }
  }

  function spark(svg, vals, o = {}) {
    const { w, h } = box(svg);
    const min = Math.min(...vals), max = Math.max(...vals), span = (max - min) || 1;
    const pts = vals.map((v, i) => [(i / (vals.length - 1)) * (w - 6) + 3, 4 + (1 - (v - min) / span) * (h - 8)]);
    if (o.fill) svg.append(s('path', { d: `${curve(pts)} L${w - 3},${h} L3,${h} Z` }, 'ch-spark-fill'));
    svg.append(s('path', { d: curve(pts), pathLength: 1 }, 'ch-spark'));
    const [lx, ly] = pts[pts.length - 1];
    if (o.dot !== false) svg.append(s('circle', { cx: lx, cy: ly, r: 3 }, o.lum ? 'ch-mark-halo' : 'ch-a3'));
    if (!svg._seen) {
      svg._seen = true;
      const line = svg.querySelector('.ch-spark');
      if (!V.reduce && M.inView) { line.style.strokeDasharray = 1; line.style.strokeDashoffset = 1; whenSeen(svg, () => M.animate(line, { strokeDashoffset: [1, 0] }, { duration: 1, ease: V.EASE })); }
    }
  }

  function ring(el, o = {}) {
    const size = o.size || 120, stroke = o.stroke || 12, r = (size - stroke) / 2, c = 2 * Math.PI * r;
    el.classList.add('ring');
    const svg = s('svg', { width: size, height: size, viewBox: `0 0 ${size} ${size}` });
    const track = s('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', 'stroke-width': stroke }, 'ring-track');
    const val = s('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', 'stroke-width': stroke, 'stroke-dasharray': c, 'stroke-dashoffset': c }, 'ring-value');
    svg.append(track, val); el.prepend(svg);
    let cur = 0;
    const set = (v, instant) => {
      v = Math.max(0, Math.min(1, v));
      if (V.reduce || instant || !M.animate) val.style.strokeDashoffset = c * (1 - v);
      else M.animate(val, { strokeDashoffset: [c * (1 - cur), c * (1 - v)] }, { duration: 1.1, ease: V.EASE });
      cur = v;
    };
    if (V.reduce || !M.inView) set(o.value || 0, true); else M.inView(el, () => set(o.value || 0));
    return { set, get value() { return cur; } };
  }

  /* Seeded value noise, so a given seed always draws the same planes. */
  function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let x = Math.imul(t ^ (t >>> 15), 1 | t); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  function noise(seed) { const R = rng(seed), g = Array.from({ length: 256 }, R); return x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return g[i & 255] * (1 - u) + g[(i + 1) & 255] * u; }; }

  function planes(svg, o = {}) {
    const { w, h } = box(svg);
    svg.setAttribute('preserveAspectRatio', 'none');
    const layers = o.layers || 4, amp = o.amp ?? 0.22, base = o.base ?? 0.42, rough = o.rough ?? 2.2;
    const first = 5 - layers + 1;
    for (let k = 0; k < layers; k++) {
      const N = noise((o.seed || 7) * 31 + k * 101), t = k / Math.max(1, layers - 1);
      const y0 = (base + t * (1 - base) * 0.8) * h, a = amp * h * (1 - t * 0.45), f = rough * (1 + k * 0.55);
      let d = `M0,${h}`;
      for (let x = 0; x <= w; x += 8) { const u = x / w; d += ` L${x},${(y0 - (N(u * f) * 0.7 + N(u * f * 2.7 + 9) * 0.3) * a).toFixed(1)}`; }
      d += ` L${w},${h} Z`;
      svg.append(s('path', { d }, `pl pl-${Math.min(5, first + k)}`));
    }
    if (!svg._seen) {
      svg._seen = true;
      if (!V.reduce && M.inView) {
        const ps = svg.querySelectorAll('.pl'); ps.forEach(p => { p.style.opacity = 0; });
        whenSeen(svg, () => M.animate(svg.querySelectorAll('.pl'), { opacity: [0, 1], y: [14, 0] }, { duration: 0.9, ease: V.EASE, delay: M.stagger(0.09) }));
      }
    }
  }

  function redraw(fn) {
    fn(); let t, w = innerWidth;
    addEventListener('resize', () => { if (Math.abs(innerWidth - w) < 16) return; clearTimeout(t); t = setTimeout(() => { w = innerWidth; fn(); }, 160); });
  }

  Object.assign(V, { area, bars, spark, ring, planes, redraw, svg: s, curve });
})();
