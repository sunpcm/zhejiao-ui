---
name: zhejiao-theme
description: 在折角界面实验室中复用青格 qingge、刊次 kanci、硬边 yingbian，以及阅读 reading、产品 product、运维 infra 的公开 token。先读 DESIGN.md 与 packages/theme/tokens.css；最终审美尚未裁定。
---

# 折角个人 UI 基础

在本仓修改前读 [设计契约](../../../DESIGN.md) 与 [决策](../../../DECISIONS.md)。新项目走 [QUICKSTART](../../../docs/QUICKSTART.md)，已有应用走 [接入说明](../../../docs/ADOPTION.md)。Codex、Cursor 和其他工具共用[业务风格档案](../../../docs/BUSINESS-STYLE.md)，按项目自己的 `DESIGN.md` 复现主任务。

## 检查要点

1. 读 `packages/theme/tokens.css` 和任务对应的 adapter。`src/tokens.css`、`src/adapters/*.css` 只是旧 exports 的薄兼容入口，不在这里复制色板。
2. 视觉使用 `data-zj-theme="qingge|kanci|yingbian"`，最终明暗使用 `data-zj-scheme="light|dark"`。实验室旧 `data-theme` / `data-scheme` 只是兼容桥。
3. 青格是当前产品基线候选，不是已经裁定的唯一品牌。刊次和硬边仍要可比较；不要新增第四套视觉，也不要把它们折中。
4. 按需在 `tokens.css` 后导入 `profiles.css`，用 `data-surface="reading|product|infra"` 切换局部版面，本层消费字号、行高、控件高度和表格变量。嵌套主题节点显式重复版面。版面只改密度与结构，不改色板、字体性格、圆角或阴影公式。
5. 优先使用 `--zj-*` 语义 token。品牌 accent 与可读 action 分开；普通弱化文字和选中态弱化文字都要达到 `4.5:1`。
6. 主动作一处一个。焦点只用清晰 outline。选中容器内控件显式使用 `--zj-color-focus-on-selected`、`--zj-color-border-on-selected`，与相邻底色至少 `3:1`。`prefers-reduced-motion` 时关闭动效。
7. 对话框优先使用原生 modal dialog，并保持背景 inert、Escape、焦点循环、关闭后恢复触发焦点，父级重渲染不能重置对话框焦点。
8. echotalk 的 `data-theme=warm|cool|dark` 和 Nexty 的 `.dark` / next-themes 由目标应用桥接。adapter 只有在 `data-zj-theme`、`data-zj-scheme` 与显式 `data-zj-adapter` 同时命中时才生效，并以无 `!important` 的更高 specificity 覆盖常见宿主根变量；root/portal 必须同一 scope。
9. 中文字体优先走系统后备；在线字体只做增强。长文使用约 `36ic`，不要把 `ch` 数宣传成汉字数。
10. 独立样张用本地假数据，不发外网请求。产品专属语义、布局和持久化留在业务侧。分类色用 `--zj-chart-1` 至 `--zj-chart-5`，配合文字或线型。
11. `@sunpcm/zhejiao-theme@0.2.0` 是 private 本地包，用 tarball、相对锁文件和隔离消费者验证。不得从兄弟仓或目标产品复制 `node_modules`，不得添加 React/router/Provider/reset/网络字体；正式发布和跨仓接线需要单独授权。

按[设计节点与状态表](../../../docs/FIGMA.md)复核青格选中分段的 action 配色、错误输入边框的 danger 角色。离线快照只对照 44 项颜色。EchoTalk 试用中 `cool` 为青格浅、`dark` 为青格深、`warm` 保留暖色。旧 warm 投影仅属历史提案，不迁移正式偏好或新增存储。
