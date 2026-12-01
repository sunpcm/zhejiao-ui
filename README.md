# 折角界面实验室 · 个人 UI 基础

这是一个轻量的个人 UI 基础与比较现场。工单台、对话和创作工作区都是样张，用来检查 token、中文排版、信息密度和交互状态，不是仓库的最终产品定位。

青格目前是产品基线候选，刊次和硬边继续作为可比较方向。三种视觉都保留浅色、深色与三档版面；用户最终审美尚未裁定。

## 两根轴

| 视觉 | 公开属性 | 用途 |
| --- | --- | --- |
| 青格 `qingge` | `data-zj-theme="qingge"` | 当前产品基线候选，克制、清晰、网格、当代 |
| 刊次 `kanci` | `data-zj-theme="kanci"` | 排版、印刷、权威、冷静的比较方向 |
| 硬边 `yingbian` | `data-zj-theme="yingbian"` | 硬、直白、高对比的比较方向 |

| 明暗模式 | 公开属性 | 行为 |
| --- | --- | --- |
| 系统 | `data-zj-scheme-mode="system"` | `data-zj-scheme` 跟随 `prefers-color-scheme` |
| 浅色 | `data-zj-scheme-mode="light"` | 显式浅色并持久化 |
| 深色 | `data-zj-scheme-mode="dark"` | 显式深色并持久化 |

| 版面 | 公开属性 | 用途 |
| --- | --- | --- |
| 阅读 `reading` | `data-surface="reading"` | 正文 18px、较松间距、约 36ic 行长 |
| 产品 `product` | `data-surface="product"` | 正文 16px、台账、表格和表单 |
| 运维 `infra` | `data-surface="infra"` | 正文和表格 14px、状态、数字和日志 |

视觉与版面互不绑定。青格、刊次、硬边都能使用阅读、产品、运维。公开 token 只认 `data-zj-theme` 与 `data-zj-scheme`；实验室自己的 `data-theme`、`data-scheme` 仅作为兼容桥。

## 页面

- `/` 是主题样本册。用同一张工单对照青格、刊次、硬边，点选样张即可切换整页主题。
- `/reading`：阅读版面
- `/product` 是工单台。宽屏并排查看列表和详情，窄屏点选工单进入详情，返回时焦点回到该工单。旧地址 `/board` 会重定向到这里。
- `/infra`：运维版面
- `/gallery`：组件、表单、表格、提示和原生对话框
- `/patterns`：中文名为“产品样张”的 echotalk 对话与 Nexty 创作工作区样张

`/reading`、`/product`、`/infra` 的深链会在启动脚本和 React 路由生效后同步版面。其它页面可以临时切换疏密而不离开当前页。

## 运行与验证

项目要求的 Node 最低版本由当前 Vite 锁依赖决定，精确为 `^20.19.0 || >=22.12.0`：

```bash
npm ci
npm run dev
```

开发服务器固定在 <http://127.0.0.1:5173/>，端口占用时直接失败。

```bash
npm run typecheck
npm run build
npx playwright install chromium
npm run test:browser
npm run test:theme-package
npm run check
npm run preview
```

`npm run test:theme-package` 会先 `npm pack` 独立主题包，再把 tarball 复制到隔离消费者的相对 `vendor/` 路径，实际安装、生成并验证 lockfile 完整性，迁移到新目录后重装，并用 Tailwind v4 编译和 Chromium computed style 检查公开 exports。主消费者只安装新主题包；旧 `zhejiao-ui` exports 在另一个只安装根包的消费者中验证。消费者开发工具链另有基线 lock，动态安装前后会比较工具链条目，避免传递依赖漂移。`npm run check` 依次执行类型检查、生产构建、实验室 Playwright 回归和主题包消费者回归。CI 使用 Node 22.12.0、`npm ci`、Chromium 和同一条总检查。预览地址是 <http://127.0.0.1:4173/>。

Playwright 默认使用隔离端口 `5175`，并禁止复用已存在服务；可通过 `ZJ_TEST_PORT` 改端口。它不会把主目录或其他 checkout 在 `5173` 上的旧 preview 当作当前 worktree 证据。

主题包验证默认把 JSON、截图等可回读证据写到仓内已忽略的 `test-results/theme-package/`，临时安装树随后清理；可用 `ZJ_EVIDENCE_DIR` 指定独立报告目录。缺失 export、adapter selector 或关键 echotalk role 的负例会让主消费者构建或浏览器检查失败。

### 青格 CSS ↔ Figma 语义色对照

```bash
npx playwright install chromium             # 首次使用（已有 Chromium 可跳过）
npm run check:figma                         # 默认：scripts/figma/qingge.snapshot.json
npm run check:figma -- /path/to/live.json    # 任意新导出
node --test scripts/figma/check.test.mjs       # 定向回归
```

默认快照来自 2026-12-01 的 Figma 实际只读导出。命令对照 canonical `packages/theme/tokens.css`，在离线空白页按青格浅/深属性读取 Chromium 实际计算样式，检查固定 22 个角色（共 44 项），由浏览器解析继承、别名及 CSS 级联。缺项、缺模式、陌生快照键、无效/透明色或差值均非零退出。不检查其他主题、透明色、渐变、字体或扩展角色；不加入 `npm run check`，复用已有 Playwright Chromium，不启动服务、不联网。

**刷新真实 Figma 快照（只读）：** 在 Figma MCP 的 `use_figma` 中选中实际青格源设计文件（传入其 fileKey），将 [scripts/figma/export-readonly.js](scripts/figma/export-readonly.js) 整段作为 `code` 执行。它仅按「青格 · 语义色」集合的变量 ID 逐项读取「浅色」「深色」模式，按 `codeSyntax.WEB` 中的 `var(--zj-...)` 映射，直接将不透明 RGBA 转为六位十六进制；别名、非不透明色、缺失/重复映射均报错，不修改 Figma。将返回的对象本身保存为 JSON（形如 `{"light":{"--zj-...":"#rrggbb"},"dark":{"--zj-...":"#rrggbb"}}`，不含 MCP 外层包装），运行上面的新导出命令。确认设计版本及差异后，可将真实导出复制为 `scripts/figma/qingge.snapshot.json`，再运行默认命令；禁止用 CSS 反向生成设计快照。

## 主题状态

没有有效存储时默认使用青格与产品版面，明暗模式为“系统”。启动脚本先给出合法的预渲染属性，React 随后接管同一状态。用户选择显式浅色或深色时持久化该选择；选择“系统”会重新跟随媒体变化。存储被拒绝或数据无效时会安全回到默认，不产生非法主题属性。

本地存储键为：

- `zhejiao-theme`
- `zhejiao-scheme`，取值为 `system | light | dark`
- `zhejiao-surface`

## 复用 token 与 adapter

可移植的公开基础由 CSS-only workspace 包 `@sunpcm/zhejiao-theme@0.1.0` 维护，canonical 文件在 `packages/theme/tokens.css`，只包含变量、字体栈、密度与作用域内的 `color-scheme`；没有 `data-zj-*` 的宿主不会被强制切换明暗。包没有任何运行时或 peer 依赖，`private: true` 且标记 `UNLICENSED`，当前只用于本仓 tarball 验证，尚未批准发布：

```ts
import "@sunpcm/zhejiao-theme/tokens.css";
import "@sunpcm/zhejiao-theme/adapters/echotalk.css";
import "@sunpcm/zhejiao-theme/adapters/nexty.css";
```

根包的旧子路径 `zhejiao-ui/tokens.css` 与两份 adapter 继续作为薄 `@import` 兼容入口；canonical CSS 同时进入根包 `files`，所以旧消费者仍能由根 tarball 解析。adapter 只有同时命中 `data-zj-theme`、`data-zj-scheme` 和对应的 `data-zj-adapter` 才生效。其选择器可覆盖常见的 `:root`、`.dark` 与 `:root[data-theme]` 宿主变量，不使用 `!important`；仍应让 adapter 在宿主主题规则之后加载。不要把两个 adapter 都应用到错误作用域，也不要仅映射 base token 就声称目标应用已经完成迁移。

接入步骤、echotalk 的 `data-theme=warm|cool|dark` 桥接、Nexty 当前的 `@sunpcm/niu-ui` 入口、next-themes 与 Tailwind v4 映射见 [docs/ADOPTION.md](docs/ADOPTION.md)。

字体外链只做视觉增强。中文系统字体后备始终可用，外网字体不是运行前提。本仓库不部署，也不附带开源许可证。

## 文档

- [DESIGN.md](DESIGN.md)：token、排版、密度与交互契约
- [DECISIONS.md](DECISIONS.md)：当前决定、迁移边界和待确认事项
- [docs/ADOPTION.md](docs/ADOPTION.md)：echotalk 与 Nexty/biubiuniu 的 opt-in 接线
- [docs/ADOPTION-PLAN.md](docs/ADOPTION-PLAN.md)：目标仓适配缺口、分阶段边界与消费者验证
- [docs/RESEARCH.md](docs/RESEARCH.md)：指定官方资料的学习点与不照搬边界
- `.cursor/skills/zhejiao-theme/SKILL.md`：在此仓库修改界面时的轻量规则
