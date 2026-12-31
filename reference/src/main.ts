import './style.css';
import loadersRaw from '../../assets/loaders.json';
import tokensRaw from '../../assets/design-tokens.json';
import { normalizeLoaders, scaledDuration, playgroundSnippet, toModel, type LoaderModel, type Tokens } from './data';
import { renderLoader } from './loaders';

const tokens = tokensRaw as unknown as Tokens;
const loaders: LoaderModel[] = normalizeLoaders(loadersRaw);

type StatusState = 'running' | 'paused' | 'reduced';
interface AppState {
  speed: number;
  paused: boolean;
  reducedMotion: boolean;
  theme: 'dark' | 'light';
  pg: {
    loader: string;
    duration: number;
    easing: string;
    color: string;
    iterations: number | 'infinite';
    paused: boolean;
  };
}

const state: AppState = {
  speed: 1,
  paused: false,
  reducedMotion: false,
  theme: 'dark',
  pg: { loader: 'orbit', duration: tokens.motion.playgroundDuration.default, easing: tokens.motion.easings[0], color: tokens.colorPresets[0].value, iterations: 'infinite', paused: false },
};

function loadTheme(): 'dark' | 'light' {
  try { return localStorage.getItem(tokens.storage.themeKey) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
}
function saveTheme(t: 'dark' | 'light') { try { localStorage.setItem(tokens.storage.themeKey, t); } catch { /* storage unavailable */ } }

function statusText(): string {
  if (state.reducedMotion) return '已停用动画';
  return state.paused ? '已暂停' : '已继续';
}
function statusOf(): StatusState {
  if (state.reducedMotion) return 'reduced';
  return state.paused ? 'paused' : 'running';
}
function pillLabel(s: StatusState): string { return s === 'running' ? '运行中' : s === 'paused' ? '已暂停' : '已停用'; }

function setDurationVar(svg: Element, ms: number) {
  svg.querySelectorAll<SVGElement>('*').forEach((el) => el.style.setProperty('--dur', ms + 'ms'));
  svg.setAttribute('data-duration', String(ms));
}

function cardHtml(m: LoaderModel): string {
  return [
    `<article class="loader-card" data-loader-card="${m.id}">`,
    `  <div class="card-head"><h3>${m.name}</h3><span class="pill" data-pill="${m.id}" data-state="running">运行中</span></div>`,
    `  <div class="card-body">${renderLoader(m)}<div class="meta"><div>时长 <code data-duration-label="${m.id}">${m.nominalDuration}ms</code></div><div>缓动 <code>${m.easing}</code></div></div></div>`,
    `  <div class="card-foot"><span class="meta">${m.id}</span><button type="button" class="card-replay" data-replay="${m.id}" aria-label="单独重播 ${m.name}">重播</button></div>`,
    `</article>`,
  ].join('');
}

function appHtml(): string {
  return [
    `<div class="page">`,
    `  <header class="top"><div><h1>Tidewheel Loaders</h1><p>Tidewheel Dispatch 同城单车快递调度台的加载动画组件库：6 个 SVG 动画 + 速度 / 暂停 / reduced-motion 全局控制 + Playground 参数面板与 CSS 片段复制。</p></div>`,
    `    <div class="control-group"><button type="button" id="theme-toggle" aria-pressed="false">切换为浅色</button></div></header>`,
    `  <section id="controls" aria-labelledby="controls-title">`,
    `    <h2 id="controls-title">全局控制<small>速度、暂停与 reduced-motion</small></h2>`,
    `    <div class="controls">`,
    `      <div class="control-group" role="group" aria-label="速度档"><span class="label">速度</span>`,
    `        <button type="button" class="speed-btn" data-speed="0.5" aria-pressed="false">0.5×</button>`,
    `        <button type="button" class="speed-btn" data-speed="1" aria-pressed="true">1×</button>`,
    `        <button type="button" class="speed-btn" data-speed="2" aria-pressed="false">2×</button>`,
    `        <span id="speed-display" aria-live="off">1×</span></div>`,
    `      <div class="control-group"><button type="button" id="pause-toggle" aria-pressed="false">暂停</button>`,
    `        <button type="button" id="reduced-toggle" aria-pressed="false">停用动画</button></div>`,
    `      <span id="live-status" role="status" aria-live="polite">运行中</span>`,
    `    </div>`,
    `  </section>`,
    `  <section id="gallery" aria-labelledby="gallery-title">`,
    `    <h2 id="gallery-title">加载器<small>6 个 SVG 加载器，卡片含名称、时长、缓动与状态</small></h2>`,
    `    <div class="gallery">${loaders.map(cardHtml).join('')}</div>`,
    `  </section>`,
    `  <section id="playground" aria-labelledby="playground-title">`,
    `    <h2 id="playground-title">Playground<small>调参并复制 CSS 片段</small></h2>`,
    `    <div class="playground-grid">`,
    `      <div class="pg-panel pg-stage" id="pg-stage"><div id="pg-mount"></div><span class="meta" id="pg-caption"></span></div>`,
    `      <div class="pg-panel"><div class="pg-options">`,
    `        <label><span class="label">加载器</span><select id="pg-loader">${loaders.map((m) => `<option value="${m.id}">${m.name}</option>`).join('')}</select></label>`,
    `        <label><span class="label">时长</span><input type="range" id="pg-duration" min="${tokens.motion.playgroundDuration.min}" max="${tokens.motion.playgroundDuration.max}" step="${tokens.motion.playgroundDuration.step}" value="${state.pg.duration}" /><output id="pg-duration-out" for="pg-duration">${state.pg.duration}ms</output></label>`,
    `        <label><span class="label">缓动</span><select id="pg-easing">${tokens.motion.easings.map((e) => `<option value="${e}">${e}</option>`).join('')}</select></label>`,
    `        <label><span class="label">颜色</span><span class="swatch-row" role="group" aria-label="颜色预设">${tokens.colorPresets.map((p, i) => `<button type="button" class="swatch" data-color="${p.value}" data-preset="${p.id}" aria-label="${p.label} ${p.value}" title="${p.label}" aria-pressed="${i === 0}" style="background:${p.value}"></button>`).join('')}<input type="color" id="pg-color-custom" aria-label="自定义颜色" value="${state.pg.color}" /></span></label>`,
    `        <label><span class="label">循环</span><select id="pg-iterations"><option value="1">1 次</option><option value="3">3 次</option><option value="infinite" selected>∞</option></select></label>`,
    `        <label><span class="label">暂停</span><button type="button" id="pg-pause" aria-pressed="false">暂停 Playground</button></label>`,
    `      </div>`,
    `      <pre id="pg-snippet"></pre><div class="pg-copy-row"><button type="button" id="pg-copy">复制代码</button><span id="live-copy" role="status" aria-live="polite"></span></div>`,
    `      </div>`,
    `    </div>`,
    `  </section>`,
    `  <footer class="top"><p>Tidewheel Dispatch 为虚构品牌 · 加载动画组件库参考实现 · MIT</p></footer>`,
    `</div>`,
  ].join('');
}

function applySpeed() {
  document.querySelectorAll<HTMLButtonElement>('.speed-btn').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === state.speed)));
  const disp = document.getElementById('speed-display');
  if (disp) disp.textContent = state.speed + '×';
  document.querySelectorAll<SVGElement>('article.loader-card svg[data-loader]').forEach((svg) => {
    const m = loaders.find((l) => l.id === svg.dataset.loader)!;
    setDurationVar(svg, scaledDuration(m.nominalDuration, state.speed));
  });
}

function applyGlobal() {
  document.body.classList.toggle('paused', state.paused);
  document.body.classList.toggle('reduced-motion', state.reducedMotion);
  const st = statusOf();
  document.querySelectorAll<HTMLElement>('[data-pill]').forEach((p) => {
    p.dataset.state = st;
    p.textContent = pillLabel(st);
  });
  const live = document.getElementById('live-status');
  if (live) live.textContent = statusText();
  const pause = document.getElementById('pause-toggle');
  if (pause) { pause.setAttribute('aria-pressed', String(state.paused)); pause.textContent = state.paused ? '继续' : '暂停'; }
  const red = document.getElementById('reduced-toggle');
  if (red) red.setAttribute('aria-pressed', String(state.reducedMotion));
}

function renderPlayground() {
  const m = loaders.find((l) => l.id === state.pg.loader)!;
  const base = toModel({ id: m.id, name: m.name, duration: state.pg.duration, easing: state.pg.easing, color: state.pg.color, viewBox: m.viewBox, geometry: m.geometry });
  const mount = document.getElementById('pg-mount');
  if (mount) {
    const label = '加载动画：' + m.name + '（Playground）';
    mount.innerHTML = renderLoader(base, label);
    const svg = mount.querySelector('svg')!;
    setDurationVar(svg, state.pg.duration);
    svg.style.setProperty('--ease', state.pg.easing);
    svg.querySelectorAll<SVGElement>('*').forEach((el) => {
      el.style.animationIterationCount = state.pg.iterations === 'infinite' ? 'infinite' : String(state.pg.iterations);
      el.style.color = state.pg.color;
      el.style.setProperty('--ease', state.pg.easing);
    });
    const cap = document.getElementById('pg-caption');
    if (cap) cap.textContent = m.name + ' · ' + state.pg.duration + 'ms · ' + state.pg.easing + ' · ' + state.pg.iterations;
  }
  const code = document.getElementById('pg-snippet');
  if (code) code.textContent = playgroundSnippet({ name: m.name, duration: state.pg.duration, easing: state.pg.easing, color: state.pg.color, iterations: state.pg.iterations });
  const durOut = document.getElementById('pg-duration-out');
  if (durOut) durOut.textContent = state.pg.duration + 'ms';
  const custom = document.getElementById('pg-color-custom') as HTMLInputElement | null;
  if (custom) custom.value = state.pg.color;
  document.querySelectorAll<HTMLButtonElement>('.swatch').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color?.toLowerCase() === state.pg.color.toLowerCase())));
  document.body.classList.toggle('pg-paused', state.pg.paused);
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  const t = document.getElementById('theme-toggle');
  if (t) { t.textContent = state.theme === 'light' ? '切换为深色' : '切换为浅色'; t.setAttribute('aria-pressed', String(state.theme === 'light')); }
}

function wire() {
  document.querySelectorAll<HTMLButtonElement>('.speed-btn').forEach((b) => b.addEventListener('click', () => { state.speed = Number(b.dataset.speed); applySpeed(); }));
  document.getElementById('pause-toggle')?.addEventListener('click', () => { state.paused = !state.paused; state.reducedMotion = false; applyGlobal(); });
  document.getElementById('reduced-toggle')?.addEventListener('click', () => { state.reducedMotion = !state.reducedMotion; if (state.reducedMotion) state.paused = false; applyGlobal(); });
  document.querySelectorAll<HTMLButtonElement>('[data-replay]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.replay!;
    const svg = document.querySelector<SVGSVGElement>(`article.loader-card svg[data-loader="${id}"]`);
    if (!svg) return;
    svg.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = 0; });
  }));
  document.getElementById('theme-toggle')?.addEventListener('click', () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; saveTheme(state.theme); applyTheme(); });

  const sel = document.getElementById('pg-loader') as HTMLSelectElement | null;
  sel?.addEventListener('change', () => { state.pg.loader = sel.value; renderPlayground(); });
  const rng = document.getElementById('pg-duration') as HTMLInputElement | null;
  rng?.addEventListener('input', () => { state.pg.duration = Number(rng.value); renderPlayground(); });
  const ease = document.getElementById('pg-easing') as HTMLSelectElement | null;
  ease?.addEventListener('change', () => { state.pg.easing = ease.value; renderPlayground(); });
  document.querySelectorAll<HTMLButtonElement>('.swatch').forEach((b) => b.addEventListener('click', () => { state.pg.color = b.dataset.color!; renderPlayground(); }));
  const custom = document.getElementById('pg-color-custom') as HTMLInputElement | null;
  custom?.addEventListener('input', () => { state.pg.color = custom.value; renderPlayground(); });
  const iter = document.getElementById('pg-iterations') as HTMLSelectElement | null;
  iter?.addEventListener('change', () => { state.pg.iterations = iter.value === 'infinite' ? 'infinite' : Number(iter.value); renderPlayground(); });
  document.getElementById('pg-pause')?.addEventListener('click', () => { state.pg.paused = !state.pg.paused; document.body.classList.toggle('pg-paused', state.pg.paused); const btn = document.getElementById('pg-pause'); if (btn) btn.setAttribute('aria-pressed', String(state.pg.paused)); });
  document.getElementById('pg-copy')?.addEventListener('click', async () => {
    const btn = document.getElementById('pg-copy')!;
    const code = document.getElementById('pg-snippet')!.textContent ?? '';
    try { await navigator.clipboard.writeText(code); } catch { /* clipboard denied: still report */ }
    btn.textContent = '已复制';
    const liveCopy = document.getElementById('live-copy'); if (liveCopy) liveCopy.textContent = '已复制到剪贴板';
    window.setTimeout(() => { btn.textContent = '复制代码'; }, 1800);
  });
}

export function boot(root: HTMLElement = document.getElementById('app')!) {
  root.innerHTML = appHtml();
  state.theme = loadTheme();
  applyTheme();
  applySpeed();
  applyGlobal();
  renderPlayground();
  wire();
  // system reduced-motion preference
  const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (mq?.matches) { state.reducedMotion = true; applyGlobal(); }
  mq?.addEventListener?.('change', (ev) => { state.reducedMotion = ev.matches; applyGlobal(); });
}

if (typeof document !== 'undefined' && document.getElementById('app')) boot();
