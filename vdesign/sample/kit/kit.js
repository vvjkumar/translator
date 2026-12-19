/* vdesign round 4 kit: behaviors and motion. Needs vendor/motion.js (window.Motion).

   Declarative (found by V.init(scope), which runs on load; call it again after injecting HTML):
     .seg[data-seg] > button[data-value]            segmented control, fires "change" {value}
     .tabs[data-tabs] > button[data-tab]            tabs; panels are [data-panel] children of the next sibling (or of data-tabs="#sel")
     [data-opens="#id"]  [data-close]               open / close a .dialog or .sheet (.sheet.bottom inside .phone-screen is a bottom sheet)
     [data-menu="#id"] (+ data-align="end", data-hover)   open a .menu or .popover next to the trigger
     .select[data-select]                           custom select, fires "change" {value}
     [data-tip="text"]                              tooltip
     .accordion (.acc-item > .acc-head + .acc-body > div)   add data-single to keep one open
     [data-reveal]                                  children rise in when scrolled into view ("self" animates the element)
     [data-count="1284.6"] data-decimals data-prefix data-suffix    count up when seen
     input.slider   .stepper[data-stepper]   .chip[data-toggle]   [data-remove]   table[data-table] th[data-sort]
     .phone[data-phone]                             screens: .screen[data-screen] (add data-tab on tab roots),
                                                    [data-go="name"] push, [data-back] pop, .tabbar button[data-tab-go]
     [data-theme-toggle]   [data-command]
     [data-nav-pill]                                one pill springs behind the current item ([aria-current], [aria-selected="true"], .is-active)
   Imperative: V.toast, V.open, V.close, V.command, V.calendar, V.ticker, V.busy, V.load, V.phone, V.onSurface, V.setTheme.
   Round 4 motion: V.MOTION (seconds, mirrors --m-*), V.SPRING.pop, V.viewIn, V.navPill, V.tick, V.flip, V.earn, V.haptic, V.check.

   Phone tier (inside .phone[data-phone]; see the gallery's Phone tier section):
     V.phone(el) -> { push(name), pop(), popToRoot(), tab(name), current, depth, view }; data-back="root" pops to the root.
       Pushes are interruptible (a new one finishes the running one). Drag from the left 24px to go back.
       .navbar.large becomes a compact bar that fades in as the body scrolls (--collapse 0..1). [data-back] in a navbar
       gets a chevron and the previous screen's title. .screen[data-statusbar="light"] turns the status bar light.
       After filling a screen body with innerHTML, call V.init(screen): it re-arms the hero and status bar tracking
       (a .hero-head or .media-hero is found again and the state recomputed from the current geometry).
     .sheet in a .phone-screen: bottom sheet with a grabber, data-detents="55 88" (percent of the screen), drag to resize
       or dismiss. .actionbar (sticky; .split for two buttons) is its footer. Toasts given within: a phone element are
       snackbars, one at a time, above the action bar or tab bar; fire them after a [data-close] click with setTimeout.
     V.actions(trigger, { title, items: [{ label, value, icon, tone: 'danger', selected }], cancel }) -> Promise<value|null>
       action sheet in a phone, a menu elsewhere. A .select[data-select] in a phone opens one.
     [data-swipe="action"] data-swipe-label/-icon/-tone, and [data-swipe-start=...] for the leading side: swipe rows.
       A full swipe fires a cancelable v:swipe { action, row, side } and removes the row unless prevented. Long press
       (500ms) opens the same actions as an action sheet.
     .screen-body[data-refresh]: pull to refresh, fires v:refresh { done() }.
     V.pager(dotsEl, scroller)   V.payoff(screen) (the .payoff screen sequence; replayable).
     Navigation owns each .screen's inline transform, opacity and z-index: while the navigator is idle, a
       MutationObserver clears any that are left (or that an app writes), and halts the screen's running animations.
       Animate a screen's content, never the .screen itself.
   Layout primitives (kit.css "Layout primitives"; the gallery's Layouts phone):
     .hero-head as the first child of a root screen's body (the kit adds .feature): the status bar is light over it and
       a compact bar fades in once the hero's bottom passes under it. With a .navbar.large the title moves into the
       hero as .hero-title (and is the back label of screens pushed from it); without one the compact bar has no title.
     .rail / .day-strip inside a phone: drag with the mouse to scroll; a drag past 6px swallows the click. With touch,
       a rightward drag from the left 24px of a pushed screen goes to the edge swipe, not the rail.
     .day-strip (radiogroup of .day[role="radio"]) fires v:day { value }; .chips.grid[role="radiogroup"] fires change
       { value }. Arrow keys, Home and End move the selection; disabled items are skipped. Groups rendered later set
       themselves up on first focus or click (V.init also does it). .quick buttons fire V.haptic('selection').
     .day.today and .day[data-marked="workout planned"]: the kit appends ", today" and ", workout planned" (", marked"
       for an empty value) to the day's aria-label, unless the label already holds those words. The base label is kept
       in data-v-label and the name follows later changes to class, data-marked and added days (an observer per strip).
     Names as built (CSS; see the gallery's Phone tier section):
       .hero-figure-unit   <span class="hero-figure-value"><span>112.4</span><span class="hero-figure-unit">km</span></span>
                           (V.ticker on the number span)
       .seg.block          full-width segmented control, segments share the width, 44 high
       .check.task         <label class="check task"><input type="checkbox" aria-label="…"><span class="box"></span></label>
                           round 24px check, 48px hit area, centred in a .row
       untoned .tile / .rail-card inside any .feature: --feature-2 fill, on-feature text
       .tile.photo > a.tile-title.tile-link   stretched link over a photo tile (a .float-btn sits above it)
       .screen.feature     a whole screen on the feature palette (--background follows; back link on-feature)
       .chip[data-tone] / .badge[data-tone]   tone fill and ink; a selected chip keeps its selected fill
       .hero-split-label / .hero-split-value  named parts of a .hero-split tile (positional markup still works)
       .day-dow / .day-num named parts of a .day (positional markup still works)
     Final fix wave additions (CSS unless noted):
       .meter in a .hero-head or .feature  on-feature fill on a --feature-2 track; .meter.lum or [data-earned] keeps
                           the luminary (I1). V.check luminary (checks.js) fails a thin luminary fill that is not
                           [data-earned] and at most one luminary control may be 32px+ tall (M8)
       .media-hero screen + .float-bar     once the hero is out from under the bar the kit sets [data-hero-gone] on the
                           .screen (kit.js) and the bar gets a --background veil; the status bar follows (M7)
       .screen-body > .hero-figure         8px block padding, 24px before the next block (M11)
       .tile[aria-pressed="true"] / .tile[aria-checked="true"]   2px inset ring: --primary untoned, --on-feature inside .feature, --tone-ink on toned tiles (data-tone) (M12)
       .rail-card > a.rail-card-title.tile-link   the stretched link on a rail card too (a .float-btn sits above) (M13)
       .btn.luminary behind an open .sheet[data-open]   renders as primary, so the sheet's control is the luminary (M14)
       .row-sub.text       15px sub-line for sentences; plain .row-sub stays 13px meta (M15)
       V.busy              the hold after the tick is MOTION.slow (kit.js, M5) */
(() => {
  const M = window.Motion || {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  /* An inlined (single-file) kit has no script src: fall back to the page's own URL. */
  const BASE = new URL('..', (document.currentScript && document.currentScript.src) || location.href).href;

  const EASE = [0.16, 1, 0.3, 1];
  const EASE_IN = [0.4, 0, 1, 1]; // mirrors --ease-in
  /* Seconds, mirroring --m-fast, --m-base, --m-slow and --m-stage in tokens.css. */
  const MOTION = { fast: 0.12, base: 0.22, slow: 0.36, stage: 0.9 };
  /* Every spring but pop has a damping ratio of at least .8 (no visible overshoot). pop is for earned payoff only. */
  const SPRING = {
    snappy: { type: 'spring', stiffness: 420, damping: 34 },
    soft: { type: 'spring', stiffness: 150, damping: 21 },
    sheet: { type: 'spring', stiffness: 330, damping: 34 },
    nav: { type: 'spring', stiffness: 300, damping: 32 },
    pop: { type: 'spring', stiffness: 420, damping: 26 }
  };
  const anim = (el, kf, o = {}) => M.animate ? M.animate(el, kf, reduce ? { duration: 0 } : o) : null;
  /* An instant placement (seg pill, tab ink, nav pill on init or resize) writes the final transform inline at once:
     a duration-0 animation only lands on the next animation frame, and a tab loaded in the background gets none.
     The duration-0 animation still runs so the animation library's own value matches for the next animated move. */
  const snapTo = (el, kf, transform) => { anim(el, kf, { duration: 0 }); el.style.transform = transform; };
  const done = a => Promise.resolve(a && (a.finished || a)).catch(() => {});
  /* A number tween that drives a callback (for positions that other things track, like a sheet and its scrim). */
  const tween = (from, to, o, onUpdate) => {
    if (reduce || !M.animate) { onUpdate(to); return null; }
    return M.animate(from, to, { ...o, onUpdate });
  };
  const stop = a => { if (a) { try { a.stop ? a.stop() : a.cancel && a.cancel(); } catch (e) {} } };
  /* Settles when the animation ends, or after ms at the latest (a hidden tab throttles animation frames). */
  const settled = (list, ms) => Promise.race([Promise.all(list.map(done)), new Promise(r => setTimeout(r, ms))]);
  /* Release velocity in px/s from the last few [time, value] samples. */
  const velocity = s => { if (s.length < 2) return 0; const a = s[0], b = s.at(-1), dt = b[0] - a[0]; return dt > 0 ? ((b[1] - a[1]) / dt) * 1000 : 0; };
  const sample = (s, t, v) => { s.push([t, v]); while (s.length > 2 && t - s[0][0] > 100) s.shift(); };
  /* After a drag, the click that the pointerup produces is swallowed. */
  const swallowClick = () => {
    const k = ev => { ev.stopPropagation(); ev.preventDefault(); };
    window.addEventListener('click', k, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', k, true), 0);
  };
  const inPhone = el => !!(el && el.closest && el.closest('.phone-screen'));
  /* One pointer drives a gesture: events from any other pointer are ignored. pointerup runs up; pointercancel (the
     browser took the touch for a scroll or a system gesture) runs cancel, which springs back and never commits.
     Returns off(), which stops following. */
  function follow(e, { move, up, cancel }) {
    const id = e.pointerId;
    const m = ev => { if (ev.pointerId === id) move(ev); };
    const u = ev => { if (ev.pointerId === id) { off(); up(ev); } };
    const c = ev => { if (ev.pointerId === id) { off(); cancel(ev); } };
    const off = () => { removeEventListener('pointermove', m); removeEventListener('pointerup', u); removeEventListener('pointercancel', c); };
    addEventListener('pointermove', m, { passive: false }); addEventListener('pointerup', u); addEventListener('pointercancel', c);
    return off;
  }

  const clamp01 = v => Math.max(0, Math.min(1, v));
  /* Effective CSS zoom of an element: its drawn width over its layout width (works without currentCSSZoom). */
  const zoomOf = el => { const w = el.offsetWidth; return w ? (el.getBoundingClientRect().width / w) || 1 : 1; };
  const emit = (el, name, detail) => el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));

  /* View transitions: skip a pending one before starting another, and swallow the "skipped" rejections. */
  let vt = null;
  function transition(apply) {
    if (!document.startViewTransition || reduce) return apply();
    if (vt) { try { vt.skipTransition(); } catch (e) {} }
    const t = vt = document.startViewTransition(apply);
    [t.ready, t.finished, t.updateCallbackDone].forEach(p => p && p.catch(() => {}));
    t.finished.catch(() => {}).then(() => { if (vt === t) vt = null; });
  }

  /* ───────── Theme ───────── */
  const THEME_KEY = 'vd3-theme';
  function setTheme(t, user) {
    const apply = () => { root.dataset.theme = t; emit(document, 'v:theme', { theme: t }); syncThemeIcons(); };
    if (user) { try { localStorage.setItem(THEME_KEY, t); } catch (e) {} }
    if (user) transition(apply); else apply();
  }
  const syncThemeIcons = () => $$('[data-theme-toggle] i').forEach(i => { i.className = root.dataset.theme === 'night' ? 'ri-sun-line' : 'ri-moon-line'; });
  if (!root.dataset.theme) {
    let saved = null; try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    root.dataset.theme = saved || root.dataset.themeDefault || 'dawn';
  }

  /* ───────── Segmented control ───────── */
  function initSeg(el) {
    if (el._v) return; el._v = true;
    const btns = $$(':scope > button', el);
    el.style.setProperty('--n', btns.length);
    el.prepend(mk('span', 'seg-pill'));
    const pill = el.firstChild; pill.setAttribute('aria-hidden', 'true');
    el.setAttribute('role', 'tablist');
    const val = b => b.dataset.value ?? b.textContent.trim();
    const select = (b, instant) => {
      btns.forEach(x => x.setAttribute('aria-selected', String(x === b)));
      if (instant) snapTo(pill, { x: `${btns.indexOf(b) * 100}%` }, `translateX(${btns.indexOf(b) * 100}%)`);
      else anim(pill, { x: `${btns.indexOf(b) * 100}%` }, SPRING.snappy);
      el.dataset.value = val(b);
    };
    btns.forEach(b => {
      b.setAttribute('role', 'tab'); b.type = 'button';
      b.addEventListener('click', () => { if (b.getAttribute('aria-selected') === 'true') return; select(b); if (el.closest('.phone')) haptic('selection'); emit(el, 'change', { value: el.dataset.value }); });
    });
    select(btns.find(b => b.getAttribute('aria-selected') === 'true') || btns[0], true);
    el.select = (v, silent, instant) => { const b = btns.find(x => val(x) === v); if (b) { select(b, instant); if (!silent) emit(el, 'change', { value: v }); } };
  }

  /* ───────── Tabs ───────── */
  function initTabs(el) {
    if (el._v) return; el._v = true;
    const btns = $$(':scope > button[data-tab]', el);
    const ink = el.appendChild(mk('span', 'tab-ink'));
    const host = el.dataset.tabs ? $(el.dataset.tabs) : el.nextElementSibling;
    const panels = host ? $$(':scope > [data-panel]', host) : [];
    const current = () => btns.find(x => x.getAttribute('aria-selected') === 'true');
    /* The ink is 100px wide and scaled to the tab, so it moves with transform only. */
    const move = (b, instant) => {
      if (!b || !b.offsetWidth) return;
      const kf = { x: b.offsetLeft, scaleX: b.offsetWidth / 100 };
      if (instant) snapTo(ink, kf, `translateX(${kf.x}px) scaleX(${kf.scaleX})`); else anim(ink, kf, SPRING.snappy);
    };
    const select = (b, instant) => {
      btns.forEach(x => x.setAttribute('aria-selected', String(x === b)));
      move(b, instant);
      panels.forEach(p => {
        const on = p.dataset.panel === b.dataset.tab; p.hidden = !on;
        if (on && !instant) viewIn(p);
      });
      el.dataset.value = b.dataset.tab;
    };
    el.setAttribute('role', 'tablist');
    btns.forEach(b => {
      b.setAttribute('role', 'tab'); b.type = 'button';
      b.addEventListener('click', () => { if (b === current()) return; select(b); emit(el, 'change', { value: b.dataset.tab }); });
    });
    select(current() || btns[0], true);
    new ResizeObserver(() => move(current(), true)).observe(el);
    el.select = v => { const b = btns.find(x => x.dataset.tab === v); if (b) select(b); };
  }

  /* ───────── Dialogs and sheets ───────── */
  const overlays = [];
  /* Viewer chrome (the dock, the palette switcher) stays usable while an app overlay is open. */
  const NOT_INERT = '.menu, .popover, .tip, .toasts, .cmd, .dock, .palette-panel, .palette-fab, script, style, link';
  const OVERLAY = '.dialog, .sheet';
  /* inert is reference-counted: each element keeps the set of open overlays holding it inert,
     and is released only when that set is empty, so overlays can stack and close in any order. */
  function hold(x, by) { (x._inertBy = x._inertBy || new Set()).add(by); x.inert = true; }
  function release(x, by) { if (!x._inertBy) return; x._inertBy.delete(by); if (!x._inertBy.size) x.inert = false; }
  /* Every sheet inside a phone is a bottom sheet. */
  const kindOf = el => el.classList.contains('sheet') ? (el.classList.contains('bottom') || inPhone(el) ? 'bottom' : 'side') : 'dialog';

  /* ───────── Phone sheets: detents, drag, rubber band ─────────
     data-detents="55 88": percent of the screen height, ascending. The sheet is as tall as its top detent and a lower
     detent is a translateY. With no attribute there is one detent, at the content height (max 88%).
     el._sheet = { H, h, stops: [translateY per detent, lowest detent first], y }. */
  const transY = el => { const t = getComputedStyle(el).transform; return !t || t === 'none' ? 0 : new DOMMatrixReadOnly(t).m42; };
  function sheetGeom(el) {
    const host = el.closest('.phone-screen'), H = host.clientHeight;
    const list = (el.dataset.detents || '').split(/[\s,]+/).map(Number).filter(n => n > 0 && n <= 100).sort((a, b) => a - b);
    el.style.height = list.length ? `${list.at(-1)}%` : '';
    const h = el.offsetHeight;
    const stops = list.length ? list.map(d => Math.max(0, Math.round(h - H * d / 100))) : [0];
    return (el._sheet = { H, h, stops, y: stops[0] });
  }
  function sheetY(el, y) {
    const s = el._sheet; if (!s) return;
    s.y = y; el.style.transform = `translateY(${y}px)`;
    sheetDragMode(el);
    const lowVis = s.h - s.stops[0];
    if (el._scrim) el._scrim.style.opacity = String(clamp01((s.h - y) / (lowVis || 1)));
  }
  /* The part of the sheet hidden below the screen at rest; the sticky action bar sits that far up. */
  const sheetInset = el => { const s = el._sheet; if (s) el.style.setProperty('--sheet-inset', `${Math.max(0, Math.round(s.y))}px`); };
  function sheetTo(el, y, o) {
    stop(el._tw);
    el.style.setProperty('--sheet-inset', '0px');
    const a = el._tw = tween(el._sheet.y, y, o, v => sheetY(el, v));
    const end = () => { if (el._tw === a || !a) { el._tw = null; if ('open' in el.dataset && !el._closing) sheetInset(el); } };
    done(a).then(end);
    /* A hidden tab pauses animation frames: land on the target anyway so the sheet is never left off screen. */
    if (a) setTimeout(() => { if (el._tw === a) { stop(a); sheetY(el, y); end(); } }, 1500);
    return a;
  }
  function open(target) {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el || 'open' in el.dataset) return;
    closeMenu();
    const scrim = mk('div', 'scrim'); el.before(scrim); el._scrim = scrim; el._return = document.activeElement;
    el.dataset.open = ''; if (!el.getAttribute('role')) el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    /* Everything beside the overlay goes inert while it is open, so focus and clicks stay inside. */
    /* The overlay being opened is never inert, even if an earlier overlay held it. */
    if (el._inertBy) el._inertBy.clear();
    el.inert = false;
    el._inerted = [...el.parentNode.children].filter(x => x !== el && x !== scrim && !x.matches(NOT_INERT)
      && !(x.matches(OVERLAY) && !('open' in x.dataset)));
    el._inerted.forEach(x => hold(x, el));
    scrim.addEventListener('click', () => close(el));
    const k = kindOf(el), phoneSheet = k === 'bottom' && inPhone(el);
    if (!phoneSheet) anim(scrim, { opacity: [0, 1] }, { duration: MOTION.base });
    if (k === 'dialog') anim(el, { opacity: [0, 1], scale: [0.97, 1], y: [12, 0] }, { duration: MOTION.slow, ease: EASE });
    if (k === 'side') anim(el, { x: ['104%', '0%'] }, SPRING.sheet);
    if (phoneSheet) {
      /* A phone sheet gets a grabber, rises to its lowest detent, and its scrim follows its position. */
      if (!el.classList.contains('action-sheet') && !$(':scope > .sheet-handle', el)) { const g = mk('div', 'sheet-handle'); g.setAttribute('aria-hidden', 'true'); el.prepend(g); }
      el.scrollTop = 0;
      const g = sheetGeom(el);
      sheetY(el, g.h + 40);
      sheetTo(el, g.stops[0], SPRING.sheet);
    } else if (k === 'bottom') anim(el, { y: ['100%', '0%'] }, SPRING.sheet);
    overlays.push(el);
    const f = $('[autofocus]', el) || $('input, textarea, button:not([data-close])', el);
    if (f) f.focus({ preventScroll: true });
    emit(el, 'v:open');
  }
  async function close(target) {
    const el = typeof target === 'string' ? $(target) : (target || overlays.at(-1));
    if (!el || !('open' in el.dataset) || el._closing) return;
    el._closing = true;
    const k = kindOf(el), scrim = el._scrim, phoneSheet = k === 'bottom' && el._sheet;
    if (scrim && !phoneSheet) anim(scrim, { opacity: 0 }, { duration: MOTION.base });
    let a;
    if (k === 'dialog') a = anim(el, { opacity: 0, scale: 0.98, y: 8 }, { duration: MOTION.base, ease: EASE_IN });
    if (k === 'side') a = anim(el, { x: '104%' }, { duration: MOTION.base, ease: EASE_IN });
    if (phoneSheet) { el._sheet.y = transY(el); a = sheetTo(el, el._sheet.h + 40, { duration: MOTION.base, ease: EASE_IN }); }
    else if (k === 'bottom') a = anim(el, { y: '100%' }, { duration: MOTION.base, ease: EASE_IN });
    await settled([a], MOTION.base * 1000 + 400);
    if (phoneSheet) { stop(el._tw); el._tw = null; el._sheet = null; el.style.height = ''; el.style.removeProperty('--sheet-inset'); delete el.dataset.drag; }
    delete el.dataset.open; el._closing = false; el.style.transform = ''; el.style.opacity = '';
    (el._inerted || []).forEach(x => release(x, el)); el._inerted = null;
    if (scrim) scrim.remove();
    const i = overlays.indexOf(el); if (i > -1) overlays.splice(i, 1);
    if (el._return && el._return.focus) el._return.focus({ preventScroll: true });
    emit(el, 'v:close');
  }
  /* Tab cycles inside the top overlay. */
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  function trapTab(e) {
    const el = overlays.at(-1); if (!el) return;
    const items = $$(FOCUSABLE, el).filter(x => x.getClientRects().length && !x.closest('[inert]'));
    if (!items.length) { e.preventDefault(); return; }
    const first = items[0], last = items.at(-1), at = document.activeElement;
    if (!el.contains(at)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  }
  /* Phone sheets drag from the grabber or .sheet-head at any time, and from the body when it is scrolled to the top.
     Above the top detent the sheet rubber-bands (.35). Release: faster than 500px/s down, or showing less than 65% of the
     lowest detent, dismisses; otherwise it snaps to the nearest detent with SPRING.sheet seeded with the release velocity. */
  const NO_BODY_DRAG = 'input, textarea, select, [contenteditable], .slider, [data-swipe], [data-swipe-start], [data-hscroll], .chips, .rail, .day-strip';
  /* Touch: the grabber and .sheet-head take no browser pan (touch-action: none). The sheet itself carries
     data-drag: "all" below its top detent (every vertical drag moves the sheet), "down" at the top detent while its
     content is scrolled to the top (the browser may only scroll the content on, a downward drag is ours), and nothing
     once the content has scrolled (the browser scrolls it). kit.css maps these to touch-action. */
  function sheetDragMode(sheet) {
    const s = sheet._sheet; if (!s) { delete sheet.dataset.drag; return; }
    sheet.dataset.drag = s.y > s.stops.at(-1) + 0.5 ? 'all' : sheet.scrollTop <= 0 ? 'down' : 'scroll';
  }
  document.addEventListener('scroll', e => { const t = e.target; if (t && t._sheet && t.classList && t.classList.contains('sheet')) sheetDragMode(t); }, true);
  document.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || !e.target.closest) return;
    const sheet = e.target.closest('.sheet[data-open]');
    if (!sheet || !sheet._sheet || sheet._closing || sheet.classList.contains('action-sheet') || !inPhone(sheet)) return;
    const grab = e.target.closest('.sheet-handle, .sheet-head');
    if (!grab && e.target.closest(NO_BODY_DRAG)) return;
    const s = sheet._sheet, view = sheet.closest('.phone-screen'), z = zoomOf(view), x0 = e.clientX, y0 = e.clientY;
    const top = s.stops.at(-1), low = s.stops[0], samples = [];
    let on = false, startY = 0;
    const nearest = y => s.stops.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));
    const off = follow(e, {
      move(ev) {
        const dy = (ev.clientY - y0) / z, dx = (ev.clientX - x0) / z;
        if (!on) {
          if (Math.abs(dy) < 6) { if (Math.abs(dx) > 8) off(); return; }
          if (Math.abs(dx) > Math.abs(dy)) return off();
          if (!grab && (sheet.scrollTop > 0 || (dy < 0 && s.y <= top + 0.5))) return off();
          on = true; stop(sheet._tw); sheet._tw = null; startY = transY(sheet); s.y = startY;
          sheet.style.setProperty('--sheet-inset', '0px'); view.classList.add('is-dragging');
        }
        ev.preventDefault();
        let y = startY + dy;
        if (y < top) y = top - (top - y) * 0.35;
        sheetY(sheet, y); sample(samples, ev.timeStamp, y);
      },
      up() {
        view.classList.remove('is-dragging'); if (!on) return;
        swallowClick();
        const v = velocity(samples), vis = s.h - s.y, lowVis = s.h - low;
        if (v > 500 || vis < 0.65 * lowVis) { close(sheet); return; }
        sheetTo(sheet, nearest(s.y), { ...SPRING.sheet, velocity: v });
        haptic('light');
      },
      /* Cancelled: back to the detent the drag started from, never a dismiss. */
      cancel() { view.classList.remove('is-dragging'); if (on) sheetTo(sheet, nearest(startY), SPRING.sheet); }
    });
  });
  /* Bottom sheets outside a phone can be dragged down by the handle. */
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest('.sheet-handle'); if (!h) return;
    const sheet = h.closest('.sheet'); if (!sheet || inPhone(sheet)) return;
    const y0 = e.clientY; let dy = 0; h.setPointerCapture(e.pointerId);
    const move = ev => { dy = Math.max(0, ev.clientY - y0); sheet.style.transform = `translateY(${dy}px)`; };
    const up = () => {
      h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
      if (dy > 110) close(sheet); else anim(sheet, { y: [dy, 0] }, SPRING.sheet);
    };
    h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  });

  /* ───────── Menus and popovers ───────── */
  let menu = null, hoverTimer = 0;
  /* Positions pop next to trigger. In a phone the pop lives in the .phone-screen, so it is placed in that
     screen's own (unzoomed) coordinate space. */
  function place(pop, trigger, align = 'start', gap = 8) {
    const host = pop.parentNode && pop.parentNode.classList && pop.parentNode.classList.contains('phone-screen') ? pop.parentNode : null;
    const t = trigger.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    let r = t, W = innerWidth, H = innerHeight;
    if (host) {
      const c = host.getBoundingClientRect(), z = zoomOf(host);
      r = { left: (t.left - c.left) / z, right: (t.right - c.left) / z, top: (t.top - c.top) / z, bottom: (t.bottom - c.top) / z, width: t.width / z };
      W = host.clientWidth; H = host.clientHeight;
    }
    let x = align === 'end' ? r.right - w : align === 'center' ? r.left + r.width / 2 - w / 2 : r.left;
    let y = r.bottom + gap, above = false;
    if (y + h > H - 8 && r.top - gap - h > 8) { y = r.top - gap - h; above = true; }
    x = Math.max(8, Math.min(x, W - w - 8));
    pop.style.left = `${x}px`; pop.style.top = `${y}px`;
    pop.style.transformOrigin = `${align === 'end' ? 'right' : align === 'center' ? 'center' : 'left'} ${above ? 'bottom' : 'top'}`;
    return above;
  }
  function openMenu(pop, trigger, opts = {}) {
    if (menu && menu.pop === pop) return;
    closeMenu(true);
    const host = trigger.closest('.phone-screen') || document.body;
    if (pop.parentNode !== host) host.append(pop);
    pop.inert = false;
    if (opts.minWidth) pop.style.minWidth = `${opts.minWidth}px`;
    pop.dataset.open = '';
    const above = place(pop, trigger, opts.align || trigger.dataset.align);
    anim(pop, { opacity: [0, 1], scale: [0.96, 1], y: [above ? 4 : -4, 0] }, { duration: MOTION.base, ease: EASE });
    trigger.setAttribute('aria-expanded', 'true');
    menu = { pop, trigger };
    emit(pop, 'v:open');
  }
  function closeMenu(instant) {
    if (!menu) return;
    const { pop, trigger } = menu; menu = null;
    trigger.setAttribute('aria-expanded', 'false');
    $$('[data-active]', pop).forEach(x => delete x.dataset.active);
    if (pop._onClose) { const f = pop._onClose; pop._onClose = null; f(); }
    const end = () => { delete pop.dataset.open; pop.style.opacity = ''; pop.style.transform = ''; };
    if (instant) return end();
    done(anim(pop, { opacity: 0, scale: 0.98 }, { duration: MOTION.fast })).then(() => { if (!menu || menu.pop !== pop) end(); });
  }
  function menuKey(e) {
    const items = $$('.menu-item:not([disabled])', menu.pop); if (!items.length) return;
    let i = items.findIndex(x => 'active' in x.dataset);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      items.forEach(x => delete x.dataset.active);
      i = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[i].dataset.active = ''; items[i].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && i > -1) { e.preventDefault(); items[i].click(); }
  }

  /* ───────── Action sheet ─────────
     V.actions(trigger, { title, items: [{ label, icon, tone, value, selected }], cancel = 'Cancel' }) -> Promise<value | null>
     In a phone: a bottom sheet with one group of 56px rows and a separate Cancel. Elsewhere: a menu at the trigger.
     tone is 'danger', 'primary' or empty. selected draws a trailing check. */
  function actions(trigger, { title, items = [], cancel = 'Cancel' } = {}) {
    /* No trigger: the shown phone if there is one, else a menu at the centre of the window. */
    const view = trigger && trigger.closest ? trigger.closest('.phone-screen') : (!trigger ? shownPhone() : null);
    return new Promise(resolve => {
      let picked = null;
      const row = (it, cls) => {
        const b = mk('button', cls); b.type = 'button';
        if (it.tone) b.dataset.tone = it.tone;
        if (it.icon) { const i = mk('i', it.icon); i.setAttribute('aria-hidden', 'true'); b.append(i); }
        b.append(mk('span', view ? 'row-body' : ''));
        b.lastChild.textContent = it.label;
        if (it.selected) { b.setAttribute('aria-current', 'true'); const c = mk('span', 'check-mark'); c.setAttribute('aria-hidden', 'true'); b.append(c); }
        return b;
      };
      if (!view) {
        const pop = mk('div', 'menu v-actions'); pop.setAttribute('role', 'menu');
        if (title) pop.appendChild(mk('div', 'menu-label')).textContent = title;
        items.forEach(it => {
          const b = row(it, `menu-item${it.tone === 'danger' ? ' danger' : ''}`); b.setAttribute('role', 'menuitem');
          b.addEventListener('click', () => { picked = it.value; });
          pop.append(b);
        });
        document.body.append(pop);
        let anchor = trigger;
        if (!anchor || !anchor.getBoundingClientRect) { anchor = document.body.appendChild(mk('span')); Object.assign(anchor.style, { position: 'fixed', left: '50%', top: '40%', width: '0px', height: '0px' }); }
        pop._onClose = () => { resolve(picked ?? null); if (anchor !== trigger) anchor.remove(); setTimeout(() => pop.remove(), MOTION.fast * 1000 + 80); };
        openMenu(pop, anchor);
        return;
      }
      const sh = mk('div', 'sheet action-sheet'); sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', title || 'Actions');
      const g = mk('div', 'group');
      if (title) g.appendChild(mk('div', 'action-sheet-title')).textContent = title;
      items.forEach(it => {
        const b = row(it, 'row plain');
        b.addEventListener('click', () => { picked = it.value; close(sh); });
        g.append(b);
      });
      const c = mk('div', 'group action-sheet-cancel'), cb = mk('button', 'row plain'); cb.type = 'button'; cb.dataset.close = ''; cb.textContent = cancel;
      c.append(cb); sh.append(g, c); view.append(sh);
      sh.addEventListener('v:close', () => { resolve(picked ?? null); sh.remove(); }, { once: true });
      open(sh);
    });
  }

  /* ───────── Select ───────── */
  function initSelect(el) {
    if (el._v) return; el._v = true;
    const trigger = $('.select-trigger', el), list = $('.menu', el), label = $('span', trigger);
    list._owner = el; list.setAttribute('role', 'listbox');
    const items = $$('.menu-item', list);
    const set = (it, silent) => {
      items.forEach(x => x.setAttribute('aria-selected', String(x === it)));
      label.textContent = it.dataset.label || it.textContent.trim();
      el.dataset.value = it.dataset.value ?? it.textContent.trim();
      if (!silent) emit(el, 'change', { value: el.dataset.value });
    };
    trigger.type = 'button'; trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.addEventListener('click', e => {
      e.stopPropagation();
      /* In a phone a select opens an action sheet instead of a dropdown. */
      if (inPhone(el)) {
        const field = el.closest('.field'), lab = field && $('.label', field);
        actions(trigger, { title: (lab && lab.textContent.trim()) || trigger.getAttribute('aria-label') || '', items: items.map(it => ({ label: it.dataset.label || it.textContent.trim(), value: it, selected: it.getAttribute('aria-selected') === 'true' })) })
          .then(it => { if (it) set(it); });
        return;
      }
      if (menu && menu.pop === list) closeMenu(); else openMenu(list, trigger, { minWidth: trigger.offsetWidth });
    });
    items.forEach(it => it.addEventListener('click', () => set(it)));
    const start = items.find(x => x.getAttribute('aria-selected') === 'true'); if (start) set(start, true);
    el.select = v => { const it = items.find(x => (x.dataset.value ?? x.textContent.trim()) === v); if (it) set(it); };
  }

  /* ───────── Tooltip ───────── */
  let tipEl, tipTimer;
  function showTip(t) {
    tipEl = tipEl || document.body.appendChild(mk('div', 'tip'));
    tipEl.textContent = t.dataset.tip;
    const r = t.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    const below = r.top - h - 8 < 4;
    tipEl.style.left = `${Math.max(6, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 6))}px`;
    tipEl.style.top = `${below ? r.bottom + 8 : r.top - h - 8}px`;
    anim(tipEl, { opacity: [0, 1], y: [below ? -3 : 3, 0] }, { duration: MOTION.fast });
  }
  const hideTip = () => { clearTimeout(tipTimer); if (tipEl) tipEl.style.opacity = '0'; };
  document.addEventListener('mouseover', e => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) return;
    clearTimeout(tipTimer); tipTimer = setTimeout(() => showTip(t), 380);
  });
  document.addEventListener('mouseout', e => { if (e.target.closest && e.target.closest('[data-tip]')) hideTip(); });
  document.addEventListener('pointerdown', hideTip, true);

  /* ───────── Toast ───────── */
  /* Inside a phone (o.within is in a .phone-screen) the toast is a snackbar: one at a time, at the bottom, above the tab
     bar on a tab root, above an .actionbar when there is one, otherwise above the home indicator. Swipe down dismisses.
     It stays 4s, or 6s with an action. */
  function snackBottom(view) {
    const vr = view.getBoundingClientRect(), z = zoomOf(view), gap = 8;
    const safe = parseFloat(getComputedStyle(view).getPropertyValue('--safe-bottom')) || 0;
    const above = el => (vr.bottom - el.getBoundingClientRect().top) / z + gap;
    const sheet = $$(':scope > .sheet[data-open]', view).filter(x => !x._closing).at(-1);
    if (sheet) { const bar = $('.actionbar, .dialog-foot', sheet); return bar && bar.getClientRects().length ? above(bar) : safe + gap; }
    const p = view.closest('.phone'), api = p && p._phone;
    const scr = (api && $(`:scope > [data-screen="${api.current}"]`, view)) || $$(':scope > .screen[data-active]', view).at(-1);
    const bar = scr && $(':scope > .actionbar', scr);
    /* A floating action button stays uncovered: the snackbar sits above it. */
    const fab = scr && $$('.fab', scr).find(f => f.getClientRects().length);
    if (fab) return above(fab);
    if (bar && bar.getClientRects().length) return above(bar);
    const tb = $(':scope > .tabbar', view);
    if (tb && view.dataset.depth !== '1' && tb.getClientRects().length) return above(tb) + 4;
    return safe + gap;
  }
  /* With no within, a toast goes to the main phone when the mobile surface is the one showing. */
  const shownPhone = () => { const p = $$('[data-surface="mobile"] .phone[data-phone]').find(x => x.getClientRects().length && x.checkVisibility()); return p ? $('.phone-screen', p) : null; };
  function toast(o) {
    if (typeof o === 'string') o = { title: o };
    const view = o.within && o.within.closest ? o.within.closest('.phone-screen') : (!o.within ? shownPhone() : null);
    const hostParent = view || o.within || document.body;
    const host = $(':scope > .toasts', hostParent) || hostParent.appendChild(mk('div', 'toasts'));
    if (view) {
      [...(host._live || [])].forEach(d => d());
      const place = () => host.style.setProperty('--snack-bottom', `${Math.round(snackBottom(view))}px`);
      place();
      /* Pushes, pops and tab changes move the snackbar to the new screen's spot (after the screen is in place). */
      const ph = view.closest('.phone');
      if (ph && !host._follow) { host._follow = true; ph.addEventListener('v:screen', () => { if (host._live && host._live.size) setTimeout(() => host._place && host._place(), 0); }); }
      host._place = place;
    }
    const t = mk('div', 'toast feature'); t.setAttribute('role', 'status');
    if (o.icon) t.append(mk('i', o.icon));
    const body = t.appendChild(mk('div', 'toast-body'));
    body.appendChild(mk('strong')).textContent = o.title || '';
    if (o.desc) body.appendChild(mk('span')).textContent = o.desc;
    let gone = false, timer = 0;
    const live = host._live = host._live || new Set();
    const dismiss = (from = 0) => {
      if (gone) return; gone = true; clearTimeout(timer); live.delete(dismiss);
      done(anim(t, { opacity: [+(t.style.opacity || 1), 0], y: [from, from + 12], scale: [1, 0.98] }, { duration: MOTION.base, ease: EASE_IN })).then(() => t.remove());
    };
    if (o.action) {
      const b = t.appendChild(mk('button', 'toast-action')); b.type = 'button'; b.textContent = o.action.label;
      b.addEventListener('click', () => { if (o.action.onClick) o.action.onClick(); dismiss(); });
    }
    host.append(t); live.add(dismiss);
    anim(t, { opacity: [0, 1], y: [view || !o.within ? 16 : -14, 0], scale: [0.98, 1] }, { duration: MOTION.slow, ease: EASE });
    if (view) {
      t.addEventListener('pointerdown', e => {
        if (e.button !== 0 || !e.isPrimary || e.target.closest('button') || gone) return;
        const z = zoomOf(view), y0 = e.clientY, samples = []; let dy = 0;
        const back = () => { anim(t, { y: [dy, 0], opacity: [+(t.style.opacity || 1), 1] }, SPRING.snappy); };
        follow(e, {
          move(ev) { dy = Math.max(0, (ev.clientY - y0) / z); sample(samples, ev.timeStamp, dy); t.style.transform = `translateY(${dy}px)`; t.style.opacity = String(1 - clamp01(dy / 120)); },
          up() { if (dy > 36 || velocity(samples) > 500) dismiss(dy); else back(); },
          cancel: back
        });
      });
    }
    timer = setTimeout(dismiss, o.duration ?? (view ? (o.action ? 6000 : 4000) : 3800));
    return () => dismiss();
  }

  /* ───────── Accordion ───────── */
  function toggleAcc(item, force) {
    const body = $('.acc-body', item), isOpen = 'open' in item.dataset, want = force ?? !isOpen;
    if (want === isOpen) return;
    $('.acc-head', item).setAttribute('aria-expanded', String(want));
    if (want) {
      item.dataset.open = '';
      done(anim(body, { height: [0, body.scrollHeight] }, { duration: MOTION.slow, ease: EASE })).then(() => { if ('open' in item.dataset) body.style.height = 'auto'; });
    } else {
      delete item.dataset.open;
      anim(body, { height: [body.offsetHeight, 0] }, { duration: MOTION.slow, ease: EASE });
    }
  }

  /* ───────── Reveal and count-up ───────── */
  function reveal(scope = document) {
    $$('[data-reveal]', scope).forEach(g => {
      if (g._v || g.closest('[hidden]')) return; g._v = true;
      if (reduce || !M.inView) return;
      const r = g.getBoundingClientRect();
      if (r.bottom < innerHeight * 0.4) return; // already scrolled past: just show it
      const kids = g.dataset.reveal === 'self' ? [g] : [...g.children];
      kids.forEach(k => { k.style.opacity = '0'; });
      M.inView(g, () => { M.animate(kids, { opacity: [0, 1], y: [18, 0] }, { duration: 0.65, ease: EASE, delay: M.stagger(0.06) }); }, { amount: 0.12 });
    });
    $$('[data-count]', scope).forEach(el => {
      /* A payoff screen's figures are counted by V.payoff, not when seen. */
      if (el._v || el.closest('[hidden]') || el.closest('.payoff')) return; el._v = true;
      const to = +el.dataset.count, f = fmt(el.dataset);
      el.textContent = f(to); el._val = to;
      if (reduce || !M.inView) return;
      M.inView(el, () => { M.animate(to * 0.82, to, { duration: 1.1, ease: EASE, onUpdate: v => { el.textContent = f(v); } }); });
    });
  }
  const fmt = o => v => (o.prefix || '') + Number(v).toLocaleString('en-US', { minimumFractionDigits: +(o.decimals || 0), maximumFractionDigits: +(o.decimals || 0) }) + (o.suffix || '');
  /* Change a number in place: it rolls to the new value. opts: decimals, prefix, suffix (default to the element's data attributes). */
  function ticker(el, to, opts) {
    const f = fmt(opts || el.dataset), from = el._val ?? (parseFloat(el.textContent.replace(/[^0-9.-]/g, '')) || 0);
    el._val = to;
    if (reduce || !M.animate) { el.textContent = f(to); return; }
    M.animate(from, to, { duration: (opts && opts.duration) || 0.4, ease: EASE, onUpdate: v => { el.textContent = f(v); } });
  }

  /* ───────── Small controls ───────── */
  const syncSlider = s => s.style.setProperty('--v', `${((s.value - (s.min || 0)) / ((s.max || 100) - (s.min || 0))) * 100}%`);
  function step(el, d) {
    const min = +(el.dataset.min ?? 0), max = +(el.dataset.max ?? 99), out = $('output', el);
    const v = Math.max(min, Math.min(max, +(el.dataset.value ?? out.textContent) + d));
    if (String(v) === el.dataset.value) return;
    el.dataset.value = v; out.textContent = v;
    anim(out, { y: [d > 0 ? 6 : -6, 0], opacity: [0.3, 1] }, { duration: MOTION.base, ease: EASE });
    syncStepper(el); emit(el, 'change', { value: v });
  }
  function syncStepper(el) {
    const v = +(el.dataset.value ?? $('output', el).textContent), [dn, up] = $$('button[data-step]', el);
    el.dataset.value = v; $('output', el).textContent = v;
    if (dn) dn.disabled = v <= +(el.dataset.min ?? 0);
    if (up) up.disabled = v >= +(el.dataset.max ?? 99);
  }
  function sortTable(th) {
    const table = th.closest('table'), body = table.tBodies[0], i = [...th.parentNode.children].indexOf(th);
    const dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    $$('th[aria-sort]', table).forEach(x => x.removeAttribute('aria-sort')); th.setAttribute('aria-sort', dir);
    const key = tr => { const c = tr.children[i]; const raw = String(c.dataset.v ?? c.textContent.trim()); const n = Number(raw.replace(/[$,%\s]/g, '')); return raw === '' || isNaN(n) ? raw.toLowerCase() : n; };
    const rows = [...body.rows].sort((a, b) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * (dir === 'ascending' ? 1 : -1); });
    rows.forEach(r => body.append(r));
    anim(rows, { opacity: [0, 1], y: [6, 0] }, { duration: MOTION.slow, ease: EASE, delay: M.stagger ? M.stagger(0.018) : 0 });
    emit(table, 'v:sort', { column: i, dir });
  }
  /* A button shows its spinner for ms (or until a promise settles), then resolves.
     With { tick: true } the spinner turns into a drawn check for 600ms before the label returns. */
  function busy(btn, msOrPromise = 900, { tick: withTick = false } = {}) {
    btn.setAttribute('aria-busy', 'true');
    const wait = msOrPromise && typeof msOrPromise.then === 'function' ? Promise.resolve(msOrPromise) : new Promise(r => setTimeout(r, msOrPromise));
    return wait.then(async value => {
      btn.removeAttribute('aria-busy');
      if (withTick) {
        btn.dataset.ticked = '';
        /* A stalled animation (a hidden tab) cannot hang the button: the tick settles after 1.5s at the latest. */
        await Promise.race([tick(btn, { size: 22 }), new Promise(r => setTimeout(r, 1500))]);
        await new Promise(r => setTimeout(r, MOTION.slow * 1000));
        $$(':scope > .v-tick', btn).forEach(x => x.remove()); delete btn.dataset.ticked;
      }
      return value;
    }, err => { btn.removeAttribute('aria-busy'); throw err; });
  }
  /* Skeleton, then content. Children marked data-when="loading" / "ready". */
  function load(container, ms = 900) {
    container.dataset.state = 'loading';
    return new Promise(r => setTimeout(() => {
      container.dataset.state = 'ready';
      const kids = $$('[data-when="ready"]', container).flatMap(x => x.dataset.whenSelf != null ? [x] : [...x.children]);
      if (kids.length) anim(kids, { opacity: [0, 1], y: [10, 0] }, { duration: 0.45, ease: EASE, delay: M.stagger ? M.stagger(0.04) : 0 });
      r();
    }, ms));
  }

  /* ───────── Command palette ───────── */
  let cmd = null, cmdItems = [];
  function command(items) { cmdItems = items; }
  function openCommand() {
    if (!cmdItems.length || (cmd && 'open' in cmd.dataset)) return;
    closeMenu(true);
    if (!cmd) {
      cmd = document.body.appendChild(mk('div', 'cmd', `
        <div class="cmd-search"><i class="ri-search-line"></i><input type="text" placeholder="Type a command or search" aria-label="Command"><span class="kbd">esc</span></div>
        <div class="cmd-list" role="listbox"></div>
        <div class="cmd-foot"><span><span class="kbd">↑</span><span class="kbd">↓</span> move</span><span><span class="kbd">↵</span> run</span></div>`));
      $('input', cmd).addEventListener('input', renderCommand);
      cmd.addEventListener('click', e => { const it = e.target.closest('.menu-item'); if (it) runCommand(+it.dataset.i); });
    }
    const scrim = mk('div', 'scrim'); scrim.style.zIndex = 84; cmd.before(scrim); cmd._scrim = scrim;
    scrim.addEventListener('click', closeCommand);
    cmd.dataset.open = ''; $('input', cmd).value = ''; renderCommand();
    anim(scrim, { opacity: [0, 1] }, { duration: MOTION.base });
    anim(cmd, { opacity: [0, 1], scale: [0.97, 1], y: [-10, 0] }, { duration: MOTION.base, ease: EASE });
    $('input', cmd).focus();
  }
  function renderCommand() {
    const q = $('input', cmd).value.trim().toLowerCase(), list = $('.cmd-list', cmd);
    list.innerHTML = '';
    let group = null, n = 0;
    cmdItems.forEach((it, i) => {
      if (q && !(`${it.label} ${it.group || ''}`).toLowerCase().includes(q)) return;
      if (it.group && it.group !== group) { group = it.group; list.append(mk('div', 'menu-label', it.group)); }
      const b = mk('button', 'menu-item'); b.type = 'button'; b.dataset.i = i;
      if (it.icon) b.append(mk('i', it.icon));
      b.append(mk('span', '', it.label));
      if (it.kbd) b.append(mk('span', 'kbd', it.kbd));
      if (!n++) b.dataset.active = '';
      list.append(b);
    });
    if (!n) list.append(mk('div', 'cmd-empty', 'Nothing matches that.'));
  }
  function runCommand(i) { const it = cmdItems[i]; closeCommand(); if (it && it.run) setTimeout(it.run, MOTION.fast * 1000); }
  function closeCommand() {
    if (!cmd || !('open' in cmd.dataset)) return;
    const scrim = cmd._scrim;
    anim(scrim, { opacity: 0 }, { duration: MOTION.fast });
    done(anim(cmd, { opacity: 0, scale: 0.98 }, { duration: MOTION.fast, ease: EASE_IN })).then(() => { delete cmd.dataset.open; scrim.remove(); cmd.style.opacity = ''; cmd.style.transform = ''; });
  }

  /* ───────── Calendar ─────────
     V.calendar(el, { range: true, start, end, min, today, onChange({ start, end }) }) -> { value, set(start, end), show(date) } */
  function calendar(el, o = {}) {
    const day = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const today = day(o.today ? new Date(o.today) : new Date());
    const min = o.min ? day(new Date(o.min)) : null;
    let a = o.start ? day(new Date(o.start)) : null, b = o.end ? day(new Date(o.end)) : null;
    let view = new Date((a || today).getFullYear(), (a || today).getMonth(), 1);
    el.classList.add('cal');
    el.innerHTML = `<div class="cal-head"><button class="icon-btn sm" type="button" data-nav="-1" aria-label="Previous month"><i class="ri-arrow-left-s-line"></i></button><span class="cal-title"></span><button class="icon-btn sm" type="button" data-nav="1" aria-label="Next month"><i class="ri-arrow-right-s-line"></i></button></div><div class="cal-grid"></div>`;
    const grid = $('.cal-grid', el), title = $('.cal-title', el);
    const same = (x, y) => x && y && +x === +y;
    function paint(hover) {
      const end = b || (o.range && a && hover && hover > a ? hover : null);
      $$('.cal-day', grid).forEach(c => {
        const d = c._d;
        ['start', 'end', 'inRange', 'ranged'].forEach(k => delete c.dataset[k]);
        if (same(d, a)) c.dataset.start = '';
        if (same(d, end)) c.dataset.end = '';
        if (a && end && d > a && d < end) c.dataset.inRange = '';
        if (a && end && !same(a, end) && (same(d, a) || same(d, end))) c.dataset.ranged = '';
        if (!o.range && same(d, a)) c.dataset.end = '';
      });
    }
    function render(dir = 0) {
      title.textContent = view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      grid.innerHTML = '';
      ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach(x => grid.append(mk('span', 'cal-dow', x)));
      const first = new Date(view.getFullYear(), view.getMonth(), 1 - view.getDay());
      for (let i = 0; i < 42; i++) {
        const d = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i);
        const c = mk('button', 'cal-day', d.getDate()); c.type = 'button'; c._d = d;
        if (d.getMonth() !== view.getMonth()) c.dataset.out = '';
        if (same(d, today)) c.dataset.today = '';
        if (min && d < min) c.disabled = true;
        c.setAttribute('aria-label', d.toDateString());
        grid.append(c);
      }
      paint();
      if (dir) anim(grid, { opacity: [0, 1], x: [dir * 14, 0] }, { duration: MOTION.slow, ease: EASE });
    }
    el.addEventListener('click', e => {
      const nav = e.target.closest('[data-nav]');
      if (nav) { view = new Date(view.getFullYear(), view.getMonth() + +nav.dataset.nav, 1); return render(+nav.dataset.nav); }
      const c = e.target.closest('.cal-day'); if (!c) return;
      const d = c._d;
      if (!o.range) { a = d; b = null; }
      else if (!a || b || d < a) { a = d; b = null; }
      else if (same(d, a)) return;
      else b = d;
      paint();
      if (o.onChange) o.onChange({ start: a, end: b });
      emit(el, 'change', { start: a, end: b });
    });
    grid.addEventListener('mouseover', e => { const c = e.target.closest('.cal-day'); if (c && o.range && a && !b) paint(c._d); });
    grid.addEventListener('mouseleave', () => paint());
    render();
    return {
      get value() { return { start: a, end: b }; },
      set(s, e) { a = s ? day(new Date(s)) : null; b = e ? day(new Date(e)) : null; if (a) view = new Date(a.getFullYear(), a.getMonth(), 1); render(); },
      show(d) { d = new Date(d); view = new Date(d.getFullYear(), d.getMonth(), 1); render(); }
    };
  }

  /* ───────── Phone ─────────
     Screens stack like a native app. Push and pop run on SPRING.nav; a navigation asked for mid-animation finishes the
     running one at once and goes ahead (nothing is ignored). Tabs cross-fade with no movement. A drag from the left
     24px of a pushed screen drives the pop. V.phone restructures round 3 markup at init:
       .navbar.large   -> a 44px .navbar-compact above the body (trailing actions moved into it), the large title moves
                          into the top of .screen-body and scrolls away; the compact title fades in over 48px of scroll
       .navbar with h2 -> .navbar-compact grid: .navbar-lead (back), centred h2, .navbar-actions
       .navbar [data-back] -> .back: chevron + the previous screen's title (12 characters at most) or "Back" */
  const titleOf = s => { const h = s && $('.navbar h2, .hero-title', s); return h ? h.textContent.trim() : ''; };
  function prepScreen(s) {
    const body = $(':scope > .screen-body', s);
    const large = $(':scope > .navbar.large', s);
    /* A root screen whose body starts with a .hero-head: the large title goes into the hero (after .hero-top) as
       .hero-title, and the compact bar fades in over the hero once the hero's bottom passes under it. */
    const heroHead = body && body.firstElementChild && body.firstElementChild.matches('.hero-head') ? body.firstElementChild : null;
    if (heroHead) { heroHead.classList.add('feature'); if (!s.dataset.statusbar) s.dataset.statusbar = 'light'; }
    if (large && body) {
      const h = $('h1, h2', large), bar = mk('div', 'navbar-compact');
      const lead = mk('div', 'navbar-lead'), title = mk('div', 'navbar-compact-title'), acts = mk('div', 'navbar-actions');
      title.setAttribute('aria-hidden', 'true');
      [...large.children].filter(c => !(h && (c === h || c.contains(h)))).forEach(c => acts.append(c));
      bar.append(lead, title, acts);
      large.before(bar);
      if (heroHead && h) {
        h.classList.add('hero-title');
        const top = $(':scope > .hero-top', heroHead);
        if (top) top.after(h); else heroHead.prepend(h);
        large.remove();
      } else body.prepend(large);
      const sync = () => { title.textContent = h ? h.textContent.trim() : ''; };
      sync(); if (h) new MutationObserver(sync).observe(h, { childList: true, characterData: true, subtree: true });
    }
    $$(':scope > .navbar:not(.large):not(.navbar-compact)', s).forEach(nb => {
      const h = $(':scope > h2', nb); if (!h) return;
      const kids = [...nb.children], i = kids.indexOf(h), lead = mk('div', 'navbar-lead'), acts = mk('div', 'navbar-actions');
      kids.slice(0, i).forEach(c => lead.append(c)); kids.slice(i + 1).forEach(c => acts.append(c));
      nb.prepend(lead); nb.append(acts); nb.classList.add('navbar-compact');
    });
    $$('.navbar [data-back]:not(.back), .navbar-compact [data-back]:not(.back)', s).forEach(b => {
      b.classList.add('back');
      if (!$('i', b)) { const i = mk('i', 'ri-arrow-left-s-line'); b.prepend(i); }
      $('i', b).setAttribute('aria-hidden', 'true');
      if (!$('.back-label', b)) b.append(mk('span', 'back-label', 'Back'));
    });
    $$('.chips:not([data-hscroll])', s).forEach(c => c.setAttribute('data-hscroll', ''));
    if (body && body.matches('[data-refresh]')) markTop(body);
    armHero(s, !!heroHead);
  }
  /* Hero and status bar tracking. The hero is looked up afresh on every pass (a .hero-head first in the body, or a
     .media-hero under a screen with data-statusbar), so a body an app fills with innerHTML after init is followed, and
     the state is computed from the current geometry each time, never latched. A screen with no layout (hidden, or
     covered) is reset to its top-of-scroll state when it is armed, and is measured again the moment it is shown
     (syncTabs, on every tab switch, push and pop, before the status bar is set). V.init(scope) re-arms every prepared
     phone screen in or around the scope. The scroll listener is added once per body, only on a screen with a hero, a
     media hero or a compact bar, and reads layout at most once per animation frame. */
  const heroParts = s => {
    const body = $(':scope > .screen-body', s), bar = $(':scope > .navbar-compact', s);
    const first = body && body.firstElementChild, head = first && first.matches('.hero-head') && first.firstElementChild ? first : null;
    const media = body && !head && s.dataset.statusbar ? $('.media-hero', body) : null;
    return { body, bar, head, media };
  };
  function armHero(s, fresh) {
    const body = $(':scope > .screen-body', s); if (!body) return;
    const first = body.firstElementChild, head = first && first.matches('.hero-head') ? first : null;
    if (head) {
      head.classList.add('feature');
      if (!s.dataset.statusbar) s.dataset.statusbar = 'light';
      /* No large navbar: a title-less compact bar still takes over (and takes the status bar back) once the hero has
         scrolled under it. */
      if (!$(':scope > .navbar, :scope > .navbar-compact', s)) {
        const bar = mk('div', 'navbar-compact');
        bar.append(mk('div', 'navbar-lead'), mk('div', 'navbar-compact-title'), mk('div', 'navbar-actions'));
        bar.lastChild.previousSibling.setAttribute('aria-hidden', 'true');
        s.insertBefore(bar, body);
      }
      /* A hero screen starts at the top: the bar is hidden and inert until the hero has scrolled under it. */
      const bar = $(':scope > .navbar-compact', s);
      if (fresh && bar) { bar.inert = true; bar.removeAttribute('data-shown'); }
    }
    const p = heroParts(s);
    if (!body._heroTrack && (p.head || p.media || p.bar)) {
      body._heroTrack = true;
      let last = -1, queued = false;
      const run = () => { last = performance.now(); trackHero(s); };
      body.addEventListener('scroll', () => {
        /* Leading edge now (if a frame's time has passed), trailing edge on the next frame. The trailing pass also has a
           timer fallback (whichever comes first), so the final position is measured even when frames are held back
           (a background tab, a busy main thread). */
        if (performance.now() - last >= 16) run();
        if (!queued) {
          queued = true;
          const trail = () => { if (!queued) return; queued = false; run(); };
          requestAnimationFrame(trail); setTimeout(trail, 50);
        }
      }, { passive: true });
    }
    trackHero(s, true);
  }
  /* Measures the hero and sets _heroGone and the compact bar. With no layout: reset (a forced arm, or a screen being
     shown) puts the screen in its top-of-scroll state; otherwise the state is left for the next measure. */
  function measureHero(s, reset) {
    const { body, bar, head, media } = heroParts(s), view = s.closest('.phone-screen');
    if (!body || !view) return false;
    if (!head && bar) {
      bar.style.setProperty('--collapse', clamp01(body.scrollTop / 48).toFixed(3));
      if (bar._heroBar) { bar._heroBar = false; bar.inert = false; bar.removeAttribute('data-shown'); }
    }
    const was = !!s._heroGone;
    let gone = false;
    if ((head || media) && !s.getClientRects().length) {
      if (!reset) return false;
      if (head && bar) { bar._heroBar = true; bar.style.setProperty('--collapse', '0'); bar.removeAttribute('data-shown'); bar.inert = true; }
    } else if (head || media) {
      const z = zoomOf(view), safe = parseFloat(getComputedStyle(view).getPropertyValue('--safe-top')) || 59;
      const top = view.getBoundingClientRect().top;
      if (head) {
        /* The bar fades in over the 48px before the hero's visible bottom (above the overlap's 24px) reaches it, and
           takes the status bar back to the default tone from halfway. */
        const vis = (head.getBoundingClientRect().bottom - top) / z - 24;
        const c = clamp01((safe + 44 + 48 - vis) / 48);
        gone = c > 0.5;
        if (bar) { bar._heroBar = true; bar.style.setProperty('--collapse', c.toFixed(3)); bar.toggleAttribute('data-shown', gone); bar.inert = !gone; }
      } else {
        /* A light status bar over a media hero returns to the default tone once the hero has scrolled out from under it:
           from under the status bar, or from under the floating bar (4px below its 40px buttons) when there is one. */
        const reach = $(':scope > .float-bar', s) ? safe + 48 : safe;
        gone = (media.getBoundingClientRect().bottom - top) / z <= reach;
      }
    }
    s._heroGone = gone;
    /* [data-hero-gone] on a media-hero screen shows the floating bar's veil (kit.css, M7), in step with the status bar. */
    s.toggleAttribute('data-hero-gone', !!media && gone);
    return gone !== was;
  }
  function trackHero(s, force) {
    const changed = measureHero(s, force);
    if (!changed && !force) return;
    const view = s.closest('.phone-screen'), api = view && view.closest('.phone') && view.closest('.phone')._phone;
    if (api && api.current === s.dataset.screen) statusOf(view, s);
  }
  function statusOf(view, s) { if (s && s.dataset.statusbar && !s._heroGone) view.dataset.statusbar = s.dataset.statusbar; else delete view.dataset.statusbar; }
  function phone(el) {
    if (el._phone) return el._phone;
    const view = $('.phone-screen', el), screens = $$(':scope > .screen', view), tabbar = $(':scope > .tabbar', view);
    el.addEventListener('touchmove', edgeMove, { passive: false });
    const byName = n => screens.find(s => s.dataset.screen === n);
    let current = screens.find(s => 'active' in s.dataset) || screens[0], stack = [], pill, nav = null, gen = 0;
    screens.forEach(s => { if (s !== current) delete s.dataset.active; prepScreen(s); }); current.dataset.active = '';
    const clock = $('.statusbar span', view);
    if (clock && !clock.textContent.trim()) clock.textContent = '9:41';
    if (tabbar) {
      const btns = $$(':scope > button', tabbar);
      tabbar.style.setProperty('--n', btns.length);
      pill = mk('span', 'tab-pill'); tabbar.prepend(pill);
      const scrim = mk('div', 'tabbar-scrim'); scrim.setAttribute('aria-hidden', 'true'); tabbar.before(scrim);
      btns.forEach(b => {
        b.type = 'button';
        const i = $('i', b), c = i && [...i.classList].find(x => /^ri-.+-line$/.test(x));
        if (c) i.dataset.icon = c;
      });
    }
    /* The selected tab's -line icon swaps to its -fill twin with a small pop. */
    function syncTabs(name, instant) {
      const s = byName(name), isRoot = s && 'tab' in s.dataset;
      view.dataset.depth = isRoot ? 0 : 1;
      if (s) measureHero(s, true);
      statusOf(view, s);
      if (!tabbar) return;
      const btns = $$(':scope > button', tabbar), b = btns.find(x => x.dataset.tabGo === name);
      if (!b) return;
      btns.forEach(x => {
        const on = x === b, was = x.getAttribute('aria-selected') === 'true', i = $('i', x);
        x.setAttribute('aria-selected', String(on));
        if (i && i.dataset.icon) { i.classList.remove(i.dataset.icon, i.dataset.icon.replace(/-line$/, '-fill')); i.classList.add(on ? i.dataset.icon.replace(/-line$/, '-fill') : i.dataset.icon); }
        if (on && !was && !instant && i) anim(i, { scale: [0.86, 1] }, SPRING.snappy);
      });
      if (instant) snapTo(pill, { x: `${btns.indexOf(b) * 100}%` }, `translateX(${btns.indexOf(b) * 100}%)`);
      else anim(pill, { x: `${btns.indexOf(b) * 100}%` }, SPRING.snappy);
    }
    const clear = s => { s.style.transform = ''; s.style.opacity = ''; s.style.zIndex = ''; };
    /* Every running screen animation is tracked so it can be stopped before it commits a stale transform. */
    const track = (s, a) => { if (a) (s._anims = s._anims || []).push(a); return a; };
    const halt = s => { (s._anims || []).forEach(stop); s._anims = []; if (s.getAnimations) s.getAnimations().forEach(a => a.cancel()); };
    /* Finish the running navigation now: its end state applies at once. */
    function settle() { if (nav) { const n = nav; nav = null; n.end(); sweep(); } }
    /* After a navigation ends, no screen keeps an inline transform or opacity. The fallback timer can end a navigation
       before the animation library commits its last frame, and that commit can land at any later frame; so the end
       sweeps every screen, and an observer clears any inline transform or opacity written to a screen while no
       navigation or drag is running. */
    const sweep = () => screens.forEach(s => { if (s.style.transform || s.style.opacity || s.style.zIndex) { halt(s); clear(s); } });
    const idle = () => !nav && !view.classList.contains('is-dragging');
    const guard = new MutationObserver(() => { if (idle()) sweep(); });
    screens.forEach(s => guard.observe(s, { attributes: true, attributeFilter: ['style'] }));
    function run(end, anims, ms) {
      const my = ++gen; nav = { end, my };
      settled(anims, ms).then(() => { if (nav && nav.my === my) { nav = null; end(); sweep(); } });
    }
    function setBack(next, prev) {
      const t = titleOf(prev), lab = !t ? 'Back' : t.length > 12 ? `${t.slice(0, 11).trimEnd()}…` : t;
      $$('.back', next).forEach(b => { const l = $('.back-label', b); if (l) l.textContent = lab; b.setAttribute('aria-label', t ? `Back to ${t}` : 'Back'); });
    }
    function push(name) {
      settle();
      const next = byName(name); if (!next || next === current) return;
      const prev = current; stack.push(prev.dataset.screen); current = next;
      prepScreen(next); setBack(next, prev);
      halt(prev); halt(next); clear(prev); clear(next);
      /* The pushed screen starts at the top. Its scroll is reset before syncTabs measures the hero: a scroll event only
         arrives on the next frame, so the status bar would otherwise be set from the old scroll position. */
      const body = $(':scope > .screen-body', next);
      next.dataset.active = ''; next.style.zIndex = 3; if (body) body.scrollTop = 0; syncTabs(name);
      emit(el, 'v:screen', { screen: name, from: prev.dataset.screen, kind: 'push' });
      const a = track(prev, anim(prev, { x: ['0%', '-22%'], opacity: [1, 0.4] }, SPRING.nav));
      const b = track(next, anim(next, { x: ['100%', '0%'] }, SPRING.nav));
      run(() => { halt(prev); halt(next); if (prev !== current) delete prev.dataset.active; clear(prev); clear(next); }, [a, b], 1200);
    }
    /* from: { p } when an edge drag hands over at progress p. root: pop the whole stack. */
    function pop({ p = 0, root = false } = {}) {
      settle();
      if (!stack.length) return;
      const prev = current, name = root ? stack[0] : stack.at(-1);
      stack = root ? [] : stack.slice(0, -1);
      const next = byName(name); current = next;
      if (!p) { halt(prev); halt(next); clear(prev); clear(next); }
      next.dataset.active = ''; prev.style.zIndex = 3; syncTabs(name);
      emit(el, 'v:screen', { screen: name, from: prev.dataset.screen, kind: 'pop' });
      const a = track(next, anim(next, { x: [`${-22 * (1 - p)}%`, '0%'], opacity: [0.4 + 0.6 * p, 1] }, SPRING.nav));
      const b = track(prev, anim(prev, { x: [`${p * 100}%`, '100%'] }, SPRING.nav));
      run(() => { halt(prev); halt(next); if (prev !== current) delete prev.dataset.active; clear(prev); clear(next); }, [a, b], 1200);
    }
    function tab(name) {
      const next = byName(name); if (!next || next === current) return;
      settle();
      const prev = current; stack = []; current = next;
      /* Stop anything still moving and clear every screen, so no screen is left part-way through a push. */
      screens.forEach(s => { halt(s); clear(s); delete s.dataset.leaving; if (s !== next) delete s.dataset.active; });
      prepScreen(next);
      next.dataset.active = ''; syncTabs(name);
      /* The outgoing screen fades out over MOTION.fast while the incoming one fades in. No movement. */
      let a = null;
      if (!reduce) { prev.dataset.leaving = ''; a = track(prev, anim(prev, { opacity: [1, 0] }, { duration: MOTION.fast, ease: EASE_IN })); }
      const b = track(next, anim(next, { opacity: [0, 1] }, { duration: MOTION.base, ease: EASE }));
      run(() => { halt(prev); halt(next); delete prev.dataset.leaving; clear(prev); clear(next); }, [a, b], 800);
      haptic('selection');
      emit(el, 'v:screen', { screen: name, from: prev.dataset.screen, kind: 'tab' });
    }
    /* Tapping the active tab pops its stack to the root, or scrolls the root to the top. */
    function tapTab(name) {
      const root = stack.length ? stack[0] : current.dataset.screen;
      if (root !== name) return tab(name);
      if (stack.length) return pop({ root: true });
      const body = $(':scope > .screen-body', current);
      if (body) body.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    }
    el.addEventListener('click', e => {
      const g = e.target.closest('[data-go]'); if (g) return push(g.dataset.go);
      const bk = e.target.closest('[data-back]'); if (bk) return pop({ root: bk.dataset.back === 'root' });
      const t = e.target.closest('[data-tab-go]');
      if (t) { if (tabbar && tabbar.contains(t)) tapTab(t.dataset.tabGo); else tab(t.dataset.tabGo); }
    });

    /* Edge swipe back: release past 40% of the width, or faster than 500px/s, commits; otherwise it springs back. */
    view.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !stack.length || !e.isPrimary) return;
      if (e.target.closest('.sheet, .dialog, .menu, .popover, .toasts') || overlays.some(o => view.contains(o))) return;
      const r = view.getBoundingClientRect(), z = zoomOf(view);
      if ((e.clientX - r.left) / z > 24) return;
      const x0 = e.clientX, y0 = e.clientY, samples = [];
      let on = false, dx = 0, top, under, W;
      const back = () => {
        const p = clamp01(dx / W);
        const a = track(top, anim(top, { x: [`${p * 100}%`, '0%'] }, SPRING.nav));
        const b = track(under, anim(under, { x: [`${-22 * (1 - p)}%`, '-22%'], opacity: [0.4 + 0.6 * p, 0.4] }, SPRING.nav));
        run(() => { halt(top); halt(under); if (under !== current) delete under.dataset.active; clear(top); clear(under); }, [a, b], 1200);
      };
      const off = follow(e, {
        move(ev) {
          const mx = (ev.clientX - x0) / z, my = (ev.clientY - y0) / z;
          if (!on) {
            if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
            if (mx <= 0 || Math.abs(my) > Math.abs(mx)) return off();
            settle();
            top = current; under = byName(stack.at(-1)); W = view.clientWidth;
            if (!under || !stack.length) return off();
            on = true; view.classList.add('is-dragging');
            halt(top); halt(under); under.dataset.active = ''; top.style.zIndex = 3;
          }
          ev.preventDefault();
          dx = Math.max(0, mx); sample(samples, ev.timeStamp, dx);
          const p = clamp01(dx / W);
          top.style.transform = `translateX(${dx}px)`;
          under.style.transform = `translateX(${-22 * (1 - p)}%)`; under.style.opacity = String(0.4 + 0.6 * p);
        },
        up() {
          view.classList.remove('is-dragging'); if (!on) return;
          swallowClick();
          const p = clamp01(dx / W);
          if (p > 0.4 || velocity(samples) > 500) return pop({ p });
          back();
        },
        /* Cancelled: spring back to the pushed screen, never pop. */
        cancel() { view.classList.remove('is-dragging'); if (on) back(); }
      });
    });

    /* Cards that open something scale to .97 while pressed and spring back on release. */
    view.addEventListener('pointerdown', e => {
      const c = e.button === 0 && e.target.closest('button.card, a.card, .card[data-go], [data-press="scale"], :is(button, a).rail-card, :is(button, a).tile');
      if (!c || !view.contains(c)) return;
      anim(c, { scale: 0.97 }, { duration: MOTION.fast, ease: EASE });
      const up = () => { window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); anim(c, { scale: 1 }, SPRING.snappy); };
      window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });

    syncTabs(current.dataset.screen, true);
    /* Scale the phone to fit the window: by height, and never wider than the window. */
    const fit = () => {
      const cs = getComputedStyle(el), w = parseFloat(cs.width) || 410, h = parseFloat(cs.height) || 864;
      const byH = Math.max(0.6, (innerHeight - 124) / h), byW = (document.documentElement.clientWidth - 16) / w;
      el.style.setProperty('--phone-scale', Math.max(0.3, Math.min(1, byH, byW)).toFixed(3));
    };
    fit(); addEventListener('resize', fit);
    return (el._phone = { push, pop: o => pop(o), popToRoot: () => pop({ root: true }), tab, get current() { return current.dataset.screen; }, get depth() { return stack.length; }, view });
  }

  /* ───────── Phone gestures: swipe actions, long press, pull to refresh ─────────
     A row with data-swipe="<action>" (+ -label, -icon, -tone) and/or data-swipe-start (+ the same) can be dragged
     sideways to reveal an action pad. Past 50% of the width the action arms; released armed, the row slides out, the list
     closes the gap with V.flip and the row emits a cancelable, bubbling v:swipe { action, row, side } (preventDefault
     keeps the row). Released before that, past 72px it rests open at 88px with a tappable action; otherwise it springs
     back. A 500ms long press opens V.actions with the same actions. */
  const SWIPE = '[data-swipe], [data-swipe-start]';
  let openRow = null;
  function swipeDefs(row) {
    const d = row.dataset, def = (a, l, i, t) => (a ? { action: a, label: l || a, icon: i || '', tone: t || 'neutral' } : null);
    return { end: def(d.swipe, d.swipeLabel, d.swipeIcon, d.swipeTone), start: def(d.swipeStart, d.swipeStartLabel, d.swipeStartIcon, d.swipeStartTone) };
  }
  const backdropOf = el => { for (let n = el.parentElement; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c)) return c; } return ''; };
  function swipeSetup(row) {
    const parent = row.parentNode;
    /* The pads are placed against the list; a static list is made relative for the swipe and put back after. */
    if (getComputedStyle(parent).position === 'static') { parent.style.position = 'relative'; parent._swipePos = true; }
    const pos = parent;
    row.classList.add('swipe-row-moving'); row.style.background = backdropOf(row);
    const defs = swipeDefs(row), pads = {};
    ['end', 'start'].forEach(side => {
      const d = defs[side]; if (!d) return;
      const pad = mk('div', `swipe-pad ${side}`); pad.dataset.tone = d.tone;
      Object.assign(pad.style, { top: `${row.offsetTop}px`, left: `${row.offsetLeft}px`, width: `${row.offsetWidth}px`, height: `${row.offsetHeight}px`, visibility: 'hidden' });
      const b = mk('button', 'swipe-act'); b.type = 'button'; b.tabIndex = -1;
      if (d.icon) { const i = mk('i', d.icon); i.setAttribute('aria-hidden', 'true'); b.append(i); }
      b.append(mk('span', '', '')); b.lastChild.textContent = d.label;
      b.addEventListener('click', e => { e.stopPropagation(); swipeCommit(row, side); });
      pad.append(b); row.before(pad); pads[side] = pad;
    });
    return (row._swipe = { defs, pads, x: 0, pos });
  }
  function swipeTeardown(row) {
    const s = row._swipe; if (!s) return;
    Object.values(s.pads).forEach(p => p.remove());
    row.classList.remove('swipe-row-moving'); row.style.background = ''; row.style.transform = '';
    row._swipe = null; if (openRow && openRow === row) openRow = null;
    unPos(s);
  }
  const unPos = s => { const p = s && s.pos; if (p && p._swipePos && ![...p.children].some(c => c._swipe)) { p.style.position = ''; p._swipePos = false; } };
  function swipeShow(row, x) {
    const s = row._swipe, W = row.offsetWidth, rev = Math.abs(x), side = x < 0 ? 'end' : 'start';
    s.x = x; row.style.transform = `translateX(${x}px)`;
    Object.entries(s.pads).forEach(([k, p]) => { p.style.visibility = k === side && rev > 0 ? 'visible' : 'hidden'; });
    const pad = s.pads[side]; if (!pad) return false;
    const armed = rev > W * 0.5, b = pad.firstChild, sign = side === 'end' ? -1 : 1;
    const shift = rev <= 88 ? 0 : armed ? rev - 88 : (rev - 88) / 2;
    b.style.transform = `translateX(${sign * shift}px)`;
    if (armed && !('armed' in pad.dataset)) { pad.dataset.armed = ''; haptic('medium'); }
    if (!armed) delete pad.dataset.armed;
    return armed;
  }
  function swipeClose(row) {
    const s = row._swipe; if (!s) return;
    if (openRow === row) openRow = null;
    const a = anim(row, { x: [s.x, 0] }, SPRING.snappy);
    settled([a], 700).then(() => { if (row._swipe === s && openRow !== row) swipeTeardown(row); });
  }
  async function swipeCommit(row, side) {
    const s = row._swipe || swipeSetup(row), d = s.defs[side]; if (!d) return;
    if (openRow === row) openRow = null;
    const W = row.offsetWidth, to = side === 'end' ? -W : W;
    swipeShow(row, s.x || (side === 'end' ? -1 : 1));
    await settled([anim(row, { x: [s.x, to] }, { duration: MOTION.base, ease: EASE_IN })], MOTION.base * 1000 + 300);
    row.style.transform = `translateX(${to}px)`;
    const parent = row.parentNode;
    const ev = new CustomEvent('v:swipe', { bubbles: true, cancelable: true, detail: { action: d.action, row, side } });
    flip(parent, () => {
      Object.values(s.pads).forEach(p => p.remove());
      const keep = !row.dispatchEvent(ev);
      if (!keep && row.isConnected) row.remove();
    }, { selector: row.dataset.id != null ? '[data-id]' : ':scope > *' });
    if (ev.defaultPrevented && row.isConnected) { s.pads = {}; s.x = to; swipeClose(row); }
    else { row._swipe = null; row.classList.remove('swipe-row-moving'); row.style.background = ''; row.style.transform = ''; unPos(s); }
  }
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest) return;
    /* Touching anywhere else closes an open row; touching the open row itself closes it without activating it. */
    if (openRow && !(openRow._swipe && Object.values(openRow._swipe.pads).some(p => p.contains(e.target)))) {
      const r = openRow, onRow = r.contains(e.target);
      swipeClose(r);
      if (onRow) {
        const k = ev => { window.removeEventListener('click', k, true); if (r.contains(ev.target)) { ev.stopPropagation(); ev.preventDefault(); } };
        window.addEventListener('click', k, true); setTimeout(() => window.removeEventListener('click', k, true), 1500);
        return;
      }
    }
    const row = e.button === 0 && e.isPrimary && !e.target.closest('.rail, .day-strip') && e.target.closest(SWIPE);
    if (!row || !row.closest('.phone-screen') || row._swipe) return;
    const z = zoomOf(row.closest('.phone-screen')), x0 = e.clientX, y0 = e.clientY, samples = [];
    /* The left 24px of a pushed screen belongs to the edge swipe back. */
    const vr = row.closest('.phone-screen').getBoundingClientRect();
    if ((x0 - vr.left) / z <= 24 && row.closest('.phone-screen').dataset.depth === '1') return;
    let on = false, x = 0, armed = false, pressed = false, off;
    const lp = setTimeout(() => {
      /* Moves stop counting; the release is still followed, so the click that follows the long press is swallowed. */
      pressed = true;
      const defs = swipeDefs(row), items = ['start', 'end'].filter(k => defs[k]).map(k => ({ label: defs[k].label, icon: defs[k].icon, tone: defs[k].tone === 'neutral' ? '' : defs[k].tone, value: k }));
      haptic('medium');
      actions(row, { items }).then(side => { if (side) swipeCommit(row, side); });
    }, 500);
    const unDrag = () => { clearTimeout(lp); const v = row.closest('.phone-screen'); if (v) v.classList.remove('is-dragging'); };
    off = follow(e, {
      move(ev) {
        if (pressed) return;
        const dx = (ev.clientX - x0) / z, dy = (ev.clientY - y0) / z;
        if (!on) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
          clearTimeout(lp);
          if (Math.abs(dy) >= Math.abs(dx)) { unDrag(); return off(); }
          on = true; swipeSetup(row); row.closest('.phone-screen').classList.add('is-dragging');
        }
        ev.preventDefault();
        const s = row._swipe;
        x = dx; if ((x < 0 && !s.pads.end) || (x > 0 && !s.pads.start)) x *= 0.15;
        sample(samples, ev.timeStamp, x);
        armed = swipeShow(row, x);
      },
      up() {
        unDrag();
        if (pressed) { swallowClick(); return; }
        if (!on) return;
        swallowClick();
        const side = x < 0 ? 'end' : 'start', s = row._swipe;
        if (armed && s.pads[side]) return swipeCommit(row, side);
        if (Math.abs(x) > 72 && s.pads[side]) {
          const to = side === 'end' ? -88 : 88;
          swipeShow(row, to); anim(row, { x: [x, to] }, SPRING.snappy);
          openRow = row; s.pads[side].firstChild.tabIndex = 0;
          return;
        }
        swipeClose(row);
      },
      /* Cancelled: the row springs back closed, armed or not; no v:swipe. */
      cancel() { unDrag(); if (on && row._swipe) swipeClose(row); }
    });
  });
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest(SWIPE) && inPhone(e.target)) e.preventDefault(); });

  /* Pull to refresh on .screen-body[data-refresh]: pulling down at the top moves the content with resistance .5 and
     drives the sun loader's arc over 0 to 72px. Released past 72px it holds at 56px and emits v:refresh with
     detail.done(); done() springs it back. */
  function refreshInd(body) {
    if (body._ind && body._ind.isConnected) return body._ind;
    const ind = mk('div', 'refresh-ind', '<div class="sun-loader" role="status" aria-label="Refreshing"><i></i></div>');
    body.before(ind); return (body._ind = ind);
  }
  document.addEventListener('pointerdown', e => {
    const body = e.button === 0 && e.isPrimary && e.target.closest && e.target.closest('.screen-body[data-refresh]');
    if (!body || !inPhone(body) || body._refreshing || body.scrollTop > 0) return;
    if (e.target.closest('input, textarea, select, .slider, [data-hscroll], .chips, .rail, .day-strip')) return;
    const z = zoomOf(body.closest('.phone-screen')), x0 = e.clientX, y0 = e.clientY;
    let on = false, d = 0, ind, sun;
    const back = from => {
      const a = body._tw = tween(from, 0, SPRING.snappy, v => { body.style.transform = v ? `translateY(${v}px)` : ''; if (ind) ind.style.opacity = String(clamp01(v / 40)); });
      settled([a], 900).then(() => { if (body._tw === a || !a) { body.style.transform = ''; if (ind) { ind.style.opacity = '0'; sun.style.animation = 'none'; } } });
    };
    const off = follow(e, {
      move(ev) {
        const dx = (ev.clientX - x0) / z, dy = (ev.clientY - y0) / z;
        if (!on) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
          if (dy <= 0 || Math.abs(dx) > Math.abs(dy) || body.scrollTop > 0) return off();
          on = true; ind = refreshInd(body); sun = $('i', ind);
          ind.style.top = `${body.offsetTop}px`; stop(body._tw);
          sun.style.animation = 'none';
        }
        ev.preventDefault();
        d = Math.max(0, dy) * 0.5;
        body.style.transform = `translateY(${d}px)`;
        ind.style.opacity = String(clamp01(d / 40));
        sun.style.offsetDistance = `${clamp01(d / 72) * 100}%`;
      },
      up() {
        if (!on) return;
        swallowClick();
        if (d < 72) return back(d);
        body._refreshing = true; haptic('light');
        sun.style.animation = ''; sun.style.offsetDistance = '';
        body._tw = tween(d, 56, SPRING.snappy, v => { body.style.transform = `translateY(${v}px)`; });
        let finished = false;
        emit(body, 'v:refresh', { done: () => { if (finished) return; finished = true; body._refreshing = false; stop(body._tw); back(transY(body)); } });
      },
      /* Cancelled: springs back from wherever it is; v:refresh is not sent. */
      cancel() { if (on) back(d); }
    });
  });
  /* Touch: while a refreshable body is at the top it carries data-top, which kit.css maps to touch-action: pan-x
     pan-down, so the browser still scrolls the content on, but a downward pull from the top is the gesture's. */
  const markTop = b => { if (b.scrollTop <= 0) b.dataset.top = ''; else delete b.dataset.top; };
  document.addEventListener('scroll', e => { const t = e.target; if (t && t.matches && t.matches('.screen-body[data-refresh]')) markTop(t); }, true);

  /* ───────── Pager and payoff ───────── */
  /* V.pager(pagerEl, scroller): keeps the dots of an aria-hidden .pager on the scroller's current page. */
  function pager(dots, scroller) {
    const sync = () => { const i = Math.round(scroller.scrollLeft / (scroller.clientWidth || 1)); [...dots.children].forEach((d, k) => { if (k === i) d.dataset.current = ''; else delete d.dataset.current; }); };
    scroller.addEventListener('scroll', sync, { passive: true }); sync();
    return { sync };
  }
  /* V.payoff(screenEl): plays the completion sequence once. Art in (an empty .payoff-art gets a large earned V.tick),
     title rise, stats stagger with V.ticker on [data-count], then V.haptic('success'). */
  async function payoff(screen) {
    const my = screen._payoff = (screen._payoff || 0) + 1, live = () => screen._payoff === my;
    const art = $('.payoff-art', screen), title = $('.payoff-title', screen), sub = $('.payoff-sub', screen);
    const stats = $$('.payoff-stats > *', screen), bar = $(':scope > .actionbar', screen) || $('.actionbar', screen);
    const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
    /* Staggers are half of MOTION.fast; the counters run over MOTION.stage. */
    const STEP = MOTION.fast / 2;
    $$('.payoff-stats [data-count]', screen).forEach(n => { n._val = 0; n.textContent = fmt(n.dataset)(0); });
    const parts = [art, title, sub, ...stats, bar].filter(Boolean);
    if (!reduce && M.animate) parts.forEach(x => { x.style.opacity = '0'; });
    const show = (x, kf, o) => { if (!x) return null; const a = anim(x, kf, o); done(a).then(() => { x.style.opacity = ''; x.style.transform = ''; }); if (!a) x.style.opacity = ''; return a; };
    if (art) {
      if (art._autoTick) { art._autoTick.remove(); art._autoTick = null; }
      art.setAttribute('data-earned', '');
      /* A full-bleed art fades in place; a centred one also grows in. */
      const a = show(art, art.classList.contains('bleed') ? { opacity: [0, 1] } : { opacity: [0, 1], scale: [0.9, 1] }, { duration: MOTION.slow, ease: EASE });
      if (!art.children.length) { const before = art.lastChild; await settled([tick(art, { size: 96 })], MOTION.slow * 1000 + 600); art._autoTick = art.lastChild !== before ? art.lastChild : null; }
      else await settled([a], MOTION.slow * 1000 + 300);
    }
    if (!live()) return;
    show(title, { opacity: [0, 1], y: [12, 0] }, { duration: MOTION.slow, ease: EASE });
    show(sub, { opacity: [0, 1], y: [8, 0] }, { duration: MOTION.slow, ease: EASE, delay: STEP });
    await wait(MOTION.base * 1000);
    if (!live()) return;
    stats.forEach((s, i) => {
      show(s, { opacity: [0, 1], y: [8, 0] }, { duration: MOTION.base, ease: EASE, delay: i * STEP });
      const n = s.matches('[data-count]') ? s : $('[data-count]', s);
      if (n) setTimeout(() => { if (live()) ticker(n, +n.dataset.count, { ...n.dataset, duration: MOTION.stage }); }, reduce ? 0 : i * STEP * 1000);
    });
    await wait((stats.length * STEP + MOTION.base) * 1000);
    if (!live()) return;
    show(bar, { opacity: [0, 1] }, { duration: MOTION.base, ease: EASE });
    haptic('success');
  }

  /* ───────── Narrow desktop window: the side becomes a drawer ─────────
     Under 860px the .window-side slides over the main column. The kit adds one menu button to the main
     column's top bar. Escape, the scrim and choosing an item close it. Closed, the drawer is inert. */
  const NARROW = matchMedia('(max-width: 859.98px)');
  let drawerSeq = 0;
  function drawer(win) {
    if (win._drawer) return win._drawer;
    const side = $(':scope > .window-side', win), main = $(':scope > .window-main', win);
    if (!side || !main || win.classList.contains('no-side')) return null;
    if (!side.id) side.id = `v-drawer-${++drawerSeq}`;
    const btn = mk('button', 'icon-btn window-menu', '<i class="ri-menu-line" aria-hidden="true"></i>');
    btn.type = 'button'; btn.setAttribute('aria-label', 'Menu'); btn.setAttribute('aria-controls', side.id); btn.setAttribute('aria-expanded', 'false');
    const bar = $(':scope > .topbar', main);
    (bar || main).prepend(btn);
    const scrim = mk('div', 'window-scrim'); scrim.setAttribute('aria-hidden', 'true'); side.after(scrim);
    const isOpen = () => win.dataset.drawer === 'open';
    function set(open, { focus = true } = {}) {
      const was = isOpen();
      if (open) win.dataset.drawer = 'open'; else delete win.dataset.drawer;
      btn.setAttribute('aria-expanded', String(open));
      side.inert = NARROW.matches && !open;
      if (open && !was && focus) {
        const f = $$(FOCUSABLE, side).find(x => x.getClientRects().length);
        (f || side).focus({ preventScroll: true });
      }
      if (!open && was && focus && (side.contains(document.activeElement) || document.activeElement === document.body)) btn.focus({ preventScroll: true });
    }
    btn.addEventListener('click', () => set(!isOpen()));
    scrim.addEventListener('click', () => set(false));
    win.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen() && !menu && !overlays.length) { e.stopPropagation(); set(false); } });
    side.addEventListener('click', e => {
      if (!isOpen()) return;
      const t = e.target.closest('a[href], button, [role="button"], [role="option"]');
      if (!t || !side.contains(t) || t.matches('[data-menu], [aria-haspopup], [aria-expanded], [data-keep], .select-trigger')) return;
      set(false);
    });
    const sync = () => set(false, { focus: false });
    NARROW.addEventListener('change', sync); sync();
    return (win._drawer = { open: () => set(true), close: () => set(false), get isOpen() { return isOpen(); } });
  }

  /* ───────── Round 4 motion primitives ───────── */
  /* The one view-switch recipe: fade up 6px over MOTION.base. Inline styles are cleared when it ends. */
  function viewIn(el) {
    const a = anim(el, { opacity: [0, 1], y: [6, 0] }, { duration: MOTION.base, ease: EASE });
    el._viewIn = a;
    done(a).then(() => { if (el._viewIn === a) { el._viewIn = null; el.style.transform = ''; el.style.opacity = ''; } });
    return a;
  }

  /* One pill behind the current item of a list. It follows [aria-current], [aria-selected="true"] or .is-active. */
  const PILL_CURRENT = '[aria-current="page"], [aria-current="true"], [aria-selected="true"], .is-active';
  function navPill(list) {
    if (list._pill) return list._pill;
    const pill = mk('span', 'nav-pill'); pill.setAttribute('aria-hidden', 'true');
    if (getComputedStyle(list).position === 'static') list.style.position = 'relative';
    list.classList.add('has-nav-pill');
    let placed = false, last = null;
    function sync(instant) {
      if (!pill.isConnected || pill.parentNode !== list) list.prepend(pill);
      const item = $$(PILL_CURRENT, list).find(x => x !== pill && x.offsetParent !== null);
      if (!item || !item.offsetWidth) { pill.style.opacity = '0'; last = null; return; }
      /* offsetLeft/Top are relative to the list (it is positioned) and unaffected by the phone's zoom. */
      let x = 0, y = 0, n = item;
      while (n && n !== list) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      if (n !== list) { const r = item.getBoundingClientRect(), c = list.getBoundingClientRect(), z = zoomOf(list); x = (r.left - c.left) / z; y = (r.top - c.top) / z; }
      pill.style.width = `${item.offsetWidth}px`; pill.style.height = `${item.offsetHeight}px`;
      const radius = getComputedStyle(item).borderRadius; if (radius && radius !== '0px') pill.style.borderRadius = radius;
      pill.style.opacity = '';
      const same = last === item;
      last = item;
      if (!placed || instant || same || !M.animate) { snapTo(pill, { x, y }, `translateX(${x}px) translateY(${y}px)`); placed = true; return; }
      anim(pill, { x, y }, SPRING.snappy);
    }
    new MutationObserver(muts => { if (muts.some(m => m.target !== pill)) sync(); })
      .observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'aria-selected', 'class'] });
    new ResizeObserver(() => sync(true)).observe(list);
    sync(true);
    return (list._pill = { sync: () => sync() });
  }

  /* Draws a check inside target (a container; the kit always draws its own svg, sized by size):
     the circle scales .6 to 1 in 160ms, then the stroke draws over 240ms. Resolves when done. */
  function tick(target, { size = 20 } = {}) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', size); svg.setAttribute('height', size);
    svg.setAttribute('class', 'v-tick'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<circle cx="12" cy="12" r="11"/><path d="M7.2 12.4l3.2 3.2 6.4-6.8" pathLength="1"/>';
    target.append(svg);
    const c = $('circle', svg), p = $('path', svg);
    p.style.strokeDasharray = 1;
    if (reduce || !M.animate) { p.style.strokeDashoffset = 0; return Promise.resolve(); }
    p.style.strokeDashoffset = 1;
    return done(anim(c, { scale: [0.6, 1], opacity: [0, 1] }, { duration: 0.16, ease: EASE }))
      .then(() => done(anim(p, { strokeDashoffset: [1, 0] }, { duration: 0.24, ease: EASE })))
      .then(() => { p.style.strokeDashoffset = 0; });
  }

  /* FLIP reorder. Records where every selector match in scope is, runs mutate(), then moves survivors from
     their old place (SPRING.snappy), brings new ones in (scale .94, MOTION.slow) and fades removed ones (MOTION.fast). */
  function flip(scope, mutate, { selector = '[data-id]' } = {}) {
    const live = scope.getClientRects().length > 0 && !reduce && !!M.animate, before = new Map();
    if (live) $$(selector, scope).forEach(el => before.set(el.dataset.id ?? el, { r: el.getBoundingClientRect(), el }));
    mutate();
    if (!live) return;
    const z = zoomOf(scope), seen = new Set();
    $$(selector, scope).forEach(el => {
      const key = el.dataset.id ?? el, b = before.get(key); seen.add(key);
      if (!b) { anim(el, { opacity: [0, 1], scale: [0.94, 1] }, { duration: MOTION.slow, ease: EASE }); return; }
      const a = el.getBoundingClientRect(), dx = (b.r.left - a.left) / z, dy = (b.r.top - a.top) / z;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) anim(el, { x: [dx, 0], y: [dy, 0] }, SPRING.snappy);
    });
    /* Removed: a ghost copy sits where the element was and fades out. */
    before.forEach((b, key) => {
      if (seen.has(key) || b.el.isConnected || !b.r.width) return;
      const g = b.el.cloneNode(true); g.removeAttribute('data-id'); g.removeAttribute('id'); g.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); g.setAttribute('aria-hidden', 'true'); g.inert = true;
      Object.assign(g.style, { position: 'absolute', left: '0px', top: '0px', margin: '0', width: `${b.r.width / z}px`, height: `${b.r.height / z}px`, pointerEvents: 'none' });
      scope.append(g);
      const o = g.getBoundingClientRect();
      g.style.left = `${(b.r.left - o.left) / z}px`; g.style.top = `${(b.r.top - o.top) / z}px`;
      settled([anim(g, { opacity: [1, 0] }, { duration: MOTION.fast, ease: EASE_IN })], MOTION.fast * 1000 + 300).then(() => g.remove());
    });
  }

  /* Haptics: a vibration where the device has one, and a v:haptic event either way. */
  const HAPTIC = { selection: 8, light: 10, medium: 18, success: [10, 40, 18], warning: [18, 60, 18], error: [24, 40, 24, 40, 24] };
  function haptic(kind) {
    if (!(kind in HAPTIC)) return;
    /* Chrome logs an error for vibrate() before the first user tap, so only vibrate after one. */
    const ua = navigator.userActivation;
    try { if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(HAPTIC[kind]); } catch (e) {}
    emit(document, 'v:haptic', { kind });
  }

  /* Earned payoff: the element turns to the luminary once, with one pop. A second call does nothing. */
  function earn(el) {
    if (!el || el.hasAttribute('data-earned')) return;
    el.setAttribute('data-earned', '');
    anim(el, { scale: [0.92, 1] }, SPRING.pop);
    haptic('success');
  }

  /* Measurable checks on the visible phone (tap size, type, stuck screens, overflow, luminary, contrast). */
  let checksLoading = null;
  async function check(names) {
    if (!window.VChecks) {
      checksLoading = checksLoading || new Promise((res, rej) => {
        const sc = document.createElement('script'); sc.src = BASE + 'kit/checks.js';
        sc.onload = res; sc.onerror = () => { checksLoading = null; rej(new Error('kit/checks.js failed to load')); };
        document.head.append(sc);
      });
      await checksLoading;
    }
    return window.VChecks.run(names);
  }

  /* ───────── Dock and surfaces ───────── */
  const APPS = [
    ['cairn', 'Cairn', 'AI research assistant', 'ri-compass-3-line'],
    ['relay', 'Relay', 'Fleet operations', 'ri-truck-line'],
    ['switchback', 'Switchback', 'Running log', 'ri-run-line'],
    ['hollow', 'Hollow', 'Cabin booking', 'ri-home-4-line'],
    ['trellis', 'Trellis', 'Team planner', 'ri-layout-column-line']
  ];
  const surfaceReady = {}, surfaceWaiting = {};
  function onSurface(name, fn) {
    if (!$(`body [data-surface="${name}"]`)) return;
    if (surfaceReady[name]) return fn();
    (surfaceWaiting[name] = surfaceWaiting[name] || []).push(fn);
  }
  function showSurface(name, user) {
    const all = $$('body [data-surface]'); if (!all.length) return;
    if (!all.some(s => s.dataset.surface === name)) name = all[0].dataset.surface;
    const apply = () => {
      all.forEach(s => { s.hidden = s.dataset.surface !== name; });
      root.dataset.surface = name; window.scrollTo(0, 0);
      const seg = $('.dock .seg'); if (seg && seg.select) seg.select(name, true, !user);
      if (!surfaceReady[name]) { surfaceReady[name] = true; (surfaceWaiting[name] || []).forEach(fn => fn()); }
      init();
      emit(document, 'v:surface', { surface: name });
    };
    if (user) history.replaceState(null, '', `#${name}`);
    if (user) transition(apply); else apply();
  }
  function buildDock() {
    if (document.body.dataset.dock === 'off' || $('.dock')) return;
    const app = document.body.dataset.app, here = APPS.find(a => a[0] === app);
    const labels = { landing: 'Landing', mobile: 'Mobile', web: 'Desktop' };
    const surfaces = $$('body [data-surface]').map(s => s.dataset.surface);
    const dock = mk('div', 'dock'); dock.setAttribute('role', 'toolbar'); dock.setAttribute('aria-label', 'Prototype controls');
    dock.innerHTML = (here
      ? `<button class="dock-btn" type="button" data-menu="#dock-apps" data-tip="Switch app"><i class="${here[3]}"></i><span>${here[1]}</span></button>`
      : `<span class="dock-btn" style="background:none"><i class="ri-apps-2-line"></i><span></span></span>`)
      + (surfaces.length > 1 ? `<div class="seg" data-seg>${surfaces.map(s => `<button data-value="${s}">${labels[s] || s}</button>`).join('')}</div>` : '')
      + `<button class="dock-btn icon" type="button" data-theme-toggle data-tip="Dawn or Night" aria-label="Switch theme"><i class="ri-moon-line"></i></button>`;
    const list = mk('div', 'menu'); list.id = 'dock-apps';
    list.innerHTML = `<div class="menu-label">Round 4</div>`
      + APPS.map(a => `<a class="menu-item" href="${BASE}${a[0]}/"${a[0] === app ? ' aria-selected="true"' : ''}><i class="${a[3]}"></i><span><b style="font-weight:600">${a[1]}</b> <span class="muted">${a[2]}</span></span></a>`).join('')
      + `<div class="menu-sep"></div><a class="menu-item" href="${BASE}kit/gallery.html"><i class="ri-shapes-line"></i>Component gallery</a><a class="menu-item" href="${BASE}"><i class="ri-apps-2-line"></i>All five apps</a>`;
    if (!here) $('.dock-btn > span', dock).textContent = document.body.dataset.title || 'vdesign'; // text, never HTML
    document.body.append(dock);
    if (here) document.body.append(list);
    const seg = $('.seg', dock);
    if (seg) { initSeg(seg); seg.addEventListener('change', e => showSurface(e.detail.value, true)); }
    syncThemeIcons();
    anim(dock, { opacity: [0, 1], y: [20, 0] }, { duration: 0.6, ease: EASE, delay: 0.3 });
  }

  /* ───────── Layout primitives: rails, day strips, chip grids, quick actions ─────────
     Only inside a phone screen: a .rail elsewhere (a landing page) keeps the browser's own behaviour.
     .rail / .day-strip scroll with a mouse drag (touch, wheel and keyboard scroll natively). A drag past 6px
     suppresses the click that would follow it. The left 24px of a pushed screen still belongs to the edge swipe. */
  const RAILS = '.rail, .day-strip';
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !e.target.closest) return;
    const rail = e.target.closest(RAILS);
    if (!rail || !inPhone(rail) || rail.scrollWidth <= rail.clientWidth + 1) return;
    clearTimeout(rail._settle);
    const view = rail.closest('.phone-screen'), z = view ? zoomOf(view) : 1;
    if (view && view.dataset.depth === '1' && (e.clientX - view.getBoundingClientRect().left) / z <= 24) return;
    const x0 = e.clientX, s0 = rail.scrollLeft;
    let on = false;
    const end = () => { clearTimeout(rail._settle); rail.classList.remove('is-dragging'); };
    follow(e, {
      move(ev) {
        const dx = (ev.clientX - x0) / z;
        if (!on) {
          if (Math.abs(dx) <= 6) return;
          on = true; rail.classList.add('is-dragging');
          const sel = getSelection(); if (sel && sel.rangeCount) sel.removeAllRanges();
        }
        ev.preventDefault();
        rail.scrollLeft = s0 - dx;
      },
      up() {
        if (!on) return;
        swallowClick();
        /* Settle on the nearest card, as snapping would. */
        const pad = parseFloat(getComputedStyle(rail).scrollPaddingInlineStart) || 0;
        const kids = [...rail.children], r = rail.getBoundingClientRect();
        let best = null, bd = Infinity;
        kids.forEach(k => { const d = Math.abs((k.getBoundingClientRect().left - r.left) / z - pad); if (d < bd) { bd = d; best = k; } });
        const to = best ? Math.max(0, Math.min(rail.scrollWidth - rail.clientWidth, rail.scrollLeft + ((best.getBoundingClientRect().left - r.left) / z - pad))) : rail.scrollLeft;
        rail.scrollTo({ left: to, behavior: reduce ? 'auto' : 'smooth' });
        rail._settle = setTimeout(end, MOTION.stage * 1000);
      },
      cancel: end
    });
  });
  document.addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest(RAILS); if (r && inPhone(r)) e.preventDefault(); });
  /* Touch: a rail's own pan (pan-x) would take a drag that starts in the left 24px of a pushed screen, where the edge
     swipe back lives. touchstart (passive, on document) records such a touch. Once the finger has travelled past 6px,
     a rightward, mostly horizontal move is cancelled, which stops the native pan; pointer events keep flowing to the
     edge-swipe handler. A tap's jitter, leftward and vertical drags stay native. The cancelling touchmove listener is
     non-passive, so it is bound on each .phone root by V.phone (edgeMove), never on document: pages and touches outside
     a phone keep passive scrolling, and rails an app renders later inside the phone are covered. */
  let edgeTouch = null;
  document.addEventListener('touchstart', e => {
    edgeTouch = null;
    const t = e.touches[0], rail = e.touches.length === 1 && e.target.closest && e.target.closest(RAILS);
    const view = rail && inPhone(rail) && rail.closest('.phone-screen');
    if (!view || view.dataset.depth !== '1') return;
    if ((t.clientX - view.getBoundingClientRect().left) / zoomOf(view) <= 24) edgeTouch = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  function edgeMove(e) {
    if (!edgeTouch) return;
    const t = e.touches[0], dx = t.clientX - edgeTouch.x, dy = t.clientY - edgeTouch.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) <= 6) return;
    edgeTouch = null;
    if (dx > 6 && dx >= Math.abs(dy) && e.cancelable) e.preventDefault();
  }
  /* A card or day that takes keyboard focus scrolls into view (not on a mouse press, which would move the rail). */
  document.addEventListener('focusin', e => {
    const t = e.target, rail = t.parentElement && t.parentElement.closest(RAILS);
    if (rail && t.parentElement === rail && inPhone(rail) && t.matches(':focus-visible')) t.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  });

  /* Single-select groups: .day-strip (role="radiogroup", .day[role="radio"]) and .chips.grid[role="radiogroup"]
     (.chip[role="radio"]). Click or arrow keys select and move focus (roving tabindex); a selection fires a bubbling
     'v:day' (day strip) or 'change' (chip grid) with detail.value, the button's value or data-value. */
  const RADIOS = '.day-strip, .chips.grid[role="radiogroup"]';
  const radiosOf = g => $$(':scope > [role="radio"]', g).filter(b => !b.disabled && b.getAttribute('aria-disabled') !== 'true');
  /* A .day's today dot and [data-marked] ring are visual, so their words join the accessible name: ", today" and
     ", " + the data-marked value ("marked" when empty). The base label (the aria-label as first seen, else the span
     text) is kept in data-v-label and the name is rebuilt from it each time, so removing a mark drops its words.
     Words already in the base as whole words (any case) are not added again. If the aria-label no longer equals the
     last name the kit wrote, the app has written its own: that becomes the new base. A MutationObserver per
     initialized strip (class, data-marked, aria-label, added days) rebuilds the affected names; an aria-label equal to
     the kit's last written name is its own write and is skipped, so writing it never loops. */
  const dayText = b => $$(':scope > span', b).map(s => s.textContent.trim()).filter(Boolean).join(' ') || b.textContent.trim();
  function dayLabel(b) {
    const cur = b.getAttribute('aria-label');
    if (b.dataset.vLabel === undefined || (b._vName !== undefined && cur !== b._vName)) b.dataset.vLabel = cur || dayText(b);
    let name = b.dataset.vLabel;
    /* A word or phrase counts as present only as whole words: "run" is not found in "running". */
    const has = w => new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{N}])`, 'iu').test(name);
    const add = w => { if (!has(w)) name += ', ' + w; };
    if (b.classList.contains('today')) add('today');
    if (b.hasAttribute('data-marked')) add(b.getAttribute('data-marked').trim() || 'marked');
    if (name !== cur) b.setAttribute('aria-label', name);
    b._vName = name;
  }
  function watchDays(g) {
    if (g._dayObs) return;
    g._dayObs = new MutationObserver(recs => {
      const days = new Set();
      let added = false;
      recs.forEach(r => {
        if (r.type === 'attributes') {
          const t = r.target;
          if (t.parentElement !== g || !t.classList.contains('day')) return;
          /* The kit's own aria-label writes equal _vName and are skipped, so they never loop. */
          if (r.attributeName === 'aria-label' && t.getAttribute('aria-label') === t._vName) return;
          days.add(t);
        }
        else if (r.target === g && [...r.addedNodes].some(n => n.nodeType === 1 && n.classList.contains('day'))) added = true;
      });
      if (added) initRadios(g); else days.forEach(dayLabel);
    });
    g._dayObs.observe(g, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-marked', 'aria-label'] });
  }
  function initRadios(g) {
    if (g.classList.contains('day-strip')) watchDays(g);
    if (g.classList.contains('day-strip') && !g.getAttribute('role')) g.setAttribute('role', 'radiogroup');
    $$(':scope > .day', g).forEach(b => { if (!b.getAttribute('role')) b.setAttribute('role', 'radio'); if (!b.hasAttribute('aria-checked')) b.setAttribute('aria-checked', 'false'); dayLabel(b); });
    const items = radiosOf(g), on = items.find(b => b.getAttribute('aria-checked') === 'true') || items[0];
    items.forEach(b => { b.tabIndex = b === on ? 0 : -1; });
    g._radios = true;
  }
  /* Groups rendered after V.init are set up on first focus or key, so apps need not call V.init again. */
  document.addEventListener('focusin', e => { const g = e.target.parentElement; if (g && !g._radios && e.target.matches('[role="radio"], .day') && g.matches(RADIOS)) initRadios(g); });
  function pickRadio(g, b, focus) {
    if (!b || !g._radios) initRadios(g);
    if (!b || !radiosOf(g).includes(b)) return;
    const was = b.getAttribute('aria-checked') === 'true';
    radiosOf(g).forEach(x => { x.setAttribute('aria-checked', String(x === b)); x.tabIndex = x === b ? 0 : -1; });
    if (focus) b.focus();
    if (was) return;
    if (inPhone(g)) haptic('selection');
    const value = b.value || b.dataset.value || b.textContent.trim();
    emit(g, g.classList.contains('day-strip') ? 'v:day' : 'change', { value });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[role="radio"], .day'), g = b && b.parentElement;
    if (g && g.matches(RADIOS)) pickRadio(g, b, false);
    const q = e.target.closest && e.target.closest('.quick > :is(button, a)');
    if (q && inPhone(q)) haptic('selection');
  });
  document.addEventListener('keydown', e => {
    const b = e.target.closest && e.target.closest('[role="radio"], .day'), g = b && b.parentElement;
    if (!g || !g.matches(RADIOS)) return;
    if (!g._radios) initRadios(g);
    const items = radiosOf(g), i = items.indexOf(b); if (i < 0) return;
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let j = null;
    if (k) j = (i + k + items.length) % items.length; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = items.length - 1;
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); pickRadio(g, b, false); return; }
    if (j === null) return;
    e.preventDefault(); pickRadio(g, items[j], true);
  });

  /* ───────── Delegated events ───────── */
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('.btn.danger') && inPhone(t)) haptic('warning');
    const clr = t.closest('.search-clear');
    if (clr) { const inp = $('input', clr.closest('.search')); if (inp) { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus(); } return; }
    const cancel = t.closest('.search-cancel');
    if (cancel) { const s = cancel.previousElementSibling, inp = s && $('input', s); if (inp) { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.blur(); } return; }
    const opener = t.closest('[data-opens]'); if (opener) { e.preventDefault(); open(opener.dataset.opens); return; }
    const closer = t.closest('[data-close]'); if (closer) { close(closer.closest('.dialog, .sheet')); return; }
    const trig = t.closest('[data-menu]');
    if (trig && !('hover' in trig.dataset)) {
      e.preventDefault(); const pop = $(trig.dataset.menu);
      if (menu && menu.pop === pop) closeMenu(); else if (pop) openMenu(pop, trig);
      return;
    }
    if (menu) {
      const inside = t.closest('.menu, .popover') === menu.pop;
      if (!inside || (t.closest('.menu-item') && !t.closest('[data-keep]'))) closeMenu();
    }
    const head = t.closest('.acc-head');
    if (head) { const item = head.closest('.acc-item'), acc = item.closest('.accordion'); if (acc && 'single' in acc.dataset) $$('.acc-item[data-open]', acc).forEach(x => x !== item && toggleAcc(x, false)); toggleAcc(item); return; }
    const st = t.closest('.stepper [data-step]'); if (st) { step(st.closest('.stepper'), +st.dataset.step); return; }
    const rm = t.closest('[data-remove]');
    if (rm) { const chip = rm.closest('.chip') || rm.parentNode; e.stopPropagation(); done(anim(chip, { opacity: 0, scale: 0.8, width: 0, paddingLeft: 0, paddingRight: 0, marginRight: -8 }, { duration: MOTION.base, ease: EASE })).then(() => { emit(chip, 'v:remove'); chip.remove(); }); return; }
    const chip = t.closest('.chip[data-toggle]'); if (chip) { const on = chip.getAttribute('aria-pressed') !== 'true'; chip.setAttribute('aria-pressed', String(on)); emit(chip, 'change', { pressed: on, value: chip.dataset.value }); return; }
    const th = t.closest('table[data-table] th[data-sort]'); if (th) { sortTable(th); return; }
    if (t.closest('[data-theme-toggle]')) { setTheme(root.dataset.theme === 'night' ? 'dawn' : 'night', true); return; }
    if (t.closest('[data-command]')) { openCommand(); }
  });
  document.addEventListener('mouseover', e => {
    const trig = e.target.closest && e.target.closest('[data-menu][data-hover]'); if (!trig) return;
    clearTimeout(hoverTimer); hoverTimer = setTimeout(() => { const pop = $(trig.dataset.menu); if (pop) openMenu(pop, trig, { align: trig.dataset.align || 'center' }); }, 140);
  });
  document.addEventListener('mouseout', e => {
    if (!e.target.closest) return;
    const trig = e.target.closest('[data-menu][data-hover]');
    if (trig || (menu && 'hover' in menu.trigger.dataset && e.target.closest('.popover, .menu'))) {
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => { if (menu && 'hover' in menu.trigger.dataset && !menu.pop.matches(':hover') && !menu.trigger.matches(':hover')) closeMenu(); }, 180);
    }
  });
  document.addEventListener('input', e => { if (e.target.matches && e.target.matches('input.slider')) syncSlider(e.target); });
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('.switch input') && inPhone(e.target)) haptic('light'); });
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest) return;
    /* Cancel keeps the search field focused until its click lands (otherwise it would hide on blur first). */
    if (e.target.closest('.search-cancel')) { e.preventDefault(); return; }
    /* In a phone, a select.select opens V.actions with its options instead of a dropdown. */
    const s = e.button === 0 && e.target.closest('select.select, select[data-select]');
    if (!s || !inPhone(s) || s.disabled || s.multiple) return;
    e.preventDefault();
    const lab = s.labels && s.labels[0];
    actions(s, { title: s.getAttribute('aria-label') || (lab && lab.textContent.trim()) || '', items: [...s.options].filter(o => !o.disabled).map(o => ({ label: o.text, value: o.value, selected: o.selected })) })
      .then(v => { if (v != null && v !== s.value) { s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); } s.focus({ preventScroll: true }); });
  });
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && cmdItems.length) { e.preventDefault(); (cmd && 'open' in cmd.dataset) ? closeCommand() : openCommand(); return; }
    if (cmd && 'open' in cmd.dataset) {
      if (e.key === 'Escape') return closeCommand();
      const items = $$('.menu-item', cmd); let i = items.findIndex(x => 'active' in x.dataset);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!items.length) return; items.forEach(x => delete x.dataset.active); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items[i].dataset.active = ''; items[i].scrollIntoView({ block: 'nearest' }); }
      if (e.key === 'Enter' && i > -1) { e.preventDefault(); runCommand(+items[i].dataset.i); }
      return;
    }
    if (menu) { if (e.key === 'Escape') return closeMenu(); return menuKey(e); }
    if (e.key === 'Escape' && overlays.length) close();
    if (e.key === 'Tab' && overlays.length) trapTab(e);
  });
  addEventListener('resize', () => closeMenu(true));
  addEventListener('scroll', e => { if (menu && !(e.target.closest && e.target.closest('.menu, .popover'))) closeMenu(true); hideTip(); }, true);

  /* ───────── Init ───────── */
  function init(scope = document) {
    $$('.seg[data-seg]', scope).forEach(initSeg);
    $$('.tabs[data-tabs]', scope).forEach(initTabs);
    $$('.select[data-select]', scope).forEach(initSelect);
    $$('input.slider', scope).forEach(syncSlider);
    $$('.stepper[data-stepper]', scope).forEach(syncStepper);
    $$('.phone[data-phone]', scope).forEach(phone);
    const host = scope.nodeType === 1 && scope.closest('.screen');
    new Set([...(host ? [host] : []), ...$$('.phone-screen > .screen', scope)]).forEach(s => {
      const p = s.closest('.phone'); if (p && p._phone && s.parentElement.matches('.phone-screen')) armHero(s);
    });
    $$('[data-nav-pill]', scope).forEach(navPill);
    $$(RADIOS, scope).forEach(initRadios);
    $$('.window', scope).forEach(drawer);
    $$('.acc-item[data-open] .acc-body', scope).forEach(b => { b.style.height = 'auto'; });
    reveal(scope);
  }

  window.V = { $, $$, mk, anim, done, emit, EASE, EASE_IN, MOTION, SPRING, reduce, init, reveal, setTheme, toast, open, close, openMenu, closeMenu, command, openCommand, calendar, ticker, busy, load, phone, onSurface, showSurface, place, APPS, BASE,
    viewIn, navPill, tick, flip, earn, haptic, check, actions, payoff, pager };

  const boot = () => {
    buildDock();
    const hash = location.hash.slice(1);
    if ($('body [data-surface]')) showSurface(hash || document.body.dataset.surfaceDefault || 'landing'); else init();
    syncThemeIcons();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
