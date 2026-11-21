# @sunpcm/zhejiao-theme

`0.1.0` 是仓库内验证用的 CSS-only 主题产物，不是已经获准发布的公共包。

包内只有三份公开 CSS：

```ts
import "@sunpcm/zhejiao-theme/tokens.css";
import "@sunpcm/zhejiao-theme/adapters/echotalk.css";
import "@sunpcm/zhejiao-theme/adapters/nexty.css";
```

- `tokens.css` 是唯一维护来源，只包含 token 声明与显式主题 scope 的 `color-scheme`。
- 两份 adapter 都是 opt-in，只在 `data-zj-theme`、`data-zj-scheme` 和对应 `data-zj-adapter` 同时存在时生效。
- 包没有运行时或 peer 依赖，不包含 React、router、Provider、reset、网络字体或业务样式。
- `private: true` 与 `UNLICENSED` 只用于本轮本地 tarball 验证；未来正式发布需单独批准、选择分发与授权方式，并删除 `private` 后再建立版本策略。

首轮验证从 `npm pack` 生成的 tarball 消费，不依赖源码别名、workspace 链接或作者绝对路径。
