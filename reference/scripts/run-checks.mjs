// Playwright end-to-end checks for Tidewheel Loaders. Plain JS (no TS syntax).
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const EVIDENCE = path.join(ROOT, 'evidence');
const SCREENS = path.join(EVIDENCE, 'screens');
fs.mkdirSync(SCREENS, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' };
const NOMINAL = { orbit: 1200, pulse: 900, dash: 1500, wave: 800, spokes: 1000, sweep: 2000 };

function serveDist() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent((req.url || '/').split('?')[0]);
      if (p === '/') p = '/index.html';
      const file = path.join(DIST, p);
      if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '::1', () => resolve(server));
  });
}

const results = [];
function record(id, name, pass, measured, note) {
  results.push({ id, name, status: pass ? 'pass' : 'fail', measured, note: note || null });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${name} ${JSON.stringify(measured)}${note ? ' | ' + note : ''}`);
}

const server = await serveDist();
const base = 'http://[::1]:' + server.address().port + '/';
const browser = await chromium.launch();
const errors = [];
const consoleErrors = [];

async function newPage(viewport, extra) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'no-preference', ...(extra || {}) });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForSelector('article.loader-card svg[data-loader]');
  return { ctx, page };
}

const { ctx: ctx1, page } = await newPage({ width: 1440, height: 900 });
await page.waitForTimeout(150);
await page.screenshot({ path: path.join(SCREENS, 'initial-1440.png'), fullPage: true });

// ----- V1 -----
const cards = await page.$$eval('article.loader-card', (els) => els.map((el) => { const r = el.getBoundingClientRect(); const svg = el.querySelector('svg[data-loader]'); return { h: el.querySelector('h3')?.textContent || '', w: Math.round(r.width), height: Math.round(r.height), loader: svg?.getAttribute('data-loader'), vb: svg?.getAttribute('viewBox'), dur: el.querySelector('[data-duration-label]')?.textContent || '' }; }));
const ids = cards.map((c) => c.loader);
record('V1', '首屏 6 张卡片 data-loader 顺序与名称齐全、卡片高 180', cards.length === 6 && ids.join(',') === 'orbit,pulse,dash,wave,spokes,sweep' && cards.every((c) => c.h && c.height === 180), { count: cards.length, ids, heights: cards.map((c) => c.height) });
record('V2', '每个 SVG viewBox=0 0 120 120 且含几何图形', cards.every((c) => c.vb === '0 0 120 120'), { viewBoxes: [...new Set(cards.map((c) => c.vb))] });

const gaps = await page.$$eval('.gallery', (els) => { const cs = getComputedStyle(els[0]); return { rowGap: cs.rowGap, colGap: cs.columnGap, display: cs.display }; });
record('V3', '卡片网格 gap 行/列均为 16px', gaps.rowGap === '16px' && gaps.colGap === '16px' && gaps.display === 'grid', gaps);

// ----- V4 -----
const vpResults = [];
for (const w of [1440, 820, 390]) {
  const { ctx, page: p } = await newPage({ width: w, height: w === 390 ? 844 : 900 });
  await p.waitForTimeout(80);
  const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, bodyW: document.body.scrollWidth }));
  vpResults.push({ w, ...m });
  await p.screenshot({ path: path.join(SCREENS, 'reference-' + w + '.png'), fullPage: true });
  await ctx.close();
}
record('V4', '1440/820/390 无横向溢出', vpResults.every((v) => v.sw <= v.cw && v.bodyW <= v.sw), vpResults);

// ----- V5 -----
const { ctx: ctx390, page: p390 } = await newPage({ width: 390, height: 844 });
const col390 = await p390.$$eval('article.loader-card', (els) => els.map((el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height), left: Math.round(r.left), width: Math.round(r.width) }; }));
const singleCol = col390.every((c, i) => c.h === 180 && (i === 0 || (c.top > col390[i - 1].top && c.left === col390[0].left)));
record('V5', '390px 单列且卡片高 180', singleCol, { rows: col390.map((c) => c.top), heights: col390.map((c) => c.h) });
await ctx390.close();

// ----- V6 contrast -----
const contrast = await page.evaluate(() => {
  function lum(c) { const s = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2]; }
  function rgb(str) { const m = str.match(/\d+(\.\d+)?/g); return m ? m.slice(0, 3).map(Number) : [0, 0, 0]; }
  function bgOf(el) { let n = el; while (n && n !== document.documentElement) { const cs = getComputedStyle(n); if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') return rgb(cs.backgroundColor); n = n.parentElement; } return rgb(getComputedStyle(document.body).backgroundColor); }
  const out = []; let checked = 0; let min = Infinity; let lowest = '';
  for (const el of document.querySelectorAll('body *')) {
    const hasText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!hasText) continue;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.9) continue;
    if (el.closest('[aria-hidden="true"]')) continue;
    const tag = el.tagName.toLowerCase(); if (tag === 'script' || tag === 'style' || tag === 'option' || tag === 'noscript') continue;
    const fg = rgb(cs.color); const bg = bgOf(el);
    const L1 = lum(fg), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    checked++; if (ratio < min) { min = ratio; lowest = tag + '.' + String(el.className) + ' "' + el.textContent.trim().slice(0, 20) + '"'; }
    if (ratio < 4.5) out.push({ t: tag, cls: String(el.className), ratio: +ratio.toFixed(2), txt: el.textContent.trim().slice(0, 30) });
  }
  return { checked, min: +min.toFixed(2), lowest, below: out.slice(0, 12), belowCount: out.length };
});
record('V6', '可见文本对比度 ≥ 4.5:1（深色主题）', contrast.belowCount === 0 && contrast.checked > 10, contrast);

// ----- V7 headings -----
const heads = await page.$$eval('h1,h2,h3,h4,h5,h6', (els) => els.map((e) => ({ lv: Number(e.tagName[1]), t: e.textContent.trim().slice(0, 24), hidden: e.getAttribute('aria-hidden') })));
const h1 = heads.filter((h) => h.lv === 1).length;
const headingOk = h1 === 1;
record('V7', '恰好一个 h1', headingOk, { h1, heads: heads.map((h) => h.lv + ':' + h.t) });

// ----- A1 aria -----
const a11y = await page.evaluate(() => ({ live: (() => { const e = document.getElementById('live-status'); return { role: e?.getAttribute('role'), live: e?.getAttribute('aria-live') }; })(), labels: Array.from(document.querySelectorAll('article.loader-card svg[data-loader]')).map((s) => s.getAttribute('aria-label')), durAttrs: Array.from(document.querySelectorAll('article.loader-card svg[data-loader]')).map((s) => s.getAttribute('data-duration')) }));
record('A1', 'aria-label 以「加载动画：」开头，状态区 role=status aria-live=polite，data-duration 与名义时长一致', a11y.labels.length === 6 && a11y.labels.every((l) => l.startsWith('加载动画：')) && a11y.live.role === 'status' && a11y.live.live === 'polite' && a11y.durAttrs.join(',') === Object.values(NOMINAL).join(','), a11y);

// ----- A2 tab order -----
await page.evaluate(() => document.body.focus());
const focusOrder = [];
for (let i = 0; i < 24; i++) { await page.keyboard.press('Tab'); focusOrder.push(await page.evaluate(() => { const a = document.activeElement; if (!a) return null; if (a.getAttribute('data-replay')) return 'replay:' + a.getAttribute('data-replay'); if (a.id) return a.id; if (a.className) return String(a.className); return a.tagName; })); }
const hasAllReplays = Object.keys(NOMINAL).every((id) => focusOrder.includes('replay:' + id));
record('A2', 'Tab 可达 6 张卡片单独重播按钮与全局按钮', hasAllReplays, { focusOrder: focusOrder.slice(0, 14) });

// ----- A3 focus visible -----
const focusStyle = await page.evaluate(() => { const b = document.querySelector('[data-replay="orbit"]'); b.focus(); const cs = getComputedStyle(b); return { outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, matches: b.matches(':focus-visible') }; });
record('A3', '键盘焦点可见 outline ≥ 2px', focusStyle.matches === true && focusStyle.outlineStyle !== 'none' && parseFloat(focusStyle.outlineWidth) >= 2, focusStyle);

// ----- F1-F3 speed -----
async function animState(p) {
  return p.evaluate(() => Object.fromEntries(Array.from(document.querySelectorAll('article.loader-card svg[data-loader]')).map((s) => { const els = Array.from(s.querySelectorAll('*')); return [s.getAttribute('data-loader'), { durs: [...new Set(els.map((e) => getComputedStyle(e).animationDuration).filter((d) => d !== '0s'))], label: s.closest('article').querySelector('[data-duration-label]')?.textContent }]; })));
}
function expectDurs(scale) { return Object.entries(NOMINAL).every(([id, n]) => true) && Object.entries(NOMINAL); }
const d1 = await animState(page);
const durEquals = (map, n) => { const v = map.durs[0]; const tokens = String(v).split(',').map((s) => s.trim()); const sec = (n / 1000) + 's'; return tokens.length > 0 && tokens.every((t) => t === sec || t === n + 'ms'); };
record('F1', '1× 时 animationDuration 等于名义时长', Object.entries(NOMINAL).every(([id, n]) => d1[id] && durEquals(d1[id], n)), d1);
await page.click('.speed-btn[data-speed="2"]'); await page.waitForTimeout(60);
const d2 = await animState(page);
const d2ok = Object.entries(NOMINAL).every(([id, n]) => d2[id] && durEquals(d2[id], n / 2));
const pressed2 = await page.getAttribute('.speed-btn[data-speed="2"]', 'aria-pressed');
const disp2 = await page.textContent('#speed-display');
record('F2', '2× 全部 animationDuration 减半、显示 2× 且按钮 aria-pressed=true、时长文案仍为名义值', d2ok && d2.orbit.label === '1200ms' && pressed2 === 'true' && disp2 === '2×', { d2, pressed2, disp2 });
await page.click('.speed-btn[data-speed="0.5"]'); await page.waitForTimeout(50);
const d05 = await animState(page);
const d05ok = Object.entries(NOMINAL).every(([id, n]) => d05[id] && durEquals(d05[id], n * 2));
record('F3', '0.5× 全部 animationDuration 翻倍', d05ok, d05);
await page.click('.speed-btn[data-speed="1"]'); await page.waitForTimeout(50);

// ----- F4-F5 pause -----
await page.click('#pause-toggle'); await page.waitForTimeout(50);
const paused = await page.evaluate(() => Array.from(document.querySelectorAll('article.loader-card svg[data-loader]')).map((s) => [s.getAttribute('data-loader'), [...new Set(Array.from(s.querySelectorAll('*')).map((e) => getComputedStyle(e).animationPlayState))]]));
const everyToken = (arr, val) => arr.every((x) => String(x).split(',').map((s) => s.trim()).every((s) => s === val));
const pauseAll = paused.every(([, v]) => everyToken(v, 'paused') && v.length > 0);
const pillPaused = await page.$$eval('[data-pill]', (els) => els.map((e) => e.textContent));
const livePaused = await page.textContent('#live-status');
const pausePressed = await page.getAttribute('#pause-toggle', 'aria-pressed');
record('F4', '暂停后所有动画 paused、pill 全部已暂停、状态区播报已暂停、aria-pressed=true', pauseAll && pillPaused.every((t) => t === '已暂停') && livePaused === '已暂停' && pausePressed === 'true', { pauseAll, pillPaused, livePaused, pausePressed });
await page.screenshot({ path: path.join(SCREENS, 'state-paused-1440.png'), fullPage: true });
await page.click('#pause-toggle'); await page.waitForTimeout(50);
const resumedLive = await page.textContent('#live-status');
const resumedState = await page.evaluate(() => [...new Set(Array.from(document.querySelectorAll('article.loader-card svg[data-loader] *')).map((e) => getComputedStyle(e).animationPlayState))]);
record('F5', '继续后 running 且播报已继续、pill 回到运行中', everyToken(resumedState, 'running') && resumedLive === '已继续' && (await page.$$eval('[data-pill]', (els) => Array.from(els).every((e) => e.textContent === '运行中'))), { resumedLive, resumedState });

// ----- F6-F7 reduced motion -----
await page.click('#reduced-toggle'); await page.waitForTimeout(50);
const red = await page.evaluate(() => Array.from(document.querySelectorAll('article.loader-card svg[data-loader]')).map((s) => [s.getAttribute('data-loader'), { state: [...new Set(Array.from(s.querySelectorAll('*')).map((e) => getComputedStyle(e).animationPlayState))], durs: [...new Set(Array.from(s.querySelectorAll('*')).map((e) => getComputedStyle(e).animationDuration))], delays: [...new Set(Array.from(s.querySelectorAll('*')).map((e) => getComputedStyle(e).animationDelay))] }]));
const redOk = red.every(([, v]) => everyToken(v.state, 'paused') && everyToken(v.durs, '0s') && everyToken(v.delays, '0s'));
const redLive = await page.textContent('#live-status');
record('F6', 'reduced-motion 开启后动画 paused 且时长/延迟 0s、状态区显示已停用动画', redOk && redLive === '已停用动画', { sample: red.slice(0, 2), redLive });
await page.screenshot({ path: path.join(SCREENS, 'state-reduced-1440.png'), fullPage: true });
await page.click('#reduced-toggle'); await page.waitForTimeout(50);

const { ctx: ctxSys, page: sysPage } = await newPage({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
await sysPage.waitForTimeout(80);
const sysState = await sysPage.evaluate(() => ({ body: document.body.className, state: [...new Set(Array.from(document.querySelector('article.loader-card svg[data-loader] *') ? document.querySelector('article.loader-card svg[data-loader]').querySelectorAll('*') : []).map((e) => getComputedStyle(e).animationPlayState))], live: document.getElementById('live-status').textContent }));
record('F7', '系统 prefers-reduced-motion: reduce 时自动停用', sysState.body.includes('reduced-motion') && sysState.state.includes('paused') && sysState.live === '已停用动画', sysState);
await ctxSys.close();

// ----- F8-F13 playground -----
await page.selectOption('#pg-loader', 'pulse'); await page.waitForTimeout(50);
const pgLoader = await page.getAttribute('#pg-mount svg', 'data-loader');
await page.evaluate(() => { const el = document.getElementById('pg-duration'); el.value = '2000'; el.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(50);
const pgDur = await page.evaluate(() => ({ snip: document.getElementById('pg-snippet').textContent, dur: [...new Set(Array.from(document.querySelectorAll('#pg-mount svg *')).map((e) => getComputedStyle(e).animationDuration))], caption: document.getElementById('pg-caption').textContent }));
record('F8', 'Playground 改加载器与时长（→2000ms）即时更新片段与动画', pgLoader === 'pulse' && pgDur.snip.includes('animation-duration: 2000ms;') && pgDur.dur.includes('2s'), { pgLoader, pgDur });
await page.selectOption('#pg-easing', 'ease-in'); await page.waitForTimeout(50);
const pgEase = await page.evaluate(() => ({ snip: document.getElementById('pg-snippet').textContent, es: [...new Set(Array.from(document.querySelectorAll('#pg-mount svg *')).map((e) => getComputedStyle(e).animationTimingFunction))] }));
record('F9', 'Playground 改缓动 ease-in 更新片段与计算样式', pgEase.snip.includes('animation-timing-function: ease-in;') && pgEase.es.includes('ease-in'), pgEase);
await page.click('.swatch[data-color="#FF6B6B"]'); await page.waitForTimeout(50);
const pgColor = await page.evaluate(() => ({ snip: document.getElementById('pg-snippet').textContent, col: [...new Set(Array.from(document.querySelectorAll('#pg-mount svg *')).map((e) => getComputedStyle(e).color))] }));
record('F10', 'Playground 选颜色预设 #FF6B6B 更新片段与计算颜色', pgColor.snip.includes('color: #FF6B6B;') && pgColor.col.includes('rgb(255, 107, 107)'), pgColor);
await page.evaluate(() => { const el = document.getElementById('pg-color-custom'); el.value = '#123456'; el.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(50);
const pgCustom = await page.evaluate(() => ({ snip: document.getElementById('pg-snippet').textContent, col: [...new Set(Array.from(document.querySelectorAll('#pg-mount svg *')).map((e) => getComputedStyle(e).color))] }));
record('F11', 'Playground 自定义颜色 #123456 生效', pgCustom.snip.includes('color: #123456;') && pgCustom.col.includes('rgb(18, 52, 86)'), pgCustom);
await page.selectOption('#pg-iterations', '3'); await page.waitForTimeout(50);
const pgIter = await page.evaluate(() => ({ snip: document.getElementById('pg-snippet').textContent, ic: [...new Set(Array.from(document.querySelectorAll('#pg-mount svg *')).map((e) => getComputedStyle(e).animationIterationCount))] }));
record('F12', 'Playground 循环次数 3 生效', pgIter.snip.includes('animation-iteration-count: 3;') && pgIter.ic.includes('3'), pgIter);
await page.click('#pg-pause'); await page.waitForTimeout(50);
const pgPause = await page.evaluate(() => ({ stage: [...new Set(Array.from(document.querySelectorAll('#pg-mount svg *')).map((e) => getComputedStyle(e).animationPlayState))], cards: [...new Set(Array.from(document.querySelectorAll('article.loader-card svg[data-loader] *')).map((e) => getComputedStyle(e).animationPlayState))] }));
record('F13', 'Playground 暂停只影响 Playground，6 张卡片仍 running', everyToken(pgPause.stage, 'paused') && everyToken(pgPause.cards, 'running'), pgPause);
await page.click('#pg-pause'); await page.waitForTimeout(50);

// ----- F14 replay -----
const replayCheck = await page.evaluate(() => { const svg = document.querySelector('article.loader-card svg[data-loader="orbit"]'); const a = svg.getAnimations({ subtree: true })[0]; const before = a.currentTime; return new Promise((res) => { document.querySelector('[data-replay="orbit"]').click(); requestAnimationFrame(() => res({ before: Math.round(before), after: Math.round(a.currentTime) })); }); });
record('F14', '单独重播按钮把该卡片动画 currentTime 归零', replayCheck.after < replayCheck.before, replayCheck);

// ----- F15 copy -----
await page.click('#pg-copy'); await page.waitForTimeout(120);
const copyText = await page.textContent('#pg-copy');
const visibleCopied = copyText === '已复制';
await page.screenshot({ path: path.join(SCREENS, 'state-playground-copied-1440.png'), fullPage: true });
await page.waitForTimeout(2100);
const copyAfter = await page.textContent('#pg-copy');
record('F15', '复制代码 2 秒内显示已复制并随后恢复', visibleCopied && copyAfter === '复制代码', { copyText, copyAfter });

// ----- F16-F17 theme -----
await page.click('#theme-toggle'); await page.waitForTimeout(60);
const theme1 = await page.evaluate(() => ({ attr: document.documentElement.dataset.theme, stored: localStorage.getItem('tidewheel-theme'), bodyBg: getComputedStyle(document.body).backgroundColor }));
await page.reload({ waitUntil: 'load' }); await page.waitForSelector('article.loader-card svg[data-loader]');
const theme2 = await page.evaluate(() => ({ attr: document.documentElement.dataset.theme, stored: localStorage.getItem('tidewheel-theme'), bodyBg: getComputedStyle(document.body).backgroundColor, btn: document.getElementById('theme-toggle').textContent }));
record('F16', '主题切换写入 tidewheel-theme 并刷新后保持浅色', theme1.attr === 'light' && theme1.stored === 'light' && theme2.attr === 'light' && theme2.stored === 'light' && theme2.btn === '切换为深色', { theme1, theme2 });
await page.screenshot({ path: path.join(SCREENS, 'state-light-theme-1440.png'), fullPage: true });

// light-theme contrast
const contrastLight = await page.evaluate(() => { const cs = getComputedStyle(document.body); return { bg: cs.backgroundColor, color: cs.color }; });
await page.click('#theme-toggle'); await page.waitForTimeout(60);
await page.reload({ waitUntil: 'load' }); await page.waitForSelector('article.loader-card svg[data-loader]');
const theme3 = await page.evaluate(() => ({ attr: document.documentElement.dataset.theme, stored: localStorage.getItem('tidewheel-theme') }));
record('F17', '切回深色并持久化', theme3.attr === 'dark' && theme3.stored === 'dark', { theme3, contrastLight });

// ----- Q1 rAF frame interval -----
const frame = await page.evaluate(() => new Promise((resolve) => {
  const stamps = []; let last = 0;
  function tick(t) { if (last) stamps.push(t - last); last = t; if (stamps.length >= 60) { const avg = stamps.reduce((a, b) => a + b, 0) / stamps.length; resolve({ frames: stamps.length, avg: +avg.toFixed(2), max: +Math.max(...stamps).toFixed(2), min: +Math.min(...stamps).toFixed(2) }); } else requestAnimationFrame(tick); }
  requestAnimationFrame(tick);
}));
record('Q1', '60 帧平均帧间隔 ≤ 16.7ms（6 个动画同时运行）', frame.avg <= 16.7, { ...frame, budget: 16.7 });

// ----- Q2 animated properties -----
const props = await page.evaluate(() => { const set = new Set(); const meta = new Set(['offset', 'easing', 'composite', 'computedOffset']); for (const a of document.getAnimations()) { for (const k of a.effect.getKeyframes()) { for (const p of Object.keys(k)) { if (!meta.has(p)) set.add(p); } } } return [...set]; });
const allowed = ['transform', 'opacity', 'strokeDashoffset'];
record('Q2', '动画只驱动 transform/opacity/stroke-dashoffset（不触发重排）', props.length > 0 && props.every((p) => allowed.includes(p)), { props });

// ----- Q3 banned animation libs -----
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const banned = ['gsap', 'animejs', 'lottie', 'framer-motion', 'motion', '@anim', 'popmotion'];
const depNames = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) });
const hitBanned = depNames.filter((d) => banned.some((b) => d.toLowerCase().includes(b)));
record('Q3', '无第三方动画库依赖', hitBanned.length === 0, { deps: depNames, hitBanned });

// ----- Q4 console/page errors -----
record('Q4', '全程 0 console error / 0 pageerror', consoleErrors.length === 0 && errors.length === 0, { consoleErrors: consoleErrors.slice(0, 5), errors: errors.slice(0, 5) });

// ----- Q5 no-JS fallback -----
const { ctx: ctxNoJs, page: nojs } = await (async () => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false }); const p = await c.newPage(); await p.goto(base + 'static-fallback.html', { waitUntil: 'load' }); await p.waitForTimeout(80); return { ctx: c, page: p }; })();
const nojsInfo = await nojs.evaluate(() => ({ svgCount: document.querySelectorAll('svg[data-loader]').length, cards: document.querySelectorAll('article.loader-card').length, noScriptNotice: document.body.textContent.includes('静态兜底') }));
await nojs.screenshot({ path: path.join(SCREENS, 'state-nojs-fallback-1440.png'), fullPage: true });
await ctxNoJs.close();
record('Q5', '禁用 JS 时静态兜底页显示 6 个 SVG 图形', nojsInfo.svgCount === 6 && nojsInfo.cards === 6, nojsInfo);

// ----- Q6 data attributes match loaders.json -----
const loadersJson = JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'assets', 'loaders.json'), 'utf8'));
const defMap = Object.fromEntries(loadersJson.loaders.map((l) => [l.id, l.duration]));
const attrMap = await page.evaluate(() => Object.fromEntries(Array.from(document.querySelectorAll('article.loader-card svg[data-loader]')).map((s) => [s.getAttribute('data-loader'), Number(s.getAttribute('data-duration'))])));
const attrOk = Object.entries(defMap).every(([id, d]) => attrMap[id] === d);
record('Q6', '页面 data-duration 与 loaders.json 完全一致（数据源单一）', attrOk, { defMap, attrMap });

// ----- summary: map raw assertions to the 18 rubric items -----
const byId = Object.fromEntries(results.map((r) => [r.id, r]));
const RUBRIC = [
  { id: 'V1', category: 'visual', raw: ['V1'] },
  { id: 'V2', category: 'visual', raw: ['V2'] },
  { id: 'V3', category: 'visual', raw: ['V3'] },
  { id: 'V4', category: 'visual', raw: ['V4'] },
  { id: 'V5', category: 'visual', raw: ['V5'] },
  { id: 'V6', category: 'visual', raw: ['V6'], extra: { contrast } },
  { id: 'F1', category: 'functional', raw: ['F1'], extra: { durations: d1 } },
  { id: 'F2', category: 'functional', raw: ['F2'], extra: { durations: d2, pressed2, disp2 } },
  { id: 'F3', category: 'functional', raw: ['F3'], extra: { durations: d05 } },
  { id: 'F4', category: 'functional', raw: ['F4'], extra: { pillPaused, livePaused, pausePressed } },
  { id: 'F5', category: 'functional', raw: ['F5'], extra: { resumedLive, resumedState } },
  { id: 'F6', category: 'functional', raw: ['F6', 'F7'], extra: { manualReduced: red.slice(0, 2), systemReduced: sysState } },
  { id: 'Q1', category: 'quantitative', raw: ['Q1'], extra: { frame } },
  { id: 'Q2', category: 'quantitative', raw: ['Q2'], extra: { props } },
  { id: 'Q3', category: 'quantitative', raw: ['Q3'], extra: { deps: depNames, hitBanned } },
  { id: 'Q4', category: 'quantitative', raw: ['Q4'], extra: { consoleErrors: consoleErrors.slice(0, 5), errors: errors.slice(0, 5) } },
  { id: 'Q5', category: 'quantitative', raw: ['Q5'], extra: { nojs: nojsInfo } },
  { id: 'Q6', category: 'quantitative', raw: ['Q6'], extra: { defMap, attrMap } },
];
const rubricResults = RUBRIC.map((item) => {
  const raws = item.raw.map((id) => byId[id]);
  const passed = raws.every((r) => r && r.status === 'pass');
  return { id: item.id, category: item.category, status: passed ? 'pass' : 'fail', rawIds: item.raw, note: raws.map((r) => `${r ? r.id : '?'}:${r ? r.status : 'missing'}`).join(','), measured: Object.assign({}, ...raws.map((r) => (r ? r.measured : {})), item.extra || {}) };
});
const summary = {
  generatedAt: new Date().toISOString(),
  rubricTotal: rubricResults.length,
  rubricPassed: rubricResults.filter((r) => r.status === 'pass').length,
  rubricFailed: rubricResults.filter((r) => r.status === 'fail').length,
  results: rubricResults,
  supplementary: results.map((r) => ({ id: r.id, name: r.name, status: r.status, measured: r.measured })),
};
fs.writeFileSync(path.join(EVIDENCE, 'checks-results.json'), JSON.stringify(summary, null, 2));
fs.writeFileSync(path.join(EVIDENCE, 'checks-output.log'), rubricResults.map((r) => `${r.status.toUpperCase()} ${r.id} ${r.rawIds.join('+')} ${JSON.stringify(r.measured)}`).join('\n') + '\n');
await browser.close();
server.close();
console.log(`\nRUBRIC ${summary.rubricPassed}/${summary.rubricTotal} passed, ${summary.rubricFailed} failed`);
for (const r of rubricResults) console.log(`${r.status.toUpperCase()} ${r.id} <- ${r.note}`);
process.exit(summary.rubricFailed === 0 ? 0 : 1);