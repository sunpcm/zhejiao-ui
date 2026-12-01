import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compare, readCss, roles } from "./check.mjs";

const css = readFileSync(new URL("../../packages/theme/tokens.css", import.meta.url), "utf8");
const snapshot = JSON.parse(readFileSync(new URL("./qingge.snapshot.json", import.meta.url), "utf8"));
const role = "--zj-color-canvas";
const dark = '[data-zj-theme="qingge"][data-zj-scheme="dark"]';
const sample = `
  :root, [data-zj-theme="qingge"][data-zj-scheme="light"] { ${role}: #112233; }
  ${dark} { ${role}: #445566; }
`;
const differentColor = (color) => color.toLowerCase() === "#000000" ? "#ffffff" : "#000000";
const parsed = await readCss(css);

test("实际设计快照覆盖固定 22 项浅/深色且一致", () => {
  assert.equal(new Set(roles).size, 22);
  assert.equal(Object.keys(snapshot.light).length, 22);
  assert.equal(Object.keys(snapshot.dark).length, 22);
  assert.deepEqual(compare(parsed, snapshot), []);
});

test("浏览器实际级联：默认值、显式模式优先级、覆盖、别名与任意合法选择器", async () => {
  const inherited = sample.replace(`${dark} { ${role}: #445566; }`, "");
  assert.equal((await readCss(inherited)).dark[role], "#112233");
  const overridden = sample + '\n:root { --zj-color-canvas: #123456; }';
  const values = await readCss(overridden);
  assert.equal(values.light[role], "#112233");
  assert.equal(values.dark[role], "#445566");
  const aliased = sample + `@media (prefers-color-scheme: dark) {
    html${dark} {
      --test-alias: rgb(119 136 153);
      ${role}: var(--test-alias);
    }
    .unrelated:hover { ${role}: transparent; }
    span { color: red !important; }
  }`;
  const colors = await readCss(aliased);
  assert.equal(colors.light[role], "#112233");
  assert.equal(colors.dark[role], "#778899");
});

test("任一侧及两侧同时缺变量都失败", async () => {
  const missing = structuredClone(snapshot);
  delete missing.light[role];
  delete missing.dark[role];
  assert.deepEqual(compare(parsed, missing), [
    `light ${role}：Figma 缺失`, `dark ${role}：Figma 缺失`,
  ]);
  const without = await readCss(css + `:root[data-zj-theme="qingge"][data-zj-scheme] { ${role}: initial !important; }`);
  assert.deepEqual(compare(without, snapshot), [
    `light ${role}：CSS 缺失`, `dark ${role}：CSS 缺失`,
  ]);
  assert.equal(compare(without, missing).length, 4);
});

test("模式缺失、未知变量、值差异和无效颜色", () => {
  assert.match(compare(parsed, { light: snapshot.light }).join("\n"), /Figma 缺少或模式无效：dark/);
  const different = structuredClone(snapshot);
  different.light[role] = differentColor(snapshot.light[role]);
  different.dark[role] = "#fff";
  different.dark["--zj-extra"] = "#123456";
  assert.ok(compare(parsed, different).includes(`light ${role}：CSS ${parsed.light[role]} ≠ Figma ${different.light[role]}`));
  assert.match(compare(parsed, different).join("\n"), /不是 #rrggbb/);
  assert.match(compare(parsed, different).join("\n"), /不在 22 项约定范围内/);
  assert.match(compare(parsed, { ...snapshot, extra: {} }).join("\n"), /未知模式/);
  const uppercase = structuredClone(snapshot);
  uppercase.light[role] = uppercase.light[role].toUpperCase();
  assert.deepEqual(compare(parsed, uppercase), []);
});

test("CSS 模式选择器漂移、无效/透明色、未解析别名均失败", async () => {
  const drift = await readCss(sample.replace(dark, '[data-zj-theme="qingge"][data-zj-scheme="night"]'));
  assert.equal(drift.dark[role], "#112233");
  const drifted = { ...parsed, dark: { ...parsed.dark, [role]: drift.dark[role] } };
  const expected = { ...snapshot, dark: { ...snapshot.dark, [role]: "#445566" } };
  assert.ok(compare(drifted, expected).includes(`dark ${role}：CSS #112233 ≠ Figma #445566`));
  const invalid = await readCss(css + `${dark} {
    --zj-color-canvas: rgb(0 0 0 / 99.9%);
    --zj-color-surface: invalid;
    --zj-color-text: var(--missing);
    --zj-color-border: var(--cycle);
    --cycle: var(--zj-color-border);
    --zj-action-bg: transparent;
  }`);
  const errors = compare(invalid, snapshot).join("\n");
  assert.match(errors, /dark --zj-color-canvas：CSS 不是 #rrggbb/);
  assert.match(errors, /dark --zj-color-surface：CSS 不是 #rrggbb/);
  assert.match(errors, /dark --zj-color-text：CSS 缺失/);
  assert.match(errors, /dark --zj-color-border：CSS 缺失/);
  assert.match(errors, /dark --zj-action-bg：CSS 不是 #rrggbb/);
});

test("命令接受任意快照路径，成功与失败退出码正确", () => {
  const script = fileURLToPath(new URL("./check.mjs", import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), "zj-figma-test-"));
  const path = join(dir, "新 快照.json");
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: "utf8" });
  try {
    assert.equal(run().status, 0);
    writeFileSync(path, JSON.stringify(snapshot));
    assert.equal(run(path).status, 0);
    const different = structuredClone(snapshot);
    different.dark[role] = differentColor(snapshot.dark[role]);
    writeFileSync(path, JSON.stringify(different));
    const mismatch = run(path);
    assert.equal(mismatch.status, 1);
    assert.match(mismatch.stderr, /≠ Figma/);
    writeFileSync(path, JSON.stringify({ light: snapshot.light }));
    const bad = run(path);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /Figma 缺少或模式无效：dark/);
    writeFileSync(path, "{");
    assert.equal(run(path).status, 1);
    assert.equal(run(`${dir}/不存在.json`).status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("只读导出脚本按真实快照的结构转换 RGBA，并拒绝模式/类型/映射漂移（模拟 Figma API）", async () => {
  const code = readFileSync(new URL("./export-readonly.js", import.meta.url), "utf8");
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const exportSnapshot = new AsyncFunction("figma", code);
  const toRGBA = (color) => ({
    r: parseInt(color.slice(1, 3), 16) / 255,
    g: parseInt(color.slice(3, 5), 16) / 255,
    b: parseInt(color.slice(5, 7), 16) / 255,
    a: 1,
  });
  const collection = {
    id: "test",
    name: "青格 · 语义色",
    modes: [{ modeId: "L", name: "浅色" }, { modeId: "D", name: "深色" }],
    variableIds: roles.map((_, index) => String(index)),
  };
  const variables = roles.map((name, index) => ({
    id: String(index),
    name,
    variableCollectionId: collection.id,
    resolvedType: "COLOR",
    codeSyntax: { WEB: `var(${name})` },
    valuesByMode: { L: toRGBA(snapshot.light[name]), D: toRGBA(snapshot.dark[name]) },
  }));
  const model = { variables: {
    getLocalVariableCollectionsAsync: async () => [collection],
    getVariableByIdAsync: async (id) => variables.find((variable) => variable.id === id) ?? null,
  } };
  assert.deepEqual(await exportSnapshot(model), snapshot);
  collection.modes[1].name = "其他";
  await assert.rejects(exportSnapshot(model), /缺少或重复模式/);
  collection.modes[1].name = "深色";
  const oldValue = variables[0].valuesByMode.D;
  variables[0].valuesByMode.D = { ...oldValue, a: 0.5 };
  await assert.rejects(exportSnapshot(model), /只支持直接、不透明 RGBA/);
  variables[0].valuesByMode.D = { type: "VARIABLE_ALIAS", id: "test" };
  await assert.rejects(exportSnapshot(model), /不支持别名/);
  variables[0].valuesByMode.D = oldValue;
  variables[0].codeSyntax.WEB = variables[1].codeSyntax.WEB;
  await assert.rejects(exportSnapshot(model), /重复 WEB 变量/);
  variables.pop();
  await assert.rejects(exportSnapshot(model), /无法读取集合中的变量/);
  collection.variableIds.pop();
  await assert.rejects(exportSnapshot(model), /应有 22 个变量/);
});
