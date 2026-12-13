# 个人 UI 基础设计契约

本仓库用同一套工单、对话和创作样张比较三套视觉、浅色/深色与三档版面。青格是当前产品基线候选，刊次和硬边用于持续比较；最终审美尚未裁定。公开语义以 [packages/theme/tokens.css](packages/theme/tokens.css) 的唯一 canonical 来源为先，实验室外观再由 [src/styles.css](src/styles.css) 桥接；[src/tokens.css](src/tokens.css) 只是旧入口兼容层。

## 作用域

主题包 `@sunpcm/zhejiao-theme@0.2.0` 的基础入口 `tokens.css` 使用同一节点上的两个属性。

```html
<html data-zj-theme="qingge" data-zj-scheme="light">
```

- `data-zj-theme`：`qingge | kanci | yingbian`
- `data-zj-scheme`：最终生效的 `light | dark`
- `data-zj-scheme-mode`：运行时偏好 `system | light | dark`，属于行为层，不属于 token 文件

`tokens.css` 不允许加入 reset、页面布局、网络字体或应用依赖。实验室继续使用旧 `data-theme` / `data-scheme` 选择器，但基础色板只在独立 CSS 包中维护一次，旧变量通过 `--zj-*` 集中桥接。

未声明主题属性的宿主保留原生控件的 `color-scheme`。任一主题 scope 都必须恢复完整的字体、圆角、密度与动效角色，嵌套青格时不能继承外层刊次或硬边的字体和直角。

## 语义 token

公开变量统一使用 `--zj-` 前缀。稳定的语义分组包括：

- `--zj-color-canvas`、`surface`、`surface-raised`、`surface-muted`、`selected`
- `--zj-color-text`、`text-muted`、`selected-text`、`selected-muted`
- `--zj-action-bg`、`action-fg`、`action-hover-bg`、`action-hover-fg`、`action-hover-compat-bg`
- `--zj-color-focus`、`border`、`border-strong`、`danger`、状态色
- `--zj-color-focus-on-selected`、`--zj-color-border-on-selected`，用于选中容器内的控件
- `--zj-chart-1` 至 `--zj-chart-5` 用于分类图，配合标签、线型或标记区分类别，不借用成功、警告和错误语义
- `--zj-font-*`、`--zj-radius-*`、`--zj-space-*`、`--zj-density-*`
- `--zj-measure-reading`、`--zj-focus-*`、`--zj-motion-*`

颜色语义按用途命名。品牌青绿属于 `accent`，可读的实心动作属于 `action`。弱化状态要同时覆盖普通表面和选中表面，不能只保证一种表面。

`--zj-action-hover-compat-bg` 只用于兼容“hover 仅更改背景、前景沿用普通状态”的既有宿主。它必须与普通 action 前景成对达到可读性底线，不能替代实验室里 `--zj-action-hover-bg` / `--zj-action-hover-fg` 成对表达的主动作 hover 语义。

## 可读性

正文、普通弱化文字、选中态弱化文字、主动作文字与 hover 文字在六套组合中的设计底线都是 `4.5:1`。输入边界和焦点指示相对相邻表面至少 `3:1`。

青格浅色保留品牌青绿 `#12A594` 作点缀；主动作使用更深的 `#0F6E66` 与 `#F4FFFD`，避免把品牌色直接当作所有尺寸都可用的按钮色。其它主题同样把强调色和动作色分开处理。

面板、工单、选中态、按钮与输入都必须用浏览器计算后的真实颜色做回归。测试采样表面包含普通与选中态，不以组件名或源码字符串推断通过。

选中容器内的控件须显式使用专用角色。检查外移的焦点环时，以环实际相邻的选中底色为准。整张卡片自身的外环则按卡片外侧表面判断。

```css
.row.is-selected { background: var(--zj-color-selected); color: var(--zj-color-selected-text); }
.row.is-selected input { border: 1px solid var(--zj-color-border-on-selected); }
.row.is-selected input:focus-visible {
  outline: var(--zj-focus-width) solid var(--zj-color-focus-on-selected);
  outline-offset: var(--zj-focus-offset);
}
```

## 排版与密度

在 `tokens.css` 后按需加载 [profiles.css](packages/theme/profiles.css)。它只在标有 `data-surface` 的层上定义变量，不强制设置元素样式。仅加载基础入口时保留默认值。下表采用根字号 16px，尺寸以 px 计，行高为无单位倍数。

| data-surface | 正文与表格字号 | 行高 | 控件高度 | 单元格上下 / 左右内边距 |
| --- | ---: | ---: | ---: | ---: |
| reading | 18 | 1.75 | 48 | 16 / 14 |
| product | 16 | 1.65 | 44 | 12 / 10 |
| infra | 14 | 1.45 | 32 | 5 / 8 |

正文取 `--zj-font-size-body` 和 `--zj-font-line-height-body`，控件最小高度取 `--zj-density-control-height`，表格取 `--zj-font-size-table`、`--zj-density-row-padding-block` 与 `--zj-density-row-padding-inline`。同页可只给局部区域切换版面，在该层重新消费变量。**嵌套主题需在新主题节点显式重复 `data-surface`**，即使版面与上层相同。见[可运行样张与代码片段](docs/QUICKSTART.md)。

- 阅读行长使用约 `36ic`，窄屏为 `min(100%, 36ic)`。`ic` 是当前字体中“水”字前进宽度，不能把 `ch` 的单位数当作汉字数。
- 西文字体放在字体栈前面，中文依次回落后备到 `Noto Sans SC` 或 `Noto Serif SC`、苹方、微软雅黑等系统字体。
- 在线字体只增强呈现。断网或字体拒绝时，中文系统栈仍必须可用。
- 中文标签使用正常中文，不用全大写拉丁字母和人为字距伪装层级。

版面改变密度和信息结构，保留视觉的色板、字体性格与圆角分层。实验室深链 `/reading`、`/product`、`/infra` 必须与对应版面一致，在其他页面可只调整疏密。

## 交互

- 一处只放一个主动作；取消、返回和辅助动作使用次按钮或安静按钮。
- 焦点只用清晰 outline，不使用额外阴影冒充焦点。实心按钮、浅底和深底都要可见。
- 动效默认使用 token 时长与曲线。`prefers-reduced-motion: reduce` 时必须关闭过渡与对话框动画。
- 状态色只表达成功、警告、错误与危险，不拿来装饰。
- 青格分段选中使用 `--zj-action-bg` / `--zj-action-fg`。表单错误字段标记 `aria-invalid="true"`，边框使用 `--zj-color-danger`，中文提示靠近并关联字段，保留可恢复路径。验收见[控件状态表](docs/FIGMA.md)。
- 对话框使用原生 `<dialog>.showModal()`：背景 inert、Escape、Tab/Shift+Tab 焦点循环、关闭后恢复触发按钮。父组件重渲染不得重置当前对话框焦点；只有对话框边界外的 backdrop 点击可以关闭，内部留白和正文不算 backdrop。

## 三套视觉

三套是可比较方向，不是已经裁定的最终品牌系统。

### 青格 qingge

克制、清晰、网格、当代。短阴影与表面明度差形成层级，青绿用于链接、焦点和主动作。主动作与品牌点缀分离，保证小字可读。它是当前产品基线候选，仍可被用户最终否决或调整。

### 刊次 kanci

排版、印刷、权威、冷静。栏、线、字号和纸层形成层级，朱红只用于规则、链接和主动作。中文长文使用中文衬线后备，界面控件使用中文无衬线后备。

### 硬边 yingbian

硬、直白、高对比、当代。三像素实线与无模糊偏移阴影是签名；浅色与深色都保持粗边、直角和明确层级。按下反馈短促，不使用弹性或弹跳。

## 产品样张

独立业务从 [basic、chat、studio](docs/QUICKSTART.md) 起步，各自维护[业务风格档案](docs/BUSINESS-STYLE.md)。

实验室 `/patterns` 中文名为“产品样张”，在同一主题状态下并排展示：

- echotalk 式对话、消息列表与输入；
- Nexty 式创作表单、草稿和预览；
- 正常、空、加载、错误四种本地状态；
- 可执行的本地表单动作。

页面明确标注固定样例数据，不发出模型、聊天或创作网络请求。样张用产品结构检查 token，不用营销首屏或装饰遮住信息层级。

场景切换和“重试本地样例”只改变示例状态，保留用户已输入、已发送和已生成的内容。普通消息、选中消息、弱化辅助文字与四种状态文字都用最终渲染色检查对比度。

## 适配边界

echotalk 与 Nexty/biubiuniu 的适配是 opt-in CSS，不默认污染目标应用。目标应用的 `.dark`、next-themes、`data-theme=warm|cool|dark` 与公开 `data-zj-*` 属性由应用状态桥接。具体接线和 root/portal 约束见 [docs/ADOPTION.md](docs/ADOPTION.md)。

adapter 在公开 theme/scheme/adapter 三属性同时命中时，用无 `!important` 的更高 specificity 映射宿主变量，因此真实 `:root`、`.dark` 和 `:root[data-theme]` 规则不会把它带回错误色板；加载顺序和 inline scope 仍有明确约定。echotalk 的 37 个 legacy role 全部显式映射，其中软状态底、软状态文字、软状态边界、solid-on 状态和纯颜色阴影分别使用独立语义角色，禁止把完整 `box-shadow` 误塞进期待颜色的 `--card-shadow` / `--accent-shadow` / `--danger-shadow`。

本轮没有跨仓修改，也没有声称任一目标应用已经完成集成。独立包通过本地 tarball 分发。可选版面由消费者选择，正式 registry 发布、目标应用接线与字体迁移仍需单独批准。
