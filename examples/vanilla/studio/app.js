const root = document.documentElement;
const scheme = document.querySelector("[data-toggle-scheme]");
scheme.addEventListener("click", () => {
  const dark = root.dataset.zjScheme === "light";
  root.dataset.zjScheme = dark ? "dark" : "light";
  scheme.setAttribute("aria-label", dark ? "切换浅色" : "切换深色");
});

const form = document.querySelector("form");
const generate = form.querySelector('[type="submit"]');
const error = form.querySelector('[role="alert"]');
const preview = document.querySelector("section");
const poster = preview.querySelector("article");
const version = preview.querySelector("#version");
const copy = preview.querySelector("#copy");
const status = preview.querySelector('[role="status"]');
const manual = preview.querySelector("textarea");
let edition = 0;
let lastDraft = {};

function readDraft() {
  const fields = new FormData(form);
  return {
    title: fields.get("title"),
    info: fields.get("info"),
    scene: fields.get("scene"),
    voice: fields.get("voice"),
  };
}

function showDraft(draft) {
  const scenes = Array.from(poster.querySelectorAll("svg > g[id]"));
  const selected = scenes.find((scene) => scene.id === draft.scene);
  const caption = selected?.getAttribute("data-" + draft.voice);
  if (!selected?.childElementCount || !caption?.trim()) {
    error.textContent = "缺少画面或文案，请换一组选择。";
    return false;
  }

  lastDraft = draft;
  edition += 1;
  version.textContent = "第 " + edition + " 版";
  poster.hidden = false;
  copy.disabled = false;
  poster.querySelector("h3").textContent = draft.title;
  poster.querySelector("p").textContent = caption;
  poster.querySelector("footer").textContent = draft.info;
  for (const scene of scenes) scene.toggleAttribute("hidden", scene !== selected);
  manual.hidden = true;
  status.textContent = "";
  return true;
}

if (!showDraft(readDraft())) {
  poster.hidden = true;
  copy.disabled = true;
}

form.addEventListener("input", (event) => {
  event.target.removeAttribute("aria-invalid");
  if (!form.querySelector('[aria-invalid="true"]')) error.textContent = "";
  if (generate.getAttribute("aria-disabled") === "true") return;
  generate.textContent = "生成海报";
  const current = readDraft();
  const dirty = Object.keys(current).some((key) => current[key] !== lastDraft[key]);
  version.textContent = dirty ? "待生成" : "第 " + edition + " 版";
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (generate.getAttribute("aria-disabled") === "true") return;
  error.textContent = "";
  for (const field of form.querySelectorAll("[required]")) {
    if (!field.value.trim()) {
      field.setAttribute("aria-invalid", "true");
      error.textContent = "请填写" + field.labels[0].textContent + "。";
      field.focus();
      return;
    }
  }

  const draft = readDraft();
  const simulate = form.elements.simulate;
  const fail = simulate.checked;
  simulate.checked = false;
  generate.focus();
  generate.setAttribute("aria-disabled", "true");
  generate.textContent = "生成中…";
  for (const control of form.querySelectorAll("input, select")) control.disabled = true;

  window.setTimeout(() => {
    for (const control of form.querySelectorAll("input, select")) control.disabled = false;
    generate.removeAttribute("aria-disabled");
    if (fail) {
      error.textContent = "模拟生成失败，已保留参数和上一版。";
      generate.textContent = "重试生成";
      return;
    }
    generate.textContent = "生成海报";
    if (!showDraft(draft)) return;
    status.textContent = "已生成第 " + edition + " 版。";
    if (window.matchMedia("(max-width: 46rem)").matches) {
      preview.focus({ preventScroll: true });
      preview.scrollIntoView({ block: "start" });
    }
  }, 700);
});

copy.addEventListener("click", async () => {
  const text = Array.from(poster.querySelectorAll("h3, p, footer"), (node) => node.textContent).join("\n");
  const copiedEdition = edition;
  try {
    await navigator.clipboard.writeText(text);
    if (edition !== copiedEdition) return;
    manual.hidden = true;
    status.textContent = "已复制第 " + edition + " 版文案。";
  } catch {
    if (edition !== copiedEdition) return;
    status.textContent = "无法自动复制，请手动复制下方文案。";
    manual.value = text;
    manual.hidden = false;
    manual.focus();
    manual.select();
  }
});
