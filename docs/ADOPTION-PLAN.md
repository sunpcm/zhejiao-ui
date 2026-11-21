# echotalk / Nexty 适配方案

评估日期：2026-11-21。状态：阶段 A 已在 `sunpcm/zhejiao-ui` 的专用 worktree 实现，等待完整验证证据和独立 Review；阶段 B 以后尚未开始。两目标仓仍只读，没有修改、发布或部署。

建议先将青格（`qingge`）作为首个接入候选，以“可分发的主题资产 → echotalk 开发预览 → Nexty 开发预览 → 真实业务路径”推进。先验证颜色和主题链路，再补排版、形状与密度；颜色试点通过不等于完整风格接入完成。刊次、硬边继续留在实验室比较，不要求产品一次支持三套视觉。

## 1. 仓库职责与核查基线

主项目是 `sunpcm/zhejiao-ui`。本轮写集限于该仓专用 worktree 内的独立 CSS 包、canonical token/adapter、旧 exports shim、隔离消费者验证、CI/总检查接线和相关文档。两目标仓只读；其原有开发和 Review 暂停点保持不变。

| 仓库 / 目录 | 本轮读取基线 | 负责的内容 |
| --- | --- | --- |
| `sunpcm/zhejiao-ui`：`/Users/sunpcm/code/zhejiao-ui` | `main@d7e546c`，方案编写前干净 | 个人风格契约、公开 token、可选 adapter、主题资产分发、参考样张 |
| `sunpcm/echotalk`：`/Users/sunpcm/code/echotalk/.review/worktrees/docs-single-source-20261121` | `codex/docs-single-source-20261121@02242fe`，干净 | Vite / Capacitor 应用、主题设置及账号同步、业务组件和 LiveKit 样式消费 |
| `sunpcm/biubiuniu`：`/Users/sunpcm/code/nexty_monorepo/.worktrees/phase0-remote-20261111` | `codex/nexty-platform-overnight-20261105@a1f04f9`，52 项未提交状态 | `@sunpcm/niu-ui` 提供中立组件；`apps/web` 选择个人品牌、管理主题与字体 |

这些是本地源码快照，不代表生产部署或实时远端状态。本轮没有 fetch 两目标仓。echotalk 上述文档 lane 的 7 个关键主题/入口文件已与本地 `origin/main@8c2c1b9` 比对，内容一致；更旧的主 checkout 不作为本方案依据。Nexty 存在同名分支的旧目录，不能混用。

Nexty 的 HEAD 不能唯一标识当前 52 项未提交内容。未来实施前需在它所属任务中冻结相关源码和 UI 产物、复核已有改动，并重新确认写集；本方案不恢复其 runtime R3 或整轮独立 Review。若先冻结 UI 产物做独立消费者，可将主题验证与平台验收解耦，但不能替代真实 `apps/web` 页面验收。

## 2. 目标结构：共享风格，沿用产品组件

```mermaid
flowchart TD
  A[本仓唯一 token 来源] --> B[独立 CSS 主题包]
  B --> C[echotalk adapter]
  B --> D[Nexty adapter]
  C --> E[echotalk 现有组件与 LiveKit]
  D --> F[Nexty 应用主题入口]
  G[niu-ui 中立组件] --> F
  H[各应用现有主题状态] --> E
  H --> F
```

- **统一**：语义颜色、动作层级、焦点可见性、字体角色、圆角/阴影角色、密度规则和状态表达。
- **echotalk**：对话和转写优先可读，保留移动端安全区、键盘避让、会话状态和成熟设置抽屉。
- **Nexty**：创作表单、草稿/预览、侧栏和信息面板优先层级清楚；营销长文可单独选阅读排版，主产品不默认采用运维紧凑密度。
- **组件所有权**：沿用 echotalk 原生 dialog 与 Nexty Radix/shadcn。实验室里的 React Provider、Dialog、路由、样张布局不作为产品依赖。本仓的原生 dialog 示例约定不要求消费者替换成熟 Radix；消费端验收其焦点、背景隔离和关闭行为。
- **框架边界**：`@sunpcm/niu-ui` 保持品牌可配置。修复公共组件缺陷属于它；选择青格、字体资产和试点开关属于应用入口，不把个人品牌写死进框架组件。

## 3. 真正接入还缺什么

| 缺口 | 源码事实与影响 | 落地处理 / 顺序 |
| --- | --- | --- |
| 主题资产的独立分发 | 本仓 root 包仍是 private 演示应用，runtime dependencies 含 React、ReactDOM、router。现有 CSS exports 不等于独立主题包 | 阶段 A 已新增 `@sunpcm/zhejiao-theme@0.1.0` CSS-only workspace 包，零运行时/peer 依赖、显式 exports、严格 `files` 白名单和 CSS side effects；根包旧 exports 保留薄兼容入口 |
| echotalk 宿主消费尚未接线 | 阶段 A 已让 adapter 显式覆盖 37 个 legacy role，包括软强调底色、弱文字、状态底/边界与 LiveKit 所需变量；目标应用仍未导入，组件中硬编码字体、圆角等也尚未消费语义角色 | B 阶段在单独获批的 echotalk worktree 接线；成对验证文字/背景和旧宿主 hover，避免只换主色或引入不可读前景 |
| echotalk 主题合同与首帧 | `warm / cool / dark` 同时存在于 storage、store、API；HTML 首帧脚本也读取旧合同 | 保留合同和原同步机制，仅将当前状态投影到 `data-zj-*`；启动与运行时使用同源映射规则 |
| Nexty 样式定义重复 | 公共 UI 有正确直接映射；app globals 前段仍有旧 HSL 包装，后段已有直接 `@theme inline` 修正 | 收敛重复定义与所有权，检查最终编译产物。不能把旧源码片段直接判为当前线上故障 |
| Nexty 首帧和 portal | 当前 next-themes 只维护 `.dark`；Radix 浮层通常挂到 body | 复用 next-themes 同时维护 scheme 属性；预览优先在 html 建完整 scope，让 body portal 继承 |
| 非颜色风格尚未消费 | echotalk 字体、14/20px 圆角写在样式/组件中；Nexty 有自己的字体、radius scale、shadow 和控件高度 | 按组件改为消费语义角色。只导入变量不会自动改变这些硬编码 |
| 密度/排版仍部分属于演示页 | 三档版面规则主要在演示 `styles.css`，公开 token 只有默认值 | 从中提取可选、显式 scope 的排版/密度 profile；布局仍由产品拥有，禁止复制整个演示样式 |
| 产品扩展角色缺失 | Nexty 的 credit、trial/turbo、部分品牌装饰和图表角色没有完整适配策略 | 进入相关页面前逐项决定；图表分类色与成功/警告/错误色分离，不把业务类别默认解释为好坏 |
| 消费端证据缺失 | 实验室回归不能证明目标产品首屏、字体、账号同步、移动端和真实流程成立 | 每轮保留目标页面截图、computed style、交互与回滚证据，实施后独立 Review |

### echotalk：接线与值类型

主题权威源是 [settings.ts](/Users/sunpcm/code/echotalk/.review/worktrees/docs-single-source-20261121/apps/vite-app/src/store/settings.ts:23)：`setTheme` 负责即时显示、本地保存、300ms 防抖和账号归属保护；后台水合也会应用主题。应用启动还走 [index.html](/Users/sunpcm/code/echotalk/.review/worktrees/docs-single-source-20261121/apps/vite-app/index.html:7) 的首帧脚本。因此不能另装实验室 Provider，也不能把 `qingge` 等字符串发送给现有主题 API。

需要同时覆盖冷启动、本地修改、后台设置水合、账号切换/退出和重置后的现有主题应用路径，保持请求次数与晚响应隔离语义。启动投影须保持首帧同步执行；不要挪到 `useEffect`。映射逻辑应从同一规范生成/复用，并验证两条入口一致。

`theme.css` 当前使用普通 `@theme` 引用宿主变量。首轮优先根 scope；若后续要做局部嵌套预览，须先验证 Tailwind utility 的变量解析，必要时将相应语义桥接改为 `@theme inline`，不能只凭原始 CSS 变量可继承就认为 utility 已正确换色。

[styles.css](/Users/sunpcm/code/echotalk/.review/worktrees/docs-single-source-20261121/apps/vite-app/src/styles.css:54) 的 `--lk-*` 映射应继续作为 LiveKit 消费层。尤其 `--card-shadow` 当前期待的是**颜色值**，公开 `--zj-shadow-panel` 是**完整阴影表达式**，二者不能直接别名。状态软底与实心按钮也应分别映射，避免一个状态色承担所有用途。

[SettingsAppearance.tsx](/Users/sunpcm/code/echotalk/.review/worktrees/docs-single-source-20261121/apps/vite-app/src/components/settings/SettingsAppearance.tsx:6) 的色样是硬编码，部分已与现行主题偏离。后续正式适配要让色样与所代表的实际主题同源，并沿用现有 i18n 入口。设置抽屉已有 native dialog、焦点恢复和 viewport 处理，先只改外观。

### Nexty：优先复用多属性主题能力

公共入口是 [@sunpcm/niu-ui/styles.css](/Users/sunpcm/code/nexty_monorepo/.worktrees/phase0-remote-20261111/packages/ui/package.json:25)，没有公开 `theme.css` 子路径。应用 [globals.css](/Users/sunpcm/code/nexty_monorepo/.worktrees/phase0-remote-20261111/apps/web/src/styles/globals.css:1) 先导入公共样式，后续又定义主题；正确直接映射已在该文件后段存在，应整理而非复制第三套。

当前锁定且已安装的 `next-themes 0.4.6` 类型及运行产物均支持属性数组，首屏脚本和后续更新都处理它。建议试点启用时，在现有 Provider 上使用：

```tsx
<ThemeProvider
  attribute={["class", "data-zj-scheme"]}
  defaultTheme={siteConfig.defaultNextTheme}
  enableSystem
>
  {children}
</ThemeProvider>
```

同时由应用服务端 layout 在 html 上声明启用的 `data-zj-theme="qingge"` 与 `data-zj-adapter="nexty"`。这样 `.dark` 与最终 `light / dark` scheme 共用 next-themes 的持久化、系统偏好和首屏脚本，无需第二套 storage、媒体监听或 effect 桥接。关闭试点时恢复原 Provider 配置并移除试点属性。实际生产构建的首绘与水合仍需验收，不能靠 `suppressHydrationWarning` 掩盖子树错误。

字体由 [fonts.ts](/Users/sunpcm/code/nexty_monorepo/.worktrees/phase0-remote-20261111/apps/web/src/app/fonts.ts:13) 的 `next/font/local` 管理；Inter 的变量挂在 body。首轮保留现有字体；之后若改为个人字体，使用独立字体变量和明确的消费规则，避免 root 的 `--font-sans` 被 body 再覆盖。新字体须明确授权、来源与本地资产，中文后备栈和品牌字保留独立角色。

两处应分清的旧问题：

- globals 的旧 `--sidebar-background` 映射已在后段被正确 `--sidebar` 映射接替，最终效果要看编译产物；`color-1..5` 当前仍是 HSL 通道值，不能全局机械删除所有 `hsl()`。
- [SidebarMenuButton outline](/Users/sunpcm/code/nexty_monorepo/.worktrees/phase0-remote-20261111/packages/ui/src/sidebar.tsx:456) 将完整 sidebar 颜色再次包进 `hsl()`，与现有值格式不兼容。静态检索未发现该变体调用；应在公共 UI 源头补最小修复/验证，不能据此宣称现有侧栏已经故障。

圆角同样要按角色处理：shadcn 会由 `--radius` 加减推导多个级别，不能只把它设为 0/2px 就认为直角主题完整兼容；需避免负半径，分别对齐控制、面板与浮层。

## 4. 分阶段交付

| 阶段 | 允许写集（未来实施） | 具体交付与通过条件 | 回滚 |
| --- | --- | --- | --- |
| A：最小主题产物 | 只改 zhejiao-ui 的包配置、token/adapter、消费验证及文档 | 已新增 `@sunpcm/zhejiao-theme@0.1.0` CSS-only 子包并保留现有 exports 兼容；echotalk 37 个 legacy role 全部映射；隔离消费者分别验证新包与旧 exports、相对 tarball 安装、迁移重装、baseline/final toolchain lock、Tailwind utility、旧宿主覆盖、opt-in 开关、嵌套 scope/body portal 和 3×2 computed style | 消费端尚未修改，可独立调整或撤回该包 |
| B：echotalk 首个试点 | 单独工作树中的 `apps/vite-app` 主题入口、首帧脚本、样式、设置外观及相关回归；共享 Tailwind 桥接仅在确有需要时修改 | 开发预览构建、根 scope，以现有设置抽屉验颜色/控件/焦点，再验证一屏转写；保留现字体，业务和会话行为不变；主题存储/同步原回归通过 | 关闭预览配置，移除公开属性和可选导入，恢复旧主题 |
| C：Nexty 首个试点 | 锁定后的应用 layout / globals / 主题配置与 MDX 样式；公共 UI 仅改通用缺陷 | 先用 `/about` 验根主题、Header/Footer、MDX、SSR/水合和字体；处理其中固定 gray/blue。再以独立场景验 Button/Input/Card 和一个 body portal | 关闭主题配置、恢复 Provider attribute、回退主题包版本 |
| D：产品路径与完整风格 | 按页面拆小 PR；每次列明确组件和角色写集 | echotalk 对话列表→输入/转写→LiveKit 控件；Nexty 创作表单→草稿/预览→侧栏/图表。同步接入字体角色、圆角、阴影、密度和动效，每次只扩大一条完整路径 | 保留旧主题直到阶段验收；逐个撤回消费改动或回退固定版本 |

**包的首次消费方式**：先在本地产出 tarball，经包内容/exports 检查和独立消费者安装验证，再将试点所需产物放入消费者仓内相对路径，例如 `vendor/`，连同 lockfile 完整性与来源 SHA/内容哈希一起固定。主消费者只安装 CSS-only 新包；根包旧 exports 另设消费者，不能把两套完整 CSS 同时加载到同一 DOM。禁止提交 `file:/Users/...`、兄弟目录软链接或依赖作者工作区的路径。正式 registry 发布另行安排，发布后切换固定版本，不长期同时维护手工复制与包分发两条来源。

消费者 Vite/Tailwind 工具链与 CSS 包 production 依赖分开维护。fixture 先提交仅含固定 dev 版本的 baseline `package-lock.json`，再在副本中 `npm ci`、安装动态 tarball 生成最终 lock；迁移后再次 `npm ci`，并比较动态安装前后工具链锁条目，避免每轮安装重写传递依赖。

主题包只含公开 CSS、兼容说明和必要元数据，不携带 React、router、字体网络请求、reset 或业务组件。当前以 `private: true`、`UNLICENSED` 和本地 tarball 验证，未来正式发布需单独批准 registry、授权和版本策略。排版/密度 profile 可在 D 阶段按实际需要作为可选 CSS export 增补；不为首轮换色预先构建庞大组件系统。

**echotalk 的旧偏好处理**：B 阶段只在明确标识的开发预览中，用原 `warm` 状态验证青格浅色、原 `dark` 状态验证青格深色；`cool` 继续旧样式。试点开关不进入用户主题 API，不新增偏好存储。正式启用前再确定 warm/cool 的视觉映射、选项文案与既有偏好迁移；不静默把两种浅色选项变成同一种风格。

**试点影响范围**：根 html 启用会影响预览构建内所有路由。B 的设置抽屉、C 的 `/about` 是首批验收入口，并非“只有这个页面被换肤”。优先使用独立开发预览。若要在正式应用内只放开一个路由，必须先完成局部 utility scope 和 portal container 方案，另验导航后属性清理、滚动锁和浮层行为。

`/about` 是静态 MDX 页面，适合作为 Nexty 的第一站，但它不能证明创作、鉴权、图表或浮层已适配。后两类证据必须在扩大范围前补齐。Nexty UI 通过也不代表平台 runtime R3、真实 AI/支付/SSO 或 registry 已获验收。

## 5. 每轮验收与回滚要求

| 验收面 | 最少证据 |
| --- | --- |
| 产物与关闭状态 | 干净消费者从 tarball/lockfile 安装；无演示运行时依赖、失效 exports、绝对本机路径；关闭开关时旧 UI 和主题行为恢复 |
| 颜色与作用域 | light/dark 的 root、普通控件、选中态及 body portal 的实际 computed foreground/background；普通、hover、disabled、empty/loading/error；无无效完整颜色嵌套或意外旧主题软底 |
| 可读与交互 | 沿用本仓设计底线：普通/弱化/选中态/动作文字 4.5:1，输入与焦点相邻表面 3:1；键盘顺序、Escape、Tab 循环、关闭焦点恢复；不只依赖自动扫描 |
| echotalk 主题合同 | 复用既有 theme-storage/sync/tokens/transitions/contrast、settings store/drawer 回归；冷启动、水合、换号、退出、晚响应、storage 拒绝与 300ms 防抖；样式桥不额外发 PUT |
| Nexty 首屏 | 用生产构建检查系统深浅、显式偏好、刷新/深链、跨标签同步和模式切换；无首帧错误色、hydration error；同时验证 `.dark` 与公开 scheme；不整页等待 mounted 后才展示 |
| 排版与设备 | 中文/英文长文本、数字、错误文案不截断；320/390px 与桌面、移动安全区与软键盘；移动主操作触控目标按本项目策略至少 44px；字体不可用可读、无新增外网字体请求；reduced-motion 有效 |
| 产品语义 | 对话、草稿、表单值和错误恢复不因主题切换丢失；图表仍能区分类别；现有组件行为与产品网络合同不变 |

测试使用现有 Fake API、拦截或固定数据，不以真实 AI/支付等外部操作验换肤。每轮将覆盖范围、截图和未验项交给未参与实施的 Reviewer；不把实验室样张或一个静态页面的绿灯外推为全产品通过。

回滚至少实际演练一次：关闭应用主题配置，移除该配置创建的属性/字体覆盖，确认旧变量、原生控件 scheme 和 portal 同步恢复；再验证固定包版本可回退。第一轮不改 API 枚举、数据库或用户偏好模型，因此回滚无需数据迁移。

## 6. 推荐的下一步与待定项

阶段 A 的代码、消费者夹具和一键验证命令已经落在主仓专用 worktree。消费者 baseline lock 需在受限网络解除后由主控生成并保留；随后在本 worktree 完成 `npm run check`、消费者证据和独立 Review，通过后再进入 B 的真实产品预览。默认证据写入仓内已忽略的 `test-results/theme-package/`，临时安装树仍清理；主控可用 `ZJ_EVIDENCE_DIR` 指向独立报告目录。每阶段分别提交与 Review，不将三仓改动捆成一次大迁移。

以下保留为后续产品决定，当前不阻塞 A：青格是否成为最终默认；echotalk 两种浅色偏好如何保留/迁移；是否正式更换现有字体；正式 registry 分发方式；哪些 Nexty 页面需要阅读或紧凑密度。现有三套视觉继续比较，本方案不将候选风格宣称为最终品牌。

## 7. 本次采用的外部实践

- 保持现有主题管理器的单一状态来源，复用其首屏脚本、系统模式和 SSR 约束；多属性能力另外核实于目标实际安装版本。[next-themes 官方说明](https://github.com/pacocoursey/next-themes)
- 引用其它 CSS 变量时，Tailwind 的 `@theme inline` 能使 utility 在实际消费处解析；原始 CSS 与 utility 均需验证，不能只检查变量声明。[Tailwind theme variables](https://tailwindcss.com/docs/theme#referencing-other-variables)
- Radix Dialog 保有现成焦点管理和键盘行为，portal 默认到 body，可配置 container；接入主题时应处理 DOM 作用域而不是重写其交互。[Radix Dialog 官方说明](https://www.radix-ui.com/primitives/docs/components/dialog)

既有成熟设计系统的语义分层与研究依据继续见 [RESEARCH.md](RESEARCH.md)，基础接线约定见 [ADOPTION.md](ADOPTION.md)。
