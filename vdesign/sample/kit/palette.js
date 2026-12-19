/* vdesign round 4 kit: palette generator and switcher.
   Classic script. In the browser it exposes window.VPalette and builds the switcher in the dock;
   under Node it exports the pure engine (module.exports) for kit/palette.test.cjs.

   How a palette is made: every color token of kit/tokens.css is listed below with its original
   L, C, H, alpha and family. A seed moves the hue of each family and scales the base family's chroma;
   lightness is kept, so the round 3 contrast recipe carries over. A contrast guard then nudges any
   text token that falls under its target. Load it in <head> right after kit/tokens.css. */
(function (root) {
  'use strict';

  /* ───────── Recipe, transcribed from kit/tokens.css ─────────
     [token, L, C, H, alpha?, family]  family: b base, a accent, w warning, c caution */
  const RECIPE = {
    dawn: [
      ['background', 0.962, 0.028, 181], ['foreground', 0.2, 0.042, 205], ['card', 0.996, 0.005, 181],
      ['muted', 0.932, 0.042, 181], ['muted-foreground', 0.42, 0.055, 195], ['accent', 0.89, 0.066, 181],
      ['primary', 0.386, 0.063, 188], ['primary-foreground', 0.975, 0.02, 180], ['secondary', 0.89, 0.066, 181],
      ['secondary-foreground', 0.2, 0.042, 205], ['border', 0.89, 0.06, 181], ['border-strong', 0.76, 0.09, 183],
      ['input', 0.94, 0.038, 181], ['ring', 0.386, 0.063, 188, 0.45], ['sidebar', 0.925, 0.046, 181],
      ['luminary', 0.74, 0.16, 45, 1, 'a'], ['luminary-foreground', 0.2, 0.042, 205],
      ['ember', 0.6, 0.19, 18, 1, 'w'], ['ember-ink', 0.47, 0.16, 18, 1, 'w'],
      ['caution', 0.8, 0.11, 85, 1, 'c'], ['caution-ink', 0.46, 0.09, 78, 1, 'c'],
      ['positive', 0.38, 0.07, 186],
      ['chart-1', 0.86, 0.09, 181], ['chart-2', 0.66, 0.12, 184], ['chart-3', 0.34, 0.062, 192],
      ['sky', 0.915, 0.055, 72, 1, 'a'], ['sky-glow', 0.985, 0.045, 95, 1, 'a'], ['sun', 0.72, 0.17, 42, 1, 'a'],
      ['cloud', 0.965, 0.028, 75, 1, 'a'],
      ['ridge-1', 0.79, 0.07, 188], ['ridge-2', 0.68, 0.098, 186], ['ridge-3', 0.555, 0.1, 186],
      ['ridge-4', 0.42, 0.076, 189], ['ridge-5', 0.265, 0.048, 197], ['water', 0.86, 0.075, 66, 1, 'a'],
      ['feature', 0.27, 0.05, 200], ['feature-2', 0.33, 0.058, 197], ['feature-3', 0.39, 0.064, 194],
      ['on-feature', 0.975, 0.015, 182], ['on-feature-muted', 0.82, 0.05, 186],
      ['device', 0.2, 0.042, 205], ['scrim', 0.2, 0.042, 205, 0.42]
    ],
    night: [
      ['background', 0.205, 0.04, 216], ['foreground', 0.97, 0.012, 185], ['card', 0.25, 0.046, 213],
      ['muted', 0.295, 0.052, 210], ['muted-foreground', 0.77, 0.04, 198], ['accent', 0.345, 0.058, 207],
      ['primary', 0.88, 0.1, 176], ['primary-foreground', 0.2, 0.04, 215], ['secondary', 0.345, 0.058, 207],
      ['secondary-foreground', 0.97, 0.012, 185], ['border', 0.345, 0.058, 207], ['border-strong', 0.44, 0.062, 203],
      ['input', 0.295, 0.052, 210], ['ring', 0.88, 0.1, 176, 0.5], ['sidebar', 0.172, 0.035, 219],
      ['luminary', 0.88, 0.1, 176], ['luminary-foreground', 0.2, 0.04, 215],
      ['ember', 0.76, 0.14, 46, 1, 'w'], ['ember-ink', 0.84, 0.11, 52, 1, 'w'],
      ['caution', 0.83, 0.11, 90, 1, 'c'], ['caution-ink', 0.87, 0.1, 92, 1, 'c'],
      ['positive', 0.88, 0.1, 172],
      ['chart-1', 0.36, 0.055, 205], ['chart-2', 0.56, 0.09, 192], ['chart-3', 0.86, 0.11, 176],
      ['sky', 0.31, 0.052, 207], ['sky-glow', 0.66, 0.11, 180], ['sun', 0.965, 0.06, 165], ['cloud', 0.39, 0.06, 200],
      ['ridge-1', 0.41, 0.068, 193], ['ridge-2', 0.345, 0.06, 199], ['ridge-3', 0.285, 0.052, 205],
      ['ridge-4', 0.245, 0.046, 211], ['ridge-5', 0.195, 0.038, 217], ['water', 0.52, 0.088, 186],
      ['feature', 0.345, 0.058, 207], ['feature-2', 0.39, 0.06, 205], ['feature-3', 0.44, 0.062, 203],
      ['on-feature', 0.97, 0.012, 185], ['on-feature-muted', 0.77, 0.04, 198],
      ['device', 0.12, 0.024, 222], ['scrim', 0.1, 0.03, 222, 0.6]
    ]
  };
  /* The shadow color inside --shadow-float follows the base family. */
  const SHADOW = {
    dawn: { pre: '0 14px 28px -16px', L: 0.25, C: 0.06, H: 200, a: 0.34 },
    night: { pre: '0 16px 30px -16px', L: 0.06, C: 0.03, H: 230, a: 0.8 }
  };
  const REF = { base: 181, accent: 45, warn: { dawn: 18, night: 46 }, caution: { dawn: 85, night: 90 } };
  const NIGHT_WARM_LUMINARY = { L: 0.80, C: 0.135 };

  /* Contrast guard: [text token, against, target]. */
  const GUARD = [];
  ['foreground', 'muted-foreground'].forEach(t => ['background', 'card', 'muted', 'accent', 'sidebar', 'input'].forEach(b => GUARD.push([t, b, 4.5])));
  GUARD.push(['primary-foreground', 'primary', 4.5], ['luminary-foreground', 'luminary', 4.5]);
  ['feature', 'feature-2', 'feature-3'].forEach(b => GUARD.push(['on-feature', b, 4.5]));
  ['feature', 'feature-2'].forEach(b => GUARD.push(['on-feature-muted', b, 4.5]));
  ['ember-ink', 'caution-ink', 'positive', 'primary'].forEach(t => ['background', 'card'].forEach(b => GUARD.push([t, b, 4.5])));
  /* Avatar tones: .avatar.t2 is --avatar-2-foreground on --chart-2, .avatar.t4 is --primary-foreground on
     --chart-3. The chart color is the token that moves. */
  GUARD.push(['chart-2', 'avatar-2-foreground', 4.5], ['chart-3', 'primary-foreground', 4.5]);
  /* Layout tone data-tone="1": --foreground text on a --chart-1 fill. The chart color moves. */
  GUARD.push(['chart-1', 'foreground', 4.5]);

  /* ───────── Presets ───────── */
  const PRESETS = [
    { id: 'ridgeline', name: 'Ridgeline', base: 181, chroma: 1, accent: 45, nightAccent: 'base', warn: { dawn: 18, night: 46 }, caution: null },
    { id: 'ridgeline-warm', name: 'Ridgeline, warm night', base: 181, chroma: 1, accent: 45, nightAccent: 'accent', warn: { dawn: 18, night: null }, caution: null },
    { id: 'tidewater', name: 'Tidewater', base: 250, chroma: 1, accent: 70, nightAccent: 'accent', warn: null, caution: null },
    { id: 'conifer', name: 'Conifer', base: 155, chroma: 0.9, accent: 38, nightAccent: 'accent', warn: null, caution: null },
    { id: 'fig', name: 'Fig', base: 330, chroma: 0.8, accent: 85, nightAccent: 'accent', warn: null, caution: null },
    { id: 'indigo-hour', name: 'Indigo hour', base: 275, chroma: 1, accent: 55, nightAccent: 'accent', warn: null, caution: null },
    { id: 'harbor', name: 'Harbor', base: 220, chroma: 1, accent: 30, nightAccent: 'accent', warn: null, caution: null },
    { id: 'mulberry', name: 'Mulberry', base: 355, chroma: 0.75, accent: 165, nightAccent: 'accent', warn: null, caution: null },
    { id: 'canyon', name: 'Canyon', base: 50, chroma: 0.7, accent: 195, nightAccent: 'accent', warn: null, caution: null },
    { id: 'sage', name: 'Sage', base: 150, chroma: 0.55, accent: 15, nightAccent: 'accent', warn: null, caution: null },
    { id: 'graphite', name: 'Graphite', base: 255, chroma: 0.18, accent: 40, nightAccent: 'accent', warn: null, caution: null },
    { id: 'orchid', name: 'Orchid', base: 300, chroma: 0.8, accent: 110, nightAccent: 'accent', warn: null, caution: null }
  ];
  const DEFAULT_ID = 'ridgeline';
  /* Category fills of the phone layout tones (mobile-layouts.md A1) and their minimum separation. */
  const CATEGORY = { dawn: ['muted', 'chart-1', 'chart-2', 'chart-3', 'feature'], night: ['muted', 'chart-1', 'chart-2', 'chart-3', 'feature-3'] };
  const DISTINCT = 1.2;

  /* ───────── Color math ───────── */
  const norm = h => Math.round((((h % 360) + 360) % 360) * 1e6) / 1e6;
  const hueDist = (a, b) => { const d = Math.abs(norm(a) - norm(b)); return Math.min(d, 360 - d); };
  const round = (x, n) => { const p = Math.pow(10, n); return Math.round(x * p) / p; };

  function parse(str) {
    const m = String(str).match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+%?))?\s*\)/);
    if (!m) throw new Error('VPalette: not an oklch() color: ' + str);
    let a = m[4] == null ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return { L: +m[1], C: +m[2], H: +m[3], a };
  }
  /* OKLCH to linear sRGB (Björn Ottosson's matrices). */
  function toLinear(L, C, H) {
    const hr = H * Math.PI / 180, A = C * Math.cos(hr), B = C * Math.sin(hr);
    const l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3);
    const m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3);
    const s = Math.pow(L - 0.0894841775 * A - 1.2914855480 * B, 3);
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    ];
  }
  /* Gamma-encode a linear sRGB channel, keeping the sign so out-of-range values stay visible. */
  const encode = v => { const a = Math.abs(v), e = a <= 0.0031308 ? 12.92 * a : 1.055 * Math.pow(a, 1 / 2.4) - 0.055; return v < 0 ? -e : e; };
  /* Strict gamut test: every gamma-encoded sRGB channel within -.001 to 1.001. */
  const inGamutLCH = (L, C, H) => toLinear(L, C, H).every(v => { const e = encode(v); return e >= -0.001 && e <= 1.001; });
  const inGamut = str => { const c = parse(str); return inGamutLCH(c.L, c.C, c.H); };
  /* Luminance of the color the browser paints: out-of-gamut channels clipped to 0..1. */
  /* Luminance as painted: channels clipped to sRGB, gamma-encoded, quantised to 8 bits (what the screen
     shows and what a pixel probe reads), then decoded. Guard targets are met on this value. */
  const decode = e => (e <= 0.04045 ? e / 12.92 : Math.pow((e + 0.055) / 1.055, 2.4));
  const luminance = c => {
    const [r, g, b] = toLinear(c.L, c.C, c.H).map(v => decode(Math.round(encode(Math.min(1, Math.max(0, v))) * 255) / 255));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /* WCAG ratio of two oklch() strings, as painted. Alpha is ignored (the guarded pairs are opaque). */
  const contrast = (a, b) => ratio(parse(a), parse(b));

  /* Round, then lower chroma in .004 steps until the color is strictly inside sRGB. */
  function clamp(L, C, H) {
    L = round(Math.min(1, Math.max(0, L)), 4); H = round(norm(H), 2); C = round(Math.max(0, C), 4);
    while (C > 0 && !inGamutLCH(L, C, H)) C = round(Math.max(0, C - 0.004), 4);
    return { L, C, H };
  }
  const fmtNum = x => String(round(x, 4));
  /* Alpha is written the way tokens.css writes it (".45"), so a passed-through token is string-equal. */
  const fmtAlpha = a => fmtNum(a).replace(/^0\./, '.');
  const fmt = t => `oklch(${fmtNum(t.L)} ${fmtNum(t.C)} ${String(round(t.H, 2))}${t.a < 1 ? ' / ' + fmtAlpha(t.a) : ''})`;

  /* ───────── Seeds ───────── */
  function normalize(seed) {
    seed = seed || {};
    const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
    return {
      id: seed.id || 'custom', name: seed.name || 'Custom',
      base: norm(num(seed.base, REF.base)),
      chroma: Math.min(1.6, Math.max(0.15, num(seed.chroma, 1))),
      accent: norm(num(seed.accent, REF.accent)),
      nightAccent: seed.nightAccent === 'base' ? 'base' : 'accent',
      warn: seed.warn == null ? null : seed.warn,
      caution: seed.caution == null ? null : seed.caution,
      accentChroma: Math.min(1.6, Math.max(0.15, num(seed.accentChroma, 1)))
    };
  }
  const side = (v, theme) => (v == null ? null : typeof v === 'number' ? v : v[theme] == null ? null : v[theme]);

  /* Separation rule. Warning: at least 40° from the luminary and, when chroma is .4 or more, from the
     theme's primary too; if no candidate clears both, the one with the largest minimum distance.
     Caution: at least 30° from the luminary. A given (pinned) hue is used as is. */
  const WARN_CANDIDATES = [18, 5, 350, 55, 330];
  function pickWarn(given, lum, primary) {
    if (typeof given === 'number') return norm(given);
    const away = h => (primary == null ? hueDist(h, lum) : Math.min(hueDist(h, lum), hueDist(h, primary)));
    for (const h of WARN_CANDIDATES) if (away(h) >= 40) return h;
    let best = WARN_CANDIDATES[0];
    for (const h of WARN_CANDIDATES) if (away(h) > away(best)) best = h;
    return best;
  }
  /* Caution is chosen after the warning: at least 30° from the luminary and 40° from the resolved
     warning (warn is null when the warning side is pinned, which leaves only the luminary rule);
     if no candidate clears both, the one with the largest minimum distance. */
  function pickCaution(given, lum, theme, warn) {
    if (typeof given === 'number') return norm(given);
    const list = [REF.caution[theme], 105, 60, 130];
    const ok = h => hueDist(h, lum) >= 30 && (warn == null || hueDist(h, warn) >= 40);
    for (const h of list) if (ok(h)) return h;
    let best = list[0];
    for (const h of list) if (minDist(h, lum, warn) > minDist(best, lum, warn)) best = h;
    return best;
  }
  const minDist = (h, lum, warn) => Math.min(hueDist(h, lum), warn == null ? Infinity : hueDist(h, warn));
  const luminaryHue = (s, theme) => (theme === 'dawn' || s.nightAccent === 'accent' ? s.accent : norm(s.base + (176 - REF.base)));

  /* ───────── Generate ───────── */
  const cache = new Map();
  function generateTheme(s, theme) {
    const lum = luminaryHue(s, theme);
    const recipe = RECIPE[theme];
    const ref = name => recipe.find(r => r[0] === name);
    const primaryHue = s.chroma >= 0.4 ? norm(s.base + (ref('primary')[3] - REF.base)) : null;
    const warnHue = pickWarn(side(s.warn, theme), lum, primaryHue);
    const cautHue = pickCaution(side(s.caution, theme), lum, theme, side(s.warn, theme) == null ? warnHue : null);
    const emberH = ref('ember')[3], cautionH = ref('caution')[3];
    const work = {};
    for (const [name, L, C, H, a = 1, fam = 'b'] of recipe) {
      let h, c = C;
      if (fam === 'a') { h = s.accent + (H - REF.accent); c = C * s.accentChroma; }
      else if (fam === 'w') h = warnHue + (H - emberH);
      else if (fam === 'c') h = cautHue + (H - cautionH);
      else { h = s.base + (H - REF.base); c = C * s.chroma; }
      work[name] = { L, C: c, H: h, a, orig: [L, C, H] };
    }
    if (theme === 'night' && s.nightAccent === 'accent') {
      work.luminary = { L: NIGHT_WARM_LUMINARY.L, C: NIGHT_WARM_LUMINARY.C * s.accentChroma, H: s.accent, a: 1 };
    }
    /* A token identical to its tokens.css original passes through untouched (29 round 3 tokens sit a
       hair outside sRGB and the identity seed must reproduce them). Everything else is clamped. */
    const same = (w, o) => o && Math.abs(w.L - o[0]) < 1e-9 && Math.abs(w.C - o[1]) < 1e-9 && hueDist(w.H, o[2]) < 1e-6;
    for (const k in work) {
      const w = work[k]; w.C0 = w.C;
      if (same(w, w.orig)) { w.H = norm(w.H); w.pass = true; continue; }
      Object.assign(w, clamp(w.L, w.C0, w.H));
    }

    /* --avatar-2-foreground is derived in tokens.css: Dawn var(--foreground); Night
       color-mix(in oklch, var(--primary-foreground) 40%, black) = oklch(.4 L, .4 C, h). */
    const surface = b => {
      if (b !== 'avatar-2-foreground') return work[b];
      if (theme === 'dawn') return work.foreground;
      const pf = work['primary-foreground'];
      return { L: 0.4 * pf.L, C: 0.4 * pf.C, H: pf.H };
    };
    /* Contrast guard: move the first token's lightness away from the second, .01 per step. Ratios are
       measured on the values that are emitted (work holds the rounded, clamped numbers fmt prints). */
    const guard = () => {
      for (let pass = 0; pass < 4; pass++) {
        let moved = false;
        for (const [t, b, target] of GUARD) {
          const x = work[t], y = surface(b);
          if (ratio(x, y) >= target) continue;
          const dir = x.L >= y.L ? 1 : -1;
          for (let i = 0; i < 40 && ratio(x, surface(b)) < target; i++) {
            Object.assign(x, clamp(x.L + 0.01 * dir, x.C0, x.H)); moved = true;
          }
        }
        if (!moved) break;
      }
    };
    guard();

    /* Category distinctness: the five layout-tone fills must be 1.2:1 apart. Only a chart token moves
       (the later chart token when both are charts), .01 per step away from the other; then the
       contrast guard runs again and wins on conflict. */
    const fills = CATEGORY[theme];
    let nudged = false;
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (let i = 0; i < fills.length; i++) for (let j = i + 1; j < fills.length; j++) {
        const [a, b] = [fills[i], fills[j]];
        if (ratio(work[a], work[b]) >= DISTINCT) continue;
        /* A token passed through from tokens.css is not moved: the default palette stays round 3,
           and a default pair under 1.2 is reported, not fixed here. */
        const can = n => n.startsWith('chart-') && !work[n].pass;
        const mover = can(b) ? b : can(a) ? a : null;
        if (!mover) continue;
        const other = mover === a ? b : a, x = work[mover];
        const dir = x.L >= work[other].L ? 1 : -1;
        for (let k = 0; k < 40 && ratio(x, work[other]) < DISTINCT; k++) { Object.assign(x, clamp(x.L + 0.01 * dir, x.C0, x.H)); moved = nudged = true; }
      }
      if (!moved) break;
    }
    if (nudged) guard();

    const out = {};
    for (const k in work) out['--' + k] = fmt(work[k]);
    const sh = SHADOW[theme], shH = s.base + (sh.H - REF.base), shC = sh.C * s.chroma;
    const shc = same({ L: sh.L, C: shC, H: shH }, [sh.L, sh.C, sh.H]) ? { L: sh.L, C: sh.C, H: sh.H } : clamp(sh.L, shC, shH);
    out['--shadow-float'] = `${sh.pre} ${fmt(Object.assign(shc, { a: sh.a }))}`;
    return out;
  }
  function generate(seed) {
    const s = normalize(typeof seed === 'string' ? byId(seed) : seed);
    const key = JSON.stringify([s.base, s.chroma, s.accent, s.nightAccent, s.warn, s.caution, s.accentChroma]);
    if (!cache.has(key)) {
      if (cache.size > 200) cache.clear();
      cache.set(key, { dawn: generateTheme(s, 'dawn'), night: generateTheme(s, 'night') });
    }
    const g = cache.get(key);
    return { dawn: Object.assign({}, g.dawn), night: Object.assign({}, g.night) };
  }
  function toCss(seed) {
    const s = normalize(typeof seed === 'string' ? byId(seed) : seed);
    const g = generate(s);
    const block = th => `html[data-theme="${th}"][data-palette] {\n` + Object.keys(g[th]).map(k => `  ${k}: ${g[th][k]};`).join('\n') + '\n}';
    return `/* vdesign palette: ${s.name} (base ${round(s.base, 1)}, chroma ${round(s.chroma, 2)}, accent ${round(s.accent, 1)}, night accent ${s.nightAccent}) */\n`
      + block('dawn') + '\n' + block('night') + '\n';
  }

  /* ───────── Harmony and random ───────── */
  const warmDist = h => { h = norm(h); return h >= 20 && h <= 90 ? 0 : Math.min(hueDist(h, 20), hueDist(h, 90)); };
  const warmer = (a, b) => (warmDist(b) < warmDist(a) ? norm(b) : norm(a));
  function harmonize(base, rule) {
    switch (rule) {
      case 'split': return warmer(base + 150, base + 210);
      case 'triad': return warmer(base + 120, base - 120);
      case 'analogous': return norm(base + 40);
      default: return norm(base + 180);
    }
  }
  const RULES = ['complement', 'split', 'triad', 'analogous'];
  function random(opts) {
    opts = opts || {};
    const rnd = typeof opts.rng === 'function' ? opts.rng : Math.random;
    const base = typeof opts.lockBase === 'number' ? norm(opts.lockBase) : rnd() * 360;
    const chroma = 0.6 + rnd() * 0.65;
    const rule = RULES.includes(opts.rule) ? opts.rule : RULES[Math.floor(rnd() * RULES.length)];
    const seed = { id: 'custom', name: 'Custom', base: round(base, 1), chroma: round(chroma, 2), accent: round(harmonize(base, rule), 1), nightAccent: 'accent', warn: null, caution: null, rule };
    if (rule === 'analogous') seed.accentChroma = 1.15;
    return seed;
  }
  function byId(id) { return PRESETS.find(p => p.id === id) || null; }

  const VPalette = { PRESETS, RECIPE, GUARD, CATEGORY, DISTINCT, generate, toCss, contrast, inGamut, harmonize, random, normalize, hueDist, byId };

  if (typeof module === 'object' && module.exports) { module.exports = VPalette; }
  if (typeof document === 'undefined') return;

  /* ═════════ Browser: apply, persist, events ═════════ */
  const doc = document, html = doc.documentElement, STORE = 'vd4-palette', STYLE_ID = 'v-palette';
  const reduce = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let applied = PRESETS[0];

  function resolve(seedOrId) {
    if (typeof seedOrId === 'string') return byId(seedOrId);
    /* An object is a preset (by id) or a custom seed with numeric base and accent. Anything else
       (an array, an unknown id, a non-numeric hue) is invalid and resolves to null. */
    if (seedOrId && typeof seedOrId === 'object' && !Array.isArray(seedOrId)) {
      const id = seedOrId.id;
      if (id != null && id !== 'custom') return byId(id);
      const ok = v => typeof v === 'number' && isFinite(v);
      if (!ok(seedOrId.base) || !ok(seedOrId.accent)) return null;
      return Object.assign(normalize(seedOrId), { id: 'custom', name: 'Custom', rule: seedOrId.rule });
    }
    return null;
  }
  function emitAll(seed) {
    doc.dispatchEvent(new CustomEvent('v:palette', { bubbles: true, detail: { seed } }));
    doc.dispatchEvent(new CustomEvent('v:theme', { bubbles: true, detail: { theme: html.dataset.theme } }));
  }
  /* Only the latest change writes. A change that arrives while a view transition is still pending
     skips that transition and lands at once, so fast key repeats and slider drags never queue up. */
  let seq = 0, activeVT = null;
  function wrap(fn, animate) {
    const my = ++seq, run = () => { if (my === seq) fn(); };
    if (animate && doc.startViewTransition && !reduce() && !activeVT) {
      const vt = activeVT = doc.startViewTransition(run);
      const clear = () => { if (activeVT === vt) activeVT = null; };
      vt.finished.then(clear, clear);
      vt.ready.catch(() => {}); vt.updateCallbackDone.catch(() => {});
    } else {
      if (activeVT) { try { activeVT.skipTransition(); } catch (e) {} activeVT = null; }
      run();
    }
  }
  function write(seed) {
    let el = doc.getElementById(STYLE_ID);
    if (!el) { el = doc.createElement('style'); el.id = STYLE_ID; (doc.head || html).appendChild(el); }
    el.textContent = toCss(seed);
    html.dataset.palette = seed.id;
  }
  function apply(seedOrId, opts) {
    opts = opts || {};
    const persist = opts.persist !== false, animate = opts.animate !== false;
    const seed = resolve(seedOrId);
    if (!seed) return applied;
    if (seed.id === DEFAULT_ID) return reset({ animate });
    applied = seed;
    wrap(() => { write(seed); emitAll(seed); }, animate);
    if (persist) { try { localStorage.setItem(STORE, JSON.stringify(seed)); } catch (e) {} }
    return seed;
  }
  function reset(opts) {
    const animate = !!(opts && opts.animate);
    try { localStorage.removeItem(STORE); } catch (e) {}
    applied = PRESETS[0];
    wrap(() => {
      const el = doc.getElementById(STYLE_ID); if (el) el.remove();
      delete html.dataset.palette;
      emitAll(applied);
    }, animate);
    return applied;
  }
  const current = () => applied;
  Object.assign(VPalette, { apply, current, reset });
  root.VPalette = VPalette;

  /* Restore before first paint: ?palette=<id>, then the stored seed. */
  (function boot() {
    let seed = null;
    try { const q = new URLSearchParams(location.search).get('palette'); if (q) seed = byId(q); } catch (e) {}
    if (seed) return apply(seed, { animate: false });
    let raw = null;
    try { raw = localStorage.getItem(STORE); } catch (e) {}
    if (raw == null) return;
    try { seed = resolve(JSON.parse(raw)); } catch (e) { seed = null; }
    if (!seed || seed.id === DEFAULT_ID) { try { localStorage.removeItem(STORE); } catch (e) {} return; }
    apply(seed, { animate: false, persist: false });
  })();

  /* ═════════ Switcher UI ═════════ */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let panel = null, toggle = null, rule = 'complement', lockBase = false, raf = 0, pending = null;

  function el(tag, cls, inner) { const e = doc.createElement(tag); if (cls) e.className = cls; if (inner != null) e.innerHTML = inner; return e; }

  function buildPanel() {
    panel = el('div', 'palette-panel');
    panel.id = 'v-palette-panel';
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Palette'); panel.hidden = true;
    const slider = (key, label, min, max, step) =>
      `<label class="pp-slider"><span class="pp-slider-head"><span>${label}</span><output data-pp-out="${key}"></output></span>`
      + `<input class="slider" type="range" min="${min}" max="${max}" step="${step}" data-pp-range="${key}"></label>`;
    const sw = (key, label) => `<label class="pp-switch"><span>${label}</span><span class="switch"><input type="checkbox" data-pp-switch="${key}"><span class="track"></span></span></label>`;
    panel.innerHTML =
      `<div class="pp-presets" role="group" aria-label="Presets">`
      + PRESETS.map(p => `<button type="button" class="pp-preset" data-pp-preset="${p.id}" aria-pressed="false"><span class="pp-swatches" aria-hidden="true"><i></i><i></i><i></i></span><span class="pp-name">${esc(p.name)}</span></button>`).join('')
      + `</div>`
      + `<div class="pp-row"><div class="pp-seg" role="radiogroup" aria-label="Harmony">`
      + RULES.map(r => `<button type="button" role="radio" data-pp-rule="${r}" aria-checked="${r === rule}">${r[0].toUpperCase() + r.slice(1)}</button>`).join('')
      + `</div><button type="button" class="pp-btn pp-primary" data-pp-generate><i class="ri-shuffle-line" aria-hidden="true"></i>Generate</button></div>`
      + `<div class="pp-sliders">${slider('base', 'Base hue', 0, 360, 1)}${slider('accent', 'Accent hue', 0, 360, 1)}${slider('chroma', 'Chroma', 0.15, 1.6, 0.05)}</div>`
      + `<div class="pp-switches">${sw('night', 'Warm accent in Night')}${sw('lock', 'Lock base hue')}</div>`
      + `<div class="pp-row pp-foot"><button type="button" class="pp-btn" data-pp-copy><i class="ri-file-copy-line" aria-hidden="true"></i>Copy tokens</button>`
      + `<button type="button" class="pp-btn" data-pp-reset><i class="ri-restart-line" aria-hidden="true"></i>Reset</button></div>`;
    doc.body.appendChild(panel);

    panel.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.ppPreset) apply(t.dataset.ppPreset);
      else if (t.dataset.ppRule) { rule = t.dataset.ppRule; sync(); }
      else if ('ppGenerate' in t.dataset) apply(random({ rule, lockBase: lockBase ? current().base : undefined }));
      else if ('ppCopy' in t.dataset) copy();
      else if ('ppReset' in t.dataset) reset({ animate: true });
    });
    panel.addEventListener('keydown', e => {
      const t = e.target.closest('[data-pp-rule]'); if (!t || !/^Arrow(Left|Right)$/.test(e.key)) return;
      e.preventDefault();
      const i = (RULES.indexOf(t.dataset.ppRule) + (e.key === 'ArrowRight' ? 1 : RULES.length - 1)) % RULES.length;
      rule = RULES[i]; sync(); panel.querySelector(`[data-pp-rule="${rule}"]`).focus();
    });
    panel.addEventListener('input', e => {
      const r = e.target.dataset && e.target.dataset.ppRange; if (!r) return;
      const s = Object.assign({}, normalize(pending || current()), { id: 'custom', name: 'Custom', warn: null, caution: null });
      s[r] = +e.target.value;
      const out = panel.querySelector(`[data-pp-out="${r}"]`); if (out) out.textContent = fmtVal(r, s[r]);
      fill(e.target);
      pending = s;
      /* One apply per frame. The timeout covers a page that is not painting (rAF paused). */
      if (!raf) {
        const flush = () => { if (!raf) return; cancelAnimationFrame(raf.f); clearTimeout(raf.t); raf = 0; if (pending) apply(pending, { animate: false }); pending = null; };
        raf = { f: requestAnimationFrame(flush), t: setTimeout(flush, 100) };
      }
    });
    panel.addEventListener('change', e => {
      const k = e.target.dataset && e.target.dataset.ppSwitch; if (!k) return;
      if (k === 'lock') { lockBase = e.target.checked; return; }
      const cur = current(), na = e.target.checked ? 'accent' : 'base';
      if (cur.id === 'ridgeline' || cur.id === 'ridgeline-warm') return apply(na === 'accent' ? 'ridgeline-warm' : 'ridgeline');
      apply(Object.assign({}, normalize(cur), { id: 'custom', name: 'Custom', nightAccent: na, warn: null, caution: null }));
    });
    sync();
  }
  const fmtVal = (k, v) => (k === 'chroma' ? (+v).toFixed(2) : Math.round(v) + '°');
  const fill = input => input.style.setProperty('--v', ((input.value - input.min) / (input.max - input.min) * 100) + '%');

  function sync() {
    if (!panel) return;
    const cur = normalize(current()), theme = html.dataset.theme === 'night' ? 'night' : 'dawn';
    panel.querySelectorAll('[data-pp-preset]').forEach(b => {
      const g = generate(b.dataset.ppPreset)[theme], dots = b.querySelectorAll('.pp-swatches i');
      dots[0].style.background = g['--background']; dots[1].style.background = g['--primary']; dots[2].style.background = g['--luminary'];
      b.setAttribute('aria-pressed', String(b.dataset.ppPreset === current().id));
    });
    panel.querySelectorAll('[data-pp-rule]').forEach(b => {
      const on = b.dataset.ppRule === rule; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1;
    });
    panel.querySelectorAll('[data-pp-range]').forEach(input => {
      const k = input.dataset.ppRange;
      if (doc.activeElement !== input) input.value = cur[k];
      fill(input);
      const out = panel.querySelector(`[data-pp-out="${k}"]`); if (out) out.textContent = fmtVal(k, input.value);
    });
    const night = panel.querySelector('[data-pp-switch="night"]'); if (night) night.checked = cur.nightAccent === 'accent';
    const lock = panel.querySelector('[data-pp-switch="lock"]'); if (lock) lock.checked = lockBase;
  }

  function copy() {
    const css = toCss(current());
    const ok = () => root.V && root.V.toast && root.V.toast({ title: 'Tokens copied', desc: `${current().name}, both themes`, icon: 'ri-file-copy-line' });
    const fallback = () => {
      const ta = el('textarea'); ta.value = css; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      doc.body.appendChild(ta); ta.select(); try { doc.execCommand('copy'); ok(); } catch (e) {} ta.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(css).then(ok, fallback); else fallback();
  }

  function place() {
    if (!panel || panel.hidden || !toggle || !toggle.isConnected) return;
    const r = toggle.getBoundingClientRect(), dock = toggle.closest('.dock');
    if (!r.width && !r.height) return; /* no layout yet: keep the CSS position */
    const top = dock ? dock.getBoundingClientRect().top : r.top;
    const w = panel.offsetWidth, vw = html.clientWidth;
    const left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), vw - w - 12);
    panel.style.left = left + 'px';
    panel.style.bottom = (innerHeight - top + 10) + 'px';
  }
  const isOpen = () => !!panel && !panel.hidden;
  function open() {
    if (!panel) buildPanel();
    sync(); panel.hidden = false; place();
    requestAnimationFrame(() => { panel.dataset.open = ''; });
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
    const f = panel.querySelector('[aria-pressed="true"]') || panel.querySelector('button'); if (f) f.focus({ preventScroll: true });
  }
  function close(refocus) {
    if (!isOpen()) return;
    delete panel.dataset.open;
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    const p = panel, hide = () => { if (!('open' in p.dataset)) p.hidden = true; };
    const ms = parseFloat(getComputedStyle(p).transitionDuration) * 1000 || 0;
    if (ms > 1) setTimeout(hide, ms + 20); else hide();
    if (refocus && toggle) toggle.focus();
  }
  const toggleOpen = () => (isOpen() ? close(true) : open());

  function step(dir) {
    const i = PRESETS.findIndex(p => p.id === current().id);
    const n = i < 0 ? (dir > 0 ? 0 : PRESETS.length - 1) : (i + dir + PRESETS.length) % PRESETS.length;
    const p = apply(PRESETS[n].id);
    if (!isOpen() && root.V && root.V.toast) {
      /* One palette toast at a time: a run of key presses replaces it instead of stacking. */
      doc.querySelectorAll('[data-palette-toast]').forEach(t => t.remove());
      root.V.toast({ title: p.name, desc: 'Palette', icon: 'ri-palette-line' });
      const all = doc.querySelectorAll('body > .toasts > .toast'), last = all[all.length - 1];
      if (last) last.setAttribute('data-palette-toast', '');
    }
  }

  function mountToggle() {
    toggle = el('button', '', '<i class="ri-palette-line" aria-hidden="true"></i>');
    toggle.type = 'button';
    toggle.setAttribute('data-palette-toggle', '');
    toggle.setAttribute('aria-label', 'Palette'); toggle.setAttribute('data-tip', 'Palette');
    toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-controls', 'v-palette-panel'); toggle.setAttribute('aria-haspopup', 'dialog');
    toggle.addEventListener('click', toggleOpen);
    const t0 = Date.now();
    (function wait() {
      const dock = doc.querySelector('.dock');
      if (dock) {
        toggle.className = 'dock-btn icon';
        const theme = dock.querySelector('[data-theme-toggle]');
        dock.insertBefore(toggle, theme || null);
      } else if (Date.now() - t0 < 2000) return setTimeout(wait, 50);
      else { toggle.className = 'palette-fab'; doc.body.appendChild(toggle); }
    })();
  }

  function onReady() {
    mountToggle();
    doc.addEventListener('v:palette', sync);
    doc.addEventListener('v:theme', sync);
    doc.addEventListener('pointerdown', e => {
      if (isOpen() && !panel.contains(e.target) && !(toggle && toggle.contains(e.target))) close(false);
    }, true);
    root.addEventListener('keydown', e => {
      if (e.key === 'Escape' && isOpen()) { e.stopPropagation(); e.preventDefault(); close(true); }
    }, true);
    doc.addEventListener('keydown', e => {
      /* Ignore real Ctrl or Meta chords. AltGr arrives as Ctrl+Alt (Windows) or Alt (macOS) and is
         how some layouts type [ and ], so it is allowed. */
      if (e.defaultPrevented || e.metaKey || (e.ctrlKey && !e.altKey)) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === ']') { e.preventDefault(); step(1); }
      else if (e.key === '[') { e.preventDefault(); step(-1); }
      else if (e.key === 'P' && e.shiftKey) { e.preventDefault(); toggleOpen(); }
    });
    root.addEventListener('resize', place);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', onReady); else onReady();
})(typeof window !== 'undefined' ? window : globalThis);
