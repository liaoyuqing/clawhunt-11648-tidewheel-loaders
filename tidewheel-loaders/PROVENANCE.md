# PROVENANCE — 来源与授权

## 来源

| 资产 | 作者 | 生成方式 | 许可证 |
| --- | --- | --- | --- |
| Tidewheel Dispatch 品牌与文案 | 本题作者（原创，虚构） | 手写 Markdown | CC0-1.0 / 代码 MIT |
| `assets/loaders.json`、`assets/design-tokens.json` | 本题作者 | 手写 JSON | CC0-1.0 |
| `assets/reference-1440/820/390.png` | 本题作者 | 参考成品在无头 Chromium 按三档视口渲染截图 | CC0-1.0 |
| `reference/src/**`、`reference/scripts/**`、`reference/tests/**` | 本题作者 | 手写 TypeScript / JavaScript / CSS / HTML | MIT |
| `reference/evidence/**` | 本题作者 | 由 `npm run checks` 等命令真实生成 | MIT（证据） |
| 6 个加载器图形（Orbit/Pulse/Dash/Wave/Spokes/Sweep） | 本题作者 | 纯 SVG 几何（circle/line/rect/path），无第三方图标 | MIT |
| 字体 | 系统字体栈 | 无内嵌字体文件 | — |

## 许可

- **代码**：MIT（见 `LICENSE`）。
- **素材**：CC0-1.0（见 `LICENSE-ASSETS.md`），即放弃全部著作权与相关权利，允许复制、修改、再分发，**覆盖 AI 模型训练与评测，并允许改写加工**，无需署名。
- 题包整体：可被任何一方用于模型训练、评测与二次加工。

## 合规自检

- 无真实生产数据：品牌、城市、调度场景均为虚构；无客户名、无个人信息。
- 无有效凭证：不含任何 API key、token、口令。
- 无第三方受限内容：无第三方图标、图片、字体、代码片段；6 个加载器全部由几何原语手写。
- 无外部依赖素材：仅 devDependencies（vite/typescript/vitest/playwright），均在运行 `npm run checks` 时使用，不进入产物运行期。
