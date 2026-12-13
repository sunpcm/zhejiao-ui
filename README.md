# 折角界面实验室 · 个人 UI 基础

从一个能切换明暗的中文页面开始。生成项目包含原生 HTML、CSS、JS、业务设计档案、本地主题包和预览服务，不依赖实验室的 React 应用。

## 从空目录开始

在本仓根目录执行，需 Node.js `^20.19.0 || >=22.12.0` 和 npm。目标目录须为空或尚不存在。

```bash
npm run starter -- ../my-ui
cd ../my-ui
npm start
```

打开 <http://127.0.0.1:4178/>，切换明暗，再改 `index.html` 和 `style.css`。默认生成 `basic`，也可把第一条命令换成 `npm run starter -- ../my-ui chat` 或 `npm run starter -- ../my-ui studio`。端口冲突时在新项目用 `PORT=4188 npm start`。

- **新项目**　[QUICKSTART](docs/QUICKSTART.md) 包含样张选择、离线重装和同页多种密度。[业务风格档案](docs/BUSINESS-STYLE.md) 提供模板与 Codex、Cursor 通用交接说明。
- **已有应用**　按[接入说明](docs/ADOPTION.md)固定 `@sunpcm/zhejiao-theme@0.2.0` 本地 tarball，保留宿主组件和偏好管理。包为 private，未发布到 registry。
- **设计评审**　从下方基础稿进入，按[控件状态表](docs/FIGMA.md)核对节点、代码和验收范围。

[折角 UI · 设计系统 Figma 设计稿（基础样式）](https://www.figma.com/design/znjZAJsXF8tat7JldB6XUU?node-id=4-2)。

## 在实验室比较风格

工单台、对话和创作工作区用于比较中文排版、信息密度与交互状态。青格是产品基线候选，最终审美尚未裁定。以下模式偏好与持久化属于实验室，独立样张只切换当前页面的明暗。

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

视觉与版面互不绑定。青格、刊次、硬边都能使用阅读、产品、运维。`tokens.css` 使用 `data-zj-theme` 与 `data-zj-scheme`，可选的 `profiles.css` 按 `data-surface` 提供排版和密度变量。实验室的 `data-theme`、`data-scheme` 仅作为兼容桥。

## 页面

开发服务器或生产预览可直接访问独立样张 [basic](examples/vanilla/basic/index.html)、[chat](examples/vanilla/chat/index.html)、[studio](examples/vanilla/studio/index.html)，路径为 `/examples/vanilla/{basic,chat,studio}/index.html`。

- `/` 是主题样本册。用同一张工单对照青格、刊次、硬边，点选样张即可切换整页主题。
- `/reading`：阅读版面
- `/product` 是工单台。宽屏并排查看列表和详情，窄屏点选工单进入详情，返回时焦点回到该工单。旧地址 `/board` 会重定向到这里。
- `/infra`：运维版面
- `/gallery`：组件、表单、表格、提示和原生对话框；[主题选择器草案（本地运行）](http://127.0.0.1:5173/gallery#theme-selector)
- `/patterns`：中文名为“产品样张”的 echotalk 对话与 Nexty 创作工作区样张

`/reading`、`/product`、`/infra` 的深链会在启动脚本和 React 路由生效后同步版面。其它页面可以临时切换疏密而不离开当前页。

## 运行与验证实验室

仅开发本仓时在仓库根目录安装锁定依赖并启动 Vite。

```bash
npm ci
npm run dev
```

开发服务器默认在 <http://127.0.0.1:5173/>，端口占用时直接失败。

```bash
npm run typecheck
npm run build
npx playwright install chromium
npm run test:browser
npm run test:theme-package
npm run test:starter
npm run check
npm run preview
```

`npm run test:theme-package` 会先 `npm pack` 独立主题包，再把 tarball 复制到隔离消费者的相对 `vendor/` 路径，实际安装、生成并验证 lockfile 完整性，迁移到新目录后重装，并用 Tailwind v4 编译和 Chromium computed style 检查公开 exports。主消费者只安装新主题包；旧 `zhejiao-ui` exports 在另一个只安装根包的消费者中验证。消费者开发工具链另有基线 lock，动态安装前后会比较工具链条目，避免传递依赖漂移。`npm run check` 包含类型检查、生产构建、Playwright 回归、主题包消费者回归、starter 回归、离线 `check:figma` 和 7 个快照定向测试。CI 使用 Node 22.12.0、`npm ci`、Chromium 和同一条总检查。预览地址是 <http://127.0.0.1:4173/>。

Playwright 默认使用隔离端口 `5175`，并禁止复用已存在服务；可通过 `ZJ_TEST_PORT` 改端口。它不会把主目录或其他 checkout 在 `5173` 上的旧 preview 当作当前 worktree 证据。

主题包验证默认把 JSON、截图等可回读证据写到仓内已忽略的 `test-results/theme-package/`，临时安装树随后清理；可用 `ZJ_EVIDENCE_DIR` 指定独立报告目录。缺失 export、adapter selector 或关键 echotalk role 的负例会让主消费者构建或浏览器检查失败。

[Figma 对照流程](docs/FIGMA.md)包含离线复跑命令、真实导出刷新步骤与控件验收。总检查不连接 Figma。

## 主题状态

没有有效存储时默认使用青格与产品版面，明暗模式为“系统”。启动脚本先给出合法的预渲染属性，React 随后接管同一状态。用户选择显式浅色或深色时持久化该选择；选择“系统”会重新跟随媒体变化。存储被拒绝或数据无效时会安全回到默认，不产生非法主题属性。

本地存储键为：

- `zhejiao-theme`
- `zhejiao-scheme`，取值为 `system | light | dark`
- `zhejiao-surface`

## 复用范围

[主题包](packages/theme/package.json)仅提供 CSS，零运行时或 peer 依赖，`private: true`、`UNLICENSED`。按需导入 `tokens.css`、可选的 `profiles.css` 与对应宿主的 adapter。旧根包保留 `zhejiao-ui/tokens.css` 与两份 adapter 兼容入口。加载顺序、作用域和 portal 约束见[接入说明](docs/ADOPTION.md)。

实验室字体外链只做视觉增强，中文系统字体后备始终可用。独立样张使用本地假数据，无外网请求。本仓库不部署，也不附带开源许可证。

## 文档

- [DESIGN.md](DESIGN.md)：token、排版、密度与交互契约
- [DECISIONS.md](DECISIONS.md)：当前决定、迁移边界和待确认事项
- [docs/ADOPTION.md](docs/ADOPTION.md)：echotalk 与 Nexty/biubiuniu 的 opt-in 接线
- [docs/ADOPTION-PLAN.md](docs/ADOPTION-PLAN.md)：目标仓适配缺口、分阶段边界与消费者验证
- [docs/RESEARCH.md](docs/RESEARCH.md)：指定官方资料的学习点与不照搬边界
- [Cursor 技能](.cursor/skills/zhejiao-theme/SKILL.md)：在此仓库修改界面时的轻量规则
