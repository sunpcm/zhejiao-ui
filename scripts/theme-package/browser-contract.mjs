import assert from "node:assert/strict";

// Independent acceptance samples. Never read these back from the package under test.
const palettes = {
  "qingge/light": {
    canvas: "#fbfcfc", action: "#0f6e66", foreground: "#f4fffd",
    surface: "#f2f5f5", raised: "#ffffff", muted: "#e8eded", selected: "#dce8e6",
  },
  "qingge/dark": {
    canvas: "#151b24", action: "#52d8ca", foreground: "#08221f",
    surface: "#1c252f", raised: "#232d38", muted: "#293541", selected: "#293541",
  },
  "kanci/light": {
    canvas: "#eef1f3", action: "#9b2335", foreground: "#fff7f7",
    surface: "#f6f8f9", raised: "#ffffff", muted: "#e2e7ea", selected: "#e2e7ea",
  },
  "kanci/dark": {
    canvas: "#121315", action: "#e25a54", foreground: "#1a0a0c",
    surface: "#1c1e21", raised: "#24272b", muted: "#0c0d0f", selected: "#1c1e21",
  },
  "yingbian/light": {
    canvas: "#fffdf5", action: "#ffc53d", foreground: "#000000",
    surface: "#fffdf5", raised: "#fffdf5", muted: "#fff4cc", selected: "#ffc53d",
  },
  "yingbian/dark": {
    canvas: "#111111", action: "#ffd35c", foreground: "#000000",
    surface: "#111111", raised: "#171717", muted: "#2a2412", selected: "#ffc53d",
  },
};

const appearance = {
  qingge: {
    body: "IBM Plex Sans", display: "IBM Plex Sans", ui: "IBM Plex Sans",
    fallback: "Noto Sans SC", panel: "6px", control: "4px", width: "2px", offset: "3px",
  },
  kanci: {
    body: "Source Serif 4", display: "Source Serif 4", ui: "Noto Sans SC",
    fallback: "Noto Serif SC", panel: "2px", control: "2px", width: "2px", offset: "3px",
  },
  yingbian: {
    body: "Satoshi", display: "Clash Display", ui: "Satoshi",
    fallback: "Noto Sans SC", panel: "0px", control: "0px", width: "3px", offset: "4px",
  },
};

const profiles = {
  reading: { size: "18px", lineHeight: "31.5px", height: "48px", padding: "16px 14px" },
  product: { size: "16px", lineHeight: "26.4px", height: "44px", padding: "12px 10px" },
  infra: { size: "14px", lineHeight: "20.3px", height: "32px", padding: "5px 8px" },
};

function parseRgb(value) {
  const match = value.match(/^rgb\(([^)]+)\)$/);
  assert(match, `无法解析颜色：${value}`);
  const channels = match[1]
    .split(/[\s,/]+/)
    .filter(Boolean)
    .map(Number);
  assert(channels.length === 3 && channels.every(Number.isFinite), `无法解析颜色：${value}`);
  return channels;
}

function luminance(color) {
  const channels = parseRgb(color).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrast(foreground, background) {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function rgb(hex) {
  return "rgb(" + hex.slice(1).match(/../g).map((part) => parseInt(part, 16)).join(", ") + ")";
}

export function checkAppearance(theme, scheme, local) {
  const key = `${theme}/${scheme}`;
  const palette = palettes[key];
  const expected = appearance[theme];
  const { card, action, nexty } = local;
  assert.equal(card.background, rgb(palette.canvas), `${key} 画布值漂移，实际 ${card.background}`);
  assert.equal(nexty.surface.background, rgb(palette.canvas), `${key} Nexty 画布值漂移`);
  for (const button of [action, nexty.primary]) {
    assert.equal(button.background, rgb(palette.action), `${key} 主动作值漂移`);
    assert.equal(button.foreground, rgb(palette.foreground), `${key} 主动作前景漂移`);
  }
  assert.equal(card.scheme, scheme, `${key} color-scheme 未生效`);
  assert.equal(card.panel, expected.panel, `${key} 面板圆角漂移`);
  assert.equal(card.control, expected.control, `${key} 按钮圆角漂移`);
  for (const role of ["body", "display", "ui"]) {
    const first = card[role].split(",")[0].replaceAll('"', "");
    assert.equal(first, expected[role], `${key} ${role} 首选字体漂移`);
  }
  assert(card.body.includes(expected.fallback), `${key} 缺少中文正文字体后备`);
}

// Runs in Chromium on the actual Nexty card. The offset ring and the outer
// edge of the border both touch the padded parent, not the input fill.
export function readProbes(card) {
  const sample = document.createElement("span");
  card.append(sample);
  const states = ["ok", "warn", "bad"].map((state) => {
    sample.style.color = `var(--zj-state-${state})`;
    return getComputedStyle(sample).color;
  });
  sample.remove();
  const surfaces = Array.from(card.querySelectorAll(".surface-probe"), (parent) => {
    const input = parent.querySelector("input");
    input.focus({ preventScroll: true });
    if (document.activeElement !== input) throw new Error("行内编辑控件未获焦点");
    const field = getComputedStyle(input);
    return {
      name: parent.dataset.background,
      background: getComputedStyle(parent).backgroundColor,
      border: field.borderTopColor,
      borderWidth: field.borderTopWidth,
      outline: field.outlineColor,
      outlineStyle: field.outlineStyle,
      width: field.outlineWidth,
      offset: field.outlineOffset,
      chart: Array.from(parent.querySelectorAll(".series span"), (span) => {
        const series = getComputedStyle(span);
        return { mapped: series.backgroundColor, token: series.color };
      }),
    };
  });
  const density = Array.from(card.querySelectorAll(".profile-probe"), (node) => {
    const body = getComputedStyle(node);
    const control = getComputedStyle(node.querySelector("button"));
    const cell = getComputedStyle(node.querySelector("td"));
    const header = getComputedStyle(node.querySelector("th"));
    return {
      surface: node.dataset.surface ?? "default",
      nestedTheme: node.dataset.zjTheme ?? null,
      size: body.fontSize,
      lineHeight: body.lineHeight,
      height: control.height,
      minHeight: control.minHeight,
      tableSize: cell.fontSize,
      headerSize: header.fontSize,
      padding: cell.padding,
      headerPadding: header.padding,
    };
  });
  return { surfaces, density, states };
}

export function checkProbes(theme, scheme, probes, profilesEnabled) {
  const key = `${theme}/${scheme}`;
  const palette = palettes[key];
  const expected = appearance[theme];
  const { surfaces, density, states } = probes;
  assert.deepEqual(
    surfaces.map((s) => s.name),
    ["canvas", "surface", "surface-raised", "surface-muted", "selected"],
  );
  for (const surface of surfaces) {
    const label = `${key}/${surface.name}`;
    const background = rgb(palette[surface.name.replace("surface-", "")]);
    assert.equal(surface.background, background, `${label} 相邻背景漂移`);
    assert.equal(surface.outlineStyle, "solid", `${label} 焦点环未生效`);
    assert.equal(surface.width, expected.width, `${label} 焦点环宽度漂移`);
    assert.equal(surface.offset, expected.offset, `${label} 焦点环偏移漂移`);
    assert(parseFloat(surface.borderWidth) > 0, `${label} 边框缺失`);
    const ratio = (color, role) => {
      assert(color.startsWith("rgb("), `${label} ${role} 缺失或非不透明色：${color}`);
      const value = contrast(color, surface.background);
      assert(value >= 3, `${label} ${role} 对比度 ${value.toFixed(2)} < 3`);
      return Number(value.toFixed(3));
    };
    surface.focusRatio = ratio(surface.outline, "焦点");
    surface.borderRatio = ratio(surface.border, "强边");
    assert.equal(new Set(surface.chart.map((item) => item.mapped)).size, 5, `${label} 分类色重复`);
    for (const [index, series] of surface.chart.entries()) {
      const role = `--chart-${index + 1}`;
      assert.equal(series.mapped, series.token, `${label} ${role} 映射错误`);
      assert(!states.includes(series.mapped), `${label} ${role} 复用了状态色`);
      series.ratio = ratio(series.mapped, role);
    }
  }

  assert.deepEqual(density.map((row) => row.surface), ["reading", "product", "infra", "default", "reading"]);
  for (const row of density) {
    const label = `${key}/${row.surface}/${row.nestedTheme ?? "local"}`;
    const profile = profilesEnabled && row.surface !== "default" ? profiles[row.surface] : profiles.product;
    for (const field of ["size", "lineHeight", "height", "padding"]) {
      assert.equal(row[field], profile[field], `${label} ${field} 漂移`);
    }
    assert.equal(row.minHeight, profile.height, `${label} 控件最小高度漂移`);
    assert.equal(row.tableSize, profile.size, `${label} 表格字号漂移`);
    assert.equal(row.headerSize, profile.size, `${label} 表头字号漂移`);
    assert.equal(row.headerPadding, profile.padding, `${label} 表头内边距漂移`);
  }
}
