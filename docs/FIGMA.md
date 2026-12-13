# 从 Figma 对到代码

[基础样式 4:2](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=4-2) · [主题对照 4:91](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=4-91) · [常用组件索引 6:18](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=6-18) · [工单流程 5:20](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=5-20)

设计依据为 **2026-12-01 留存的回读和截图**，未复查云端最新版本。当天的基础稿包含青格浅深各 22 个语义色、13 个度量变量、7 款文字样式。刊次、硬边只有静态浅色参考。下表按本仓 `@sunpcm/zhejiao-theme@0.2.0` 的消费约定整理，不能据此推断设计稿已同步到这个包版本。

## 控件状态表

五组共 15 个变体。**对齐**表示应满足右栏列出的具体状态和语义，**参考**表示保留实现差异。代码样式见 [实验室 CSS](../src/styles.css)，浏览器断言见 [lab.spec.ts](../tests/browser/lab.spec.ts)。表中包含需手动复核的项目，不能用颜色快照代替。

| 设计节点与变体数 | 页面与代码定位 | 验收动作与关键变量 | 对照范围与差异 |
| --- | --- | --- | --- |
| [按钮 3:2](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=3-2) · 5 | [/gallery 按钮组](../src/pages/gallery.tsx) `.btn-primary` | 查看“开始处理”，悬停再用 Tab 聚焦。常态 `--zj-action-bg` / `--zj-action-fg`，悬停成对取 `--zj-action-hover-bg` / `--zj-action-hover-fg`。禁用项不可点 | 对齐主动作和可见焦点。焦点用实际 outline，禁用透明度、次按钮和文案按网页实现 |
| [输入框 3:13](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=3-13) · 3 | [/gallery 登记工单](../src/pages/gallery.tsx) `.field` | 空表点“写入台账”，标题应获焦、关联中文提示且 `aria-invalid="true"`。边框从 `--zj-color-border-strong` 变为 `--zj-color-danger`，填入四字后恢复 | 对齐错误边框和提示位置。稿中为草稿标题，网页为工单。danger 不在 22 色内，单验计算边框 |
| [分段选择 3:27](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=3-27) · 3 | [外观面板](../src/shell.tsx) `.seg-btn` | 青格浅深各看一次，选中项 `aria-pressed="true"` 的底色与前景分别取 `--zj-action-bg` 和 `--zj-action-fg`，切换后旧项取消选中 | 对齐青格选中状态。普通文本色不能代替动作底色。其他视觉保留自己的表达 |
| [状态标签 3:49](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=3-49) · 2 | [/gallery 标签](../src/ui.tsx) `Tag` | 在组件页比较“高”和“紧急”，检查可读文字与 `--zj-color-danger`，不能只靠颜色传意 | 参考。稿中紧急为浅红底，网页青格紧急标签为透明底，另有流程状态 |
| [工单卡片 3:54](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=3-54) · 2 | [/product 列表](../src/pages/board.tsx) [选中标记](../src/pages/board.css) | 桌面切换工单，核对 `--zj-color-selected`、`--zj-color-selected-text`、`--zj-color-selected-muted`。普通与选中辅助文字均至少 4.5:1 | 对齐选中层级。稿中为整圈描边，网页用侧边标记。移动端另外验详情与返回焦点 |

青格分段和错误边框纳入控件回归。即使 44 项颜色都相同，若选中段取普通文字色、错误框仍显示普通边界，控件验收也应失败。输入边界、焦点环对真实相邻表面至少 3:1。选中行**内部**控件使用[专用边界与焦点角色](../DESIGN.md)。

## 流程和偏好

- 工单以 390 × 844 为参照。[列表 5:20](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=5-20) → [零结果 5:138](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=5-138) → [清除后 5:186](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=5-186) → [详情 5:304](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=5-304) → 返回原工单。设计用预设跳转，网页要实际输入筛选、清除并用键盘返回。见[移动工单测试](../tests/browser/board-mobile.spec.ts)。
- [主题选择器草案 27:50](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=27-50) 对应 [ThemeSelectorDraft](../src/pages/gallery.tsx) 与 [gallery.css](../src/pages/gallery.css)。打开 `/gallery#theme-selector`，用方向键切换，核对勾选、焦点框与局部预览，全局主题和存储保持不变。
- [EchoTalk 试用起点 14:55](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=14-55) 和[六个画板 14:54](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=14-54)中，`warm` 是暖色近似样本，`cool` 对应青格浅色，`dark` 对应青格深色。原型用画板跳转模拟保持选择，网页仅演示局部单选。留存试用表没有两位参与者的完成反馈。正式产品持久化未迁移，未新增偏好。[历史提案与边界](ADOPTION-PLAN.md)

## 设计变更如何落地

1. 记录设计节点、日期、状态、预期用途和允许差异。公共语义改 [tokens.css](../packages/theme/tokens.css)，版面改 [profiles.css](../packages/theme/profiles.css)，专属交互和外观留在消费页面。以实际交付的 CSS 为准。
2. 按表触发状态，对照浅深、窄屏和键盘行为，核对计算样式。提交评审时附变更前后截图、复现步骤与未验项。组件接错角色时修消费代码，不更新颜色快照掩盖差异。
3. 已安装实验室依赖和 Playwright Chromium 后，在仓库根目录离线复跑以下两项。两项均纳入 `npm run check`，CI 使用同一总命令。页面交互另跑 `npm run test:browser`。

```bash
npm run check:figma
node --test scripts/figma/check.test.mjs
```

[检查器](../scripts/figma/check.mjs)在 Chromium 空白页读取青格的实际级联与别名，对照[版本化真实快照](../scripts/figma/qingge.snapshot.json)的 22 × 2 = 44 项不透明颜色。缺项、未知键、无效值、透明色或差值会失败。7 个定向测试验证快照和检查器，范围不含其他主题、字体、度量、渐变、新增图表色、选中容器内角色或组件像素比对。

### 获准刷新设计基准时

只有设计变更获确认后，才在源文件通过 Figma MCP 的 `use_figma` 执行[只读导出脚本](../scripts/figma/export-readonly.js)。它按「青格 · 语义色」的变量 ID 读取「浅色」「深色」，以 `codeSyntax.WEB` 对应公开变量。只接受直接、不透明的 RGBA 值。将返回对象本身保存为 JSON，顶层为 `light` 与 `dark`，不含工具外层包装。

```bash
npm run check:figma -- /path/to/live.json
```

核对设计版本和每项差异后，用确认过的真实导出更新 `scripts/figma/qingge.snapshot.json`，同步受影响的状态表和测试，复跑默认命令。禁止从 CSS 反向生成设计快照。

## 本地证据索引

以下路径相对仓库根目录，位于忽略目录，仅供原机器追溯。其他机器可直接用上方节点、源码与版本化快照。

- `.review/reports/figma-ui-20261201/figma-audit.json` 记录变量、五组组件 ID、变体数与工单连线。
- `.review/reports/design-entry-20261201/` 的 `FINAL.md`、`foundation-after.png`、`component-index-after.png`、`theme-selector-draft.png` 记录导航与可见状态。
- `.review/reports/echotalk-appearance-study-20261201/` 的 `FINAL.md`、`figma-audit-final.json` 和 `试用记录.md` 区分原型交互与参与者反馈。
