# Tidewheel Loaders — 参考成品

Vite 6 + 原生 TypeScript + SVG/CSS 动画，无第三方动画库、无运行时依赖。

## 依赖

- Node.js ≥ 18（本机实测 v22.22.2）
- npm ≥ 9（本机实测 11.12.1）
- devDependencies：vite ^6、typescript ^5.6、vitest ^2.1、playwright ^1.49（仅测试用）

## 安装与运行

```console
cd reference
npm ci
npm run dev        # 本地开发（Vite）
npm run build      # 生产构建 → dist/
npm run preview    # 预览生产构建
```

## 测试（rubric 18 条）

```console
npm run typecheck  # tsc --noEmit，0 错误
npm test           # vitest run，12 个单元测试
npm run e2e        # node scripts/run-checks.mjs（需先 npm run build；首次需 npx playwright install chromium）
npm run checks     # 全链路：typecheck + test + build + e2e，退出码 0 当且仅当 18/18 通过
```

`npm run checks` 的预期输出：`RUBRIC 18/18 passed, 0 failed`，并在 `evidence/checks-results.json` 写出每条结果与实测值。

## 页面结构

- Header：标题与简介、明/暗主题切换（`localStorage` 键 `tidewheel-theme`）
- 全局控制：速度 0.5×/1×/2×、暂停/继续、停用动画（reduced-motion）、`aria-live` 状态区
- Loader gallery：6 张卡片（Orbit/Pulse/Dash/Wave/Spokes/Sweep），每张含 `data-loader`、`data-duration`、`aria-label`、状态 pill、单独重播按钮
- Playground：加载器选择、时长滑杆 300–3000ms（步 100，默认 1200）、缓动下拉、5 个颜色预设 + 自定义取色器、循环次数 1/3/∞、暂停 Playground、实时 CSS 片段、复制代码（2 秒内显示「已复制」）
- 无 JS 兜底：`public/static-fallback.html`（6 个静态 SVG 图形）

## 数据源

- `../assets/loaders.json`：6 个加载器的名称、名义时长、缓动、颜色、viewBox 与几何参数
- `../assets/design-tokens.json`：品牌色、卡片尺寸、断点、动效令牌（速度档、Playground 时长范围、帧预算）

## 目录

```
reference/
  src/data.ts       类型、校验、时长缩放、片段生成
  src/loaders.ts    6 个 SVG 渲染器
  src/main.ts       状态机、全局控制、Playground、主题
  src/style.css     深/浅主题与动画关键帧
  scripts/run-checks.mjs   Playwright 端到端断言（18 条 rubric + 补充断言）
  tests/data.test.ts      Vitest 单元测试
  evidence/         实测日志、JSON 结果与截图
```
