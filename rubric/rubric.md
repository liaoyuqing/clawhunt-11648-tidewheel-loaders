# Tidewheel Loaders — 验收 rubric（18 条，全部是/否可判定）

**6 视觉 + 6 功能 + 6 定量 = 18 条。** 每条都能用一条可复现命令或一段页面读数得到明确「是/否」，不依赖主观审美。

## 如何运行

```console
cd reference
npm ci
npm run checks
```

`npm run checks` 依次执行：`tsc --noEmit` 类型检查 → `vitest run` 单元测试 → `vite build` 生产构建 → `node scripts/run-checks.mjs`（起本地静态服务器 + 无头 Chromium 驱动生产构建，按下方 18 个 id 逐条断言）。输出：

- `reference/evidence/checks-results.json`：与下表同 id，含 `status`（pass/fail）、`measured`、关键原始读数。
- `reference/evidence/checks-output.log`：每行一条。
- `reference/evidence/screens/*.png`：状态截图。

退出码为 **0 当且仅当 18 条全部通过**。`rubric/checks.json` 是同一组条件的机器可读形式（question / passWhen / evidence）。

| ID | 类别 | 是/否问题 |
| --- | --- | --- |
| V1 | 视觉 | 首屏是否恰好 6 张加载器卡片，`data-loader` 依次为 orbit,pulse,dash,wave,spokes,sweep，且每张卡片高度 180px？ |
| V2 | 视觉 | 6 个加载器 SVG 的 `viewBox` 是否均为 `0 0 120 120`？ |
| V3 | 视觉 | 卡片网格的行/列 gap 是否均为 16px（`display:grid`）？ |
| V4 | 视觉 | 1440 / 820 / 390 三档视口下是否均无横向溢出（`scrollWidth <= clientWidth`）？ |
| V5 | 视觉 | 390px 时是否单列（6 张卡片 top 严格递增）且每张高度 180px？ |
| V6 | 视觉 | 深色主题下所有可见文本对比度是否 ≥ 4.5:1（检查 ≥10 个文本元素且无低于阈值者）？ |
| F1 | 功能 | 速度 1× 时 6 个加载器的 `animationDuration` 是否等于名义时长 1200/900/1500/800/1000/2000ms？ |
| F2 | 功能 | 切到 2× 后 6 个 `animationDuration` 是否全部减半、显示 `2×`、按钮 `aria-pressed=true`，且卡片时长文案仍为名义值？ |
| F3 | 功能 | 切到 0.5× 后 6 个 `animationDuration` 是否全部翻倍？ |
| F4 | 功能 | 点击暂停后 6 个动画计算样式 `animationPlayState` 是否均为 `paused`、6 个 pill 全部「已暂停」、状态区播报「已暂停」、按钮 `aria-pressed=true`？ |
| F5 | 功能 | 再次点击继续后动画是否恢复 `running`、状态区播报「已继续」、pill 回到「运行中」？ |
| F6 | 功能 | 开启 reduced-motion 后所有动画是否 `paused` 且 `animationDuration`/`animationDelay` 均为 `0s`，状态区显示「已停用动画」？ |
| Q1 | 定量 | 6 个动画同时运行时，`requestAnimationFrame` 连续 60 帧平均帧间隔是否 ≤ 16.7ms？ |
| Q2 | 定量 | 页面全部动画关键帧属性是否仅限 `transform` / `opacity` / `strokeDashoffset`（不触发布局）？ |
| Q3 | 定量 | `package.json` 中是否无第三方动画库依赖（gsap / anime / lottie / framer-motion / motion 等）？ |
| Q4 | 定量 | 全流程是否 0 条 `console.error` 且 0 条 `pageerror`？ |
| Q5 | 定量 | 禁用 JavaScript 时，静态兜底页是否仍显示 6 个 SVG 图形（非白屏）？ |
| Q6 | 定量 | 6 个 `svg[data-loader]` 的 `data-duration` 是否与 `assets/loaders.json` 完全一致（数据源单一，改一个值页面即变）？ |

## 逐条判定方式

### V1 — 六张卡片齐全、顺序固定、高 180
- **方法**：Playwright 读 `article.loader-card` 的 `h3`、`data-loader`、`getBoundingClientRect().height`（`scripts/run-checks.mjs` V1）。
- **是**：数量 6、id 顺序 `orbit,pulse,dash,wave,spokes,sweep`、每个高度 == 180。
- **否**：少于/多于 6、顺序错、任一高度 ≠ 180。
- **证据**：`reference/evidence/checks-results.json`（V1: `count`,`ids`,`heights`）、`screens/reference-1440.png`。

### V2 — viewBox 统一
- **方法**：取每个 `svg[data-loader]` 的 `viewBox` 去重（V2）。**是**：唯一值 == `0 0 120 120`。**否**：任一不同。**证据**：`checks-results.json`（V2 `viewBoxes`）。

### V3 — 网格间距一致
- **方法**：`getComputedStyle(.gallery).rowGap/columnGap`（V3）。**是**：均为 `16px` 且 `display:grid`。**否**：任一不符。**证据**：`checks-results.json`（V3）。

### V4 — 三档视口无横向溢出
- **方法**：以 1440×900、820×1180、390×844 打开生产构建，读 `documentElement.scrollWidth <= clientWidth` 且 `body.scrollWidth <= scrollWidth`（V4）。**是**：三档全部成立。**否**：任一档溢出。**证据**：`checks-results.json`（V4 `viewports`）。

### V5 — 390px 单列、卡片高 180
- **方法**：390×844 下 6 张卡片 top 严格递增、left 相同（同列）、高度全 180（V5）。**是**：全部成立。**否**：出现并排或高度不符。**证据**：`checks-results.json`（V5 `rows`,`heights`）、`screens/reference-390.png`。

### V6 — 文本对比度 ≥ 4.5:1（深色主题）
- **方法**：对 `body *` 中所有直接含文本节点、可见、非 `aria-hidden` 的元素，用 WCAG 相对亮度计算前景色与最近不透明祖先背景色的对比度（V6）。
- **是**：`checked > 10` 且 `belowCount == 0`。**否**：任一可见文本低于 4.5:1 或无文本被检查。**证据**：`checks-results.json`（V6 `checked`,`min`,`lowest`,`below`）。

### F1 — 1× 名义时长
- **方法**：读 6 个 `article.loader-card svg[data-loader]` 后代元素 `getComputedStyle(el).animationDuration`（V1× 状态，V1 断言前）（F1）。**是**：orbit 1.2s、pulse 0.9s、dash 1.5s、wave 0.8s、spokes 1s、sweep 2s（dash 两个动画均为 1.5s）。**否**：任一不等。**证据**：`checks-results.json`（F1 `d1`）。

### F2 — 2× 减半且文案不变
- **方法**：点 `.speed-btn[data-speed="2"]`，再读计算时长、`#speed-display`、按钮 `aria-pressed` 与卡片 `[data-duration-label]`（F2）。**是**：6 个时长 == 名义/2、显示 `2×`、`aria-pressed=true`、Orbit 文案仍 `1200ms`。**否**：任一不符。**证据**：`checks-results.json`（F2 `d2`,`pressed2`,`disp2`）。

### F3 — 0.5× 翻倍
- **方法**：点 `.speed-btn[data-speed="0.5"]`，读计算时长（F3）。**是**：6 个时长 == 名义×2。**否**：任一不符。**证据**：`checks-results.json`（F3 `d05`）。

### F4 — 暂停全局生效
- **方法**：点 `#pause-toggle`，读 6 个卡片的 `animationPlayState`、`[data-pill]` 文本、`#live-status`、`aria-pressed`（F4）。**是**：全部 `paused`、pill 全为「已暂停」、状态区「已暂停」、`aria-pressed=true`。**否**：任一不符。**证据**：`checks-results.json`（F4）、`screens/state-paused-1440.png`。

### F5 — 继续恢复
- **方法**：再点 `#pause-toggle`（F5）。**是**：全部 `running`、状态区「已继续」、pill 全「运行中」。**否**：任一不符。**证据**：`checks-results.json`（F5）。

### F6 — reduced-motion 停用
- **方法**：点 `#reduced-toggle`，读 6 个卡片后代元素的 `animationPlayState`、`animationDuration`、`animationDelay` 与 `#live-status`（F6）；另以 `reducedMotion: 'reduce'` 的浏览器上下文加载一次，断言自动停用（F7 附注，同属 reduced-motion 验收）。**是**：全部 `paused` 且时长/延迟 `0s`、状态区「已停用动画」；系统偏好下自动生效。**否**：任一不符。**证据**：`checks-results.json`（F6/F7）、`screens/state-reduced-1440.png`。

### Q1 — 帧预算 ≤ 16.7ms
- **方法**：页面空闲后以 `requestAnimationFrame` 采集连续 60 帧时间戳，求平均间隔（Q1）。**是**：`avg <= 16.7`。**否**：> 16.7。**证据**：`checks-results.json`（Q1 `frames.avg,max,min`）。

### Q2 — 只动画 transform/opacity/stroke-dashoffset
- **方法**：`document.getAnimations()` 遍历 `effect.getKeyframes()` 的键，剔除 offset/easing/composite/computedOffset 元数据后检查属性集合（Q2）。**是**：非空且 ⊆ {transform, opacity, strokeDashoffset}。**否**：出现 width/height/top/left 等布局属性。**证据**：`checks-results.json`（Q2 `props`）。

### Q3 — 无第三方动画库
- **方法**：读 `package.json` 的 dependencies + devDependencies，按 gsap/anime/lottie/framer-motion/motion/popmotion 匹配（Q3）。**是**：`hitBanned == []`。**否**：命中任一。**证据**：`checks-results.json`（Q3 `deps`,`hitBanned`）。

### Q4 — 0 控制台错误
- **方法**：全程监听 `pageerror` 与 `console`（type=error）（Q4）。**是**：两数组均空。**否**：出现任一错误。**证据**：`checks-results.json`（Q4）。

### Q5 — 无 JS 静态兜底
- **方法**：`javaScriptEnabled:false` 上下文打开 `static-fallback.html`，读 `svg[data-loader]` 与 `article.loader-card` 数量（Q5）。**是**：`svgCount == 6 && cards == 6`。**否**：白屏或数量不足。**证据**：`checks-results.json`（Q5）、`screens/state-nojs-fallback-1440.png`。

### Q6 — 数据源单一
- **方法**：页面 6 个 `svg[data-loader]` 的 `data-duration` 与 `assets/loaders.json` 逐项比对（Q6）。**是**：完全一致。**否**：任一不同（说明模板写死或未从数据源读取）。**证据**：`checks-results.json`（Q6 `defMap`,`attrMap`）。

## 反作弊说明
- 删掉任一加载器或把时长写死在模板里：Q6 与 F1/F2 直接抓出；
- 用第三方动画库：Q3 依赖扫描抓出；
- 用 width/height 做动画：Q2 属性白名单抓出；
- 把禁用/停用伪装成透明度变化：F4/F6 读的是 `animationPlayState` 与 `animationDuration`，不是视觉感觉。
