import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

// 固定青格 Figma 语义色契约，不能从任一待检查文件动态推断。
export const roles = [
  "--zj-color-canvas", "--zj-color-surface", "--zj-color-surface-raised",
  "--zj-color-surface-muted", "--zj-color-text", "--zj-color-text-muted",
  "--zj-color-border", "--zj-color-border-strong", "--zj-color-border-soft",
  "--zj-color-accent", "--zj-color-link", "--zj-color-selected",
  "--zj-color-selected-text", "--zj-color-selected-muted",
  "--zj-action-bg", "--zj-action-fg", "--zj-action-hover-bg", "--zj-action-hover-fg",
  "--zj-color-focus", "--zj-state-bad-text", "--zj-state-bad-bg", "--zj-state-bad-border",
];
const modes = ["light", "dark"];
const hex = /^#[0-9a-f]{6}$/i;
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// 浏览器负责选择器、级联、继承和 var() 解析；不自行模拟 CSS。
export async function readCss(css) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true });
    await page.route("**/*", (route) => route.abort());
    const result = {};
    for (const mode of modes) {
      await page.emulateMedia({ colorScheme: mode });
      await page.setContent(`<!doctype html><html data-zj-theme="qingge" data-zj-scheme="${mode}"><body></body></html>`);
      await page.addStyleTag({ content: css });
      result[mode] = await page.evaluate((names) => {
        const root = document.documentElement;
        const style = getComputedStyle(root);
        const values = names.map((name) => [name, style.getPropertyValue(name).trim()]);
        // 隔离颜色转换探针，避免页面的无关选择器影响转换结果。
        const host = document.createElement("div");
        host.style.setProperty("color", style.color, "important");
        const probe = document.createElement("span");
        host.attachShadow({ mode: "closed" }).append(probe);
        document.body.append(host);
        const colors = {};
        for (const [name, raw] of values) {
          if (!raw) continue;
          // 混合同一颜色，由 Chromium 转为 sRGB（保留 alpha），再量化为 8-bit。
          probe.style.removeProperty("color");
          if (CSS.supports("color", raw)) {
            probe.style.setProperty("color", `color-mix(in srgb, ${raw}, ${raw})`, "important");
          }
          const match = probe.style.color && /^color\(srgb ([^ )]+) ([^ )]+) ([^ )]+)(?: \/ ([^ )]+))?\)$/.exec(getComputedStyle(probe).color);
          const channels = match && match.slice(1, 4).map(Number);
          if (channels && channels.every((n) => Number.isFinite(n) && n >= 0 && n <= 1)
            && (match[4] === undefined || Number(match[4]) === 1)) {
            colors[name] = "#" + channels.map((n) => Math.round(n * 255).toString(16).padStart(2, "0")).join("");
          } else {
            colors[name] = `${raw}（无效、非不透明或超出 sRGB 范围）`;
          }
        }
        return colors;
      }, roles);
    }
    return result;
  } finally {
    await browser.close();
  }
}

export function compare(css, snapshot) {
  const errors = [];
  if (!isObject(snapshot)) return ["Figma 快照必须是 JSON 对象"];
  for (const key of Object.keys(snapshot)) {
    if (!modes.includes(key)) errors.push(`Figma 快照存在未知模式：${key}`);
  }
  for (const mode of modes) {
    const design = snapshot[mode];
    if (!isObject(design)) errors.push(`Figma 缺少或模式无效：${mode}`);
    else for (const name of Object.keys(design)) {
      if (!roles.includes(name)) errors.push(`${mode} ${name}：Figma 不在 22 项约定范围内`);
    }
    for (const name of roles) {
      const expected = css[mode][name];
      const actual = isObject(design) && Object.hasOwn(design, name) ? design[name] : undefined;
      const validCss = typeof expected === "string" && hex.test(expected);
      const validFigma = typeof actual === "string" && hex.test(actual);
      const label = `${mode} ${name}`;
      if (!validCss) errors.push(`${label}：CSS ${expected === undefined ? "缺失" : `不是 #rrggbb（${expected}）`}`);
      if (isObject(design) && !validFigma) errors.push(`${label}：Figma ${actual === undefined ? "缺失" : `不是 #rrggbb（${JSON.stringify(actual)}）`}`);
      if (validCss && validFigma && expected.toLowerCase() !== actual.toLowerCase()) {
        errors.push(`${label}：CSS ${expected} ≠ Figma ${actual}`);
      }
    }
  }
  return errors;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || args.some((arg) => arg.startsWith("-"))) {
    throw new Error("用法：npm run check:figma -- [快照 JSON 路径]");
  }
  const snapshotPath = args[0] ?? fileURLToPath(new URL("./qingge.snapshot.json", import.meta.url));
  const snapshot = JSON.parse(readFileSync(snapshotPath, "utf8"));
  const css = await readCss(readFileSync(new URL("../../packages/theme/tokens.css", import.meta.url), "utf8"));
  const errors = compare(css, snapshot);
  if (errors.length) {
    console.error(errors.join("\n"));
    console.error(`青格 CSS ↔ Figma：发现 ${errors.length} 项问题。`);
    process.exitCode = 1;
  } else {
    console.log("青格 CSS ↔ Figma：浅色、深色各 22 项一致（共 44 项）。");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await main();
  } catch (error) {
    console.error(`青格 CSS ↔ Figma 检查失败：${error.message}`);
    process.exitCode = 1;
  }
}
