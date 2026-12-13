# 从空目录到可迁移的中文页面

在折角仓库根目录运行。需要 Node.js `^20.19.0 || >=22.12.0` 和 npm。生成器使用本地 `@sunpcm/zhejiao-theme@0.2.0`，无需从 registry 获取主题。

```bash
npm run starter -- ../my-ui basic
cd ../my-ui
npm start
```

打开 <http://127.0.0.1:4178/>。检查中文正文和按钮，点击明暗切换，确认根元素的 `data-zj-scheme` 在 `light` 与 `dark` 之间变化。刷新后回到青格浅色、产品版面。按 Ctrl+C 停止，或用 `PORT=4188 npm start` 改端口。

## 选最接近主任务的样张

用法为 `npm run starter -- <目标目录> [basic|chat|studio]`。每次用新目录或空目录，路径含空格时加引号。已有项目按[接入说明](ADOPTION.md)引入样式。

| 参数与源文件 | 适合先验证的内容 | 独立项目的第一处改动 |
| --- | --- | --- |
| [basic](../examples/vanilla/basic/)（默认） | 付印前校对清单、通用控件和选择反馈 | 换成业务字段，核对键盘焦点和空结果 |
| [chat](../examples/vanilla/chat/) | 岛屿漫游对话、阅读节奏和输入 | 用一条很长的消息检验换行与输入区 |
| [studio](../examples/vanilla/studio/) | 印场海报参数与预览的主次关系 | 分别调整参数区、预览区的密度 |

三个入口各有 `index.html`、`style.css`、`app.js`、`DESIGN.md`。修改结构、样式和本地交互前，先在生成的 `DESIGN.md` 里写下[业务取舍](BUSINESS-STYLE.md)。样张只有本地假数据。仓内用 Vite 访问，例如 `/examples/vanilla/chat/index.html`，不要用 `file://` 打开源码。

## 验证能带走

生成器已离线安装本地 tarball 并写好相对路径的 lockfile。保留 `vendor/` 内的压缩包、`package.json`、`package-lock.json`、`server.mjs` 和页面文件。停止服务后，在**生成的项目**执行以下命令，复制到临时目录并从空依赖树重装。示例适用于 macOS 和 Linux。

```bash
set -eu
copy_dir="$(mktemp -d)"
tar --exclude='./node_modules' --exclude='./.git' -cf - . | tar -xf - -C "$copy_dir"
cd "$copy_dir"
npm ci --offline
npm ls @sunpcm/zhejiao-theme --depth=0
PORT=4188 npm start
```

在 <http://127.0.0.1:4188/> 重复切换并操作主流程。确认包版本为 `0.2.0`，浏览器网络面板仅有本机请求。出现找不到 tarball 时，先对照 lockfile 的 `file:` 路径检查压缩包是否一同迁移。此处离线重装范围仅含生成项目，不包括实验室开发依赖。

## 在同一页调整密度

仓内样张的 `style.css` 前两行由 Vite 解析，生成器将它们改成以 `./node_modules/@sunpcm/` 开头的相对路径。保留生成结果，浏览器无法直接解析裸包名。

```css
@import "@sunpcm/zhejiao-theme/tokens.css";
@import "@sunpcm/zhejiao-theme/profiles.css";
```

打开任一生成项目的 `index.html`，把下面的**静态区块**粘到 `</body>` 之前。只追加这段，保留模板原来的所有节点和脚本。外层采用产品版面，预览中的刊次主题需在自身节点再次声明阅读版面。

```html
<div class="density-demo" data-surface="product">
  <div>当前草稿</div>
  <div data-surface="infra">草稿列表</div>
  <div data-surface="reading">
    文章预览
    <div data-zj-theme="kanci" data-zj-scheme="light" data-surface="reading">刊次试排</div>
  </div>
</div>
```

将下列规则追加到 `style.css` 末尾，只作用于这个区块。若只在 `body` 设置字号，子区会继承已计算的字号，所以每个版面要在本层使用变量。

```css
.density-demo, .density-demo [data-surface] {
  font-family: var(--zj-font-body);
  font-size: var(--zj-font-size-body);
  line-height: var(--zj-font-line-height-body);
  color: var(--zj-color-text);
  background: var(--zj-color-canvas);
}
```

根字号 16px 时，外层正文应为 16px、草稿列表 14px、文章预览与刊次试排 18px。用开发者工具检查这四个 `data-surface` 节点的实际字号和行高。[设计契约](../DESIGN.md)列出完整数值和选中表面用法。
