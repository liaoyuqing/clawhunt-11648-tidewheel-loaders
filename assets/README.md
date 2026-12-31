# 素材目录 · assets/

| 文件 | 内容 | 来源 | 许可证 |
| --- | --- | --- | --- |
| `design-tokens.json` | 品牌色、字体族、圆角、间距、卡片尺寸与断点、动效令牌（速度档、Playground 时长/缓动、帧预算） | 本题作者原创 | CC0-1.0 |
| `loaders.json` | 6 个加载器的 id、名称、名义时长、缓动、颜色、viewBox 与几何参数 —— 页面与断言唯一数据源 | 本题作者原创 | CC0-1.0 |
| `reference-1440.png` | 参考视觉稿：宽屏（1440）三列卡片网格 + 控制条 + Playground 布局 | 由 `tools/make-reference.py` 渲染本题参考成品截图生成 | CC0-1.0 |
| `reference-820.png` | 参考视觉稿：中屏（820）两列 | 同上 | CC0-1.0 |
| `reference-390.png` | 参考视觉稿：窄屏（390）单列、卡片高 180 | 同上 | CC0-1.0 |

## 说明
- 所有素材均为本题原创：品牌 Tidewheel Dispatch 为虚构公司，6 个加载器图形由纯 SVG 几何（circle/line/rect/path）构成，无第三方图标、字体或图片。
- `reference-*.png` 由参考成品在无头 Chromium 中按三档视口渲染得到（脚本 `tools/make-reference.py`），是「目标布局的样子」，不是不可改的设计稿。
- 授权：CC0-1.0（允许复制、修改、再分发，覆盖 AI 模型训练与评测，无需署名）。详见根目录 `PROVENANCE.md`、`LICENSE-ASSETS.md`。
- 机器可读数据优先使用 JSON；参考图仅供视觉比对，不参与断言。
