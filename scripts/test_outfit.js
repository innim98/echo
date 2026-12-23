// 실행: node scripts/test_outfit.js [스크린샷 폴더]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../outfit/index.html')), out = process.argv[2];
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const mock = opt => {
  window.calls = []; window.spoken = []; window.recs = []; window.delay = 100;
  const sample = () => {};
  sample.limits = async () => ({ images: { maxCount: 4 } });
  sample.json = (p, o) => new Promise((res, rej) => {
    calls.push({ p, n: o.images.length, type: o.images[0].type, size: o.images[0].size });
    o.signal.addEventListener('abort', () => rej({ code: 'cancelled' }));
    setTimeout(() => window.failWith ? rej({ code: window.failWith }) : res({ headline: '색 조합이 좋아요 <b>', say: '네이비와 흰색이 깔끔합니다. 소매를 한 번 접어보세요.', good: ['색 대비가 또렷합니다'], change: ['소매를 한 번 접기'] }), window.delay);
  });
  const tts = { speak: t => { spoken.push({ t, listening: recs.some(r => r.on) }); return new Promise(r => setTimeout(r, 200)); }, stop() {} };
  window.claude = { use: async n => n === 'sample' ? sample : n === 'tts' ? tts : null };
  window.webkitSpeechRecognition = window.SpeechRecognition = class {
    constructor() { recs.push(this); } start() { this.on = true; } abort() { this.on = false; } };
  window.hear = t => { const r = recs.find(r => r.on); if (!r) return false; r.onresult({ resultIndex: 0, results: [[{ transcript: t }]] }); return true; };
  if (opt.deny) navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('', 'NotAllowedError'); };
};
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(html); }).listen(0);
  const url = 'http://localhost:' + srv.address().port;
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const errors = [];
  const open = async (opt = {}, view = { width: 390, height: 844 }) => {
    const p = await (await b.newContext({ viewport: view, permissions: ['camera'], colorScheme: opt.dark ? 'dark' : 'light' })).newPage();
    p.on('pageerror', e => errors.push(e.message)); await p.addInitScript(mock, opt); await p.goto(url); return p; };
  const st = p => p.textContent('#st'), snap = (p, n) => out && p.screenshot({ path: path.join(out, n + '.png'), fullPage: true });
  const idle = p => p.waitForFunction(() => recs.some(r => r.on), null, { timeout: 15000 });

  const p = await open(); await snap(p, '1-start');
  await p.fill('#occ', '저녁 결혼식'); await p.click('#start'); await idle(p);
  ok((await st(p)).includes('이거 어때'), '시작하면 음성 대기'); 
  await p.evaluate(() => hear('오늘 날씨 좋네')); await p.waitForTimeout(1300);
  ok(await p.isHidden('#count') && await p.evaluate(() => calls.length) === 0, '무관한 말은 무시');
  await p.evaluate(() => { hear('이거 어때'); setTimeout(() => hear('이거 어때 친구 결혼식인데'), 500); });
  await p.waitForSelector('#count:not([hidden])'); await snap(p, '2-count');
  await p.waitForFunction(() => spoken.length === 1, null, { timeout: 9000 }); await snap(p, '3-answer');
  let c = await p.evaluate(() => calls[0]);
  ok(c.n === 1 && c.type === 'image/jpeg' && c.size > 3000, '사진 1장이 JPEG로 전달됨 (' + c.size + 'B)');
  ok(c.p.includes('저녁 결혼식') && c.p.includes('친구 결혼식인데'), '상황과 뒤이은 말이 전달됨');
  ok(!(await p.evaluate(() => spoken[0].listening)), '낭독 중 음성 인식 꺼짐');
  ok(await p.textContent('#vh') === '색 조합이 좋아요 <b>', '답변은 글자로만 표시'); 
  await idle(p); ok(true, '낭독 뒤 다시 대기');
  await p.evaluate(() => hear('비교해줘')); await p.waitForSelector('#note:not([hidden])');
  ok((await p.textContent('#note')).includes('두 벌'), '한 벌이면 비교 안내'); await idle(p);
  await p.evaluate(() => hear('이거 어때')); await p.waitForFunction(() => spoken.length === 2, null, { timeout: 9000 }); await idle(p);
  await p.evaluate(() => hear('둘 중에 뭐가 더 나아')); await p.waitForFunction(() => spoken.length === 3); await idle(p);
  c = await p.evaluate(() => calls[2]); ok(c.n === 2 && c.p.includes('1번, 2번'), '비교에 사진 2장과 번호 전달');
  await p.evaluate(() => hear('클로드 신발은 뭐가 좋아')); await p.waitForFunction(() => spoken.length === 4); await idle(p);
  c = await p.evaluate(() => calls[3]); ok(c.n === 1 && c.p.includes('"신발은 뭐가 좋아"'), '추가 질문 전달');
  await p.click('#shoot'); await p.waitForTimeout(500); await p.click('#cancel'); await p.waitForTimeout(3500);
  ok(await p.evaluate(() => calls.length) === 4, '카운트다운 취소 시 촬영 안 함');
  await p.evaluate(() => { delay = 5000; }); await p.click('#shoot'); await p.waitForFunction(() => calls.length === 5, null, { timeout: 9000 }); await p.click('#cancel'); await idle(p);
  ok(await p.isHidden('#note') && await p.evaluate(() => spoken.length) === 4, '분석 취소 시 오류 없이 대기');
  await p.evaluate(() => { delay = 50; failWith = 'rate_limited'; }); await p.fill('#q', '벨트는?'); await p.press('#q', 'Enter'); await p.waitForSelector('#note:not([hidden])');
  ok((await p.textContent('#note')).includes('한도'), '오류를 한국어로 안내'); await idle(p);
  await p.evaluate(() => { const r = recs.find(r => r.on); r.on = false; r.onend(); }); await idle(p); ok(true, '인식이 끊기면 자동 재시작');
  await p.evaluate(() => { const r = recs.find(r => r.on); r.on = false; r.onerror({ error: 'not-allowed' }); r.onend(); });
  ok((await st(p)).includes('버튼'), '음성 거부 시 버튼 안내');
  await p.click('#end'); ok(await p.isVisible('#hero') && await p.evaluate(() => document.getElementById('cam').srcObject.getTracks().every(t => t.readyState === 'ended')), '끄면 카메라 정지');

  const d = await open({ deny: 1, dark: 1 }, { width: 360, height: 740 });
  await d.click('#start'); await d.waitForSelector('#note:not([hidden])'); ok((await d.textContent('#note')).includes('Safari'), '카메라 불가 안내');
  const png = await d.screenshot(); await d.setInputFiles('#file', { name: 'a.png', mimeType: 'image/png', buffer: png });
  await d.waitForFunction(() => spoken.length === 1); await d.waitForSelector('#hero:not([hidden])'); ok(true, '카메라 없이 사진 올리기로 평가');
  ok(await d.evaluate(() => document.documentElement.scrollWidth <= 360), '360px 가로 넘침 없음'); await snap(d, '4-dark360');
  const w = await open({}, { width: 1100, height: 760 }); await snap(w, '5-wide');
  ok(!errors.length, '스크립트 오류 없음 ' + errors.join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
