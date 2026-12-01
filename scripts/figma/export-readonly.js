// 将整段粘贴为 Figma MCP use_figma 的 code（在真实源设计文件上执行）。
// 只调用 Plugin API 的读取方法；返回值即快照 JSON，不读取 CSS。
const collections = await figma.variables.getLocalVariableCollectionsAsync();
const matches = collections.filter((collection) => collection.name === "青格 · 语义色");
if (matches.length !== 1) throw new Error("必须存在唯一的「青格 · 语义色」集合");
const collection = matches[0];
const snapshot = { light: {}, dark: {} };
const modes = { light: "浅色", dark: "深色" };
if (collection.modes.length !== 2) throw new Error("语义色集合必须恰有两个模式");

if (collection.variableIds.length !== 22) {
  throw new Error(`语义色集合应有 22 个变量，实际 ${collection.variableIds.length} 个`);
}
const colors = [];
for (const id of collection.variableIds) {
  const variable = await figma.variables.getVariableByIdAsync(id);
  if (!variable || variable.variableCollectionId !== collection.id) {
    throw new Error(`无法读取集合中的变量：${id}`);
  }
  colors.push(variable);
}

for (const [key, modeName] of Object.entries(modes)) {
  const matchingModes = collection.modes.filter((mode) => mode.name === modeName);
  if (matchingModes.length !== 1) throw new Error(`缺少或重复模式：${modeName}`);
  for (const variable of colors) {
    const syntax = /^var\((--zj-[a-z0-9-]+)\)$/.exec(variable.codeSyntax.WEB ?? "");
    if (!syntax || variable.resolvedType !== "COLOR") {
      throw new Error(`变量必须为 COLOR 且具有 var(--zj-...) 的 WEB 语法：${variable.name}`);
    }
    const name = syntax[1];
    if (Object.hasOwn(snapshot[key], name)) throw new Error(`重复 WEB 变量：${name}`);
    const value = variable.valuesByMode[matchingModes[0].modeId];
    if (!value || value.a !== 1 || ![value.r, value.g, value.b].every(
      (channel) => Number.isFinite(channel) && channel >= 0 && channel <= 1,
    )) {
      throw new Error(`${modeName} ${variable.name}：只支持直接、不透明 RGBA，不支持别名或缺值`);
    }
    snapshot[key][name] = "#" + [value.r, value.g, value.b]
      .map((channel) => Math.round(channel * 255).toString(16).padStart(2, "0")).join("");
  }
}
return snapshot;
