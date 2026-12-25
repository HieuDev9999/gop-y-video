/* scene.js: đoạn phim mẫu 24 giây vẽ bằng SVG. Hình ở mỗi thời điểm chỉ phụ thuộc vào t, nên tua tới khung nào cũng ra đúng khung đó. MIT. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GopYScene = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DUR = 24, W = 1280, H = 720, NS = 'http://www.w3.org/2000/svg', S = Math.sin, C = Math.cos;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), out = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3), f = (n) => Math.round(n * 10) / 10;
  const kite = (t) => ({ x: 640 + t * 26 + S(t * 0.9) * 46, y: 196 + S(t * 1.3) * 24, a: 18 + S(t * 1.7) * 10 });
  const plate = (t) => ({ x: 846 - (t - 8) * 16, y: 292 });
  const logo = { x: 800, y: 230 };
  const el = (n, a, kids) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); (kids || []).forEach((k) => e.append(k)); return e; };
  const path = (d, fill, more) => el('path', Object.assign({ d, fill }, more));
  const line = (d, stroke, w, more) => el('path', Object.assign({ d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, more));
  const rect = (x, y, w, h, fill, more) => el('rect', Object.assign({ x, y, width: w, height: h, fill }, more));

  function build(svg) {
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.replaceChildren();
    /* Cảnh 1: thả diều trên đồng */
    const sun = el('circle', { cx: 980, cy: 210, r: 74, fill: '#f3ecd0' }), far = path('M-80 470C120 380 260 330 420 392S700 300 880 352S1180 300 1500 420V720H-80Z', '#9bb9bb'), mid = path('M-120 540C80 470 250 440 470 480S860 420 1060 470S1360 450 1560 520V720H-120Z', '#6b9a92');
    const rice = [], riceBox = el('g', {}); for (let r = 0; r < 4; r++) for (let i = 0; i < 40; i++) { const x = i * 34 - 20 + (r % 2) * 17, y = 590 + r * 42, p = line('', ['#86a763', '#74985a', '#5f8650', '#4d7346'][r], 5 + r); rice.push({ p, x, y, h: 52 + r * 12, r }); riceBox.append(p); }
    const tail = line('', '#24434f', 4), string = line('', '#f7f5ea', 2), body = el('g', {}, [path('M0-46L34 0L0 62L-34 0Z', '#f4efe0'), path('M0-46L34 0L0 0Z', '#24434f'), path('M0 62L-34 0L0 0Z', '#d9a63a'), line('M0-46V62M-34 0H34', '#24434f', 2.5)]);
    const kid = el('g', {}, [path('M-15 0L-11-44H11L15 0Z', '#e9ede6'), el('circle', { cx: 0, cy: -58, r: 13, fill: '#2b2f2c' }), line('M-6 0V34M7 0V34', '#2b3b40', 9), line('M8-36L30-58', '#e9ede6', 8)]);
    const one = el('g', {}, [rect(0, 0, W, H, '#c6dadb'), rect(0, 300, W, 420, '#dbe6df'), sun, far, mid, path('M-20 590C260 548 760 560 1300 580V720H-20Z', '#8fae69'), string, kid, tail, body, riceBox]);
    /* Cảnh 2: đạp xe qua ngõ tường vàng */
    const wall = el('g', {}), shutter = (x) => { const g = el('g', {}, [rect(x - 12, 188, 204, 268, '#f0dfb0'), rect(x, 200, 180, 244, '#2c4a44')]); for (const s of [0, 92]) { g.append(rect(x + s, 200, 88, 244, '#3f7566')); for (let i = 0; i < 9; i++) g.append(rect(x + s + 12, 214 + i * 25, 64, 11, '#335f54')); } return g; };
    wall.append(rect(-200, 0, 2000, 560, '#d9b45c'), rect(-200, 486, 2000, 74, '#b9903f'), rect(-200, 0, 2000, 64, '#7d4a35')); for (let i = 0; i < 52; i++) wall.append(rect(-200 + i * 38, 64, 30, 16, '#95593f', { rx: 8 }));
    wall.append(shutter(120), shutter(1120), shutter(1480), rect(520, 150, 250, 410, '#f0dfb0'), rect(540, 172, 210, 388, '#5b3a2c'), rect(552, 184, 90, 376, '#6f4a38'), rect(648, 184, 90, 376, '#6f4a38'), el('circle', { cx: 634, cy: 384, r: 6, fill: '#d9b45c' }), el('circle', { cx: 656, cy: 384, r: 6, fill: '#d9b45c' }));
    const num = el('text', { x: 846, y: 306, 'text-anchor': 'middle', fill: '#fff', 'font-size': 44, 'font-weight': 700, 'font-family': "'Space Grotesk',sans-serif" }); num.textContent = '72'; wall.append(rect(800, 260, 92, 64, '#23485f', { rx: 6 }), rect(806, 266, 80, 52, 'none', { rx: 4, stroke: '#fff', 'stroke-width': 2 }), num);
    const pot = (x) => { const g = el('g', {}, [path(`M${x - 34} 500H${x + 34}L${x + 24} 560H${x - 24}Z`, '#8d4f38')]); for (let i = 0; i < 9; i++) g.append(line(`M${x} 500Q${x + (i - 4) * 9} 440 ${x + (i - 4) * 20} ${430 + Math.abs(i - 4) * 14}`, i % 2 ? '#3f7566' : '#5c8d5a', 9)); return g; }; wall.append(pot(410), pot(980));
    const wheel = () => { const g = el('g', {}); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; g.append(line(`M${f(C(a) * 60)} ${f(S(a) * 60)}L${f(-C(a) * 60)} ${f(-S(a) * 60)}`, '#5d6a6c', 2)); } return el('g', {}, [el('circle', { r: 62, fill: 'none', stroke: '#20272a', 'stroke-width': 8 }), g]); };
    const w1 = wheel(), w2 = wheel(); w2.setAttribute('transform', 'translate(190 0)'); const legA = line('', '#1f2f38', 17), legB = line('', '#16232b', 17), crank = line('', '#8f9a9c', 6);
    const rider = el('g', {}, [legB, w1, w2, line('M0 0L82 6L58-92M82 6L158-92L60-78M0 0L60-78M158-104L190 0', '#e7ebe7', 7), line('M42-98H76', '#20272a', 10), line('M158-104L152-128L176-134', '#20272a', 7), rect(166, -118, 52, 38, '#a9763b', { rx: 6 }), line('M174-120L166-150M192-120V-158M208-120L220-148', '#4d7346', 5), el('circle', { cx: 166, cy: -154, r: 11, fill: '#f4efe0' }), el('circle', { cx: 192, cy: -162, r: 12, fill: '#fff' }), el('circle', { cx: 221, cy: -152, r: 11, fill: '#f4efe0' }), crank, path('M44-98C46-150 74-196 104-206L128-188C112-160 94-126 86-98Z', '#eef1ec'), line('M112-186L138-146L168-132', '#dfe5df', 13), el('circle', { cx: 124, cy: -222, r: 17, fill: '#c99870' }), path('M82-224L128-262L166-216Z', '#ead9a4'), legA]);
    const two = el('g', {}, [wall, rect(0, 560, W, 40, '#aeb6b1'), rect(0, 600, W, 120, '#7f8a8a'), rect(0, 600, W, 6, '#6b7676'), rider]);
    /* Cảnh 3: bảng tên cuối phim, logo cố tình lệch phải để có chỗ mà góp ý */
    const winds = [0, 1, 2, 3, 4].map((i) => line('', '#4d7f7c', 3 + (i % 2) * 2)), mark = el('g', {}, [path('M0-60L44 0L0 80L-44 0Z', '#f4efe0'), path('M0-60L44 0L0 0Z', '#8fb4ae'), path('M0 80L-44 0L0 0Z', '#d9a63a'), line('M0 80Q26 106 4 128T10 172', '#f4efe0', 5)]);
    const big = el('text', { x: 640, y: 520, 'text-anchor': 'middle', fill: '#f4efe0', 'font-size': 150, 'font-weight': 700, 'letter-spacing': -5, 'font-family': "'Space Grotesk',sans-serif" }), sub = el('text', { x: 640, y: 600, 'text-anchor': 'middle', fill: '#b9d0cb', 'font-size': 38, 'font-family': "'Space Grotesk',sans-serif" }); big.textContent = 'Mùa gió'; sub.textContent = 'Ra ngoài một chút.';
    const three = el('g', {}, [rect(0, 0, W, H, '#1f4d4d'), ...winds, mark, big, sub]); svg.append(one, two, three);

    return function draw(t) {
      t = clamp(t, 0, DUR - 1e-4); const n = t < 8 ? 0 : t < 16 ? 1 : 2; [one, two, three].forEach((g, i) => (i === n ? g.removeAttribute('display') : g.setAttribute('display', 'none')));
      if (n === 0) { const k = kite(t); sun.setAttribute('cy', f(230 - t * 5)); far.setAttribute('transform', `translate(${f(-t * 4)})`); mid.setAttribute('transform', `translate(${f(-t * 9)})`);
        body.setAttribute('transform', `translate(${f(k.x)} ${f(k.y)}) rotate(${f(k.a)})`); kid.setAttribute('transform', `translate(300 556) rotate(${f(S(t * 1.3) * 3)})`); string.setAttribute('d', `M330 498Q${f(480 + S(t) * 20)} 460 ${f(k.x)} ${f(k.y)}`);
        let d = '', a = k.a * Math.PI / 180, x0 = k.x - S(a) * 60, y0 = k.y + C(a) * 60; for (let i = 0; i <= 16; i++) d += `${i ? 'L' : 'M'}${f(x0 - i * 9 + S(t * 4 - i * 0.55) * i * 0.7)} ${f(y0 + i * 7 + C(t * 4 - i * 0.55) * i * 0.9)}`; tail.setAttribute('d', d);
        for (const r of rice) { const s = S(t * 1.9 - r.x * 0.006 + r.r * 0.5) * 13 + S(t * 3.1 + r.x) * 3 + 8; r.p.setAttribute('d', `M${r.x} ${r.y + 40}Q${r.x} ${r.y} ${f(r.x + s)} ${f(r.y - r.h + 40)}`); } }
      if (n === 1) { const u = t - 8, x = -240 + u * 205; wall.setAttribute('transform', `translate(${f(-u * 16)})`); rider.setAttribute('transform', `translate(${f(x)} ${f(604 + S(u * 9) * 1.2)}) scale(1.14)`);
        const a = u * 190 / 62; for (const w of [w1, w2]) w.lastChild.setAttribute('transform', `rotate(${f(a * 57.3 % 360)})`);
        const ped = (b) => [82 + C(b) * 22, 6 + S(b) * 22], leg = (b) => { const h = [62, -106], p = ped(b), dx = p[0] - h[0], dy = p[1] - h[1], l = Math.hypot(dx, dy), q = Math.sqrt(Math.max(0, 76 * 76 - l * l / 4)); return `M${h[0]} ${h[1]}L${f(h[0] + dx / 2 + dy / l * q)} ${f(h[1] + dy / 2 - dx / l * q)}L${f(p[0])} ${f(p[1])}l12 2`; }, b = a * 0.55, p = ped(b), q = ped(b + Math.PI);
        legA.setAttribute('d', leg(b)); legB.setAttribute('d', leg(b + Math.PI)); crank.setAttribute('d', `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`); }
      if (n === 2) { const u = t - 16, m = out(u / 0.9), b = out((u - 1.1) / 0.8), s = out((u - 2.2) / 0.9); mark.setAttribute('transform', `translate(${logo.x} ${f(logo.y - (1 - m) * 90 + S(u * 1.4) * 5)}) rotate(${f(12 + S(u * 1.1) * 4)})`); mark.setAttribute('opacity', f(m));
        big.setAttribute('opacity', f(b)); big.setAttribute('y', f(520 + (1 - b) * 40)); sub.setAttribute('opacity', f(s)); sub.setAttribute('y', f(600 + (1 - s) * 24));
        winds.forEach((w, i) => { const y = 120 + i * 130, o = u * (60 + i * 14), k = S(u + i) * 24; w.setAttribute('d', `M${f(-420 + (o + i * 260) % 1700)} ${y}q90 ${f(-40 + k)} 200 0t190 ${f(-10 + k / 2)}`); }); }
    };
  }
  /** Ghi chú mẫu. Hình vẽ khoanh đúng vật đang nằm trong khung. */
  function sampleNotes(core) {
    const x = (v) => v / W, y = (v) => v / H, k = kite(2.4167), h = plate(9.75), st = (list, w) => list.map((p) => ({ w: w || 0.007, p: core.simplify(p) }));
    return [
      { id: 's1', by: 'p1', t: 2.4167, t2: null, cat: 'fix', key: 's1', strokes: st([core.loop(x(k.x), y(k.y + 14), x(104), y(112), 3), ...core.arrow(x(k.x + 250), y(k.y + 150), x(k.x + 124), y(k.y + 70))]) },
      { id: 's2', by: 'p2', t: 5, t2: 7, cat: 'praise', key: 's2', strokes: [] },
      { id: 's3', by: 'p1', t: 9.75, t2: null, cat: 'urgent', key: 's3', strokes: st([core.loop(x(h.x), y(h.y), x(78), y(64), 9, 1.7)]) },
      { id: 's4', by: 'p2', t: 12.25, t2: null, cat: 'fix', key: 's4', strokes: [] },
      { id: 's5', by: 'p2', t: 18.5, t2: 20.25, cat: 'urgent', key: 's5', strokes: st([core.loop(x(logo.x + 4), y(logo.y + 44), x(100), y(150), 5), ...core.arrow(x(690), y(logo.y + 30), x(560), y(logo.y + 30))]) },
      { id: 's7', by: 'p1', t: 17.25, t2: null, cat: 'fix', key: 's7', strokes: [], done: true },
      { id: 's6', by: 'p1', t: 21.0833, t2: null, cat: 'praise', key: 's6', strokes: st([[[0.35, 0.872, 0.4], [0.42, 0.862, 0.6], [0.5, 0.868, 0.7], [0.58, 0.858, 0.6], [0.655, 0.866, 0.3]]]) },
    ].map((n, i) => Object.assign({ done: false, at: i + 1, up: i + 1, text: '' }, n)).sort(core.byTime);
  }
  return { DUR, W, H, build, sampleNotes };
});
