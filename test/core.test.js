'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const C = require('../core.js'), STR = require('../strings.js'), Scene = require('../scene.js');
const labels = { cat: { urgent: 'Sửa gấp', fix: 'Nên sửa', praise: 'Khen' } };
const note = (o) => Object.assign({ id: C.uid(), by: 'a', t: 1, t2: null, cat: 'fix', text: 'x', strokes: [], done: false, at: 0, up: 0 }, o);
const job = (notes, o) => Object.assign({ notes, reviewers: [{ id: 'a', name: 'Lan' }, { id: 'b', name: 'Minh' }], rate: '24', video: { name: 'clip.mp4', duration: 60, width: 1920, height: 1080 }, labels }, o);

test('có đủ các tốc độ khung đã hứa', () => { for (const id of ['23.976', '24', '25', '29.97df', '29.97ndf', '30', '50', '59.94df', '59.94ndf', '60']) assert.ok(C.isRate(id), id); assert.ok(Math.abs(C.fps('23.976') - 23.976024) < 1e-5); });
test('drop-frame 29,97: các mốc chuẩn SMPTE', () => {
  const T = [[0, '00:00:00;00'], [1799, '00:00:59;29'], [1800, '00:01:00;02'], [17981, '00:09:59;29'], [17982, '00:10:00;00'], [19781, '00:10:59;29'], [19782, '00:11:00;02'], [107892, '01:00:00;00'], [2589407, '23:59:59;29'], [2589408, '00:00:00;00']];
  for (const [f, s] of T) assert.equal(C.toTC(f, '29.97df'), s);
});
test('drop-frame 59,94: bỏ bốn số mỗi phút, trừ phút chẵn chục', () => { for (const [f, s] of [[3599, '00:00:59;59'], [3600, '00:01:00;04'], [35964, '00:10:00;00'], [215784, '01:00:00;00']]) assert.equal(C.toTC(f, '59.94df'), s); });
test('timecode không drop: đếm đều', () => { assert.equal(C.toTC(1800, '29.97ndf'), '00:01:00:00'); assert.equal(C.toTC(86400, '23.976'), '01:00:00:00'); assert.equal(C.toTC(49, '25'), '00:00:01:24'); assert.equal(C.toTC(59, '60'), '00:00:00:59'); });
test('đổi khung sang timecode rồi đổi ngược không lệch, mọi tốc độ', () => {
  for (const r of C.RATES) { for (let f = 0; f < 40000; f++) if (C.fromTC(C.toTC(f, r), r) !== f) assert.fail(`${r.id} khung ${f}`); const day = r.base * 86400 - r.drop * 1296; for (let f = 0; f < day; f += 9973) assert.equal(C.fromTC(C.toTC(f, r), r), f); }
});
test('drop-frame không bao giờ sinh ra số bị nhảy', () => { for (let f = 0; f < 120000; f++) { const m = /^..:(..):(..);(..)$/.exec(C.toTC(f, '29.97df')); assert.ok(!(m[2] === '00' && Number(m[1]) % 10 && Number(m[3]) < 2)); } });
test('sau một giờ thật, timecode drop lệch dưới một khung', () => { assert.equal(C.toTC(C.frameAt(3599.97, '29.97df'), '29.97df'), '00:59:59;29'); assert.equal(C.toTC(C.frameAt(3600, '29.97df'), '29.97df'), '01:00:00;00'); assert.equal(C.toTC(C.frameAt(3600, '29.97ndf'), '29.97ndf'), '00:59:56:12'); });
test('đọc timecode gõ tay', () => {
  assert.equal(C.fromTC('5:12', '24'), 132); assert.equal(C.fromTC('00:00:05:12', '24'), 132); assert.equal(C.fromTC(' 1.0.0 ', '25'), 1500); assert.equal(C.fromTC('00:01:00;00', '29.97df'), 1800); assert.equal(C.fromTC('00:10:00;00', '29.97df'), 17982);
  for (const bad of ['', 'abc', '00:00:00:24', '00:60:00:00', '24:00:00:00', '1:2:3:4:5', '-1:00', null]) assert.equal(C.fromTC(bad, '24'), null, String(bad));
});
test('mốc thời gian của khung luôn rơi về đúng khung đó, kể cả khi làm tròn 1 ms', () => { for (const r of C.RATES) for (let f = 0; f < 20000; f += 7) { const x = C.timeOf(f, r); assert.equal(C.frameAt(x, r), f); assert.equal(C.frameAt(Math.round(x * 1000) / 1000, r), f); assert.equal(C.frameAt(C.seekTime(f, r), r), f); } });
test('đoán tốc độ từ mốc khung, có khung bị bỏ', () => {
  for (const id of ['23.976', '24', '25', '29.97df', '30', '50', '59.94df', '60']) { const T = []; for (let f = 3; f < 60; f++) if (f % 11) T.push(Math.round(C.timeOf(f, id) * 1e6) / 1e6); assert.deepEqual(C.detectRate(T), { id, sure: true }, id); }
  assert.equal(C.detectRate([0, 0.04]), null); assert.equal(C.detectRate(Array.from({ length: 40 }, (_, i) => i / 13.3)), null);
});
test('đọc fps và codec từ file MP4, MOV thật (tạo bằng ffmpeg)', async () => {
  const dir = path.join(__dirname, 'fixtures'), read = async (f) => { const b = fs.readFileSync(path.join(dir, f)); return C.readMp4(async (a, z) => b.buffer.slice(b.byteOffset + a, b.byteOffset + z), b.length); };
  for (const [f, rate, codec] of [['h264-23976.mp4', '23.976', 'H.264'], ['h264-25.mp4', '25', 'H.264'], ['h264-2997.mp4', '29.97df', 'H.264'], ['h264-60.mp4', '60', 'H.264'], ['hevc-24.mp4', '24', 'HEVC (H.265)'], ['prores-25.mov', '25', 'ProRes 4444'], ['tmcd-df.mov', '29.97df', 'H.264'], ['tmcd-ndf.mov', '29.97ndf', 'H.264']]) { const i = await read(f); assert.equal(i.rate, rate, f); assert.equal(i.codecName, codec, f); assert.equal(i.sure, true, f); }
});
test('file không phải MP4 hoặc bị cụt thì không sập', async () => { const run = (b) => C.readMp4(async (a, z) => new Uint8Array(b.slice(a, z)).buffer, b.length); assert.equal(await run([...Buffer.from('đây là file chữ bình thường, không phải phim')]), null); assert.equal(await run([1, 2]), null); const full = [...fs.readFileSync(path.join(__dirname, 'fixtures/h264-2997.mp4'))]; const cut = await run(full.slice(0, 300)); assert.ok(cut === null || cut.rate === null); });
test('đóng gói rồi mở lại giữ nguyên ghi chú', () => { const p = C.pack(job([note({ id: 'n1', t: 5.4321, t2: 7, text: 'Chữ "đậm" <b>', strokes: [{ w: 0.008, p: [[0.1, 0.2, 0.5], [0.3, 0.4, 0.6]] }], done: true })])); const u = C.unpack(JSON.stringify(p)); assert.equal(u.ok, true); assert.equal(u.notes[0].t, 5.4321); assert.equal(u.notes[0].t2, 7); assert.equal(u.notes[0].text, 'Chữ "đậm" <b>'); assert.deepEqual(u.notes[0].strokes, p.notes[0].strokes); assert.equal(u.notes[0].done, true); assert.deepEqual(u.reviewers, [{ id: 'a', name: 'Lan' }]); assert.equal(p.notes[0].timecode, '00:00:05:10'); });
test('file góp ý hỏng: báo đúng lý do, bỏ dòng hỏng', () => {
  const why = (x) => C.unpack(typeof x === 'string' ? x : JSON.stringify(x)).why; assert.equal(why(''), 'empty'); assert.equal(why('{'), 'json'); assert.equal(why([]), 'app'); assert.equal(why({ app: 'khac', notes: [] }), 'app'); assert.equal(why({ app: 'gop-y-video', version: 9, notes: [] }), 'newer'); assert.equal(why({ app: 'gop-y-video', version: 1, notes: [] }), 'none');
  const u = C.unpack(JSON.stringify({ app: 'gop-y-video', version: 1, reviewers: [null, { id: 'z' }], notes: [null, { t: 'a' }, { t: -1, text: 'x' }, { t: 2, text: '' }, { t: 3, text: 'giữ', cat: 'lạ', t2: 1, strokes: [{ p: [['x', 1], [9, 9]] }], by: 'z' }] })); assert.equal(u.skipped, 4); assert.equal(u.notes.length, 1); assert.equal(u.notes[0].cat, 'fix'); assert.equal(u.notes[0].t2, null); assert.deepEqual(u.notes[0].strokes[0].p, [[1.2, 1.2, 0.5]]);
});
test('gộp nhiều người: không trùng, bản sửa sau thắng, sửa nội dung thì bỏ dấu xong', () => {
  const base = { reviewers: [{ id: 'a', name: 'Lan' }], notes: [note({ id: '1', t: 5, text: 'cũ', up: 1, done: true }), note({ id: '2', t: 9, text: 'y', done: true })] };
  const add = { reviewers: [{ id: 'a', name: 'Lan' }, { id: 'b', name: 'Minh' }], notes: [note({ id: '1', t: 5, text: 'mới', up: 2 }), note({ id: '2', t: 9, text: 'y' }), note({ id: '3', by: 'b', t: 1 })] };
  const r = C.merge(base, add); assert.deepEqual([r.added, r.updated, r.same], [1, 1, 1]); assert.deepEqual(r.notes.map((n) => n.id), ['3', '1', '2']); assert.equal(r.notes[1].text, 'mới'); assert.equal(r.notes[1].done, false); assert.equal(r.notes[2].done, true); assert.equal(r.reviewers.length, 2);
  const again = C.merge(r, add); assert.deepEqual([again.added, again.updated, again.same], [0, 0, 3]);
});
test('so video: cùng bản, bản nén lại, bản dựng khác', () => { const v = { name: 'a.mp4', size: 100, duration: 30 }; assert.equal(C.compareVideo(v, { ...v }).level, 'same'); assert.equal(C.compareVideo(v, { name: 'zalo.mp4', size: 40, duration: 30.05 }).level, 'copy'); assert.deepEqual(C.compareVideo(v, { name: 'a.mp4', size: 100, duration: 31 }), { level: 'other', diff: ['duration'] }); assert.equal(C.compareVideo(null, v).level, 'unknown'); });
test('xmeml: khung, NTSC, DF và ký tự đặc biệt', () => {
  const { JSDOM } = require('jsdom'), x = C.toXmeml(job([note({ t: C.timeOf(100, '29.97df'), text: 'A & B <c> "d"\u0007' }), note({ by: 'b', t: C.timeOf(200, '29.97df'), t2: C.timeOf(229, '29.97df'), cat: 'urgent', text: 'đoạn' })], { rate: '29.97df', video: { name: 'Phim & tôi.mp4', duration: 60.06, width: 1080, height: 1920 } }));
  const d = new (new JSDOM('').window.DOMParser)().parseFromString(x, 'application/xml'); assert.equal(d.querySelector('parsererror'), null); const q = (s, e) => (e || d).querySelector(s).textContent, m = d.querySelectorAll('sequence > marker'); assert.equal(m.length, 2);
  assert.equal(q('in', m[0]), '100'); assert.equal(q('out', m[0]), '-1'); assert.equal(q('comment', m[0]), 'A & B <c> "d"'); assert.equal(q('in', m[1]), '200'); assert.equal(q('out', m[1]), '230'); assert.equal(q('name', m[1]), '[Sửa gấp] Minh: đoạn'); assert.equal(q('sequence > rate > timebase'), '30'); assert.equal(q('sequence > rate > ntsc'), 'TRUE'); assert.equal(q('sequence > timecode > displayformat'), 'DF'); assert.equal(q('sequence > duration'), '1800'); assert.equal(q('format width'), '1080'); assert.equal(q('file > name'), 'Phim & tôi.mp4');
  assert.match(C.toXmeml(job([note()], { rate: '25' })), /<timebase>25<\/timebase><ntsc>FALSE</);
});
test('EDL Resolve: đúng khuôn, đúng màu, dời marker trùng khung', () => {
  const r = C.toEdl(job([note({ t: 5.5, text: 'Logo | lệch\nphải', cat: 'urgent' }), note({ t: 5.5, by: 'b', text: 'hai', cat: 'praise', at: 1 }), note({ t: 10, t2: 12, text: 'ba' })], { start: '01:00:00:00', title: 'T' })), L = r.text.split('\n');
  assert.equal(L[0], 'TITLE: T'); assert.equal(L[1], 'FCM: NON-DROP FRAME'); assert.equal(L[3], '001  001      V     C        01:00:05:12 01:00:05:13 01:00:05:12 01:00:05:13  '); assert.equal(L[4], 'Logo / lệch phải |C:ResolveColorRed |M:Sửa gấp - Lan |D:1'); assert.match(L[6], /^002 .*01:00:05:13 01:00:05:14/); assert.match(L[7], /ResolveColorGreen \|M:Khen - Minh \|D:1$/); assert.match(L[10], /\|D:49$/); assert.equal(r.moved, 1);
  const df = C.toEdl(job([note({ t: C.timeOf(1800, '29.97df') })], { rate: '29.97df', start: '01:00:00:00', video: { duration: 90 } })).text; assert.match(df, /FCM: DROP FRAME/); assert.match(df, /01:01:00;02 01:01:00;03/);
});
test('SRT: giờ thật, không chồng câu, gộp câu sát nhau', () => {
  const s = C.toSrt(job([note({ t: 1, text: 'một --> dòng' }), note({ t: 1.2, by: 'b', text: 'hai' }), note({ t: 2.5, text: 'ba' }), note({ t: 59.5, text: 'cuối' })])); const cue = s.trim().split('\n\n').map((c) => c.split('\n')); assert.equal(cue.length, 3); assert.deepEqual(cue[0], ['1', '00:00:01,000 --> 00:00:02,500', '[Nên sửa] Lan: một -> dòng', '[Nên sửa] Minh: hai']); assert.equal(cue[1][1], '00:00:02,500 --> 00:00:05,500'); assert.equal(cue[2][1], '00:00:59,500 --> 00:01:00,000');
  assert.match(C.toSrt(job([note({ t: C.timeOf(107892, '29.97df') })], { rate: '29.97df', video: { duration: 4000 } })), /^1\n00:59:59,996 -->/);
});
test('CSV: BOM, dấu phẩy, xuống dòng, chặn công thức', () => { const s = C.toCsv(job([note({ t: 2, text: '=1+1' }), note({ t: 3, t2: 4, text: 'a, "b"\nc', done: true })])); assert.equal(s.charCodeAt(0), 0xFEFF); assert.match(s, /,'=1\+1,/); assert.match(s, /"a, ""b""\nc"/); assert.match(s, /\r\n00:00:02:00,,1,2\.000,Nên sửa,Lan/); assert.match(s, /00:00:03:00,00:00:04:00,25,/); });
test('danh sách chữ để dán chat', () => { assert.equal(C.toText(job([note({ t: 5.5, cat: 'urgent', text: 'Sửa\nlogo' }), note({ by: 'b', t: 7, t2: 8, done: true, text: '', strokes: [{ w: 0.01, p: [[0, 0]] }] })])), 'Góp ý: clip.mp4 (24 fps, 2 ghi chú)\n\n[ ] 00:00:05:12 [Sửa gấp] Lan: Sửa logo\n[x] 00:00:07:00 đến 00:00:08:00 [Nên sửa] Minh: (có hình vẽ)\n'); });
test('ghi chú nằm quá cuối phim được kéo về khung cuối', () => { assert.equal(C.rows(job([note({ t: 99 })]))[0].a, 1439); });
test('nét chì: không NaN, cùng seed cùng hình, chấm một điểm vẫn vẽ được', () => { const a = C.pencil([[0.1, 0.1, 0.5], [0.5, 0.4, 0.9], [0.9, 0.1, 0.2]], { seed: 3 }), b = C.pencil([[0.1, 0.1, 0.5], [0.5, 0.4, 0.9], [0.9, 0.1, 0.2]], { seed: 3 }); assert.equal(a.d, b.d); assert.ok(a.len > 800); assert.doesNotMatch(a.d + a.line, /NaN|undefined|Infinity/); assert.match(C.pencil([[0.5, 0.5]], {}).d, /^M.*Z$/); assert.equal(C.pencil([], {}).d, ''); assert.doesNotMatch(C.pencil([[0.5, 0.5], [0.5, 0.5]], {}).d, /NaN/); });
test('nét vẽ dài được rút gọn nhưng giữ dáng', () => { const p = Array.from({ length: 4000 }, (_, i) => [0.5 + Math.cos(i / 640) * 0.3, 0.5 + Math.sin(i / 640) * 0.3, 0.5]), s = C.simplify(p); assert.ok(s.length < 120, String(s.length)); assert.deepEqual(s[0].slice(0, 2), [0.8, 0.5]); });
test('xếp cờ: cờ gần nhau lên tầng khác, không quá số tầng', () => { assert.deepEqual(C.lanes([0, 0.01, 0.02, 0.5], 0.05, 3), [0, 1, 2, 0]); assert.ok(Math.max(...C.lanes(Array(50).fill(0.1), 0.05, 3)) < 3); });
test('tên file an toàn', () => { assert.equal(C.slug('Tết Đoàn Viên / bản 7?'), 'Tet-Doan-Vien-ban-7'); assert.equal(C.slug('视频'), 'video'); assert.equal(C.baseName('a.b.mp4'), 'a.b'); });
test('5000 ghi chú xuất nhanh', () => { const many = Array.from({ length: 5000 }, (_, i) => note({ id: 'n' + i, t: i * 0.01, text: 'ghi chú ' + i })), j = job(many), t0 = Date.now(); C.toXmeml(j); C.toEdl(j); C.toSrt(j); C.toCsv(j); assert.equal(C.unpack(JSON.stringify(C.pack(j))).notes.length, 5000); assert.ok(Date.now() - t0 < 3000); });
test('chữ giao diện: đủ hai thứ tiếng, cùng chỗ điền, không gạch dài', () => { for (const [k, v] of Object.entries(STR)) { assert.equal(v.length, 2, k); const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join(); assert.ok(v[0] && v[1], k); assert.equal(ph(v[0]), ph(v[1]), k); assert.doesNotMatch(v[0], /[—–]/, k); } });
test('ghi chú mẫu hợp lệ và nằm trong phim mẫu', () => { for (const n of Scene.sampleNotes(C)) { assert.ok(n.t < Scene.DUR && C.CATS.includes(n.cat) && STR[n.key], n.id); assert.deepEqual(C.cleanStrokes(n.strokes).length, n.strokes.length); } });
