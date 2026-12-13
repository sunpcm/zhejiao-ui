const root = document.documentElement;
const scheme = document.querySelector("[data-toggle-scheme]");
scheme.addEventListener("click", () => {
  const dark = root.dataset.zjScheme === "light";
  root.dataset.zjScheme = dark ? "dark" : "light";
  scheme.setAttribute("aria-label", dark ? "切换浅色" : "切换深色");
});

const thread = document.querySelector("#thread");
const swap = document.querySelector("#swap");
const form = document.querySelector("form");
const input = form.querySelector("textarea");
const status = form.querySelector('[role="status"]');
const simulate = form.querySelector("#simulate");
const send = form.querySelector('[type="submit"]');
const island = document.querySelector("#island");
const other = document.querySelector("#other");
const drafts = new Map();
let log = island;

function setRetry(retry) {
  send.setAttribute("aria-label", retry ? "重试发送" : "发送");
  send.querySelector("svg").toggleAttribute("hidden", retry);
  send.querySelector("span").hidden = !retry;
  status.classList.toggle("error", retry);
}

function clearStatus() {
  input.removeAttribute("aria-invalid");
  status.textContent = "";
  setRetry(false);
}

swap.addEventListener("click", () => {
  drafts.set(log, { value: input.value, scroll: thread.scrollTop });
  log.hidden = true;
  log = log === island ? other : island;
  log.hidden = false;
  swap.textContent = log === other ? "原对话" : "另一对话";
  simulate.setAttribute("aria-pressed", "false");
  clearStatus();
  input.value = drafts.get(log)?.value ?? "";
  thread.scrollTop = drafts.get(log)?.scroll ?? 0;
});

for (const button of form.querySelectorAll("[data-question]")) {
  button.addEventListener("click", () => {
    clearStatus();
    if (input.value.length + button.textContent.length > input.maxLength) {
      status.textContent = "消息太长，请先删减一些文字。";
    } else {
      input.value += button.textContent;
    }
    input.focus();
  });
}

simulate.addEventListener("click", () => {
  const active = simulate.getAttribute("aria-pressed") === "true";
  simulate.setAttribute("aria-pressed", String(!active));
  clearStatus();
  if (!active) status.textContent = "下一次发送将模拟断线。";
});

input.addEventListener("input", clearStatus);
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing && !event.repeat) {
    event.preventDefault();
    form.requestSubmit();
  }
});

function appendMessage(mine, text) {
  const message = document.createElement("p");
  message.className = mine ? "mine" : "reply";
  const sender = document.createElement("span");
  sender.textContent = mine ? "我" : "阿屿";
  message.append(sender, text);
  log.append(message);
}

function answer(text) {
  if (/咖啡|坐坐|喝/.test(text)) return "观潮台旁有家小店叫「潮汐」，窗边的高脚凳正对着海。试试椰奶拿铁吧。";
  if (/几点|时间|日落/.test(text)) return "四点半出发刚好。五点到观潮台，歇一会儿再去灯塔看日落。";
  if (/灯塔|路线|海/.test(text)) return "从白沙湾沿木栈道走，经过观潮台再向西，就是西岬灯塔。";
  return "我熟悉白沙湾到灯塔这一段。你想知道几点出发，还是沿途哪儿有咖啡？";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (input.readOnly) return;
  input.focus();
  const text = input.value.trim();
  if (!text) {
    input.setAttribute("aria-invalid", "true");
    status.classList.add("error");
    status.textContent = "请先写一条消息。";
    return;
  }

  clearStatus();
  input.readOnly = true;
  swap.disabled = true;
  for (const button of form.querySelectorAll("button")) button.disabled = true;
  status.textContent = "正在发送…";

  window.setTimeout(() => {
    input.readOnly = false;
    swap.disabled = false;
    for (const button of form.querySelectorAll("button")) button.disabled = false;
    if (simulate.getAttribute("aria-pressed") === "true") {
      simulate.setAttribute("aria-pressed", "false");
      status.textContent = "模拟断线，消息未发送。";
      setRetry(true);
      return;
    }
    clearStatus();
    log.querySelector(".empty")?.remove();
    appendMessage(true, text);
    appendMessage(false, answer(text));
    input.value = "";
    thread.scrollTop = thread.scrollHeight;
  }, 700);
});
