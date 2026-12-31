# 需求 · v2 — 全局控制与可复制代码（第一次演进）

v1 在评审中通过，但现场反馈：
- 调度员在盯着地图排查路由时，动画太打扰，需要**一键暂停**；
- 低端笔记本上 2× 速度档（仿真「加速回放」）是刚需；
- 设计师在 Figma 之外要拿到**准确的 CSS 片段**去其它页面复用；
- 无障碍评审要求尊重 `prefers-reduced-motion`。

## v2 新增需求
1. **速度档**：0.5× / 1× / 2× 三个按钮（默认 1×）。切换后**所有 6 个动画同步**变速，按钮 `aria-pressed` 与显示文字同步（显示 `1×`），并且各加载器的 `animationDuration` 数值随之变化（2× 时减半）。时长文案仍显示原名义值。
2. **暂停 / 继续**：一次点击暂停全部，再点继续；`aria-pressed` 同步；通过 `aria-live="polite"` 的状态区播报「已暂停」/「已继续」。
3. **reduced-motion 开关**：用户可手动开启，开启后全部动画停在 0s（`animation-play-state: paused` 且 `animationDelay`/当前时间归零），状态区显示「已停用动画」。同时自动响应系统 `prefers-reduced-motion: reduce`。
4. **状态 pill**：每张卡片上的「运行中 / 已暂停 / 已停用」随全局状态同步。
5. **代码片段面板（Playground）**：选择加载器（6 选 1）、调时长滑杆（300–3000ms，步进 100，默认 1200）、选缓动（linear / ease-in / cubic-bezier(0.4,0,0.2,1)）、选颜色（5 个预设），改任一值**即时重播当前卡片**并显示一条 CSS 片段，至少包含 `animation-duration: 1200ms;` 这样的行。
6. **复制代码**：点击按钮把片段写入剪贴板，2 秒内按钮文字显示「已复制」再恢复。

## 验收（v2）
- 速度 2× 时 6 个动画的 animationDuration 都减半（直接读计算样式）；
- 暂停后计算样式 `animationPlayState === 'paused'`，继续后为 `running`；
- reduced-motion 开启后计算样式 paused 且 0s；
- 改 Playground 任一值 → 当前卡片重播（动画 currentTime 归零）；复制 2 秒内变「已复制」；
- 速度切换不改变时长显示文案。
