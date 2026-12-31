# VERIFY — 实测记录

环境：Windows，Node.js v22.22.2，npm 11.12.1，Vite 6.4.6，Vitest 2.1.9，Playwright 1.66.1（Chromium 无头）。

## 1. 构建与类型检查

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `npx tsc --noEmit` | 0 | 0 错误 |
| `npx vite build` | 0 | dist 产出 index.html + assets；JS 17.29 kB（gzip 5.91 kB），CSS 6.89 kB（gzip 2.11 kB） |
| `npm run dev`（Vite 6） | — | 开发入口可用（端口 4173，固定 strictPort=false） |

## 2. 单元测试

`npx vitest run` → 退出码 0；`tests/data.test.ts` 12 tests passed（6 个加载器归一化与顺序、缺失/重复报错、toModel 校验、时长缩放 2×/0.5×/1×、cssSnippet、playgroundSnippet、prefersReducedMotion）。日志：`reference/evidence/vitest.log`。

## 3. 端到端（18 条 rubric）

`node scripts/run-checks.mjs` → 退出码 0；`RUBRIC 18/18 passed, 0 failed`。原始日志 `reference/evidence/e2e-run.log`，结构化结果 `reference/evidence/checks-results.json`，逐条输出 `reference/evidence/checks-output.log`。

关键实测值：

| 项 | 实测 |
| --- | --- |
| 1440 / 820 / 390 横向溢出 | scrollWidth = clientWidth = 1440 / 820 / 390，无溢出 |
| 390px 卡片 | 6 张 top = 485,681,877,1073,1269,1465（单列），高度均 180 |
| 深色对比度 | 检查 77 个文本元素，最低 7.80（span.label「速度」），低于 4.5 的数量 0 |
| 1× 计算时长 | orbit 1.2s、pulse 0.9s、dash 1.5s、wave 0.8s、spokes 1s、sweep 2s |
| 2× 计算时长 | 0.6s / 0.45s / 0.75s / 0.4s / 0.5s / 1s，显示 2×，时长文案仍 1200ms |
| 0.5× 计算时长 | 2.4s / 1.8s / 3s / 1.6s / 2s / 4s |
| 暂停 | 6 个动画全 paused，pill 全「已暂停」，状态区「已暂停」，aria-pressed=true |
| reduced-motion | 手动开启与系统偏好 reduce 均 paused 且时长/延迟 0s，状态区「已停用动画」 |
| Playground | pulse/2000ms/ease-in/#FF6B6B/#123456/3 次均生效；暂停仅影响 Playground；复制 2 秒内「已复制」 |
| 重播 | currentTime 6400 → 17（归零） |
| 主题 | light 写入 tidewheel-theme 并刷新保持；切回 dark 持久化 |
| 帧间隔 | 60 帧平均 16.67ms（max 16.8，min 16.6），预算 ≤ 16.7ms |
| 动画属性 | transform、opacity、strokeDashoffset（无不触发布局之外的属性） |
| 依赖 | playwright、typescript、vite、vitest；无第三方动画库 |
| 控制台 | 0 console error，0 pageerror |
| 无 JS | static-fallback.html：6 个 svg[data-loader]，6 卡片 |
| 数据源 | 页面 data-duration = loaders.json（1200/900/1500/800/1000/2000） |

## 4. 截图

`reference/evidence/screens/`：`initial-1440.png`、`reference-1440.png`、`reference-820.png`、`reference-390.png`、`state-paused-1440.png`、`state-reduced-1440.png`、`state-playground-copied-1440.png`、`state-light-theme-1440.png`、`state-nojs-fallback-1440.png`。

## 5. 说明

- 首次在干净环境运行 `npm run checks` 前需 `npx playwright install chromium`（Playwright 浏览器二进制不随 npm 包安装）。
- `npm run dev` 仅用于开发；断言针对 `vite build` 后的 `dist/` 由 `scripts/run-checks.mjs` 起静态服务器验证。
