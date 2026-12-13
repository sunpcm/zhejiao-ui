import "./styles.css";

const themes = ["qingge", "kanci", "yingbian"] as const;
const schemes = ["light", "dark"] as const;

function surfaceMarkup(): string {
  const series = [1, 2, 3, 4, 5].map((i) =>
    `<span style="background: var(--chart-${i}); color: var(--zj-chart-${i})"></span>`
  ).join("");
  return ["canvas", "surface", "surface-raised", "surface-muted", "selected"].map((name) => `
    <div class="surface-probe" data-background="${name}" style="background: var(--zj-color-${name})">
      <input aria-label="${name}" value="行内编辑" />
      <div class="series">${series}</div>
    </div>
  `).join("");
}

function profileMarkup(): string {
  const sample = `
    <button type="button">操作</button>
    <table><tbody><tr><th>标题</th><td>正文</td></tr></tbody></table>
  `;
  return `
    <div class="profile-probe" data-surface="reading">
      ${sample}
      <div class="profile-probe" data-surface="product">${sample}</div>
      <div class="profile-probe" data-surface="infra">${sample}</div>
      <div class="profile-probe" data-zj-theme="kanci" data-zj-scheme="dark">${sample}</div>
      <div class="profile-probe" data-zj-theme="kanci" data-zj-scheme="dark" data-surface="reading">${sample}</div>
    </div>
  `;
}

function statusMarkup(): string {
  return `
    <div class="sample-row">
      <span class="accent-soft">accent soft</span>
      <span class="status-success">成功</span>
      <span class="status-warning">警告</span>
      <span class="status-danger">危险</span>
    </div>
    <div class="sample-row">
      <button class="action" type="button">主动作</button>
      <button class="solid-danger" type="button">危险动作</button>
      <button class="solid-success" type="button">成功动作</button>
    </div>
    <label class="field">
      <span class="muted-copy">输入边界</span>
      <input aria-label="主题输入" value="computed style" />
    </label>
    <div class="gradient-panel">panel gradient</div>
    <div class="utility-probe bg-zj-surface text-zj-text border-zj-border">
      Tailwind utility probe
    </div>
    <div class="lk-room-container" data-lk-theme="default">
      <article class="lk-card">
        <span>LiveKit card</span>
        <button class="lk-control" type="button">LiveKit control</button>
      </article>
    </div>
  `;
}

function applyThemeAttributes(
  element: HTMLElement,
  theme: (typeof themes)[number],
  scheme: (typeof schemes)[number],
  adapter: "echotalk" | "nexty",
) {
  element.dataset.zjTheme = theme;
  element.dataset.zjScheme = scheme;
  element.dataset.zjAdapter = adapter;
}

const grid = document.querySelector<HTMLElement>("#theme-grid");
if (!grid) throw new Error("Missing theme grid");

for (const theme of themes) {
  for (const scheme of schemes) {
    const card = document.createElement("section");
    card.className = "theme-card echotalk-probe";
    card.dataset.probeTheme = theme;
    card.dataset.probeScheme = scheme;
    applyThemeAttributes(card, theme, scheme, "echotalk");
    card.innerHTML = `<h2>${theme} / ${scheme} / echotalk</h2>${statusMarkup()}`;
    grid.append(card);
  }
}

const nextyGrid = document.querySelector<HTMLElement>("#nexty-grid");
if (!nextyGrid) throw new Error("Missing Nexty grid");

for (const theme of themes) {
  for (const scheme of schemes) {
    const card = document.createElement("section");
    card.className = "nexty-card nexty-probe";
    card.dataset.probeTheme = theme;
    card.dataset.probeScheme = scheme;
    applyThemeAttributes(card, theme, scheme, "nexty");
    card.innerHTML = `
      <h2>${theme} / ${scheme} / Nexty</h2>
      <div class="nexty-surface">
        <span>background / foreground</span>
        <button class="nexty-primary" type="button">primary</button>
      </div>
      ${surfaceMarkup()}
      ${profileMarkup()}
    `;
    nextyGrid.append(card);
  }
}

const portal = document.createElement("section");
portal.id = "body-portal";
portal.className = "portal-probe echotalk-probe";
portal.textContent = "Body portal / Qingge dark";
applyThemeAttributes(portal, "qingge", "dark", "echotalk");
document.body.append(portal);
