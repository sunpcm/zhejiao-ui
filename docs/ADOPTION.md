# 接入说明

本仓库提供独立的 CSS-only 包 `@sunpcm/zhejiao-theme@0.2.0`、公开 token、可选 `profiles.css` 和两份 opt-in adapter。包当前为 `private: true`、`UNLICENSED`，只通过本地 tarball 验证，没有发布到 registry，也没有完成任何目标仓库集成。接入时先确认目标仓的实际入口、导入顺序和主题状态所有权，再按获批阶段固定 tarball 与 lockfile。

针对 echotalk / Nexty 实际源码的缺口、推荐分发方式与分阶段验收，见 [适配方案](ADOPTION-PLAN.md)。下文宿主情况来自 2026-11-21 的源码评估，实施前重新验证。新建独立项目可直接用 [starter](QUICKSTART.md)。

## 从本地包开始

在折角仓根目录打包。将生成的 `sunpcm-zhejiao-theme-0.2.0.tgz` 连同来源提交与内容哈希交给已授权的应用项目。

```bash
artifact_dir="$(mktemp -d)"
npm pack ./packages/theme --offline --ignore-scripts --pack-destination "$artifact_dir"
printf '%s\n' "$artifact_dir"
```

在使用 npm 的应用项目中，将该压缩包放入项目内的 `vendor/`，再从应用根目录执行以下命令。保留压缩包和更新后的依赖清单、锁文件，核对 `file:vendor/...` 与完整性。已有应用的其他依赖可能需要联网。

```bash
npm install --ignore-scripts ./vendor/sunpcm-zhejiao-theme-0.2.0.tgz
npm ls @sunpcm/zhejiao-theme --depth=0
```

## 共同前提

至少把两个公开属性放在同一个主题根节点：

```html
<html data-zj-theme="qingge" data-zj-scheme="dark" data-zj-adapter="nexty">
```

- `data-zj-theme`：`qingge | kanci | yingbian`
- `data-zj-scheme`：最终生效的 `light | dark`
- `data-surface` 可选 `reading | product | infra`，在 `tokens.css` 之后加载 `profiles.css` 时提供[三档排版与密度变量](../DESIGN.md)。同页可分区消费，嵌套主题节点显式重复所需版面。
- `data-zj-adapter`：`echotalk | nexty`，只有目标适配器需要

模式偏好 `system | light | dark` 属于应用状态。若应用提供模式选择，可额外映射 `data-zj-scheme-mode`，但 `tokens.css` 本身不监听媒体查询。

CSS 自定义属性沿 DOM 树继承。独立 document/iframe 不共享作用域；Shadow DOM 可从进入该树的 host 继承自定义属性，但选择器不能跨 shadow boundary，host 本身必须处于主题 scope。React portal 若挂在 `document.body`，要么把主题属性和 adapter 放到 body，要么把 portal 放到处于同一 token scope 的容器；只包裹一个 React 子树不会覆盖 body 下另一个 portal。

两份 adapter 只在公开主题属性与 `data-zj-adapter="..."` 同时命中时生效。选择器 specificity 高于目标应用常见的 `:root`、`.dark` 和 `:root[data-theme]` 宿主变量，但不使用 `!important`；adapter 样式仍应放在目标主题规则之后加载，避免同等或更高 specificity 的宿主规则覆盖它。不要全局无条件导入后就认为应用已经改色。

## echotalk

adapter 位于 `packages/theme/adapters/echotalk.css`，把现有 37 个 legacy role 全部映射为：

- 基础与文字：`--bg`、`--surface`、`--surface-alt`、`--text`、`--text-muted`、`--text-faint`、`--border`、`--border-soft`、`--control-border`
- 主动作与强调：`--accent`、`--accent-contrast`、`--accent-hover`、`--accent-grad-1`、`--accent-shadow`、`--accent-soft-bg`、`--accent-soft-bg-strong`、`--accent-soft-border`、`--accent-soft-text`、`--panel-gradient`
- 成功：`--success`、`--success-bg`、`--success-border`、`--success-contrast`、`--success-text`、`--mid-green`
- 警告：`--warning`、`--warning-bar`、`--warning-bg`、`--warning-border`
- 危险：`--danger`、`--danger-bg`、`--danger-border`、`--danger-contrast`、`--danger-hover`、`--danger-shadow`、`--danger-text`
- 阴影与兼容：`--card-shadow`、`--focus`、`--selection`、`--selection-text`、`--radius-control`、`--radius-panel`

`--card-shadow`、`--accent-shadow`、`--danger-shadow` 期望颜色值，分别映射独立阴影颜色 token；不能填入完整 `box-shadow`。软状态底色/文字/边界和 solid-on 状态是不同角色，不能只换一个状态主色。LiveKit 的 `--lk-box-shadow: 0 0.5rem 1.5rem var(--card-shadow)` 必须保留这种颜色组合方式。

现有 echotalk 按钮 hover 只更改背景，前景继续使用普通 `--accent-contrast`。因此 adapter 的 `--accent-hover` 消费 `--zj-action-hover-compat-bg`，而不是要求目标应用新增前景变量；六套组合的 hover 前景/背景会以真实浏览器计算结果检查。实验室自身的成对 `--zj-action-hover-bg` / `--zj-action-hover-fg` 语义保持不变。

echotalk 已有的 `data-theme="warm|cool|dark"` 继续由目标应用拥有。至少一个宿主节点还要同时维护 `data-zj-theme` 和 `data-zj-scheme`：

```html
<div
  data-theme="cool"
  data-zj-theme="qingge"
  data-zj-scheme="light"
  data-zj-adapter="echotalk"
>
```

由目标应用的状态桥接函数生成视觉和最终模式；不要简单把字符串 `dark` 写进 `data-zj-theme`。[当前样例与试用](FIGMA.md)中 `cool` 为青格浅色，`dark` 为青格深色，`warm` 保留暖色近似样本。旧 `warm` 投影是过往预览提案。正式产品映射待定，未迁移持久化，未新增偏好。下面只展示应用确定映射后的属性写入：

```ts
root.dataset.zjTheme = selectedVisual; // qingge | kanci | yingbian
root.dataset.zjScheme = resolvedScheme; // light | dark
root.dataset.zjAdapter = "echotalk";
```

目标应用仍负责自己的主题持久化、媒体监听和清理。不要在 adapter 中重复创建监听。

## Nexty / biubiuniu

Nexty 当前公开 UI 名称是 `@sunpcm/niu-ui`。目标仓的公共样式入口是 `@sunpcm/niu-ui/styles.css`；`packages/ui/src/theme.css` 使用完整的直接 `@theme inline` 映射。

`apps/web/src/styles/globals.css` 仍有旧 `hsl(var(...))` 映射。接入时先按目标仓实际导入顺序找出重复定义，移除冲突的旧映射，保留 `packages/ui/src/theme.css` 中正确的直接映射。这是待目标仓处理的潜在冲突，不能表述为已经证实的线上色值故障。

保留 next-themes 与 `.dark`。应用负责把它们桥接到公开属性：

```html
<html
  class="dark"
  data-zj-theme="qingge"
  data-zj-scheme="dark"
  data-zj-adapter="nexty"
>
```

不要用 adapter 替换 next-themes，也不要让两个库各自维护一套互不相知的持久化。

Nexty 的 shadcn 变量映射位于 `packages/theme/adapters/nexty.css`：

- 背景/文字：`--background`、`--foreground`
- 卡片与浮层：`--card`、`--card-foreground`、`--popover`、`--popover-foreground`
- 动作：`--primary`、`--primary-foreground`
- 弱化：`--muted` 是背景，`--muted-foreground` 是文字
- 选中：`--accent`、`--accent-foreground`
- 危险与边界：`--destructive`、`--destructive-foreground`、`--border`、`--input`、`--ring`
- `--sidebar-*` 与分类色 `--chart-1` 至 `--chart-5`。后者分别取 `--zj-chart-1` 至 `--zj-chart-5`，图例和线型仍由业务提供

绝对不要把 `--muted` 当文字色，也不要把 `--muted-foreground` 当表面色。

### Tailwind v4

如果目标应用自己声明颜色主题，使用完整 CSS color 的直接映射：

```css
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
}
```

不要写 `hsl(var(--primary))` 把完整 `hex` 或 `oklch()` 色值再次包进 `hsl()`。目标现有 `theme.css` 若已是正确直接映射，应保留并在 app 入口清理重复旧写法，而不是复制出第二套映射。

## 导入与验证

典型顺序是：

```ts
import "@sunpcm/niu-ui/styles.css";
import "./styles/globals.css";
import "@sunpcm/zhejiao-theme/tokens.css";
import "@sunpcm/zhejiao-theme/profiles.css"; // 可选
import "@sunpcm/zhejiao-theme/adapters/nexty.css";
```

根包的旧路径 `zhejiao-ui/tokens.css` 与 `zhejiao-ui/adapters/nexty.css` 继续作为薄兼容入口，内部导入同一份 canonical CSS。新试点优先从已安装 tarball 的 `@sunpcm/zhejiao-theme` exports 导入，不能使用源码别名或作者 worktree 路径。token 与 adapter 必须位于目标主题规则之后，这样新增映射才能稳定覆盖宿主已有的同名变量。当前包仍是 private；不要假定已经发布到 registry。

本仓消费者回归把新包与旧入口完全分开：主消费者只安装并导入 `@sunpcm/zhejiao-theme`，同时断言 production 闭包中没有 React、router 或其他子依赖；旧 `zhejiao-ui` exports 由另一个只安装根包的消费者验证。两份 CSS 不会同时加载到同一 DOM，以免旧入口掩盖新包错误。

EchoTalk 只需把上述宿主入口换成自己的样式，并将最后一项换为 `@sunpcm/zhejiao-theme/adapters/echotalk.css`。直接使用公开变量的新项目无需 adapter。保留单一包来源，不复制实验室 CSS。

验证时至少检查：

- 目标 root 与 body portal 的计算颜色来自同一 token scope；
- `.dark`、next-themes 或 `data-theme` 切换后，公开属性与最终 scheme 一致；
- 普通与选中态弱化文字分别达到设计底线。选中容器内控件显式消费 `--zj-color-focus-on-selected`、`--zj-color-border-on-selected`，用实际相邻底色验证。
- Tailwind 工具类能解析完整颜色，不出现无效 `hsl(oklch(...))`；
- 目标应用原有持久化、媒体监听清理和服务端首屏没有回归。

本仓的 `npm run test:theme-package` 已把包产物、lockfile、迁移重装、Tailwind 编译和浏览器 computed style 串成一条命令。消费者 baseline lock 固定 dev-only 工具链，动态 tarball 安装后再生成最终 lock，并比较工具链条目防止传递依赖漂移。缺失 export、adapter selector 或关键 role 的负例必须让主消费者变红。该命令证明 tarball 与最小消费者边界，不代表目标应用已经接入或真实业务路径已验收。
