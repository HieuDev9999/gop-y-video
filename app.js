/* app.js: giao diện. Tính toán nằm ở core.js, chữ ở strings.js, phim mẫu ở scene.js. MIT. */
(function () {
  'use strict';
  const C = window.GopYCore, STR = window.GopYStrings, Scene = window.GopYScene, M = window.Motion;
  const $ = (id) => document.getElementById(id), NS = 'http://www.w3.org/2000/svg';
  const PAPER = ['#c8341a', '#2a41b0', '#14603f', '#8a5a00', '#3f4a52', '#0c6475', '#8a2f5c'], ONFILM = ['#ff4b26', '#4a66f0', '#1c9a66', '#eba81e', '#c3ccd1', '#27a6bd', '#d4568f'];
  const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const ICON = {
    film: '<rect x="3" y="4.5" width="18" height="15" rx="1.5"/><path d="M7.5 4.5v15M16.5 4.5v15M3 9.5h4.5M3 14.5h4.5M16.5 9.5H21M16.5 14.5H21"/>', slip: '<path d="M5 3.5h10l4 4v13H5z"/><path d="M8.5 11h7M8.5 15h5"/>', save: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4.5 19.5h15"/>', flag: '<path d="M5.5 21V4M5.5 4.5h13l-3.5 4 3.5 4h-13"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>', pause: '<path d="M8.5 6v12M15.5 6v12" stroke-width="3.6"/>', back: '<path d="M16.5 6.5L9 12l7.5 5.5zM6 6.5v11"/>', next: '<path d="M7.5 6.5L15 12l-7.5 5.5zM18 6.5v11"/>', sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9.5a4 4 0 010 5M18 7a7.5 7.5 0 010 10"/>', muted: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>', pencil: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5-11 11zM13.5 7l3.5 3.5"/>', trash: '<path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7M10.3 11v5M13.7 11v5"/>', to: '<path d="M4 12h15M13.5 6.5L19 12l-5.5 5.5"/>',
    urgent: '<path d="M8.5 4l-.6 10.5M8 19.3v.2M15.8 4l-.6 10.5M15.3 19.3v.2" stroke-width="2.8"/>', fix: '<path d="M3.5 14.5c2-5 4-5 5.3-1.5s3.3 3.5 5-.5 4-4 6.7-1"/>', praise: '<path d="M12 19.5C5.5 15 3.5 11.8 3.5 8.9 3.5 6.3 5.5 4.7 7.7 4.7c1.8 0 3.3 1 4.3 2.8 1-1.8 2.5-2.8 4.3-2.8 2.2 0 4.2 1.6 4.2 4.2 0 2.9-2 6.1-8.5 10.6z"/>',
  };

  /* ---------- Trạng thái ---------- */
  const store = { ok: true, get(k) { try { return localStorage.getItem(k); } catch (e) { this.ok = false; return null; } }, set(k, v) { try { localStorage.setItem(k, v); this.ok = true; return true; } catch (e) { this.ok = false; return false; } } };
  const S = { mode: 'sample', video: null, rate: '24', from: 'sample', reviewers: [], notes: [], hide: new Set(), onlyOpen: false, sel: null, draft: null, cat: 'fix', me: { id: '', name: '' }, lang: 'vi', stage: 'sample', failInfo: null, fmt: 'premiere', starts: { premiere: '00:00:00:00', resolve: '01:00:00:00', csv: '00:00:00:00', text: '00:00:00:00' } };
  const li = () => (S.lang === 'en' ? 1 : 0);
  const t = (k, v) => { const s = (STR[k] || [k, k])[li()]; return v ? s.replace(/\{(\w+)\}/g, (m, x) => (v[x] == null ? '' : v[x])) : s; };
  const noteText = (n) => (n.key ? t(n.key) : n.text), revName = (r) => (r && (r.key ? t(r.key) : r.name)) || t('noname'), rev = (id) => S.reviewers.find((r) => r.id === id);
  const tone = (id) => { const r = rev(id); return (r ? r.c : freeTone()) % PAPER.length; };
  const freeTone = () => { const used = new Set(S.reviewers.map((r) => r.c)); let c = 0; while (used.has(c)) c++; return c; };
  const initial = (id) => (Array.from(revName(rev(id)).trim())[0] || '?').toLocaleUpperCase('vi');
  const fr = (sec) => C.frameAt(sec, S.rate), tc = (sec) => C.toTC(fr(sec), S.rate), lastFrame = () => Math.max(0, C.frameCount(P.dur, S.rate) - 1);
  const shown = (n) => !S.hide.has(n.by) && !(S.onlyOpen && n.done);

  /* ---------- Dựng phần tử ---------- */
  function h(tag, props, ...kids) { const e = document.createElement(tag); for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k === 'on') for (const x in v) e.addEventListener(x, v[x]); else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...kids.flat().filter((x) => x != null)); return e; }
  const s = (tag, a, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); e.append(...kids); return e; };
  function icon(name, el) { const e = el || document.createElementNS(NS, 'svg'); e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('aria-hidden', 'true'); e.setAttribute('class', 'i'); e.innerHTML = ICON[name]; return e; }
  const tapped = (e) => { if (e.detail > 0 && e.currentTarget.blur) e.currentTarget.blur(); };

  /* ---------- Nét chì sáp trên màn hình ---------- */
  let maskNo = 0;
  /** Vẽ các nét vào svg. play=true thì từng nét chạy ra lần lượt như đang vẽ. */
  function grease(svg, strokes, o) {
    svg.replaceChildren(); svg.classList.add('mk'); let at = o.delay || 0;
    strokes.forEach((k, i) => { const p = k.d ? k : C.pencil(k.p || k, { W: o.W, H: o.H, w: k.w ? k.w * o.W : o.w, seed: (o.seed || 1) + i * 17, rough: o.rough, blunt: o.blunt, edge: o.edge }); const path = s('path', { d: p.d, fill: o.color || 'currentColor' });
      if (o.play && !M.reduced && p.len) { const id = 'mk' + (++maskNo), line = s('path', { d: p.line, 'stroke-width': p.w + 4, 'stroke-dasharray': `${p.len + 2} ${p.len + 40}` }); svg.append(s('mask', { id, maskUnits: 'userSpaceOnUse', x: -o.W, y: -o.H, width: o.W * 3, height: o.H * 3 }, line)); path.setAttribute('mask', `url(#${id})`);
        const ms = o.ms || Math.min(720, Math.max(150, p.len * 0.75)); M.run(line, [{ strokeDashoffset: p.len + 2 }, { strokeDashoffset: 0 }], { duration: ms, delay: at, easing: 'cubic-bezier(.45,.05,.35,1)' }); at += ms + 50; }
      svg.append(path); });
  }
  const inkCache = new WeakMap(), arOf = () => (S.video && S.video.width && S.video.height ? S.video.width / S.video.height : 16 / 9);
  function inkPaths(strokes, seed, ar) { let c = inkCache.get(strokes); if (!c || c.ar !== ar || c.n !== strokes.length) { c = { ar, n: strokes.length, list: strokes.map((k, i) => C.pencil(k.p, { W: 1000, H: 1000 / ar, w: k.w * 1000, seed: C.hash(seed) + i })) }; inkCache.set(strokes, c); } return c.list; }

  /* ---------- Máy phát: video thật hoặc đồng hồ chạy riêng cho phim mẫu ---------- */
  const video = $('video');
  const P = { media: false, dur: 0, t: 0, speed: 0, raf: 0, last: 0, near: null };
  const hasRvfc = typeof video.requestVideoFrameCallback === 'function'; let playTimes = [];
  P.seek = (sec, glide) => { if (!P.dur || S.stage === 'loading') return; const f = Math.min(lastFrame(), Math.max(0, fr(sec))), from = P.t; P.t = C.timeOf(f, S.rate); if (P.media) { try { video.currentTime = Math.min(P.dur, C.seekTime(f, S.rate)); } catch (e) { /* chưa sẵn sàng */ } } playTimes = []; paint(); if (glide && !M.reduced) M.run($('head'), [{ transform: `translateX(${pct(from)}%)` }, { transform: `translateX(${pct(P.t)}%)` }], { duration: 320 }); };
  P.step = (n) => { P.pause(); P.seek(C.timeOf(Math.max(0, fr(P.t) + n), S.rate) + 1e-4); };
  P.pause = () => { const was = P.speed; P.speed = 0; if (P.media) { try { video.pause(); } catch (e) { /* bỏ qua */ } } if (P.raf) cancelAnimationFrame(P.raf); P.raf = 0; if (was) { playUi(); paint(); } };
  P.go = (speed) => { if (!usable()) return askVideo(); leavePreview(false); if (speed > 0 && fr(P.t) >= lastFrame()) P.seek(0); if (speed < 0 && P.t <= 0) return; P.speed = speed; P.last = 0;
    if (P.media) { if (speed > 0) { video.playbackRate = speed; const p = video.play(); if (p && p.catch) p.catch(() => P.pause()); } else video.pause(); }
    if (!P.raf) P.raf = requestAnimationFrame(loop); playUi(); };
  P.toggle = () => (P.speed ? P.pause() : P.go(1));
  P.shuttle = (dir) => { const now = P.speed; P.go(now * dir > 0 ? Math.max(-8, Math.min(8, now * 2)) : dir); };
  function loop(now) {
    P.raf = 0; if (!P.speed) return; const dt = P.last ? Math.min(0.25, (now - P.last) / 1000) : 0; P.last = now;
    if (P.media && P.speed > 0) { if (!hasRvfc) P.t = video.currentTime; if (video.ended) { P.t = C.timeOf(lastFrame(), S.rate); P.pause(); return; } }
    else { P.t = Math.max(0, P.t + dt * P.speed); if (P.media && !video.seeking) video.currentTime = P.t; if (P.t <= 0 && P.speed < 0) { P.t = 0; P.pause(); return; } if (fr(P.t) >= lastFrame() && P.speed > 0) { P.t = C.timeOf(lastFrame(), S.rate); P.pause(); return; } }
    paint(); P.raf = requestAnimationFrame(loop);
  }
  function onFrame(now, meta) { video.requestVideoFrameCallback(onFrame); if (!P.media || P.speed < 0) return; P.t = meta.mediaTime;
    if (P.speed > 0 && S.from === 'guess') { playTimes.push(meta.mediaTime); if (playTimes.length === 60) { const r = C.detectRate(playTimes); playTimes = []; if (r && r.sure) { S.rate = r.id; S.from = 'play'; unnotice('fps'); renderAll(); } } }
    if (!P.speed) paint(); }
  if (hasRvfc) video.requestVideoFrameCallback(onFrame);
  video.addEventListener('ended', () => { if (P.media && P.speed > 0) { P.t = C.timeOf(lastFrame(), S.rate); P.pause(); } });
  video.addEventListener('error', () => { if (P.media) showFail(null); });

  /* ---------- Vẽ mỗi khung ---------- */
  let drawScene = null, liveKey = '', inkKey = '';
  const pct = (sec) => (P.dur ? Math.min(1, Math.max(0, fr(sec) / Math.max(1, C.frameCount(P.dur, S.rate)))) * 100 : 0);
  function paint() {
    const f = fr(P.t), code = C.toTC(f, S.rate); if ($('tc').textContent !== code) $('tc').textContent = code;
    $('head').style.transform = `translateX(${pct(P.t)}%)`; if (S.stage === 'sample' && drawScene) drawScene(C.timeOf(f, S.rate) + 1e-6);
    if (!P.speed) { const k = $('track'); k.setAttribute('aria-valuenow', f); k.setAttribute('aria-valuetext', code); }
    $('ring').classList.toggle('on', !!S.draft && fr(S.draft.t) === f);
    const live = P.dur ? S.notes.filter((n) => shown(n) && isLive(n, f)) : [], key = live.map((n) => n.id).join(); if (key !== liveKey) { liveKey = key; const on = new Set(live.map((n) => n.id)); rowsById.forEach((r, id) => r.el.classList.toggle('live', on.has(id))); flagEls.forEach((e, id) => e.classList.toggle('on', on.has(id))); }
    renderInk(live);
  }
  function isLive(n, f) { const a = fr(n.t), b = n.t2 == null ? a + (P.speed ? Math.round(C.fps(S.rate)) : 0) : fr(n.t2); return f >= a && f <= b; }
  function renderInk(live, replay) {
    const ink = $('ink'), ar = arOf(), d = S.draft, list = d ? [{ id: d.id || 'draft', by: S.me.id, strokes: d.strokes }] : (live || []).filter((n) => n.strokes.length), key = list.map((n) => n.id + n.strokes.length + tone(n.by) + (n.up || '')).join() + ar.toFixed(3); if (key === inkKey && !replay) return; inkKey = key;
    ink.setAttribute('viewBox', `0 0 1000 ${Math.round(1000 / ar * 10) / 10}`); ink.replaceChildren();
    for (const n of list) { const g = s('g', { color: ONFILM[tone(n.by)] }); ink.append(g); grease(g, inkPaths(n.strokes, n.id, ar), { W: 1000, H: 1000 / ar, play: replay === n.id }); }
  }

  /* ---------- Dòng thời gian ---------- */
  const flagEls = new Map();
  function renderReel() {
    const w = Math.max(280, $('track').clientWidth - 28 || (window.innerWidth >= 1024 ? window.innerWidth - 480 : window.innerWidth - 36)), dur = P.dur || 24, phone = window.innerWidth < 1024, H = phone ? 28 : 38, STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800, 3600];
    const step = STEPS.find((x) => dur / x * 11 <= w) || 3600, every = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800, 3600, 7200].find((x) => x >= step && x % step === 0 && x / dur * w >= (phone ? 58 : 84)) || dur;
    const film = $('film'); film.replaceChildren(); $('ruler').replaceChildren();
    for (let x = 0; x <= dur + 1e-6; x += step) { const big = x % every === 0, X = (x / dur * 100).toFixed(3) + '%'; for (const y of [3, H - 10]) film.append(s('rect', { class: 'hole', x: X, y, width: big ? 7 : 5, height: 7, rx: 1.5, transform: `translate(${big ? -3.5 : -2.5})`, opacity: big ? 1 : 0.62 })); if (big && P.dur) $('ruler').append(h('span', { style: `left:${X}`, class: x / dur > 0.97 && x ? 'end' : null }, C.clock(x))); }
    const list = S.notes.filter(shown); for (const n of list.concat(S.draft && !S.draft.id ? [S.draft] : [])) if (n.t2 != null) { const a = pct(n.t), b = pct(n.t2); film.append(s('rect', { class: 'span', x: a + '%', y: H / 2 - 4, width: Math.max(0.3, b - a) + '%', height: 8, rx: 1, fill: ONFILM[tone(n.by || S.me.id)] })); }
    const all = list.concat(S.draft && !S.draft.id ? [{ id: 'draft', t: S.draft.t, by: S.me.id }] : []).sort((a, b) => a.t - b.t), lane = C.lanes(all.map((n) => pct(n.t) / 100), 30 / w, 3), box = $('flags'); box.replaceChildren(); flagEls.clear();
    const LH = phone ? 13 : 20; all.forEach((n, i) => { const p = pct(n.t), c = PAPER[tone(n.by)], draft = n.id === 'draft'; const b = h('button', { type: 'button', class: 'flag' + (p > 97 ? ' left' : '') + (n.done ? ' done' : ''), style: `left:${p}%;--c:${c};height:${19 + 3 + lane[i] * LH}px`, tabindex: '-1', 'aria-label': `${tc(n.t)} ${revName(rev(n.by))}`, 'data-id': n.id });
      b.innerHTML = '<svg viewBox="0 0 26 19" aria-hidden="true"><path d="M.8 1.2L25 .8L18.5 9.3L25.4 18L.8 18.4Z"/></svg>'; b.append(h('b', {}, draft ? (Array.from(S.me.name.trim())[0] || '?').toLocaleUpperCase('vi') : initial(n.by))); if (!draft) b.addEventListener('click', () => select(n.id, true)); box.append(b); flagEls.set(n.id, b); });
    document.documentElement.style.setProperty('--desk-h', (document.querySelector('.desk').offsetHeight || 420) + 'px'); $('track').setAttribute('aria-valuemax', lastFrame()); liveKey = '?'; paint();
  }
  const plant = (id, delay) => { const f = flagEls.get(id); if (f) M.run(f, [{ transform: 'translateY(-34px) rotate(-16deg) scaleY(1.25)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: delay || 0, easing: M.ease.spring }); };

  /* ---------- Danh sách ---------- */
  const rowsById = new Map();
  function rowOf(n) {
    const sig = [S.lang, S.rate, n.t, n.t2, n.cat, noteText(n), n.done, n.strokes.length, n.up, revName(rev(n.by)), tone(n.by), S.sel === n.id].join('|'), old = rowsById.get(n.id); if (old && old.sig === sig) return old.el;
    const c = PAPER[tone(n.by)], tick = h('button', { type: 'button', class: 'tick', role: 'checkbox', 'aria-checked': n.done ? 'true' : 'false', 'aria-label': t(n.done ? 'markOpen' : 'markDone'), on: { click: (e) => { e.stopPropagation(); tapped(e); toggleDone(n.id); } } }), box = s('svg', { viewBox: '0 0 26 26', 'aria-hidden': 'true' }, s('rect', { class: 'box', x: 3, y: 3, width: 20, height: 20, rx: 3 })), g = s('g', { color: c }); box.append(g); tick.append(box);
    if (n.done) grease(g, [[[0.2, 0.5, 0.5], [0.42, 0.78, 0.8], [0.62, 0.42, 0.6], [1.02, -0.02, 0.3]]], { W: 26, H: 26, w: 4.4, seed: C.hash(n.id), play: !!(old && !old.done), ms: 260 });
    const go = h('button', { type: 'button', class: 'go', 'aria-label': t('goTo', { tc: tc(n.t) }) }, tc(n.t)); if (n.t2 != null) go.append(icon('to'), tc(n.t2));
    const main = h('div', { class: 'main' }, go, h('p', { class: 'txt' }, noteText(n) || t('drawingOnly')), h('div', { class: 'by' }, h('span', { class: 'k ' + n.cat }, icon(n.cat), t(n.cat)), h('span', { class: 'p' }, h('i', { class: 'tab', 'aria-hidden': 'true' }, initial(n.by)), h('span', {}, revName(rev(n.by))))));
    const side = h('div', { class: 'side' }); if (n.strokes.length) { const ar = arOf(), v = s('svg', { class: 'thumbn', viewBox: `0 0 1000 ${Math.round(1000 / ar)}`, 'aria-hidden': 'true' }); for (const k of n.strokes) v.append(s('path', { d: C.pencil(k.p, { W: 1000, H: 1000 / ar, w: 34, seed: 3, rough: 0 }).d, fill: ONFILM[tone(n.by)] })); side.append(v); }
    side.append(h('div', { class: 'acts' }, h('button', { type: 'button', class: 'key small', 'aria-label': t('edit') + ' ' + tc(n.t), title: t('edit'), on: { click: (e) => { e.stopPropagation(); editNote(n.id); } } }, icon('pencil')), h('button', { type: 'button', class: 'key small', 'aria-label': t('remove') + ' ' + tc(n.t), title: t('remove'), on: { click: (e) => { e.stopPropagation(); removeNote(n.id); } } }, icon('trash'))));
    const el = h('li', { class: 'note' + (n.done ? ' done' : '') + (S.sel === n.id ? ' on' : ''), style: `--c:${c}`, 'data-id': n.id }, tick, main, side);
    el.addEventListener('click', () => { if (String(window.getSelection && window.getSelection()) && !window.getSelection().isCollapsed) return; select(n.id, true); }); el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') hoverIn(n.id); }); el.addEventListener('pointerleave', hoverOut);
    rowsById.set(n.id, { el, sig, done: n.done }); return el;
  }
  function renderList() {
    const list = S.notes.filter(shown), keep = new Set(S.notes.map((n) => n.id)); rowsById.forEach((r, id) => { if (!keep.has(id)) rowsById.delete(id); });
    const ol = $('list'), want = list.filter((n) => !(S.draft && S.draft.id === n.id)).map(rowOf); let i = 0; for (const el of want) { if (ol.children[i] !== el) ol.insertBefore(el, ol.children[i] || null); i++; } while (ol.children.length > want.length) ol.lastChild.remove();
    const open = S.notes.filter((n) => !n.done).length; $('count').textContent = !S.notes.length ? t('countNone') : open ? t('countOpen', { n: S.notes.length, m: open }) : t('countAll', { n: S.notes.length });
    const none = !want.length && !S.draft; $('empty').hidden = !none; if (none) { const f = S.notes.length > 0; $('emptyT').textContent = t(f ? 'emptyFilter' : window.innerWidth < 1024 ? 'emptyTouch' : 'emptyTitle'); $('emptyP').textContent = f ? '' : t('emptyText'); $('clearFilter').hidden = !f; $('emptyInk').style.display = f ? 'none' : ''; }
    $('filters').hidden = !S.notes.length; const revs = $('revs'); revs.replaceChildren(); const used = new Set(S.notes.map((n) => n.by)), many = S.reviewers.filter((r) => used.has(r.id)); if (many.length > 1) for (const r of many) revs.append(h('button', { type: 'button', class: 'rev', style: `--c:${PAPER[r.c % PAPER.length]}`, 'aria-pressed': S.hide.has(r.id) ? 'false' : 'true', title: t('showHide', { name: revName(r) }), on: { click: () => { S.hide.has(r.id) ? S.hide.delete(r.id) : S.hide.add(r.id); slide(() => { renderList(); renderReel(); }); } } }, h('i', { class: 'tab', 'aria-hidden': 'true' }, initial(r.id)), h('span', {}, revName(r))));
    $('onlyOpen').checked = S.onlyOpen; $('saveFile').disabled = $('exportBtn').disabled = $('saveMini').disabled = !S.notes.length; $('restart').hidden = !S.notes.length || S.mode === 'sample';
  }
  /** FLIP chỉ cho các dòng đang nằm trong khung nhìn, nên 500 ghi chú vẫn mượt. */
  function slide(change, skip) {
    if (M.reduced) return change(); const vh = window.innerHeight, at = new Map(); for (const e of $('list').children) { const b = e.getBoundingClientRect(); if (b.top > vh) break; if (b.bottom > 0) at.set(e.dataset.id, b.top); } change();
    for (const e of $('list').children) { const b = e.getBoundingClientRect(); if (b.top > vh) break; if (b.bottom < 0 || e.dataset.id === skip) continue; const a = at.get(e.dataset.id); if (a == null) M.run(e, [{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 380 }); else if (Math.abs(a - b.top) > 1) M.run(e, [{ transform: `translateY(${a - b.top}px)` }, { transform: 'none' }], { duration: 420, easing: M.ease.soft }); }
  }

  /* ---------- Chọn, xem trước ---------- */
  function select(id, jump) { const n = S.notes.find((x) => x.id === id); if (!n) return; leavePreview(false); S.sel = id; renderList(); if (jump) { P.pause(); P.seek(n.t, true); renderInk(S.notes.filter((x) => shown(x) && isLive(x, fr(P.t))), id); }
    const r = rowsById.get(id); if (r && r.el.isConnected) r.el.scrollIntoView({ block: 'nearest', behavior: M.reduced ? 'auto' : 'smooth' }); }
  let hoverTimer = 0;
  function hoverIn(id) { clearTimeout(hoverTimer); if (P.speed || S.draft || !P.dur) return; hoverTimer = setTimeout(() => { const n = S.notes.find((x) => x.id === id); if (!n || P.speed || S.draft) return; if (!P.near) P.near = { t: P.t }; if (fr(P.t) !== fr(n.t)) P.seek(n.t); renderInk(S.notes.filter((x) => shown(x) && isLive(x, fr(P.t))), id); const f = flagEls.get(id); if (f) { f.classList.add('on'); M.run(f, [{ transform: 'none' }, { transform: 'rotate(-9deg)' }, { transform: 'none' }], { duration: 380 }); } }, 130); }
  function hoverOut() { clearTimeout(hoverTimer); hoverTimer = setTimeout(() => leavePreview(true), 90); }
  function leavePreview(back) { clearTimeout(hoverTimer); if (!P.near) return; const p = P.near; P.near = null; if (back && !P.speed && !S.draft) { inkKey = '?'; liveKey = '?'; P.seek(p.t); } }

  /* ---------- Viết ghi chú ---------- */
  function openDraft(o) {
    o = o || {}; if (!usable()) return askVideo(); if (S.draft) { $('dText').focus(); return; } leavePreview(false); P.pause(); const sec = P.t; S.draft = Object.assign({ id: null, t: sec, t2: null, cat: S.cat, text: '', strokes: [], back: false }, o.note); fillDraft(); document.body.classList.add('drafting'); $('dErr').textContent = '';
    renderList(); renderReel(); inkKey = '?'; paint();
    if (window.innerWidth < 1024) window.scrollTo(0, document.querySelector('.table').offsetTop);
    grease($('ring'), [C.loop(0.5, 0.5, 0.455, 0.4, 1 + Math.floor(Math.random() * 1e6), 1.14)], { W: 300, H: 84, w: 5.5, play: true, ms: 430 });
    document.querySelectorAll('.wax').forEach((w) => { if (w.getClientRects().length) wax(w, true); });
    const box = $('draft'), flag = flagEls.get('draft'); if (flag && !o.note) plant('draft', 90);
    if (!M.reduced) { const b = box.getBoundingClientRect(), a = (flag || $('tc')).getBoundingClientRect(); if (a.width && b.width) { M.run(box, [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`, opacity: 0.2 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: o.note ? 0 : 170, easing: M.ease.out }); M.stagger(box.children, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: o.note ? 160 : 360, each: 25 }); } }
    if (!o.quiet && !coarse) $('dText').focus({ preventScroll: true });
  }
  function fillDraft() { const d = S.draft; $('draft').hidden = !d; if (!d) return; $('draft').style.setProperty('--c', PAPER[tone(d.by || S.me.id)]); $('draftT').textContent = t(d.id ? 'editTitle' : 'draftTitle'); $('dFrom').value = tc(d.t); $('dTo').value = d.t2 == null ? '' : tc(d.t2); if ($('dText').value !== d.text) $('dText').value = d.text; document.querySelectorAll('input[name=cat]').forEach((x) => { x.checked = x.value === d.cat; }); drawCount(); }
  function drawCount() { const n = S.draft ? S.draft.strokes.length : 0; $('dDraw').textContent = n ? t('drawn', { n }) : t('drawHint'); $('dUndo').hidden = $('dClear').hidden = !n; }
  const draftErr = (msg, el) => { $('dErr').textContent = msg; for (const x of ['dFrom', 'dTo', 'dText']) $(x).toggleAttribute('aria-invalid', false); if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); } };
  /** Đọc hai ô timecode. Trả false khi sai. */
  function readSpan() {
    const d = S.draft, a = $('dFrom').value.trim(), b = $('dTo').value.trim(), fa = C.fromTC(a, S.rate), fb = b ? C.fromTC(b, S.rate) : null, ex = C.toTC(Math.min(lastFrame(), Math.round(C.fps(S.rate) * 5) + 12), S.rate);
    if (fa == null) { draftErr(t('tcBad', { ex }), $('dFrom')); return false; } if (b && fb == null) { draftErr(t('tcBad', { ex }), $('dTo')); return false; } if (fb != null && fb <= fa) { draftErr(t('endBad'), $('dTo')); return false; }
    const top = lastFrame(); if (fa !== fr(d.t)) d.t = C.timeOf(Math.min(top, fa), S.rate); d.t2 = fb == null || Math.min(top, fb) <= fr(d.t) ? null : fb === (d.t2 == null ? -1 : fr(d.t2)) ? d.t2 : C.timeOf(Math.min(top, fb), S.rate); draftErr(''); return true;
  }
  function closeDraft() { S.draft = null; document.body.classList.remove('drafting'); $('draft').hidden = true; $('ring').classList.remove('on'); inkKey = '?'; }
  function saveDraft() {
    const d = S.draft; if (!d) return; d.text = $('dText').value.trim(); if (!readSpan()) return; if (!d.text && !d.strokes.length) return draftErr(t('needText'), $('dText'));
    ensureMe(); const now = Date.now(), from = $('draft').getBoundingClientRect(); let id = d.id;
    if (id) S.notes = S.notes.map((n) => (n.id === id ? Object.assign({}, n, { t: d.t, t2: d.t2, cat: d.cat, text: d.text, key: n.key && d.text === t(n.key) ? n.key : undefined, strokes: d.strokes, up: now }) : n)); else { id = C.uid(); S.notes = S.notes.concat({ id, by: S.me.id, t: d.t, t2: d.t2, cat: d.cat, text: d.text, strokes: d.strokes, done: false, at: now, up: now }); }
    S.notes.sort(C.byTime); S.cat = d.cat; closeDraft(); S.hide.delete(S.me.id); S.sel = id; slide(() => { renderList(); renderReel(); }, id); keepProject();
    const r = rowsById.get(id); if (r && r.el.isConnected) { r.el.scrollIntoView({ block: 'nearest' }); if (!M.reduced) { const b = r.el.getBoundingClientRect(); r.el.style.zIndex = 3; M.run(r.el, [{ transform: `translateY(${from.top - b.top}px)`, backgroundColor: '#ffffff' }, { transform: 'none' }], { duration: 480, easing: M.ease.soft }).finished.then(() => { r.el.style.zIndex = ''; }).catch(() => {}); } const g = r.el.querySelector('.go'); if (g && !coarse && document.activeElement === document.body) g.focus({ preventScroll: true }); }
  }
  function cancelDraft() { const d = S.draft; if (!d) return; d.text = $('dText').value; const full = !d.id && (d.text.trim() || d.strokes.length); closeDraft(); slide(() => { renderList(); renderReel(); }); if (full) toast(t('deleted'), t('undo'), () => { if (!S.draft) openDraft({ note: d }); }); }
  function setEnd() { const d = S.draft; if (!d) return; if (fr(P.t) <= fr(d.t)) return draftErr(t('endBad')); d.t2 = P.t; $('dTo').value = tc(d.t2); draftErr(''); renderReel(); }
  function setCat(c) { if (S.draft) { S.draft.cat = c; fillDraft(); } else if (S.sel && S.notes.some((n) => n.id === S.sel)) { const back = snap(); S.notes = S.notes.map((n) => (n.id === S.sel ? Object.assign({}, n, { cat: c, up: Date.now() }) : n)); renderList(); keepProject(); toast(t('catSet', { cat: t(c) }), t('undo'), () => unsnap(back)); } S.cat = c; }
  function ensureMe() { if (!rev(S.me.id)) S.reviewers.push({ id: S.me.id, name: S.me.name, c: freeTone() }); }
  function editNote(id) { const n = S.notes.find((x) => x.id === id); if (!n) return; if (!usable()) return askVideo(); if (S.draft) cancelDraft(); P.pause(); P.seek(n.t, true); openDraft({ note: { id, by: n.by, t: n.t, t2: n.t2, cat: n.cat, text: noteText(n), strokes: n.strokes.slice() } }); }
  function toggleDone(id) { S.notes = S.notes.map((n) => (n.id === id ? Object.assign({}, n, { done: !n.done }) : n)); slide(() => { renderList(); renderReel(); }); keepProject(); const r = rowsById.get(id); if (r && r.el.isConnected && r.el.contains(document.activeElement) === false && document.activeElement === document.body && !coarse) r.el.querySelector('.tick').focus({ preventScroll: true }); }
  function removeNote(id) { const back = snap(); S.notes = S.notes.filter((n) => n.id !== id); if (S.sel === id) S.sel = null; slide(() => { renderList(); renderReel(); }); keepProject(); toast(t('deleted'), t('undo'), () => unsnap(back)); }

  /* ---------- Vẽ lên hình ---------- */
  (function () {
    const ink = $('ink'); let st = null;
    const at = (e, b) => { const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height, now = e.timeStamp || Date.now(); let p = 0.5; if (e.pointerType === 'pen' && e.pressure) p = 0.15 + e.pressure * 0.8; else if (st && st.p.length) { const l = st.p[st.p.length - 1], v = Math.hypot(x - l[0], y - l[1]) / Math.max(4, now - st.at) * 1000; p = l[2] * 0.7 + 0.3 * Math.max(0.2, Math.min(0.85, 0.85 - v * 0.22)); } if (st) st.at = now; return [x, y, p]; };
    const live = () => { if (!st.path) { st.g = s('g', { color: ONFILM[tone((S.draft && S.draft.by) || S.me.id)] }); st.path = s('path', { fill: 'currentColor' }); st.g.append(st.path); ink.append(st.g); } const ar = arOf(); st.path.setAttribute('d', C.pencil(st.p, { W: 1000, H: 1000 / ar, w: st.w * 1000, seed: st.seed }).d); };
    ink.addEventListener('pointerdown', (e) => { if (e.button > 0 || !P.dur || (st && st.id !== e.pointerId)) return; const b = ink.getBoundingClientRect(); if (!b.width) return; st = null; const p = at(e, b); st = { id: e.pointerId, b, x: e.clientX, y: e.clientY, at: e.timeStamp || Date.now(), p: [p], w: Math.min(0.02, Math.max(0.004, 6 / b.width)), seed: C.hash('draft') + (S.draft ? S.draft.strokes.length : 0), on: !!S.draft, touch: e.pointerType === 'touch' }; if (st.on) { e.preventDefault(); if (ink.setPointerCapture) ink.setPointerCapture(e.pointerId); live(); } });
    ink.addEventListener('pointermove', (e) => { if (!st || st.id !== e.pointerId) return; if (!st.on) { if (st.touch || Math.hypot(e.clientX - st.x, e.clientY - st.y) < 5) return; st.on = true; openDraft({ quiet: true }); if (ink.setPointerCapture) ink.setPointerCapture(e.pointerId); } const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const x of ev.length ? ev : [e]) st.p.push(at(x, st.b)); live(); });
    const end = (e) => { if (!st || st.id !== e.pointerId) return; const k = st; st = null; if (!k.on) { if (e.type === 'pointerup' && Math.hypot(e.clientX - k.x, e.clientY - k.y) < 8) P.toggle(); return; } if (!S.draft) { if (k.g) k.g.remove(); return; } S.draft.strokes = S.draft.strokes.concat({ w: Math.round(k.w * 1e4) / 1e4, p: C.simplify(k.p) }); inkKey = '?'; paint(); drawCount(); draftErr(''); if (!coarse && document.activeElement !== $('dText')) $('dText').focus({ preventScroll: true }); };
    ink.addEventListener('pointerup', end); ink.addEventListener('pointercancel', end);
  })();
  $('dUndo').addEventListener('click', () => { if (!S.draft) return; S.draft.strokes = S.draft.strokes.slice(0, -1); inkKey = '?'; paint(); drawCount(); });
  $('dClear').addEventListener('click', () => { if (!S.draft) return; const old = S.draft.strokes, d = S.draft; d.strokes = []; inkKey = '?'; paint(); drawCount(); toast(t('clearStrokes'), t('undo'), () => { if (S.draft === d) { d.strokes = old; inkKey = '?'; paint(); drawCount(); } }); });

  /* ---------- Mở video ---------- */
  let loadTok = 0, url = '';
  
  const readAs = (blob, how) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r[how](blob); });
  const usable = () => P.dur > 0 && !['loading', 'fail', 'drop'].includes(S.stage);
  function stage(v) { S.stage = v; const f = $('frame'); f.dataset.stage = v; const off = !usable(); for (const k of ['back1', 'next1', 'play']) $(k).disabled = off; $('mute').disabled = !P.media; document.querySelectorAll('[data-act=note]').forEach((b) => { b.disabled = off; }); $('fps').disabled = v === 'loading'; }
  function leader(n, k) { $('loadN').textContent = n; $('loadP').textContent = t('load' + n); $('sweep').style.strokeDashoffset = String(100 - Math.round((k == null ? 1 : k) * 100)); if (k === 0 || k == null) M.run($('loadN'), [{ transform: 'scale(1.18)', opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 260 }); }
  const isVideo = (f) => /^video\//.test(f.type) || /\.(mp4|m4v|mov|webm|mkv|avi|mxf|mts|m2ts|wmv|3gp|ogv)$/i.test(f.name);
  function waitFor(names, ms) { return new Promise((ok) => { const done = (v) => { clearTimeout(tm); names.forEach((n) => video.removeEventListener(n, on)); ok(v); }, on = (e) => done(e.type), tm = setTimeout(() => done('timeout'), ms); names.forEach((n) => video.addEventListener(n, on)); }); }
  async function openVideo(file) {
    if (!isVideo(file)) return notice('type', 'bad', t('badType', { file: file.name })); if (S.draft) cancelDraft(); leavePreview(false); P.pause(); const tok = ++loadTok; P.media = false; S.failInfo = null; stage('loading'); leader(3, 0.15); 
    let info = null; try { info = await C.readMp4((a, b) => readAs(file.slice(a, b), 'readAsArrayBuffer'), file.size); } catch (e) { info = null; } if (tok !== loadTok) return; leader(3, 1); leader(2, 0);
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(file); const wait = waitFor(['loadedmetadata', 'error'], 30000); video.src = url; try { video.load(); } catch (e) { /* bỏ qua */ } const got = await wait; if (tok !== loadTok) return;
    if (got !== 'loadedmetadata' || !video.videoWidth) return showFail({ name: file.name, codec: info && info.codecName });
    leader(2, 0.6); if (video.readyState < 2) { await waitFor(['loadeddata', 'error'], 4000); if (tok !== loadTok) return; if (video.error) return showFail({ name: file.name, codec: info && info.codecName }); }
    if (!Number.isFinite(video.duration)) { try { video.currentTime = 1e7; } catch (e) { /* bỏ qua */ } await waitFor(['durationchange', 'error'], 4000); if (tok !== loadTok) return; if (!Number.isFinite(video.duration)) return showFail({ name: file.name, codec: info && info.codecName }); }
    let rate = info && info.rate, from = rate ? (info.sure ? 'file' : 'guess') : null; if (!rate) { leader(1, 0); const r = await probe(tok); if (tok !== loadTok) return; if (r) { rate = r.id; from = r.sure ? 'play' : 'guess'; } }
    leader(1, 1); const meta = { name: file.name, size: file.size, duration: video.duration, width: video.videoWidth, height: video.videoHeight }; try { video.currentTime = 0; } catch (e) { /* bỏ qua */ }
    unnotice('fps', 'type', 'other', 'restored'); if (S.mode === 'sample') wipe('real'); const cmp = S.notes.length && S.video ? C.compareVideo(S.video, meta) : null, was = S.video;
    P.media = true; P.dur = meta.duration; P.t = 0; S.video = meta; const keepRate = S.notes.length && cmp && cmp.level !== 'other' && !rate; if (!keepRate) { S.rate = rate || '30'; S.from = from || 'guess'; }
    stage('media'); renderAll(); keepProject(); M.run(video, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
    if (info && info.vfr) notice('fps', 'warn', t('vfr')); else if (!rate && !keepRate) notice('fps', 'warn', info && info.fps ? t('fpsOdd', { n: (Math.round(info.fps * 100) / 100).toLocaleString(S.lang === 'en' ? 'en' : 'vi'), r: C.rate(S.rate).label }) : t('fpsUnknown', { r: C.rate(S.rate).label }));
    if (cmp && cmp.level === 'other') notice('other', 'bad', t('otherOpen', { name: was.name, a: C.clock(was.duration), b: C.clock(meta.duration) }), [[t('keepNotes'), () => unnotice('other')], [t('newList'), () => { unnotice('other'); restart(); }]]); else if (cmp && cmp.level === 'copy') notice('other', 'info', t('copyVideo', { name: was.name, a: C.clock(was.duration) }), [[t('ok'), () => unnotice('other')]]);
  }
  /** Phát tắt tiếng một đoạn ngắn để đo khoảng cách giữa các khung. */
  function probe(tok) { if (!hasRvfc) return Promise.resolve(null); return new Promise((ok) => { const T = [], mu = video.muted; let end = false; const stop = () => { if (end) return; end = true; clearTimeout(tm); try { video.pause(); } catch (e) { /* bỏ qua */ } video.muted = mu; ok(C.detectRate(T)); }, tm = setTimeout(stop, 3500), cb = (n, m) => { if (end) return; if (tok !== loadTok) return stop(); T.push(m.mediaTime); leader(1, Math.max(0.01, T.length / 48)); if (T.length >= 48) stop(); else video.requestVideoFrameCallback(cb); }; video.requestVideoFrameCallback(cb); video.muted = true; const p = video.play(); if (p && p.catch) p.catch(stop); }); }
  function unloadVideo() { P.media = false; try { video.removeAttribute('src'); video.load(); } catch (e) { /* bỏ qua */ } if (url) { URL.revokeObjectURL(url); url = ''; } }
  function showFail(o) { o = o || { name: S.video && S.video.name }; loadTok++; P.pause(); P.media = false; S.failInfo = o; stage('fail'); renderFail(); }
  function goBack() { loadTok++; unloadVideo(); S.failInfo = null; if (S.mode === 'sample') P.dur = Scene.DUR; settle(); }
  function renderFail() { const o = S.failInfo; if (!o) return; $('failP').textContent = o.codec && !/^H\.264$/.test(o.codec) ? t('failCodec', { codec: o.codec }) : t('failPlain'); $('failAsk').value = t('failAsk', { name: o.name || 'video' }); }
  function askVideo() { if (S.stage === 'fail') return $('failPick').focus(); if (S.stage === 'loading') return; M.run($('drop'), [{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 260 }); $('dropPick').focus(); }
  /** Chọn cảnh đúng theo dữ liệu đang có khi không có file video. */
  function settle() { P.media = false; if (S.mode !== 'sample') P.dur = S.video && S.video.duration ? S.video.duration : 0; P.t = Math.min(P.t, P.dur); stage(S.mode === 'sample' ? 'sample' : P.dur ? 'missing' : 'drop'); renderAll(); }

  /* ---------- Mở, gộp, lưu file góp ý ---------- */
  async function openNotes(files) {
    if (S.draft) cancelDraft(); const names = []; let added = 0, up = 0, same = 0, skip = 0; const fresh = [];
    for (const f of files) { const why = async () => { if (f.size > 2e7) return { ok: false, why: 'big' }; try { return C.unpack(await readAs(f, 'readAsText')); } catch (e) { return { ok: false, why: 'json' }; } }, j = await why(), key = 'f:' + f.name;
      if (!j.ok) { notice(key, 'bad', t({ empty: 'badEmpty', json: 'badJson', app: 'badApp', newer: 'badNewer', none: 'badNone', big: 'badBig' }[j.why], { file: f.name })); continue; } unnotice(key);
      const put = () => { if (S.mode === 'sample') wipe('real'); if (!S.video || (!P.dur && !P.media)) { S.video = j.video && j.video.duration ? j.video : { name: (j.video && j.video.name) || f.name, size: 0, duration: Math.max(...j.notes.map((n) => n.t2 || n.t)) + 5, width: (j.video && j.video.width) || 0, height: (j.video && j.video.height) || 0 }; if (j.rate) { S.rate = j.rate; S.from = 'notes'; } P.t = 0; P.dur = S.video.duration; stage('missing'); }
        const mine = j.reviewers.find((r) => r.id === S.me.id); if (mine && mine.name && !S.me.name) { S.me.name = mine.name; $('me').value = mine.name; saveMe(); }
        const r = C.merge(S, j); S.notes = r.notes; r.reviewers.forEach((x) => { const o = rev(x.id); if (o) { if (!o.name) o.name = x.name; } else S.reviewers.push({ id: x.id, name: x.name, c: freeTone() }); }); return r; };
      const cmp = S.mode === 'sample' || !S.video ? { level: 'same' } : C.compareVideo(j.video, S.video);
      if (cmp.level === 'other') { notice(key, 'bad', t('otherVideo', { file: f.name, name: j.video.name, a: C.clock(j.video.duration), b: C.clock(S.video.duration) }), [[t('mergeAnyway'), () => { unnotice(key); const back = snap(), r = put(); after(r.fresh); toast(t('merged', { n: r.added, who: who(j) }), t('undo'), () => unsnap(back)); }], [t('skipFile'), () => unnotice(key)]]); continue; }
      if (cmp.level === 'copy') notice(key, 'info', t('copyVideo', { name: j.video.name, a: C.clock(j.video.duration) }), [[t('ok'), () => unnotice(key)]]);
      const r = put(); added += r.added; up += r.updated; same += r.same; skip += j.skipped; fresh.push(...r.fresh); if (r.added) names.push(who(j)); }
    if (added || up || same) after(fresh); if (skip) notice('skip', 'warn', t('skipped', { n: skip }));
    if (added) toast(t('merged', { n: added, who: [...new Set(names)].join(', ') }) + (up ? '. ' + t('mergedUp', { n: up }) : '')); else if (up) toast(t('mergedUp', { n: up })); else if (same) toast(t('mergedSame'));
  }
  const who = (j) => j.reviewers.filter((r) => j.notes.some((n) => n.by === r.id)).map((r) => r.name || t('noname')).join(', ');
  function after(fresh) { S.sel = null; slide(() => renderAll()); fresh.slice(0, 24).forEach((id, i) => plant(id, i * 45)); keepProject(); }
  const plain = () => ({ video: S.video, rate: S.rate, reviewers: S.reviewers.map((r) => ({ id: r.id, name: r.key ? t(r.key) : r.name })), notes: S.notes.map((n) => (n.key ? Object.assign({}, n, { text: t(n.key), key: undefined }) : n)) });
  function download(name, text, type) { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  function saveFile() {
    if (S.draft) { saveDraft(); if (S.draft) return; } if (!S.notes.length) return toast(t('nothingToSave')); const mine = S.notes.some((n) => n.by === S.me.id); if (mine && !S.me.name.trim()) { $('meErr').textContent = t('nameNeed'); $('me').setAttribute('aria-invalid', 'true'); $('me').scrollIntoView({ block: 'center' }); $('me').focus(); return; }
    const solo = [...new Set(S.notes.map((n) => n.by))], name = `gop-y_${C.slug(C.baseName(S.video && S.video.name), 40)}${solo.length === 1 ? '_' + C.slug(revName(rev(solo[0])), 24) : ''}.json`; download(name, JSON.stringify(C.pack(plain())), 'application/json'); toast(t('savedFile', { file: name }));
  }

  /* ---------- Xuất ---------- */
  const EXT = { premiere: ['xml', 'application/xml'], resolve: ['edl', 'text/plain'], srt: ['srt', 'application/x-subrip'], csv: ['csv', 'text/csv'], text: ['txt', 'text/plain'] };
  function exportText() {
    const f = S.fmt, all = plain(), o = Object.assign(all, { notes: all.notes.filter((n) => !($('exOpen').checked && n.done)), start: S.starts[f], title: `${t('title')}: ${C.baseName(S.video && S.video.name)}`, labels: { cat: { urgent: t('urgent'), fix: t('fix'), praise: t('praise') }, noname: t('noname'), drawing: t('drawing'), csv: t('csvHead').split('|'), yes: t('yes'), head: t('head'), unit: t('unit'), to: t('to') } });
    if (!o.notes.length) return { text: '', none: true }; if (f === 'premiere') return { text: C.toXmeml(o) }; if (f === 'resolve') return C.toEdl(o); if (f === 'srt') return { text: C.toSrt(o) }; if (f === 'csv') return { text: C.toCsv(o) }; return { text: C.toText(o) };
  }
  const exName = () => `marker_${C.slug(C.baseName(S.video && S.video.name), 40)}.${EXT[S.fmt][0]}`;
  function renderExport() {
    const f = S.fmt, bad = f !== 'srt' && C.fromTC(S.starts[f], S.rate) == null; $('exHow').textContent = t('how' + f[0].toUpperCase() + f.slice(1)); $('exStartBox').hidden = f === 'srt'; if (document.activeElement !== $('exStart')) $('exStart').value = f === 'srt' ? '' : S.starts[f]; $('exStart').toggleAttribute('aria-invalid', false); if (bad) $('exStart').setAttribute('aria-invalid', 'true');
    const r = bad ? { text: '' } : exportText(); $('exErr').textContent = bad ? t('tcBad', { ex: C.toTC(C.fromTC('01:00:00:00', S.rate), S.rate) }) : r.none ? t('exNone') : ''; $('exNote').textContent = r.moved ? t('exMoved', { n: r.moved }) : ''; $('exPrev').value = r.text.replace(/^\uFEFF/, ''); $('exDown').textContent = t('exDownload', { file: exName() }); $('exDown').disabled = $('exCopy').disabled = !r.text; $('exSaid').textContent = '';
    document.querySelectorAll('input[name=fmt]').forEach((x) => { x.checked = x.value === f; });
  }
  function openDlg(d) { if (d.open) return; d.showModal(); M.run(d, [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 320 }); }
  async function copy(text, area) { try { await navigator.clipboard.writeText(text); return true; } catch (e) { area.focus(); area.select(); try { return !!(document.execCommand && document.execCommand('copy')); } catch (x) { return false; } } }

  /* ---------- Thông báo ---------- */
  function notice(id, level, text, acts) { unnotice(id); const list = acts || [[t('close'), () => unnotice(id)]]; const el = h('div', { class: 'notice ' + level, 'data-n': id }, h('p', {}, text), h('div', { class: 'row' }, list.map((a) => h('button', { type: 'button', class: acts ? 'btn' : 'link', on: { click: a[1] } }, a[0])))); $('notices').append(el); M.run(el, [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 260 }); }
  function unnotice(...ids) { for (const e of [...$('notices').children]) if (ids.includes(e.dataset.n)) e.remove(); }
  let toastTimer = 0;
  function toast(text, label, fn) { clearTimeout(toastTimer); $('toastT').textContent = text; $('toastB').textContent = label || t('close'); $('toastB').onclick = () => { $('toast').hidden = true; if (fn) fn(); }; $('toast').hidden = false; M.run($('toast'), [{ opacity: 0, transform: 'translate(-50%,24px)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 280 }); toastTimer = setTimeout(() => { $('toast').hidden = true; }, fn ? 9000 : 6000); }

  /* ---------- Lưu tạm, mẫu, làm mới ---------- */
  const saveMe = () => store.set('gyv.me', JSON.stringify(S.me));
  let keepTimer = 0; function keepProject() { clearTimeout(keepTimer); keepTimer = setTimeout(keepNow, 150); }
  function keepNow() { clearTimeout(keepTimer); if (S.mode !== 'real') return; const ok = store.set('gyv.project', JSON.stringify(Object.assign(C.pack(S), { from: S.from, tones: S.reviewers.map((r) => [r.id, r.c]) }))); if (!ok) { if (S.notes.length && !S.warned) { S.warned = true; notice('store', 'warn', t('noStore')); } } }
  function loadKept() {
    const raw = store.get('gyv.project'); if (!raw) return false; let j; try { j = JSON.parse(raw); } catch (e) { return false; } if (!j || j.app !== 'gop-y-video') return false; const u = C.unpack(raw), tones = new Map(Array.isArray(j.tones) ? j.tones : []); S.mode = 'real'; S.video = u.ok ? u.video : null; if (C.isRate(j.rate)) S.rate = j.rate; S.from = ['file', 'play', 'user', 'notes', 'guess'].includes(j.from) ? j.from : 'notes';
    if (u.ok) { S.notes = u.notes; S.reviewers = []; u.reviewers.forEach((r) => { const c = tones.get(r.id); S.reviewers.push({ id: r.id, name: r.name, c: Number.isInteger(c) && c >= 0 && c < 200 ? c : freeTone() }); }); if (!S.video || !S.video.duration) S.video = { name: (S.video && S.video.name) || 'video', size: 0, duration: Math.max(...S.notes.map((n) => n.t2 || n.t)) + 5, width: 0, height: 0 }; }
    return true;
  }
  const snap = () => ({ mode: S.mode, video: S.video, rate: S.rate, from: S.from, reviewers: S.reviewers.map((r) => Object.assign({}, r)), notes: S.notes.slice(), media: P.media });
  function unsnap(b) { if (S.draft) closeDraft(); S.mode = b.mode; S.reviewers = b.reviewers; S.notes = b.notes; if (b.media === P.media && P.media) renderAll(); else if (!P.media) { S.video = b.video; S.rate = b.rate; S.from = b.from; if (b.mode === 'sample') P.dur = Scene.DUR; settle(); } else renderAll(); keepProject(); }
  function wipe(mode) { S.mode = mode; S.notes = []; S.reviewers = []; S.hide.clear(); S.onlyOpen = false; S.sel = null; S.video = null; P.t = 0; P.dur = 0; }
  function restart() { if (S.draft) closeDraft(); P.pause(); leavePreview(false); const b = snap(), keep = P.media ? { v: S.video, d: P.dur, t: P.t } : null; wipe('real'); if (keep) { S.video = keep.v; P.dur = keep.d; P.t = keep.t; renderAll(); } else settle(); keepProject(); if (b.notes.length) toast(t('cleared'), t('undo'), () => unsnap(b)); }
  function loadSample() {
    wipe('sample'); S.failInfo = null; S.video = { name: 'mua-gio-mau.mp4', size: 0, duration: Scene.DUR, width: 1280, height: 720 }; S.rate = '24'; S.from = 'sample'; S.reviewers = ['p1', 'p2'].map((k, i) => ({ id: k, name: t(k), key: k, c: i })); S.notes = Scene.sampleNotes(C); P.media = false; P.dur = Scene.DUR; P.t = S.notes[0].t; S.sel = S.notes[0].id; stage('sample'); renderAll();
  }

  /* ---------- Vẽ lại toàn bộ ---------- */
  function applyLang() { document.documentElement.lang = S.lang; document.title = t('title'); document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); }); document.querySelectorAll('[data-ta]').forEach((e) => { e.setAttribute('aria-label', t(e.dataset.ta)); if (e.tagName === 'BUTTON') e.title = t(e.dataset.ta); }); document.querySelectorAll('[data-tp]').forEach((e) => { e.placeholder = t(e.dataset.tp); }); document.querySelectorAll('[data-tt]').forEach((e) => { e.title = t(e.dataset.tt); }); $('lang').setAttribute('aria-label', t('langLabel'));
    $('keylist').replaceChildren(...[[['Space'], 'kSpace'], [['J', 'K', 'L'], 'kJkl'], [['←', '→'], 'kArrow'], [['Shift', '←', '→'], 'kShift'], [['N'], 'kN'], [['1', '2', '3'], 'kCat'], [['O'], 'kO'], [['Esc'], 'kEsc']].map(([k, d]) => h('div', {}, h('dt', {}, k.map((x) => h('kbd', {}, x))), h('dd', {}, t(d))))); }
  function playUi() { const on = !!P.speed; icon(on ? 'pause' : 'play', $('play').querySelector('svg')); $('play').setAttribute('aria-label', t(on ? 'pause' : 'play')); $('play').title = t(on ? 'pause' : 'play'); $('speed').textContent = on && P.speed !== 1 ? (P.speed < 0 ? '\u2212' : '') + t('speed', { n: Math.abs(P.speed) }) : ''; }
  function muteUi() { icon(video.muted ? 'muted' : 'sound', $('mute').querySelector('svg')); $('mute').setAttribute('aria-label', t(video.muted ? 'unmute' : 'mute')); $('mute').title = t(video.muted ? 'unmute' : 'mute'); }
  function renderHead() { const v = S.video; $('vName').textContent = S.mode === 'sample' ? t('sampleName') : v ? v.name : t('noVideo'); $('vName').title = $('vName').textContent; $('vMeta').textContent = v ? C.clock(v.duration) : ''; $('fps').value = S.rate; $('fpsFrom').textContent = v ? t('fps' + S.from[0].toUpperCase() + S.from.slice(1)) : ''; $('sampleBar').hidden = S.mode !== 'sample'; document.documentElement.style.setProperty('--ar', arOf().toFixed(4));
    const miss = S.stage === 'missing'; $('dropH').textContent = t(miss ? 'missingTitle' : 'dropTitle'); $('dropP').textContent = miss && v ? t('missingText', { name: v.name, time: C.clock(v.duration) }) : t('dropText'); $('dropSample').hidden = miss; }
  function renderAll() { applyLang(); renderHead(); playUi(); muteUi(); fillDraft(); renderList(); inkKey = '?'; renderReel(); renderFail(); if ($('exportDlg').open) renderExport(); }
  /** Nút ghi chú: tô kín bằng bốn lượt chì, đầu nét so le như tô tay. */
  function wax(svg, play) { const a = svg.closest('.thumb') ? 5 : 11, row = (y, x1, x2, d) => { const p = []; for (let i = 0; i <= 5; i++) p.push([x1 + (x2 - x1) * (d ? 1 - i / 5 : i / 5), y + (i % 2 ? 0.02 : -0.02), 0.5]); return p; }; grease(svg, [row(0.2, 0.035, 0.975), row(0.41, 0.012, 0.955, 1), row(0.62, 0.03, 0.99), row(0.81, 0.018, 0.965, 1)], { W: 400, H: 64, w: 21, seed: a, edge: true, rough: 0.7, play, ms: 95 }); }

  /* ---------- Nối nút và phím ---------- */
  function wire() {
    const on = (id, ev, fn) => $(id).addEventListener(ev, fn);
    document.querySelectorAll('svg[data-i]').forEach((e) => icon(e.dataset.i, e)); C.RATES.forEach((r) => $('fps').append(h('option', { value: r.id }, r.label + ' fps')));
    document.querySelectorAll('.bar button,.keys button').forEach((b) => b.addEventListener('click', tapped));
    for (const id of ['openVideo', 'dropPick', 'failPick']) on(id, 'click', () => $('videoInput').click()); on('openNotes', 'click', () => $('notesInput').click());
    on('videoInput', 'change', (e) => { const f = e.target.files[0]; if (f) openVideo(f); e.target.value = ''; }); on('notesInput', 'change', (e) => { const f = [...e.target.files]; if (f.length) openNotes(f); e.target.value = ''; });
    on('play', 'click', P.toggle); on('back1', 'click', () => P.step(-1)); on('next1', 'click', () => P.step(1)); on('mute', 'click', () => { video.muted = !video.muted; muteUi(); });
    document.querySelectorAll('[data-act=note]').forEach((b) => b.addEventListener('click', (e) => { tapped(e); openDraft(); }));
    on('fps', 'change', (e) => { S.rate = e.target.value; S.from = 'user'; unnotice('fps'); renderAll(); keepProject(); }); // ghi chú giữ theo giây nên đổi fps không làm lệch chỗ
    on('lang', 'click', () => { S.lang = S.lang === 'vi' ? 'en' : 'vi'; store.set('gyv.lang', S.lang); if (S.draft) S.draft.text = $('dText').value; M.scene(renderAll); });
    on('me', 'input', (e) => { S.me.name = e.target.value; $('meErr').textContent = ''; e.target.removeAttribute('aria-invalid'); const r = rev(S.me.id); if (r) { r.name = S.me.name.trim(); } saveMe(); }); on('me', 'change', () => { renderList(); renderReel(); keepProject(); });
    on('onlyOpen', 'change', (e) => { S.onlyOpen = e.target.checked; slide(() => { renderList(); renderReel(); }); }); on('clearFilter', 'click', () => { S.hide.clear(); S.onlyOpen = false; slide(() => { renderList(); renderReel(); }); });
    on('clearSample', 'click', restart); on('restart', 'click', restart); on('loadStop', 'click', goBack); on('failBack', 'click', goBack); on('dropSample', 'click', () => { const b = snap(); loadSample(); if (b.notes.length) toast(t('cleared'), t('undo'), () => unsnap(b)); });
    on('draft', 'submit', (e) => { e.preventDefault(); saveDraft(); }); on('dCancel', 'click', cancelDraft); on('dEnd', 'click', setEnd);
    on('dText', 'input', (e) => { if (S.draft) S.draft.text = e.target.value; if ($('dErr').textContent) draftErr(''); }); on('dText', 'keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229 && !coarse) { e.preventDefault(); saveDraft(); } });
    for (const id of ['dFrom', 'dTo']) on(id, 'change', () => { if (!S.draft) return; const a = fr(S.draft.t); if (readSpan()) { fillDraft(); renderReel(); if (id === 'dFrom' && fr(S.draft.t) !== a) P.seek(S.draft.t, true); } });
    document.querySelectorAll('input[name=cat]').forEach((x) => x.addEventListener('change', () => { if (S.draft) S.draft.cat = x.value; }));
    on('saveFile', 'click', saveFile); on('saveMini', 'click', saveFile); on('exportBtn', 'click', () => { if (S.draft) { saveDraft(); if (S.draft) return; } renderExport(); openDlg($('exportDlg')); }); on('keysBtn', 'click', () => openDlg($('keysDlg')));
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close())); document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
    document.querySelectorAll('input[name=fmt]').forEach((x) => x.addEventListener('change', () => { S.fmt = x.value; renderExport(); })); on('exOpen', 'change', renderExport); on('exStart', 'input', (e) => { S.starts[S.fmt] = e.target.value.trim(); renderExport(); });
    on('exDown', 'click', () => { const r = exportText(); if (!r.text) return; download(exName(), r.text, EXT[S.fmt][1] + ';charset=utf-8'); $('exSaid').textContent = t('downloaded', { file: exName() }); }); on('exCopy', 'click', async () => { const ok = await copy($('exPrev').value, $('exPrev')); $('exSaid').textContent = t(ok ? 'copied' : 'copyFail'); });
    on('failCopy', 'click', async () => { const ok = await copy($('failAsk').value, $('failAsk')); toast(t(ok ? 'copied' : 'copyFail')); });

    /* Kéo trên dải phim để tua */
    const reel = $('reel'), sec = (e) => { const b = $('flags').getBoundingClientRect(); return b.width ? Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * P.dur : 0; }; let drag = false, resume = 0;
    reel.addEventListener('pointerdown', (e) => { if (!P.dur || e.button > 0 || e.target.closest('.flag') || (e.pointerType === 'touch' && !e.target.closest('.track'))) return; drag = true; resume = P.speed; leavePreview(false); P.pause(); if (reel.setPointerCapture) reel.setPointerCapture(e.pointerId); P.seek(sec(e)); });
    reel.addEventListener('pointermove', (e) => { if (drag) P.seek(sec(e)); if (e.pointerType === 'touch' || !P.dur) return; const g = $('ghostTc'), x = sec(e); g.hidden = !e.target.closest('.track,.head') && !drag; g.textContent = tc(x); g.style.left = Math.min(97, Math.max(3, x / P.dur * 100)) + '%'; }); const stop = () => { if (drag && resume > 0) P.go(resume); drag = false; }; reel.addEventListener('pointerup', stop); reel.addEventListener('pointercancel', stop); reel.addEventListener('pointerleave', () => { $('ghostTc').hidden = true; });

    /* Thả file vào bất cứ đâu */
    let depth = 0; const files = (e) => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files'); window.addEventListener('dragenter', (e) => { if (files(e)) { depth++; $('veil').hidden = false; } }); window.addEventListener('dragleave', (e) => { if (files(e) && --depth <= 0) { depth = 0; $('veil').hidden = true; } }); window.addEventListener('dragover', (e) => { if (files(e)) e.preventDefault(); });
    window.addEventListener('drop', (e) => { if (!files(e)) return; e.preventDefault(); depth = 0; $('veil').hidden = true; take([...e.dataTransfer.files]); });

    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; const el = e.target, typing = el.matches && el.matches('input:not([type=checkbox]):not([type=radio]),textarea,select'); if (e.key === 'Escape' && S.draft && !e.isComposing) { e.preventDefault(); return cancelDraft(); } if (typing) return;
      const k = /^Key[JKLNO]$/.test(e.code) && !/^[a-z]$/i.test(e.key) ? e.code.slice(3).toLowerCase() : e.key.toLowerCase(), btn = el.matches && el.matches('button,input'), rep = e.repeat, step = Math.round(C.fps(S.rate));
      const act = { ' ': () => !rep && P.toggle(), j: () => !rep && P.shuttle(-1), k: () => P.pause(), l: () => !rep && P.shuttle(1), arrowleft: () => P.step(e.shiftKey ? -step : -1), arrowright: () => P.step(e.shiftKey ? step : 1), n: () => !rep && openDraft(), o: () => setEnd(), 1: () => setCat('urgent'), 2: () => setCat('fix'), 3: () => setCat('praise'), home: () => { P.pause(); P.seek(0); }, end: () => { P.pause(); P.seek(P.dur); } }[k];
      if (!act || (k === ' ' && btn) || (/^arrow/.test(k) && el.matches && el.matches('input[type=radio]'))) return; e.preventDefault(); act();
    });
    let rz = 0; window.addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(renderReel); }); window.addEventListener('pagehide', keepNow); document.addEventListener('visibilitychange', () => { if (document.hidden) keepNow(); });
  }
  function take(list) { const v = list.find(isVideo), j = list.filter((f) => /\.json$/i.test(f.name) || f.type === 'application/json'), bad = list.filter((f) => f !== v && !j.includes(f) && !isVideo(f)); if (bad.length) notice('type', 'bad', t('badType', { file: bad[0].name })); if (v) { const p = openVideo(v); if (j.length) p.then(() => openNotes(j)); return p; } if (j.length) return openNotes(j); }

  /* ---------- Khởi động ---------- */
  try { const m = JSON.parse(store.get('gyv.me') || 'null'); if (m && typeof m.id === 'string') S.me = { id: m.id.slice(0, 60), name: String(m.name || '').slice(0, 60) }; } catch (e) { /* bỏ qua */ }
  if (!S.me.id) { S.me.id = 'r' + C.uid(); saveMe(); } if (store.get('gyv.lang') === 'en') S.lang = 'en';
  wire(); $('me').value = S.me.name; drawScene = Scene.build($('scene')); document.querySelectorAll('.wax').forEach((w) => wax(w));
  grease($('markPen'), [[[0.01, 0.55, 0.3], [0.3, 0.35, 0.7], [0.62, 0.6, 0.5], [0.99, 0.3, 0.3]]], { W: 200, H: 40, w: 15, seed: 4 });
  grease($('headInk'), [[[0.52, 0.02, 0.9], [0.48, 0.3, 0.5], [0.53, 0.62, 0.55], [0.5, 0.985, 0.5]]], { W: 20, H: 130, w: 4.6, seed: 8 }); $('headInk').append(s('path', { d: 'M3 0L17.5 1L10.2 12Z', fill: 'currentColor' }));
  grease($('emptyInk'), [C.loop(0.32, 0.48, 0.27, 0.36, 21), ...C.arrow(0.95, 0.85, 0.66, 0.6, 2.5)], { W: 300, H: 120, w: 6, seed: 2 }); $('emptyInk').append(s('text', { x: 96, y: 66, 'text-anchor': 'middle', fill: '#15191c', 'font-size': 24, 'font-weight': 500, 'font-family': 'JetBrains Mono,monospace', 'letter-spacing': -1 }, '00:12:08'));
  if (loadKept()) { settle(); if (S.notes.length) notice('restored', 'info', t('restored', { n: S.notes.length })); } else loadSample();
  if (!M.reduced) { /* mở màn: dải phim kéo ra, đầu đọc trượt tới, cờ cắm xuống, danh sách trượt vào */
    M.run($('track'), [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 560, easing: M.ease.inOut }); M.run($('head'), [{ transform: 'translateX(0%)' }, { transform: `translateX(${pct(P.t)}%)` }], { duration: 620, easing: M.ease.inOut }); [...flagEls.keys()].slice(0, 20).forEach((id, i) => plant(id, 180 + i * 40)); M.stagger([...$('list').children].slice(0, 8), [{ opacity: 0, transform: 'translateX(28px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 160, each: 40 });
    if (S.stage === 'sample') setTimeout(() => { if (!P.speed && !S.draft && S.sel) renderInk(S.notes.filter((n) => n.id === S.sel), S.sel); }, 380);
  }
  window.GopYApp = { state: S, player: P, openVideo, openNotes, take, openDraft, saveDraft, select, exportText, keepNow };
})();
