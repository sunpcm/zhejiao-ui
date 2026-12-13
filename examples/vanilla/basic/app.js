const root = document.documentElement;
const scheme = document.querySelector("[data-toggle-scheme]");
scheme.onclick = () => {
  const dark = root.dataset.zjScheme === "light";
  root.dataset.zjScheme = dark ? "dark" : "light";
  scheme.textContent = dark ? "切换浅色" : "切换深色";
};
document.querySelector("#surface").onchange = (event) => {
  root.dataset.surface = event.target.value;
};

const items = [
  { title: "核对目录与正文页码", hint: "从末篇倒序核对，留意跨页照片之后的第一篇文章。" },
  { title: "确认街区地图的地名", hint: "对照采访笔记，检查图例和正文里的路名是否一致。" },
  { title: "补全扉页摄影署名", hint: "检查扉页照片的作者姓名与授权单是否一致。" },
  { title: "复核封面期号", hint: "核对封面、书脊和版权页的期号。", done: true },
];
const list = document.querySelector("#list");
const filter = document.querySelector("#filter");
const progress = document.querySelector("#progress");
const field = document.querySelector("#title");
const error = document.querySelector("#error");
const reset = document.querySelector("#reset");
let selected = items[0];

function select(item) {
  selected = item;
  for (const row of list.children) {
    row.querySelector(".pick").setAttribute("aria-pressed", row === item?.row);
  }
  document.querySelector(".note").hidden = !item;
  if (item) {
    document.querySelector("#note-title").textContent = `校对提示 · ${item.number}`;
    document.querySelector("#hint").textContent = item.hint;
  }
}

function refresh() {
  progress.max = items.length;
  progress.value = items.filter((item) => item.done).length;
  document.querySelector("#summary").textContent = `已完成 ${progress.value} / ${items.length}`;
  const visible = [];
  for (const item of items) {
    const status = item.done ? "done" : "open";
    item.row.hidden = filter.value !== "all" && filter.value !== status;
    item.row.querySelector("small").textContent = item.done ? "已完成" : "待校对";
    const button = item.row.querySelector(".complete");
    button.textContent = item.done ? "撤回" : "完成";
    button.setAttribute("aria-label", `${button.textContent}第 ${item.number} 项`);
    if (!item.row.hidden) visible.push(item);
  }
  document.querySelector("#empty").hidden = visible.length > 0;
  select(visible.includes(selected) ? selected : visible[0]);
}

function appendRow(item, index) {
  item.number = String(index + 1).padStart(2, "0");
  const row = document.querySelector("#row").content.firstElementChild.cloneNode(true);
  item.row = row;
  row.querySelector(".number").textContent = item.number;
  row.querySelector("strong").textContent = item.title;
  row.querySelector(".pick").onclick = () => select(item);
  row.querySelector(".complete").onclick = () => {
    item.done = !item.done;
    refresh();
    if (row.hidden) (selected?.row.querySelector(".pick") ?? reset).focus();
  };
  list.append(row);
}

filter.onchange = refresh;
reset.onclick = () => {
  filter.value = "all";
  refresh();
  filter.focus();
};
field.oninput = () => {
  if (field.value.trim()) {
    field.removeAttribute("aria-invalid");
    error.textContent = "";
  }
};
field.form.onsubmit = (event) => {
  event.preventDefault();
  const title = field.value.trim();
  if (!title) {
    field.setAttribute("aria-invalid", "true");
    error.textContent = "请填写校对内容，不能只输入空格。";
    field.focus();
    return;
  }
  const item = { title, hint: "新增事项。请对照原稿逐字检查，确认后点「完成」。" };
  appendRow(item, items.length);
  items.push(item);
  filter.value = "all";
  selected = item;
  refresh();
  field.value = "";
  item.row.querySelector(".pick").focus();
};

items.forEach(appendRow);
refresh();
