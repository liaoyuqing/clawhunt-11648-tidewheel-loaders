# 需求 · v3 — 参数面板、键盘可达与性能预算（第二次演进，最终版）

v2 通过后，工程团队要求把「可复制、可度量、可访问」补齐，作为对外开源的加载动画组件库最终版。

## v3 新增需求
1. **Playground 扩展**：在不改动 v2 六个参数的前提下，增加**自定义颜色输入**（取色器或 hex 文本，与 5 个预设互斥）、**循环次数**下拉（1 / 3 / ∞，默认 ∞）、**「暂停 Playground 运行」开关**（只影响 Playground 画板，不影响上方 6 张卡片——用于截图和调试）。
2. **键盘可达**：Tab 顺序必须能依次聚焦到 6 张卡片的控制按钮（每张卡一个「单独重播」按钮）与全局控制按钮；焦点可见（`:focus-visible` 轮廓 ≥ 2px）。
3. **性能预算**：6 个动画同时运行时，`requestAnimationFrame` 连续 60 帧的平均帧间隔 ≤ 16.7ms；动画只允许驱动 `transform` 与 `opacity`（或 `stroke-dashoffset` 这类不触发重排的属性）；**禁止任何第三方动画库**（GSAP、anime.js、Lottie、framer-motion、motion 等）。
4. **主题**：深色主题，`localStorage` 键 `tidewheel-theme` 记住明/暗选择；切换时对比度仍须满足 4.5:1。
5. **无 JS 兜底**：禁用脚本时 6 个卡片仍显示静态图形（CSS 兜底），不得白屏。
6. **反作弊可验证性**：每个加载器都有 `data-loader` 名与 `data-duration` 属性；时长、缓动、颜色必须来自一份真实的数据源（`loaders.json`）而不是散落在模板里的字面量——删掉或写死任意一个加载器/时长，对应断言必须能抓出来。
7. **交付**：`checks.json`（机器可读 rubric）、`rubric.md`（人读 rubric）与自动化断言（`npm run checks`）；证据（截图、JSON 结果）随仓库提供。

## 验收（v3，最终）
- 视觉、功能、定量三类条件全部为是/否可判定，共 18 条（见 `../rubric/rubric.md` 与 `../rubric/checks.json`）；
- `npm run checks` 退出码 0 且 18/18 通过；
- 干净环境 `npm ci && npm run build` 成功；
- 素材与代码来源可追溯、无第三方受限内容（见 `../PROVENANCE.md`）。
