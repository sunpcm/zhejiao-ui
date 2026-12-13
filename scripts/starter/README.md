# 本地样张

使用 Node.js `^20.19.0 || >=22.12.0` 和 npm。生成时已离线安装主题包。在这个目录执行 `npm start`，浏览器打开 <http://127.0.0.1:4178/>。端口占用时可用 `PORT=4180 npm start`。按 Ctrl+C 结束预览。

## 迁移与修改

- 保留 `vendor/` 里的主题压缩包、`package.json`、`package-lock.json` 和其余项目文件。复制时可以跳过 `node_modules/`。在新目录执行 `npm ci --offline`，然后执行 `npm start`。
- 从 `DESIGN.md` 了解样张取舍，在 `index.html`、`style.css` 和 `app.js` 修改页面。浏览器通过相对路径加载主题和版面 CSS，无需构建。刷新后恢复本地样例数据。
- `server.mjs` 仅供本机预览，只提供页面、脚本、样式表和两份主题 CSS。新增本地资源时按需补充文件清单和 MIME 类型。请勿用于生产服务。
- 主题包为私有本地产物。版本和完整性见锁文件，不依赖在线 registry 或原工作树。
