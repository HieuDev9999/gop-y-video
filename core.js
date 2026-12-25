/* core.js: phần tính toán thuần, không đụng tới giao diện. Chạy được trong Node và trình duyệt. MIT. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GopYCore = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- Tốc độ khung và timecode ---------- */
  // num/den là tốc độ thật, base là số khung đếm trong một giây timecode, drop là số khung bị nhảy số mỗi phút.
  const RATES = [
    { id: '23.976', num: 24000, den: 1001, base: 24, drop: 0, label: '23,976' },
    { id: '24', num: 24, den: 1, base: 24, drop: 0, label: '24' },
    { id: '25', num: 25, den: 1, base: 25, drop: 0, label: '25' },
    { id: '29.97df', num: 30000, den: 1001, base: 30, drop: 2, label: '29,97 DF' },
    { id: '29.97ndf', num: 30000, den: 1001, base: 30, drop: 0, label: '29,97 NDF' },
    { id: '30', num: 30, den: 1, base: 30, drop: 0, label: '30' },
    { id: '50', num: 50, den: 1, base: 50, drop: 0, label: '50' },
    { id: '59.94df', num: 60000, den: 1001, base: 60, drop: 4, label: '59,94 DF' },
    { id: '59.94ndf', num: 60000, den: 1001, base: 60, drop: 0, label: '59,94 NDF' },
    { id: '60', num: 60, den: 1, base: 60, drop: 0, label: '60' },
  ];
  const rate = (r) => (typeof r === 'object' && r ? r : RATES.find((x) => x.id === String(r)) || RATES[1]);
  const isRate = (id) => RATES.some((x) => x.id === String(id));
  const fps = (r) => { r = rate(r); return r.num / r.den; };
  // Mốc thời gian trong WebM bị làm tròn tới 1 ms, nên cho phép lệch 5% khung trước khi làm tròn xuống.
  const frameAt = (sec, r) => { r = rate(r); return Math.max(0, Math.floor((Number(sec) || 0) * r.num / r.den + 0.05)); };
  const timeOf = (frame, r) => { r = rate(r); return frame * r.den / r.num; };
  // Tua vào giữa khung để trình duyệt không hiện nhầm khung liền trước.
  const seekTime = (frame, r) => { r = rate(r); return (frame + 0.5) * r.den / r.num; };
  const frameCount = (duration, r) => Math.max(0, Math.round((Number(duration) || 0) * fps(r)));
  const p2 = (n) => String(n).padStart(2, '0');
  const framesPerDay = (r) => r.base * 86400 - r.drop * (1440 - 144);

  function toTC(frame, r) {
    r = rate(r); const day = framesPerDay(r); let f = ((Math.round(frame) % day) + day) % day;
    if (r.drop) { const m10 = r.base * 600 - r.drop * 9, m1 = r.base * 60 - r.drop, d = Math.floor(f / m10), rest = f % m10; f += r.drop * 9 * d + (rest >= r.base * 60 ? r.drop * (1 + Math.floor((rest - r.base * 60) / m1)) : 0); }
    const s = Math.floor(f / r.base);
    return `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s / 60) % 60)}:${p2(s % 60)}${r.drop ? ';' : ':'}${p2(f % r.base)}`;
  }
  /** Đọc timecode người dùng gõ. "5:12" là 5 giây 12 khung. Số bị nhảy trong drop-frame được đẩy tới số có thật kế tiếp. Sai thì trả null. */
  function fromTC(str, r) {
    r = rate(r); const m = String(str == null ? '' : str).trim().split(/[:;.,]/); if (!m.length || m.length > 4 || m.some((x) => !/^\d{1,2}$/.test(x))) return null;
    while (m.length < 4) m.unshift('0');
    const [h, mi, s] = m.map(Number); let f = Number(m[3]); if (h > 23 || mi > 59 || s > 59 || f >= r.base) return null;
    if (r.drop && s === 0 && mi % 10 && f < r.drop) f = r.drop;
    const min = h * 60 + mi; return (min * 60 + s) * r.base + f - r.drop * (min - Math.floor(min / 10));
  }
  const clock = (sec) => { const s = Math.max(0, Math.round(sec || 0)), h = Math.floor(s / 3600); return (h ? h + ':' + p2(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + p2(s % 60); };

  /** Tốc độ chuẩn gần nhất. sure = trùng khít. Quá xa mọi chuẩn thì null. 29,97 và 59,94 mặc định là drop-frame. */
  function snapRate(value) {
    if (!(value > 0)) return null; let best = null;
    for (const r of RATES) { if (/ndf$/.test(r.id)) continue; const e = Math.abs(value - fps(r)) / fps(r); if (!best || e < best.e) best = { id: r.id, e }; }
    return best.e > 0.005 ? null : { id: best.id, sure: best.e < 0.0002 };
  }
  /** Đoán tốc độ từ mốc thời gian các khung (requestVideoFrameCallback). Chịu được khung bị bỏ qua. */
  function detectRate(times) {
    const t = Array.from(new Set((times || []).filter((x) => Number.isFinite(x)))).sort((a, b) => a - b); if (t.length < 12) return null;
    const gcd = (a, b) => (b ? gcd(b, a % b) : a); const fit = [];
    for (const r of RATES) { if (/ndf$/.test(r.id)) continue; const f = fps(r); let sum = 0, max = 0, g = 0; const k = t.map((x) => (x - t[0]) * f);
      // Bớt lệch của mốc đầu tiên rồi mới đo sai số.
      const off = k.reduce((a, x) => a + (x - Math.round(x)), 0) / k.length;
      for (const x of k) { const e = Math.abs(x - Math.round(x) - off); sum += e; max = Math.max(max, e); g = gcd(Math.round(x), g); }
      if (max < 0.2 && g === 1) fit.push({ id: r.id, err: sum / k.length }); }
    if (!fit.length) return null; fit.sort((a, b) => a.err - b.err);
    return { id: fit[0].id, sure: fit.length === 1 || fit[1].err > fit[0].err * 2 + 0.002 };
  }

  /* ---------- Đọc đầu file MP4/MOV để lấy fps và codec chính xác ---------- */
  const CODEC = { avc1: 'H.264', avc3: 'H.264', hvc1: 'HEVC (H.265)', hev1: 'HEVC (H.265)', dvh1: 'Dolby Vision (HEVC)', dvhe: 'Dolby Vision (HEVC)', av01: 'AV1', vp09: 'VP9', mp4v: 'MPEG-4', apch: 'ProRes 422 HQ', apcn: 'ProRes 422', apcs: 'ProRes 422 LT', apco: 'ProRes 422 Proxy', ap4h: 'ProRes 4444', ap4x: 'ProRes 4444 XQ', AVdn: 'DNxHD', AVdh: 'DNxHR', jpeg: 'MJPEG', CFHD: 'CineForm' };
  function parseMoov(buf) {
    const v = new DataView(buf), out = { codec: null, codecName: null, fps: null, rate: null, sure: false, vfr: false, frames: 0, dropFlag: null };
    const tag = (o) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
    function* boxes(a, b) { while (a + 8 <= b) { let n = v.getUint32(a), h = 8; if (n === 1 && a + 16 <= b) { n = v.getUint32(a + 8) * 4294967296 + v.getUint32(a + 12); h = 16; } else if (n === 0) n = b - a; if (n < h || a + n > b) return; yield { type: tag(a + 4), a: a + h, b: a + n }; a += n; } }
    const find = (a, b, path) => { for (const x of boxes(a, b)) if (x.type === path[0]) return path.length === 1 ? x : find(x.a, x.b, path.slice(1)); return null; };
    try {
      for (const trak of boxes(0, buf.byteLength)) { if (trak.type !== 'trak') continue; const mdia = find(trak.a, trak.b, ['mdia']); if (!mdia) continue;
        const hdlr = find(mdia.a, mdia.b, ['hdlr']), mdhd = find(mdia.a, mdia.b, ['mdhd']), stbl = find(mdia.a, mdia.b, ['minf', 'stbl']); if (!hdlr || !mdhd || !stbl) continue;
        const kind = tag(hdlr.a + 8), stsd = find(stbl.a, stbl.b, ['stsd']);
        if (kind === 'tmcd' && stsd) { out.dropFlag = (v.getUint32(stsd.a + 8 + 8 + 8 + 4) & 1) === 1; continue; }
        if (kind !== 'vide' || out.codec) continue;
        if (stsd && v.getUint32(stsd.a + 4)) { out.codec = tag(stsd.a + 12); out.codecName = CODEC[out.codec] || out.codec; }
        const scale = v.getUint32(mdhd.a + (v.getUint8(mdhd.a) === 1 ? 20 : 12)), stts = find(stbl.a, stbl.b, ['stts']); if (!stts || !scale) continue;
        const n = v.getUint32(stts.a + 4), runs = new Map(); let total = 0;
        for (let i = 0; i < n && stts.a + 16 + i * 8 <= stts.b; i++) { const c = v.getUint32(stts.a + 8 + i * 8), d = v.getUint32(stts.a + 12 + i * 8); if (!d) continue; runs.set(d, (runs.get(d) || 0) + c); total += c; }
        if (!total) continue; out.frames = total;
        const main = [...runs].sort((a, b) => b[1] - a[1])[0][0]; let c = 0, ticks = 0; for (const [d, k] of runs) if (Math.abs(d - main) <= Math.max(1, main * 0.05)) { c += k; ticks += d * k; }
        out.fps = c * scale / ticks; out.vfr = c < total * 0.95; const s = snapRate(out.fps); if (s) { out.rate = s.id; out.sure = s.sure && !out.vfr; } }
      if (out.dropFlag === false && /[79][74]df$/.test(out.rate || '')) out.rate = out.rate.replace('df', 'ndf');
    } catch (e) { /* file cụt: trả những gì đọc được */ }
    return out;
  }
  /** read(a, b) trả Promise<ArrayBuffer>. Chỉ đọc phần mục lục (moov), không nạp cả video. */
  async function readMp4(read, size) {
    let a = 0; for (let i = 0; i < 200 && a + 8 <= size; i++) {
      const v = new DataView(await read(a, Math.min(size, a + 16))); let n = v.getUint32(0), h = 8; const type = String.fromCharCode(v.getUint8(4), v.getUint8(5), v.getUint8(6), v.getUint8(7));
      if (i === 0 && !/^(ftyp|moov|mdat|wide|free|skip|styp|pnot)$/.test(type)) return null;
      if (n === 1 && v.byteLength >= 16) { n = v.getUint32(8) * 4294967296 + v.getUint32(12); h = 16; } else if (n === 0) n = size - a; if (n < h) return null;
      if (type === 'moov') return n > 1e8 ? null : parseMoov(await read(a + h, Math.min(size, a + n))); a += n; }
    return null;
  }

  /* ---------- Nét chì ---------- */
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = typeof seed === 'number' ? seed >>> 0 : hash(seed); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /** Đường qua các điểm, chia đều. pts: [[x,y,lực]], toạ độ 0..1. Trả điểm theo đơn vị W x H. */
  function resample(pts, W, H, step) {
    const p = []; for (const q of pts) { const x = q[0] * W, y = q[1] * H, l = p[p.length - 1]; if (!l || Math.hypot(x - l[0], y - l[1]) > 0.4) p.push([x, y, q[2] == null ? 0.5 : q[2]]); }
    if (p.length < 2) return p; let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    step = Math.max(step, len / 900); const out = [p[0].slice()]; let last = p[0];
    for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c, n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step * 2));
      for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, g = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3), q = [g(0), g(1), b[2] + (c[2] - b[2]) * t];
        if (Math.hypot(q[0] - last[0], q[1] - last[1]) >= step || (i === p.length - 2 && k === n)) { out.push(q); last = q; } } }
    return out;
  }
  const n1 = (x) => Math.round(x * 10) / 10;
  /** Nét chì sáp: viền sần, dày mỏng theo lực, có vài chỗ sáp không ăn mặt giấy. Trả {d: hình nét, line: đường giữa, len, w}. */
  function pencil(pts, o) {
    const W = o.W || 1000, H = o.H || 562.5, w = o.w || 8, rough = o.rough == null ? 1 : o.rough, r = rng(o.seed == null ? 1 : o.seed), q = resample(pts, W, H, Math.max(1.6, w * 0.4));
    if (!q.length) return { d: '', line: '', len: 0, w };
    if (q.length === 1) { const [x, y] = q[0], k = []; for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, d = w * 0.62 * (0.85 + r() * 0.3 * rough); k.push(`${n1(x + Math.cos(a) * d)} ${n1(y + Math.sin(a) * d)}`); } return { d: `M${k.join('L')}Z`, line: `M${n1(x - 0.1)} ${n1(y)}L${n1(x + 0.1)} ${n1(y)}`, len: 1, w: w * 1.6 }; }
    const L = [], R = [], holes = [], n = q.length, line = []; let len = 0, na = 0, nb = 0;
    for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m;
      na = na * 0.45 + (r() - 0.5) * rough; nb = nb * 0.45 + (r() - 0.5) * rough;
      const ends = o.blunt ? 1 : Math.min(1, 0.55 + i / 5, 0.35 + (n - 1 - i) / 7), h = w / 2 * (0.55 + q[i][2] * 0.9) * ends;
      const ha = h * (1 + na * 0.42), hb = h * (1 + nb * 0.42); L.push(`${n1(q[i][0] + nx * ha)} ${n1(q[i][1] + ny * ha)}`); R.push(`${n1(q[i][0] - nx * hb)} ${n1(q[i][1] - ny * hb)}`);
      line.push(`${n1(q[i][0])} ${n1(q[i][1])}`); if (i) len += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
      if (rough && i > 2 && i < n - 5 && r() < 0.2) { const e = q[Math.min(n - 1, i + 2 + Math.floor(r() * 3))], s = (r() < 0.5 ? -1 : 1) * h * (o.edge ? 0.72 + r() * 0.2 : 0.2 + r() * 0.6), k = h * (o.edge ? 0.05 : 0.1 + r() * 0.12), cx = (q[i][0] + e[0]) / 2 + nx * s, cy = (q[i][1] + e[1]) / 2 + ny * s;
        // Lỗ đi ngược chiều viền ngoài để thủng theo luật nonzero.
        holes.push(`M${n1(q[i][0] + nx * s)} ${n1(q[i][1] + ny * s)}L${n1(cx - nx * k)} ${n1(cy - ny * k)}L${n1(e[0] + nx * s)} ${n1(e[1] + ny * s)}L${n1(cx + nx * k)} ${n1(cy + ny * k)}Z`); } }
    return { d: `M${L.join('L')}L${R.reverse().join('L')}Z${holes.join('')}`, line: 'M' + line.join('L'), len, w: w * 1.9 };
  }
  /** Vòng khoanh tay, đi quá một vòng một chút. Toạ độ 0..1. */
  function loop(cx, cy, rx, ry, seed, turns) {
    const r = rng(seed || 7), a0 = -2.3 + r() * 0.4, T = turns || 1.12, n = 34, g = 0.05 + r() * 0.05, out = [];
    for (let i = 0; i <= n; i++) { const k = i / n, a = a0 + k * T * Math.PI * 2, s = 1 + g * (k - 0.5) * 2 + Math.sin(a * 2 + 1) * 0.02; out.push([cx + Math.cos(a) * rx * s, cy + Math.sin(a) * ry * s, 0.35 + 0.35 * Math.sin(k * Math.PI) + r() * 0.12]); }
    return out;
  }
  /** Mũi tên tay, gồm hai nét. */
  function arrow(x1, y1, x2, y2, ar) {
    const A = ar || 16 / 9, dx = (x2 - x1) * A, dy = y2 - y1, a = Math.atan2(dy, dx), l = Math.min(0.09, Math.hypot(dx, dy) * 0.4), at = (b) => [x2 - Math.cos(a + b) * l / A, y2 - Math.sin(a + b) * l, 0.45], body = [];
    for (let i = 0; i <= 8; i++) { const k = i / 8, s = Math.sin(k * Math.PI) * 0.02; body.push([x1 + (x2 - x1) * k - dy * s, y1 + (y2 - y1) * k + dx * s, 0.4 + k * 0.25]); }
    return [body, [at(0.6), [x2, y2, 0.6], at(-0.6)]];
  }
  /** Bớt điểm thừa (Ramer-Douglas-Peucker) để file góp ý nhỏ. */
  function simplify(pts, tol) {
    if (pts.length < 3) return pts.map(roundPt); tol = tol || 0.0012; const keep = new Uint8Array(pts.length), st = [[0, pts.length - 1]]; keep[0] = keep[pts.length - 1] = 1;
    while (st.length) { const [a, b] = st.pop(), A = pts[a], B = pts[b], dx = B[0] - A[0], dy = B[1] - A[1], m = Math.hypot(dx, dy); let far = 0, at = -1;
      for (let i = a + 1; i < b; i++) { const P = pts[i], d = m ? Math.abs(dy * (P[0] - A[0]) - dx * (P[1] - A[1])) / m : Math.hypot(P[0] - A[0], P[1] - A[1]); if (d > far) { far = d; at = i; } }
      if (far > tol) { keep[at] = 1; st.push([a, at], [at, b]); } }
    return pts.filter((_, i) => keep[i]).map(roundPt);
  }
  const r4 = (x) => Math.round(x * 1e4) / 1e4, roundPt = (p) => [r4(p[0]), r4(p[1]), Math.round((p[2] == null ? 0.5 : p[2]) * 100) / 100];

  /* ---------- File góp ý ---------- */
  const CATS = ['urgent', 'fix', 'praise'], APP = 'gop-y-video', VERSION = 1, MAX_NOTES = 5000;
  const str = (x, n) => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, n);
  const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const byTime = (a, b) => a.t - b.t || (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1);

  function cleanStrokes(list) {
    const out = []; if (Array.isArray(list)) for (const s of list.slice(0, 200)) { if (!s || !Array.isArray(s.p)) continue;
      const p = s.p.slice(0, 5000).filter((q) => Array.isArray(q) && num(q[0]) != null && num(q[1]) != null).map((q) => roundPt([Math.min(1.2, Math.max(-0.2, q[0])), Math.min(1.2, Math.max(-0.2, q[1])), num(q[2]) == null ? 0.5 : Math.min(1, Math.max(0, q[2]))]));
      if (p.length) out.push({ w: Math.min(0.05, Math.max(0.002, num(s.w) || 0.008)), p }); }
    return out;
  }
  function cleanVideo(v) { if (!v || typeof v !== 'object') return null; const pos = (x) => (num(x) > 0 ? x : 0); return { name: str(v.name, 300), size: pos(v.size), duration: pos(v.duration), width: pos(v.width), height: pos(v.height) }; }
  /** Đóng gói thành file để gửi. */
  function pack(o) {
    const used = new Set(o.notes.map((n) => n.by));
    return { app: APP, version: VERSION, savedAt: new Date(o.now || Date.now()).toISOString(), video: cleanVideo(o.video), rate: rate(o.rate).id, reviewers: o.reviewers.filter((r) => used.has(r.id)).map((r) => ({ id: r.id, name: r.name })),
      notes: o.notes.slice().sort(byTime).map((n) => ({ id: n.id, by: n.by, t: Math.round(n.t * 1e6) / 1e6, t2: n.t2 == null ? null : Math.round(n.t2 * 1e6) / 1e6, timecode: toTC(frameAt(n.t, o.rate), o.rate), cat: n.cat, text: n.text, strokes: n.strokes || [], done: !!n.done, at: n.at || 0, up: n.up || 0 })) };
  }
  /** Đọc file người khác gửi. Trả {ok, video, rate, reviewers, notes, skipped} hoặc {ok:false, why}. why: empty | json | app | newer | none */
  function unpack(text) {
    if (!String(text || '').trim()) return { ok: false, why: 'empty' }; let j; try { j = JSON.parse(String(text).replace(/^\uFEFF/, '')); } catch (e) { return { ok: false, why: 'json' }; }
    if (!j || typeof j !== 'object' || j.app !== APP || !Array.isArray(j.notes)) return { ok: false, why: 'app' }; if (num(j.version) > VERSION) return { ok: false, why: 'newer' };
    const reviewers = [], seen = new Set(), notes = [], ids = new Set(); let skipped = 0;
    for (const r of Array.isArray(j.reviewers) ? j.reviewers.slice(0, 200) : []) { const id = r && str(r.id, 60); if (id && !seen.has(id)) { seen.add(id); reviewers.push({ id, name: str(r.name, 60).trim() }); } }
    for (const n of j.notes) { const t = n && num(n.t); if (t == null || t < 0 || t > 360000 || notes.length >= MAX_NOTES) { skipped++; continue; }
      const strokes = cleanStrokes(n.strokes), txt = str(n.text, 4000).trim(); if (!txt && !strokes.length) { skipped++; continue; }
      const by = str(n.by, 60) || 'unknown'; if (!seen.has(by)) { seen.add(by); reviewers.push({ id: by, name: '' }); }
      let id = str(n.id, 60) || uid(); if (ids.has(id)) id = uid(); ids.add(id); const t2 = num(n.t2);
      notes.push({ id, by, t, t2: t2 != null && t2 > t ? t2 : null, cat: CATS.includes(n.cat) ? n.cat : 'fix', text: txt, strokes, done: n.done === true, at: num(n.at) || 0, up: num(n.up) || 0 }); }
    if (!notes.length) return { ok: false, why: 'none' };
    return { ok: true, video: cleanVideo(j.video), rate: isRate(j.rate) ? String(j.rate) : null, reviewers, notes: notes.sort(byTime), skipped };
  }
  /** Gộp ghi chú. Cùng id thì bản sửa sau cùng thắng; nội dung đổi thì dấu "xong" được bỏ để xem lại. */
  function merge(base, add) {
    const map = new Map(base.notes.map((n) => [n.id, n])), rev = new Map(base.reviewers.map((r) => [r.id, r])); let added = 0, updated = 0, same = 0; const fresh = [];
    for (const r of add.reviewers) { const o = rev.get(r.id); if (!o) rev.set(r.id, { id: r.id, name: r.name }); else if (r.name && !o.name) rev.set(r.id, Object.assign({}, o, { name: r.name })); }
    for (const n of add.notes) { const o = map.get(n.id); if (!o) { map.set(n.id, n); added++; fresh.push(n.id); continue; }
      const changed = o.text !== n.text || o.t !== n.t || o.t2 !== n.t2 || o.cat !== n.cat || JSON.stringify(o.strokes) !== JSON.stringify(n.strokes);
      if (changed && n.up > o.up) { map.set(n.id, Object.assign({}, n, { done: false })); updated++; fresh.push(n.id); } else { same++; if (n.done && !o.done && !changed) map.set(n.id, Object.assign({}, o, { done: true })); } }
    return { notes: [...map.values()].sort(byTime), reviewers: [...rev.values()], added, updated, same, fresh };
  }
  /** So video của file góp ý với video đang mở. level: same | copy (cùng độ dài, khác tên hoặc dung lượng) | other (khác độ dài). */
  function compareVideo(a, b) {
    if (!a || !b || (!a.duration && !a.name)) return { level: 'unknown', diff: [] }; const diff = [];
    if (a.name && b.name && a.name !== b.name) diff.push('name'); if (a.size && b.size && a.size !== b.size) diff.push('size');
    if (a.duration && b.duration && Math.abs(a.duration - b.duration) > 0.15) diff.push('duration');
    return { level: diff.includes('duration') ? 'other' : diff.length ? 'copy' : 'same', diff };
  }

  /* ---------- Xuất sang phần mềm dựng ---------- */
  const oneLine = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const xml = (s) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cut = (s, n) => { const a = Array.from(s); return a.length > n ? a.slice(0, n - 1).join('').trimEnd() + '…' : s; };
  /** Chuẩn bị danh sách chung cho mọi định dạng: khung đầu, độ dài, tên người, nhãn loại. o: {notes, reviewers, rate, video, labels, start, title} */
  function rows(o) {
    const name = new Map(o.reviewers.map((r) => [r.id, r.name])), L = o.labels || {}, top = o.video && o.video.duration ? Math.max(0, frameCount(o.video.duration, o.rate) - 1) : Infinity;
    return o.notes.slice().sort(byTime).map((n) => { const a = Math.min(top, frameAt(n.t, o.rate)), b = n.t2 == null ? a : Math.max(a, Math.min(top, frameAt(n.t2, o.rate)));
      return { n, a, len: b - a + 1, range: b > a, who: oneLine(name.get(n.by)) || L.noname || 'Chưa đặt tên', cat: (L.cat && L.cat[n.cat]) || n.cat, text: oneLine(n.text) || L.drawing || '(có hình vẽ)' }; });
  }
  const startFrame = (o) => (o.start == null || o.start === '' ? 0 : fromTC(o.start, o.rate) || 0);
  const COLOR = { urgent: { edl: 'Red', rgb: [214, 58, 28] }, fix: { edl: 'Yellow', rgb: [224, 162, 27] }, praise: { edl: 'Green', rgb: [30, 140, 95] } };

  /** Final Cut Pro 7 XML (xmeml 4): Premiere Pro nhập trực tiếp. */
  function toXmeml(o) {
    const r = rate(o.rate), v = o.video || {}, list = rows(o), total = Math.max(1, frameCount(v.duration, r) || list.reduce((m, x) => Math.max(m, x.a + x.len), 1)), s0 = startFrame(o), rt = `<rate><timebase>${r.base}</timebase><ntsc>${r.den === 1001 ? 'TRUE' : 'FALSE'}</ntsc></rate>`;
    const w = v.width || 1920, h = v.height || 1080, file = v.name || 'video.mp4', chars = `<samplecharacteristics>${rt}<width>${w}</width><height>${h}</height><anamorphic>FALSE</anamorphic><pixelaspectratio>square</pixelaspectratio><fielddominance>none</fielddominance></samplecharacteristics>`;
    const tc = (f) => `<timecode>${rt}<string>${toTC(f, r)}</string><frame>${f}</frame><displayformat>${r.drop ? 'DF' : 'NDF'}</displayformat></timecode>`;
    const marks = list.map((x) => { const c = COLOR[x.n.cat].rgb; return `    <marker>\n      <name>${xml(cut(`[${x.cat}] ${x.who}: ${x.text}`, 90))}</name>\n      <comment>${xml((x.n.text || x.text).trim())}</comment>\n      <in>${x.a}</in>\n      <out>${x.range ? x.a + x.len : -1}</out>\n      <color><alpha>0</alpha><red>${c[0]}</red><green>${c[1]}</green><blue>${c[2]}</blue></color>\n    </marker>`; }).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE xmeml>\n<xmeml version="4">\n  <sequence id="gop-y">\n    <name>${xml(o.title || 'Góp ý ' + file)}</name>\n    <duration>${total}</duration>\n    ${rt}\n    ${tc(s0)}\n    <media>\n      <video>\n        <format>${chars}</format>\n        <track>\n          <clipitem id="clip-1">\n            <name>${xml(file)}</name>\n            <duration>${total}</duration>\n            ${rt}\n            <start>0</start><end>${total}</end><in>0</in><out>${total}</out>\n            <file id="file-1">\n              <name>${xml(file)}</name>\n              <pathurl>file://localhost/${encodeURIComponent(file)}</pathurl>\n              ${rt}\n              <duration>${total}</duration>\n              <media><video>${chars}</video></media>\n            </file>\n          </clipitem>\n        </track>\n      </video>\n    </media>\n${marks}${marks ? '\n' : ''}  </sequence>\n</xmeml>\n`;
  }
  /** EDL marker của DaVinci Resolve. Resolve chỉ giữ một marker mỗi khung, nên ghi chú trùng khung được dời sang khung trống kế tiếp. */
  function toEdl(o) {
    const r = rate(o.rate), s0 = startFrame(o), used = new Set(); let moved = 0; const safe = (s) => oneLine(s).replace(/\|/g, '/');
    const body = rows(o).map((x, i) => { let f = x.a; while (used.has(f)) f++; if (f !== x.a) moved++; used.add(f); const a = toTC(s0 + f, r), b = toTC(s0 + f + 1, r);
      return `${String(i + 1).padStart(3, '0')}  001      V     C        ${a} ${b} ${a} ${b}  \n${safe(x.text)} |C:ResolveColor${COLOR[x.n.cat].edl} |M:${safe(cut(`${x.cat} - ${x.who}`, 60))} |D:${x.len}\n`; });
    return { text: `TITLE: ${safe(o.title || 'Gop y')}\nFCM: ${r.drop ? 'DROP FRAME' : 'NON-DROP FRAME'}\n\n${body.join('\n')}`, moved };
  }
  const srtTime = (ms) => `${p2(Math.floor(ms / 3600000))}:${p2(Math.floor(ms / 60000) % 60)}:${p2(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}`;
  /** Phụ đề .srt. Ghi chú sát nhau dưới nửa giây gộp chung một câu; các câu không chồng lên nhau. */
  function toSrt(o) {
    const hold = (o.hold || 3) * 1000, end = o.video && o.video.duration ? Math.round(o.video.duration * 1000) : Infinity, cues = [];
    for (const x of rows(o)) { const a = Math.round(timeOf(x.a, o.rate) * 1000), b = x.range ? Math.round(timeOf(x.a + x.len, o.rate) * 1000) : a + hold, line = `[${x.cat}] ${x.who}: ${x.text}`.replace(/-->/g, '->'), c = cues[cues.length - 1];
      if (c && a - c.a < 500) { c.lines.push(line); c.b = Math.max(c.b, b); } else cues.push({ a, b, lines: [line] }); }
    return cues.map((c, i) => { const next = cues[i + 1], b = Math.max(c.a + 40, Math.min(c.b, next ? next.a : Infinity, Math.max(end, c.a + 40))); return `${i + 1}\n${srtTime(c.a)} --> ${srtTime(b)}\n${c.lines.join('\n')}\n`; }).join('\n');
  }
  /** CSV mở bằng Excel. Có BOM để Excel đọc đúng tiếng Việt; ô bắt đầu bằng = + - @ được chặn chạy công thức. */
  function toCsv(o) {
    const r = rate(o.rate), s0 = startFrame(o), L = o.labels || {}, H = L.csv || ['Timecode đầu', 'Timecode cuối', 'Số khung', 'Giây', 'Loại', 'Người góp ý', 'Nội dung', 'Hình vẽ', 'Đã xong'], yes = L.yes || 'có';
    const q = (x) => { let s = String(x); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return '\uFEFF' + [H].concat(rows(o).map((x) => [toTC(s0 + x.a, r), x.range ? toTC(s0 + x.a + x.len - 1, r) : '', x.len, timeOf(x.a, r).toFixed(3), x.cat, x.who, (x.n.text || '').trim(), x.n.strokes && x.n.strokes.length ? yes : '', x.n.done ? yes : ''])).map((l) => l.map(q).join(',')).join('\r\n') + '\r\n';
  }
  /** Danh sách chữ để dán vào khung chat. */
  function toText(o) {
    const r = rate(o.rate), s0 = startFrame(o), L = o.labels || {}, list = rows(o), many = new Set(list.map((x) => x.who)).size > 1;
    const head = `${L.head || 'Góp ý'}: ${(o.video && o.video.name) || ''} (${r.label} fps, ${list.length} ${L.unit || 'ghi chú'})`;
    return head + '\n\n' + list.map((x) => `${x.n.done ? '[x]' : '[ ]'} ${toTC(s0 + x.a, r)}${x.range ? ' ' + (L.to || 'đến') + ' ' + toTC(s0 + x.a + x.len - 1, r) : ''} [${x.cat}] ${many ? x.who + ': ' : ''}${x.text}`).join('\n') + '\n';
  }
  /** Tên file an toàn cho mọi hệ điều hành và Zalo. */
  function slug(s, max) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max || 60) || 'video'; }
  const baseName = (s) => String(s || '').replace(/\.[A-Za-z0-9]{2,5}$/, '');

  /** Xếp cờ thành tầng để không đè nhau. xs: vị trí 0..1 đã tăng dần; gap: bề rộng cờ theo cùng đơn vị. */
  function lanes(xs, gap, max) { const end = []; return xs.map((x) => { let l = 0; while (l < end.length && end[l] > x) l++; if (l >= max) { l = end.indexOf(Math.min(...end)); } end[l] = x + gap; return l; }); }

  return { RATES, rate, isRate, fps, frameAt, timeOf, seekTime, frameCount, toTC, fromTC, clock, snapRate, detectRate, parseMoov, readMp4, rng, hash, pencil, loop, arrow, simplify, CATS, uid, byTime, cleanStrokes, cleanVideo, pack, unpack, merge, compareVideo, rows, toXmeml, toEdl, toSrt, toCsv, toText, slug, baseName, lanes };
});
