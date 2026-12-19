/* The sample's wiring. Everything here is generic: it reads data-vp-* attributes that the patterns carry, so a screen
   or view built from a pattern works without new code. This app's own code goes in the page's script slot, after
   this file. Load order: vendor/motion.js, kit/kit.js, kit/stage.js, kit/charts.js, then this file.
   The kit boots on DOMContentLoaded, after this file has run, so the guards below see the page as written.

   Phone
     svg[data-planes="<seed>"]       flat planes in token colours (V.planes) standing in for a photo; data-sky adds a sky,
                                     data-layers / data-amp / data-base shape them. Drawn when shown, redrawn on resize.
     [data-vp-pager]                 a scroller of pictures; the .pager beside it follows it (V.pager).
     [data-vp-filter] tiles          single-choice filter tiles; rows of [data-vp-filter-list] with data-vp-tags.
     row[data-swipe]                 after the kit removes a swiped row: a snackbar (data-vp-swipe-done) with Undo.
     [data-vp-toggle]                flips aria-pressed and swaps its icon between -line and -fill.
     [data-vp-options="A|B"]         opens V.actions; the choice is written to the button's .row-value.
     [data-vp-week="-1|1"]           moves the nearest .day-strip by a week; [data-vp-day-out] shows the chosen day.
     [data-vp-checks]                counts ticked boxes into [data-vp-checks-out].
     .screen.payoff                  each time it is shown: planes redrawn, .vp-sun rises, V.payoff, [data-vp-ticker]
                                     counts up, [data-vp-ring] fills (and earns the luminary at 100%).
   Landing
     img[data-photo="<id>"]          a photo from the bank, by its photos.json id (see Photos below).
     [data-vp-surface="mobile"]      switches to that surface (landing, mobile or web).
     [data-vp-scroll="#id"]          scrolls to that section; a link whose section is not on the page is dropped.
     [data-vp-past="0.42"]           on a pinned section: .is-past once its pin progress passes that point.
     .phone[data-vp-fit="hero"|"steps"]   a mock-up phone scaled to the viewport (never started: no data-phone).
     [data-vp-enter]                 rises from below (140px, 1.3 s) when the landing first shows.
     [data-vp-scrub] section         a pinned section that plays a task as it scrolls: --t (p 0.06 to 0.80) and --f
                                     (p 0.82 to 0.94) on the section; [data-vp-to="41"] counts up with --t (data-decimals);
                                     [data-vp-at="0.3"] gets .on once --t reaches it; [data-vp-state="A|B|C"] reads
                                     start, running and done; its .phone-screen is .vp-dark until --f passes 0.5.
     svg[data-vp-spark="1,2,3"]      V.spark, filled, no end dot.
     .seg[data-vp-billing]           "monthly" or "yearly": tickers [data-vp-m][data-vp-y] in its section to that figure
                                     (data-prefix) and swaps [data-vp-note-m][data-vp-note-y] text.
   Both
     [data-vp-toast="Title"]         a toast (a snackbar in the phone); data-vp-toast-desc, data-vp-toast-icon.
     [data-vp-done="Title"]          V.busy with a tick, closes its sheet or dialog, then a toast; data-vp-then="<tab>"
                                     switches the phone to that tab first. data-vp-busy="900" holds it busy that many ms
                                     instead, with no tick (the landing's trial button).
     [data-vp-ring="0.81"]           V.ring; data-vp-ring-size, data-vp-ring-stroke.
     input[data-vp-night], [data-vp-theme-seg]   switch Dawn and Night, and follow the theme.
   Desktop
     [data-vp-view-panel="<name>"]   a view (data-vp-label, data-vp-icon, data-vp-title, data-vp-sub, data-vp-default).
     svg[data-bars="1,2,3"]          V.bars; data-labels="a,b,c", data-on="<index>".
     [data-vp-list] / [data-vp-item] / [data-vp-detail] / [data-vp-field]   list and detail, see list-detail.html.
     input.slider[data-vp-out]       writes its value (and data-vp-unit) to that element.
     input[data-vp-add-chip]         Enter adds a removable chip to that list. */
(() => {
  const V = window.V; if (!V) return;
  const { $, $$, MOTION } = V;
  const ms = s => Math.round(s * 1000);
  const shown = el => el.getClientRects().length > 0;

  /* ───────── Guards ───────── */
  /* A phone with no screens yet (an empty template) is not started: V.phone needs at least one screen. */
  /* A tab bar button whose screen is not on the page is dropped, so the bar always matches the screens. This runs
     first, so an empty phone loses its tab bar as well. */
  $$('.phone[data-phone] .phone-screen > .tabbar').forEach(bar => {
    const view = bar.parentElement;
    $$(':scope > [data-tab-go]', bar).forEach(b => { if (!$(`:scope > .screen[data-screen="${b.dataset.tabGo}"]`, view)) b.remove(); });
    if (!$(':scope > [data-tab-go]', bar)) bar.remove();
  });
  $$('.phone[data-phone]').forEach(p => { if (!$('.phone-screen > .screen', p)) p.removeAttribute('data-phone'); });
  /* A landing link to a section that is not on the page is dropped, so no button goes nowhere. */
  $$('[data-vp-scroll]').forEach(b => { if (!document.querySelector(b.dataset.vpScroll)) b.remove(); });

  /* ───────── Photos ─────────
     <img data-photo="<id>"> names a photo in the skill's photo bank (assets/photos.json: {id, url, alt, subjects,
     orientation}). The page does not fetch photos.json: the photos it uses are pasted into the head slot as JSON,
       <script type="application/json" id="vd-photos">[{"id":"photo-…","url":"https://images.unsplash.com/photo-…","alt":"…"}]</script>
     (the Sample step writes it; patterns/preview.html builds it from the fragments). This sets src to
     url + "?w=<width>&q=80&auto=format": the width is data-w when the img has one, otherwise the frame's layout width
     (the nearest .ph, or the parent) times devicePixelRatio (at most 2), rounded up to 100 and capped at 2400; a frame
     that is not laid out yet (a hidden surface) counts as 1200px. The alt comes from the bank when the img has none.
     It runs before the kit boots, so stage.js sees the src and fades the photo in once it loads. An unknown id
     leaves the frame's tonal fallback and warns in the console. */
  const PHOTOS = (() => {
    const el = document.getElementById('vd-photos'); if (!el) return [];
    try { return JSON.parse(el.textContent); } catch (e) { console.warn('#vd-photos is not valid JSON'); return []; }
  })();
  $$('img[data-photo]').forEach(img => {
    const p = PHOTOS.find(x => x.id === img.dataset.photo);
    if (!p) { console.warn(`No photo "${img.dataset.photo}" in #vd-photos`); return; }
    const frame = img.closest('.ph') || img.parentElement, laid = frame ? frame.getBoundingClientRect().width : 0;
    const w = +img.dataset.w || Math.min(2400, Math.ceil(((laid || 1200) * Math.min(window.devicePixelRatio || 1, 2)) / 100) * 100);
    if (!img.hasAttribute('alt')) img.alt = p.alt || '';
    img.src = `${p.url}?w=${w}&q=80&auto=format`;
  });

  /* ───────── Art and charts ───────── */
  function draw(scope = document) {
    $$('svg[data-planes]', scope).forEach(svg => {
      if (!shown(svg)) return;
      const r = svg.getBoundingClientRect(), key = `${Math.round(r.width)}x${Math.round(r.height)}:${svg.dataset.planes}`;
      if (svg._vpKey === key) return;
      svg._vpKey = key;
      const d = svg.dataset;
      V.planes(svg, { seed: +d.planes || 7, layers: +(d.layers || 4), amp: +(d.amp || 0.3), base: +(d.base || 0.42) });
      if ('sky' in d) svg.prepend(V.svg('rect', { x: 0, y: 0, width: '100%', height: '100%' }, 'vp-sky'));
    });
    $$('svg[data-bars]', scope).forEach(svg => {
      if (!shown(svg)) return;
      const r = svg.getBoundingClientRect(), key = `${Math.round(r.width)}x${Math.round(r.height)}:${svg.dataset.bars}`;
      if (svg._vpKey === key) return;
      svg._vpKey = key;
      const vals = svg.dataset.bars.split(',').map(Number), labels = svg.dataset.labels ? svg.dataset.labels.split(',') : null;
      V.bars(svg, vals, { labels, on: svg.dataset.on != null ? +svg.dataset.on : undefined });
    });
    $$('[data-vp-ring]', scope).forEach(el => {
      if (el._vpRing || !shown(el)) return;
      el._vpRing = V.ring(el, { value: +el.dataset.vpRing, size: +(el.dataset.vpRingSize || 64), stroke: +(el.dataset.vpRingStroke || 8) });
      if (+el.dataset.vpRing >= 1) V.earn(el);
    });
    $$('svg[data-vp-spark]', scope).forEach(svg => {
      if (!shown(svg)) return;
      const r = svg.getBoundingClientRect(), key = `${Math.round(r.width)}x${Math.round(r.height)}:${svg.dataset.vpSpark}`;
      if (svg._vpKey === key) return;
      svg._vpKey = key; svg.textContent = '';
      V.spark(svg, svg.dataset.vpSpark.split(',').map(Number), { fill: true, dot: false });
    });
    $$('[data-vp-pager]', scope).forEach(sc => {
      if (sc._vpPager) return;
      const dots = sc.parentElement && $(':scope > .pager', sc.parentElement);
      if (dots) sc._vpPager = V.pager(dots, sc);
    });
  }
  V.redraw(() => draw());

  /* ───────── Toasts ───────── */
  const say = (title, desc, icon) => V.toast({ title, desc, icon: icon || 'ri-check-line' });

  /* ───────── Clicks ───────── */
  document.addEventListener('click', async e => {
    const t = e.target.closest && e.target.closest('[data-vp-toast], [data-vp-done], [data-vp-toggle], [data-vp-options], [data-vp-week]');
    if (!t) return;
    const d = t.dataset;

    if ('vpToast' in d) say(d.vpToast, d.vpToastDesc, d.vpToastIcon);

    if ('vpDone' in d) {
      if (t.getAttribute('aria-busy') === 'true') return;
      await V.busy(t, +(d.vpBusy || 700), { tick: !d.vpBusy });
      const layer = t.closest('.sheet, .dialog');
      if (layer) V.close(layer);
      const phoneEl = t.closest('.phone[data-phone]');
      if (d.vpThen && phoneEl) V.phone(phoneEl).tab(d.vpThen);
      /* A snackbar fired while a sheet closes would land on the closing layer: wait for it to go. */
      setTimeout(() => say(d.vpDone, d.vpDoneDesc, d.vpDoneIcon), layer || d.vpThen ? ms(MOTION.slow) : 0);
    }

    if ('vpToggle' in d) {
      const on = t.getAttribute('aria-pressed') !== 'true';
      t.setAttribute('aria-pressed', String(on));
      const i = $('i', t);
      if (i) {
        i.className = i.className.replace(on ? /-line\b/ : /-fill\b/, on ? '-fill' : '-line');
        V.anim(i, { scale: [0.7, 1] }, V.SPRING.pop);
      }
      V.haptic('light');
    }

    if ('vpOptions' in d) {
      const out = $('.row-value', t), cur = out ? out.textContent.trim() : '';
      const title = ($('.row-body', t) || t).textContent.trim();
      const items = d.vpOptions.split('|').map(s => ({ label: s, value: s, selected: s === cur }));
      const v = await V.actions(t, { title, items });
      if (v != null && out) out.textContent = v;
    }

    if ('vpWeek' in d) moveWeek(t, +d.vpWeek);
  });

  /* ───────── Day strip ───────── */
  const iso = dt => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  const day = v => new Date(`${v}T12:00:00`);
  const longDay = dt => dt.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  function stripState(strip) {
    if (!strip._vp) {
      const days = $$(':scope > .day', strip);
      strip._vp = {
        today: (days.find(b => b.classList.contains('today')) || {}).value,
        marks: new Map(days.filter(b => b.hasAttribute('data-marked')).map(b => [b.value, b.dataset.marked])),
        pick: (days.find(b => b.getAttribute('aria-checked') === 'true') || {}).value
      };
    }
    return strip._vp;
  }
  function moveWeek(btn, dir) {
    const scope = btn.closest('.sheet, .screen, .vp-view, .card') || document, strip = $('.day-strip', scope);
    if (!strip) return;
    const st = stripState(strip), days = $$(':scope > .day', strip);
    days.forEach(b => {
      const dt = day(b.value); dt.setDate(dt.getDate() + 7 * dir);
      b.value = iso(dt);
      const [dow, num] = $$(':scope > span', b);
      if (dow) dow.textContent = dt.toLocaleDateString('en-GB', { weekday: 'short' });
      if (num) num.textContent = dt.getDate();
      b.setAttribute('aria-label', longDay(dt));
      b.classList.toggle('today', b.value === st.today);
      if (st.marks.has(b.value)) b.dataset.marked = st.marks.get(b.value); else b.removeAttribute('data-marked');
      b.setAttribute('aria-checked', String(b.value === st.pick));
    });
    const picked = days.find(b => b.value === st.pick) || days[0];
    days.forEach(b => { b.tabIndex = b === picked ? 0 : -1; });
    const month = $('[data-vp-month]', scope);
    if (month) month.textContent = day(days[3].value).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    V.anim(strip, { opacity: [0.4, 1], x: [dir * 16, 0] }, { duration: MOTION.base, ease: V.EASE });
  }
  document.addEventListener('v:day', e => {
    const strip = e.target; stripState(strip).pick = e.detail.value;
    const out = $('[data-vp-day-out]', strip.closest('.sheet, .screen, .vp-view, .card') || document);
    if (out) out.textContent = longDay(day(e.detail.value));
  });

  /* ───────── Checklists, sliders, chips ───────── */
  document.addEventListener('change', e => {
    const t = e.target;
    const g = t.closest && t.closest('[data-vp-checks]');
    if (g) {
      const all = $$('input[type="checkbox"]', g), on = all.filter(i => i.checked).length;
      const out = $('[data-vp-checks-out]', g.closest('.sheet, .screen, .vp-view') || document);
      if (out) out.textContent = `${on} of ${all.length}`;
    }
    if (t.matches && t.matches('input[data-vp-night]')) V.setTheme(t.checked ? 'night' : 'dawn', true);
    if (t.matches && t.matches('[data-vp-theme-seg]') && e.detail && e.detail.value) V.setTheme(e.detail.value, true);
    if (t.matches && t.matches('.seg[data-vp-billing]') && e.detail && e.detail.value) {
      const y = e.detail.value === 'yearly', scope = t.closest('section') || document;
      $$('[data-vp-m][data-vp-y]', scope).forEach(el => V.ticker(el, +(y ? el.dataset.vpY : el.dataset.vpM), { prefix: el.dataset.prefix || '' }));
      $$('[data-vp-note-m][data-vp-note-y]', scope).forEach(el => { el.textContent = y ? el.dataset.vpNoteY : el.dataset.vpNoteM; });
    }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.matches && t.matches('input.slider[data-vp-out]')) { const out = $(t.dataset.vpOut); if (out) out.textContent = `${t.value}${t.dataset.vpUnit || ''}`; }
  });
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (e.key !== 'Enter' || !(t.matches && t.matches('input[data-vp-add-chip]'))) return;
    const list = $(t.dataset.vpAddChip), text = t.value.trim();
    if (!list || !text) return;
    e.preventDefault();
    const chip = V.mk('span', 'chip'); chip.textContent = text;
    const x = V.mk('button', '', '<i class="ri-close-line" aria-hidden="true"></i>');
    x.type = 'button'; x.dataset.remove = ''; x.setAttribute('aria-label', `Remove ${text}`);
    chip.append(x); list.append(chip); t.value = '';
    V.anim(chip, { opacity: [0, 1], scale: [0.85, 1] }, V.SPRING.pop);
  });

  /* ───────── Theme ───────── */
  function syncTheme() {
    const night = document.documentElement.dataset.theme === 'night';
    $$('input[data-vp-night]').forEach(i => { i.checked = night; });
    $$('[data-vp-theme-seg]').forEach(s => {
      if (s.select) s.select(night ? 'night' : 'dawn', true);
      else $$(':scope > button', s).forEach(b => b.setAttribute('aria-selected', String(b.dataset.value === (night ? 'night' : 'dawn'))));
    });
  }
  document.addEventListener('v:theme', syncTheme);
  syncTheme();

  /* ───────── Phone ───────── */
  /* Filter tiles: one choice at a time; choosing it again shows everything. */
  $$('[data-vp-filter]').forEach(group => {
    const scope = group.closest('.screen, .vp-view') || document, list = $('[data-vp-filter-list]', scope), out = $('[data-vp-filter-out]', scope);
    const base = out ? out.textContent : '';
    group.addEventListener('click', e => {
      const tile = e.target.closest('[data-value]'); if (!tile || !list) return;
      const on = tile.getAttribute('aria-pressed') !== 'true';
      $$('[data-value]', group).forEach(x => x.setAttribute('aria-pressed', String(on && x === tile)));
      const rows = $$(':scope > [data-vp-tags]', list);
      V.flip(list, () => rows.forEach(r => { r.hidden = on && !r.dataset.vpTags.split(' ').includes(tile.dataset.value); }), { selector: ':scope > [data-vp-tags]' });
      if (out) out.textContent = on ? `${rows.filter(r => !r.hidden).length} ${$('.tile-label', tile).textContent.toLowerCase()}` : base;
    });
  });

  /* Swiped rows: the kit removes the row; Undo puts it back where it was. */
  document.addEventListener('v:swipe', e => {
    const row = e.detail.row, parent = row.parentNode, next = row.nextSibling;
    if (!row.closest('.phone')) return;
    const name = ($('.row-body > :first-child', row) || row).textContent.trim();
    V.toast({ title: row.dataset.vpSwipeDone || 'Done', desc: name, icon: row.dataset.swipeIcon || 'ri-check-line',
      action: { label: 'Undo', onClick: () => V.flip(parent, () => parent.insertBefore(row, next && next.parentNode === parent ? next : null), { selector: ':scope > *' }) } });
  });

  /* Pull to refresh settles after one stage beat. */
  document.addEventListener('v:refresh', e => setTimeout(e.detail.done, ms(MOTION.stage)));

  function playPayoff(scr) {
    $$('svg[data-planes]', scr).forEach(svg => { svg._vpKey = null; svg._seen = false; });
    draw(scr);
    V.payoff(scr);
    const sun = $('.vp-sun', scr);
    if (sun && !V.reduce) V.anim(sun, { y: [96, 0] }, V.SPRING.soft);
    const fig = $('[data-vp-ticker]', scr);
    if (fig) { fig._val = 0; fig.textContent = '0'; V.ticker(fig, +fig.dataset.vpTicker, { decimals: +(fig.dataset.decimals || 0), duration: MOTION.stage }); }
    $$('[data-vp-ring]', scr).forEach(el => {
      const r = el._vpRing; if (!r) return;
      r.set(0, true); el.removeAttribute('data-earned');
      setTimeout(() => { r.set(+el.dataset.vpRing); if (+el.dataset.vpRing >= 1) V.earn(el); }, V.reduce ? 0 : ms(MOTION.base));
    });
  }

  V.onSurface('mobile', () => {
    const el = $('main[data-surface="mobile"] .phone[data-phone]'); if (!el) return;
    V.phone(el);
    requestAnimationFrame(() => draw(el));
    el.addEventListener('v:screen', e => {
      const scr = $(`.phone-screen > .screen[data-screen="${e.detail.screen}"]`, el);
      requestAnimationFrame(() => { if (scr && scr.classList.contains('payoff')) playPayoff(scr); else draw(el); });
    });
  });

  /* ───────── Landing ─────────
     kit/stage.js does the generic motion (split headlines, rises, pinned --p, zoom, sideways gallery). This adds what
     the landing patterns need beyond it, with the values of the round-4 originals (Switchback's landing). */
  const M = window.Motion || {}, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const landing = $('main[data-surface="landing"]');
  document.addEventListener('click', e => {
    const go = e.target.closest && e.target.closest('[data-vp-surface]');
    if (go) { V.showSurface(go.dataset.vpSurface, true); return; }
    const sc = e.target.closest && e.target.closest('[data-vp-scroll]');
    if (sc) { const to = document.querySelector(sc.dataset.vpScroll); if (to) to.scrollIntoView({ behavior: V.reduce ? 'auto' : 'smooth', block: 'start' }); }
  });

  /* Mock-up phones are drawn at full size and zoomed, so their scale is set from the viewport. */
  function fitPhones() {
    const vh = innerHeight, vw = innerWidth, narrow = vw < 820;
    const hs = Math.max(0.42, Math.min(narrow ? 0.62 : 0.8, (vh - 190) / 790, (vw * 0.8) / 375));
    const rs = Math.max(0.4, Math.min(0.82, (vh - (narrow ? 330 : 140)) / 790, (vw * 0.86) / 375));
    $$('.phone[data-vp-fit="hero"]').forEach(p => p.style.setProperty('--phone-scale', hs.toFixed(3)));
    $$('.phone[data-vp-fit="steps"]').forEach(p => p.style.setProperty('--phone-scale', rs.toFixed(3)));
  }

  /* A scrubbed task: scroll position, not time, drives every number on its phone. */
  const prog = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  const runs = $$('[data-vp-scrub]').map(sec => ({ sec, last: -1, nums: $$('[data-vp-to]', sec), rows: $$('[data-vp-at]', sec), state: $('[data-vp-state]', sec), screen: $('.phone-screen', sec) }));
  const pasts = $$('[data-vp-past]');
  function paint(run, p) {
    if (Math.abs(p - run.last) < 0.0004) return; run.last = p;
    const t = clamp((p - 0.06) / 0.74), f = clamp((p - 0.82) / 0.12);
    run.sec.style.setProperty('--t', t.toFixed(4)); run.sec.style.setProperty('--f', f.toFixed(4));
    run.nums.forEach(n => { const dp = +(n.dataset.decimals || 0); n.textContent = (t * +n.dataset.vpTo).toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp }); });
    run.rows.forEach(r => r.classList.toggle('on', t >= +r.dataset.vpAt - 0.002));
    if (run.state) { const [a, b, c] = run.state.dataset.vpState.split('|'); run.state.lastChild.textContent = t === 0 ? a : t < 1 ? b : c; }
    if (run.screen) run.screen.classList.toggle('vp-dark', f < 0.5);
  }
  let raf = 0;
  const tick = () => { raf = 0; if (!landing || landing.hidden) return; runs.forEach(r => paint(r, prog(r.sec))); pasts.forEach(s => s.classList.toggle('is-past', prog(s) > +s.dataset.vpPast)); };
  const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };

  V.onSurface('landing', () => {
    fitPhones();
    requestAnimationFrame(() => draw(landing));
    if (V.reduce) { runs.forEach(r => paint(r, 0.8)); addEventListener('resize', fitPhones); return; }
    /* Entrance: the phone comes up from below the fold while the headline rises. */
    if (M.animate) $$('[data-vp-enter]', landing).forEach(el => M.animate(el, { opacity: [0, 1], y: [140, 0] }, { duration: 1.3, ease: V.EASE, delay: 0.35 }));
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', () => { fitPhones(); runs.forEach(r => { r.last = -1; }); ask(); });
    document.addEventListener('v:surface', ev => { if (ev.detail.surface === 'landing') { fitPhones(); runs.forEach(r => { r.last = -1; }); ask(); } });
    tick();
  });

  /* ───────── Desktop ───────── */
  const win = $('main[data-surface="web"] .window');
  const nav = win && $('[data-vp-nav]', win), host = win && $('[data-vp-actions-host]', win);
  const views = win ? $$('[data-vp-view-panel]', win) : [];
  views.forEach(v => {
    const name = v.dataset.vpViewPanel;
    if (nav) {
      const b = V.mk('button'); b.type = 'button'; b.dataset.vpView = name;
      const i = V.mk('i', v.dataset.vpIcon || 'ri-layout-grid-line'); i.setAttribute('aria-hidden', 'true');
      const s = V.mk('span'); s.textContent = v.dataset.vpLabel || name;
      b.append(i, s); nav.append(b);
    }
    const acts = $(':scope > [data-vp-actions]', v);
    if (acts && host) { acts.dataset.vpFor = name; host.append(acts); }
  });
  function showView(name, user) {
    const next = views.find(v => v.dataset.vpViewPanel === name) || views[0]; if (!next) return;
    views.forEach(v => { v.hidden = v !== next; });
    if (nav) $$('[data-vp-view]', nav).forEach(b => { if (b.dataset.vpView === next.dataset.vpViewPanel) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (host) $$(':scope > [data-vp-for]', host).forEach(a => { a.hidden = a.dataset.vpFor !== next.dataset.vpViewPanel; });
    const title = win && $('[data-vp-title]', win), sub = win && $('[data-vp-sub]', win);
    if (title) title.textContent = next.dataset.vpTitle || next.dataset.vpLabel || '';
    if (sub) sub.textContent = next.dataset.vpSub || '';
    if (!user) return;
    const main = next.closest('.window-main'); if (main) main.scrollTop = 0;
    V.init(next); V.viewIn(next); draw(next);
  }
  showView((views.find(v => 'vpDefault' in v.dataset) || views[0] || { dataset: {} }).dataset.vpViewPanel);
  if (nav) nav.addEventListener('click', e => { const b = e.target.closest('[data-vp-view]'); if (b) showView(b.dataset.vpView, true); });
  V.onSurface('web', () => requestAnimationFrame(() => draw(win || document)));

  /* List and detail. */
  $$('[data-vp-list]').forEach(list => {
    const view = list.closest('[data-vp-view-panel]') || document, detail = $('[data-vp-detail]', view);
    const items = () => $$(':scope > [data-vp-item]', list);
    const count = $('[data-vp-list-count]', view);
    let tag = 'all', query = '';
    function filter() {
      V.flip(list, () => items().forEach(it => {
        const tags = (it.dataset.vpTags || '').split(' '), name = it.textContent.toLowerCase();
        it.hidden = (tag !== 'all' && !tags.includes(tag)) || (query && !name.includes(query));
      }), { selector: ':scope > [data-vp-item]' });
      if (count) count.textContent = items().filter(it => !it.hidden).length;
    }
    list.addEventListener('click', e => {
      const it = e.target.closest('[data-vp-item]'); if (!it || !detail || it.getAttribute('aria-current') === 'true') return;
      items().forEach(x => x.setAttribute('aria-current', String(x === it)));
      $$('[data-vp-field]', detail).forEach(f => { const src = $(`[data-vp-field="${f.dataset.vpField}"]`, it); if (src) f.textContent = src.textContent; });
      const seed = +it.dataset.vpSeed;
      if (seed) $$('svg[data-planes]', detail).forEach((svg, i) => { svg.dataset.planes = seed + i; svg._seen = false; });
      V.viewIn(detail); draw(detail);
    });
    const chips = $('[data-vp-chips]', view);
    if (chips) chips.addEventListener('click', e => {
      const c = e.target.closest('.chip[data-value]'); if (!c) return;
      $$('.chip[data-value]', chips).forEach(x => x.setAttribute('aria-pressed', String(x === c)));
      tag = c.dataset.value; filter();
    });
    const search = host && $(`[data-vp-for="${view.dataset && view.dataset.vpViewPanel}"] [data-vp-search]`, host) || $('[data-vp-search]', view);
    if (search) search.addEventListener('input', () => { query = search.value.trim().toLowerCase(); filter(); });
    const sort = $('[data-vp-sort]', view);
    if (sort) sort.addEventListener('change', e => {
      const key = `sort${e.detail.value.charAt(0).toUpperCase()}${e.detail.value.slice(1)}`;
      const val = it => it.dataset[key] ?? '', num = items().every(it => val(it) !== '' && !isNaN(+val(it)));
      const sorted = items().sort((a, b) => num ? +val(b) - +val(a) : String(val(a)).localeCompare(String(val(b))));
      V.flip(list, () => sorted.forEach(it => list.append(it)), { selector: ':scope > [data-vp-item]' });
    });
  });
})();
