# Tidewheel Loaders — 加载动画 · Visual Coding SVG 与动画（专家）题包

一道完整的「加载动画」方向 Visual Coding 题：**原始需求 × 输入素材 × 参考成品 × 验收 rubric** 四部分齐全，放同一个仓库。

- 虚构品牌：Tidewheel Dispatch（英国同城单车快递调度公司，完全虚构）
- 题型：Visual Coding SVG 与动画 · 加载动画 · 专家
- 交付物：题包（需求文档、素材、可运行的参考成品、18 条是/否 rubric + 自动化断言）

## 目录结构（四部分）

```
brief/                    1. 原始需求（三版演进）
  requirement-v1.md         初版委托：6 个加载器 + 卡片
  requirement-v2.md         第一次演进：速度/暂停/reduced-motion/Playground/复制
  requirement-v3.md         第二次演进：扩展 Playground、键盘可达、性能预算、主题、无 JS 兜底、反作弊
assets/                   2. 输入素材
  design-tokens.json        设计令牌（颜色、间距、动效、断点）
  loaders.json              6 个加载器数据（名称、时长、缓动、颜色、viewBox、几何）
  reference-1440/820/390.png 三档参考视觉稿（由参考成品渲染）
  README.md                 素材说明
reference/                3. 参考成品（可运行的完整源码 + 构建说明）
  README.md                 依赖、运行、逐条测试与预期输出
  package.json / vite.config.ts / tsconfig.json / vitest.config.ts
  src/ index.html public/ scripts/ tests/ evidence/
rubric/                   4. 验收 rubric
  rubric.md                 18 条是/否判定（视觉 6 + 功能 6 + 定量 6），逐条方法/是/否/证据
  checks.json               机器可读同款 18 条 + 补充断言说明
PROVENANCE.md             素材与代码来源、作者、许可证
LICENSE                   代码 MIT；LICENSE-ASSETS.md 素材 CC0-1.0
VERIFY.md                 实测记录（命令、退出码、实测值、截图）
```

## 如何运行与验证

```console
cd reference
npm ci
npm run checks
```

`npm run checks` = `tsc --noEmit` + `vitest run` + `vite build` + `node scripts/run-checks.mjs`（无头 Chromium，按 `rubric/checks.json` 逐条断言）。退出码 0 当且仅当 18/18 通过，结果写入 `reference/evidence/checks-results.json`。

预期输出末行：`RUBRIC 18/18 passed, 0 failed`。

## 难度来自哪里

- 六个加载器各有独立的 SVG 几何与关键帧语义（公转、缩放、描边、错峰、点亮、扇形扫过）；
- 全局速度缩放必须真实反映到每个动画的计算样式，同时保持名义时长文案；
- 暂停 / reduced-motion 三态与 `aria-live` 播报、pill 状态、`aria-pressed` 必须同步；
- Playground 参数面板要即时重算动画、更新 CSS 片段并可复制；
- 性能预算（60 帧平均 ≤ 16.7ms）、动画属性白名单（仅 transform/opacity/stroke-dashoffset）、无第三方动画库；
- 三档视口无溢出、390px 单列、对比度 ≥ 4.5:1、键盘可达与可见焦点、无 JS 兜底、数据源单一可被反作弊断言抓出。

