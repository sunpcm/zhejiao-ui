# @sunpcm/zhejiao-theme

`0.2.0` 是本地验证用的私有 CSS 包。只安装本地 tarball，无运行时或 peer 依赖。正式发布和授权方式需另行确认。

先加载基础变量，按需加载版面和对应宿主的适配器。

```ts
import "@sunpcm/zhejiao-theme/tokens.css";
import "@sunpcm/zhejiao-theme/profiles.css";
import "@sunpcm/zhejiao-theme/adapters/echotalk.css";
import "@sunpcm/zhejiao-theme/adapters/nexty.css";
```

```html
<main data-zj-theme="qingge" data-zj-scheme="light" data-surface="product">
  <article data-surface="reading">正文</article>
  <aside data-surface="infra">台账</aside>
</main>
```

`tokens.css` 只声明变量和显式主题的 `color-scheme`。主题可选 `qingge | kanci | yingbian`，明暗传入最终的 `light | dark`。适配器还需要在同层标记 `data-zj-adapter="echotalk"` 或 `data-zj-adapter="nexty"`。挂到 body 的弹层也需要匹配的作用域。

`profiles.css` 只在指定版面上覆盖变量，可在同页局部使用。每层新主题恢复默认密度，需在该层再次指定 `data-surface`。根字号 16px 时的尺寸如下。

| 版面 | 正文与表格 | 行高 | 控件高度 | 单元格上下 / 左右内边距 |
| --- | --- | --- | --- | --- |
| reading | 18px | 1.75 | 48px | 16px / 14px |
| product | 16px | 1.65 | 44px | 12px / 10px |
| infra | 14px | 1.45 | 32px | 5px / 8px |

由宿主在实际消费层应用变量。带偏移的焦点环应按控件外部的相邻背景选色。

```css
[data-surface] {
  font: var(--zj-font-size-body) / var(--zj-font-line-height-body) var(--zj-font-body);
}
.cell {
  font-size: var(--zj-font-size-table);
  padding: var(--zj-density-row-padding-block) var(--zj-density-row-padding-inline);
}
.editor {
  min-height: var(--zj-density-control-height);
  border: 1px solid var(--zj-color-border-strong);
}
.editor:focus-visible {
  outline: var(--zj-focus-width) solid var(--zj-color-focus);
  outline-offset: var(--zj-focus-offset);
}
.selected { background: var(--zj-color-selected); color: var(--zj-color-selected-text); }
.selected > .editor { border-color: var(--zj-color-border-on-selected); }
.selected > .editor:focus-visible { outline-color: var(--zj-color-focus-on-selected); }
```

五个分类色 `--zj-chart-1` 至 `--zj-chart-5` 独立于状态色。Nexty 将其依次映射到 `--chart-1` 至 `--chart-5`。图表需配合标签、点形或线型区分系列，文字使用对应表面的正文角色。
