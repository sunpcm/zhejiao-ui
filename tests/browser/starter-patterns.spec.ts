import { expect, test as base, type Page } from "@playwright/test";

const chat = "/examples/vanilla/chat/index.html";
const studio = "/examples/vanilla/studio/index.html";

// 不加载实验室外壳，也不借用其字体拦截规则。样张的任何外部资源都是回归。
const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (baseURL && url.origin === new URL(baseURL).origin) return route.continue();
      errors.push(url.origin);
      return route.abort();
    });
    await use(page);
    expect(errors).toEqual([]);
  },
});

// 固定本地延时，避免在忙碌的 CI 上错过短暂的发送中 / 生成中状态。
async function freezeTimers(page: Page) {
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
}

async function expectFits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

for (const path of [chat, studio]) {
  test(`${path} 使用公开主题，窄屏明暗切换不溢出`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const root = page.locator("html");
    await expect(root).toHaveAttribute("lang", "zh-CN");
    await expect(root).toHaveAttribute("data-zj-theme", "qingge");
    await expect(root).toHaveAttribute("data-surface", "product");
    await expect(page.locator("body")).toHaveCSS("font-size", "16px");
    await expect(page.getByText(/本地样例/)).toBeVisible();
    const toggle = page.locator("[data-toggle-scheme]");
    for (const [width, height] of [[320, 568], [390, 844], [1280, 800]]) {
      await page.setViewportSize({ width, height });
      for (const scheme of ["light", "dark"]) {
        await expect(root).toHaveAttribute("data-zj-scheme", scheme);
        await expect(root).toHaveCSS("color-scheme", scheme);
        await expect(page.locator("body")).toHaveCSS(
          "background-color",
          scheme === "light" ? "rgb(251, 252, 252)" : "rgb(21, 27, 36)",
        );
        await expectFits(page);
        await expect(page.locator('[type="submit"]')).toHaveCSS("transition-duration", "0s");
        await toggle.press("Enter");
        await expect(toggle).toBeFocused();
        await expect(toggle).toHaveCSS("outline-style", "solid");
      }
      await expect(root).toHaveAttribute("data-zj-scheme", "light");
    }
  });
}

test("岛屿漫游按会话保留草稿，断线后只重发一次", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await freezeTimers(page);
  await page.goto(chat);
  const input = page.getByRole("textbox", { name: "消息" });
  const send = page.getByRole("button", { name: "发送", exact: true });
  const log = page.getByRole("log");
  await expect(log).toHaveCount(1);
  await expect(log).toContainText("白沙湾");
  await expect(page.getByText("想去岛上哪里？")).toBeHidden();
  await expect(send).toBeInViewport({ ratio: 1 });
  await send.click();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(input).toBeFocused();
  await input.fill("原对话草稿");
  await page.getByRole("button", { name: "新对话" }).click();
  await expect(log).toHaveCount(1);
  await expect(log).toContainText("想去岛上哪里");
  await expect(input).toHaveValue("");
  await page.getByRole("button", { name: "沿途有咖啡吗？" }).click();
  await input.press("Shift+Enter");
  await input.pressSequentially("<b>123</b>");
  const message = "沿途有咖啡吗？\n<b>123</b>";
  await expect(input).toHaveValue(message);
  await page.getByRole("button", { name: "模拟断线" }).click();
  await input.press("Enter");
  await expect(send).toBeDisabled();
  await expect(page.getByRole("status")).toContainText("正在发送");
  await page.clock.fastForward(1000);
  await expect(page.getByRole("status")).toContainText("未发送");
  await expect(input).toHaveValue(message);
  await expect(log).not.toContainText("123");
  await page.getByRole("button", { name: "重试发送" }).click();
  await input.press("Enter");
  await page.clock.fastForward(1000);
  await expect(input).toHaveValue("");
  await expect(log).not.toContainText("想去岛上哪里");
  await expect(log.getByText(/<b>123<\/b>/)).toHaveCount(1);
  await expect(log).toContainText("椰奶拿铁");
  await page.getByRole("button", { name: "原对话" }).click();
  await expect(input).toHaveValue("原对话草稿");
  await expect(log).not.toContainText("椰奶拿铁");
  await page.getByRole("button", { name: "另一对话" }).click();
  await expect(log).toContainText("椰奶拿铁");
  await input.fill("x".repeat(500));
  await send.click();
  await page.clock.fastForward(1000);
  await expectFits(page);
  expect(await page.locator("#thread").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expect(send).toBeInViewport({ ratio: 1 });
});

async function mockClipboard(page: Page) {
  // 记录这个页面请求复制的文本，不写系统剪贴板。
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text: string) => { document.documentElement.dataset.copied = text; } },
    });
  });
}

test("印场并排消费两档密度，失败保留旧稿，重试后可复制新稿", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await freezeTimers(page);
  await mockClipboard(page);
  await page.goto(studio);
  const form = page.locator('form[data-surface="infra"]');
  const preview = page.locator('[data-surface="reading"]');
  const title = form.getByLabel("活动名称");
  const poster = preview.getByRole("article");
  const generate = form.getByRole("button");
  const copy = preview.getByRole("button", { name: "复制文案" });
  await expect(form).toHaveCSS("font-size", "14px");
  await expect(form).toHaveCSS("line-height", "20.3px");
  await expect(title).toHaveCSS("height", "32px");
  await expect(poster.locator("p")).toHaveCSS("font-size", "18px");
  await expect(poster.locator("p")).toHaveCSS("line-height", "31.5px");
  await expect(copy).toHaveCSS("height", "48px");
  await expect(poster).toBeInViewport({ ratio: 1 });
  await expect(generate).toBeInViewport({ ratio: 1 });
  await title.fill(" ");
  await generate.click();
  await expect(title).toBeFocused();
  await expect(title).toHaveAttribute("aria-invalid", "true");
  await expect(form.getByRole("alert")).toContainText("请填写活动名称");
  await title.fill("天台小剧场");
  await form.getByLabel("时间与地点").fill("周六 20:00");
  await form.getByLabel("远山").press("ArrowRight");
  await expect(form.getByLabel("城市")).toBeChecked();
  await form.getByLabel("文案风格").selectOption({ label: "简洁" });
  await form.getByLabel("模拟一次生成失败").check();
  await generate.press("Enter");
  await expect(generate).toBeDisabled();
  await expect(generate).toHaveText("生成中…");
  await page.clock.fastForward(1000);
  await expect(form.getByRole("alert")).toContainText("模拟生成失败");
  await expect(title).toHaveValue("天台小剧场");
  await expect(poster).toContainText("山野放映会");
  await expect(generate).toHaveText("重试生成");
  await generate.click();
  await page.clock.fastForward(1000);
  await expect(poster).toContainText("天台小剧场");
  await expect(poster.locator("#city")).toBeVisible();
  await expect(poster.locator("#ridge")).toBeHidden();
  await expect(form.getByRole("alert")).toBeEmpty();
  await title.fill("尚未生成的改动");
  await copy.click();
  await expect(page.locator("html")).toHaveAttribute("data-copied", "天台小剧场\n周末见，城市里的小聚。\n周六 20:00");
});

test("印场两幅画面、两档文案分别生成并复制对应内容", async ({ page }) => {
  await freezeTimers(page);
  await mockClipboard(page);
  await page.goto(studio);
  const poster = page.getByRole("article");
  for (const [scene, id, voice, caption] of [
    ["远山", "ridge", "诗意", "让山风翻动夜的第一页。"],
    ["远山", "ridge", "简洁", "相约山间，一起过周末。"],
    ["城市", "city", "诗意", "在万家灯火里，留下这一晚。"],
    ["城市", "city", "简洁", "周末见，城市里的小聚。"],
  ]) {
    await page.getByLabel(scene).check();
    await page.getByLabel("文案风格").selectOption({ label: voice });
    await page.getByRole("button", { name: "生成海报" }).click();
    await page.clock.fastForward(1000);
    const visible = poster.locator("svg > g:visible");
    await expect(visible).toHaveCount(1);
    await expect(visible).toHaveAttribute("id", id);
    await expect(visible.locator("path").first()).toBeVisible();
    await expect(poster.locator("p")).toHaveText(caption);
    await page.getByRole("button", { name: "复制文案" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-copied", `山野放映会\n${caption}\n06.21  19:30  /  松林营地`);
  }
});

test("印场缺少所选短句时保留旧稿，改选后仍可生成", async ({ page }) => {
  await freezeTimers(page);
  await page.goto(studio);
  await page.locator("#city").evaluate((scene) => scene.removeAttribute("data-poem"));
  await page.getByLabel("城市").check();
  const generate = page.getByRole("button", { name: "生成海报" });
  await generate.click();
  await page.clock.fastForward(1000);
  await expect(page.getByRole("alert")).toContainText("缺少画面或文案");
  await expect(page.locator("#ridge")).toBeVisible();
  await expect(page.locator("article p")).toHaveText("让山风翻动夜的第一页。");
  await page.getByLabel("文案风格").selectOption({ label: "简洁" });
  await generate.click();
  await page.clock.fastForward(1000);
  await expect(page.getByRole("alert")).toBeEmpty();
  await expect(page.locator("#city")).toBeVisible();
  await expect(page.locator("#version")).toHaveText("第 2 版");
});

test("印场在 320px 平衡短句与页脚的末行，折行不改变复制文本", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await freezeTimers(page);
  await mockClipboard(page);
  await page.goto(studio);
  const title = "社区读书会";
  const caption = "带一本旧书，换一本新故事。";
  const info = "12.19  15:00  /  巷口图书室";
  await page.locator("#ridge").evaluate((scene, text) => scene.setAttribute("data-poem", text), caption);
  await page.getByLabel("活动名称").fill(title);
  await page.getByLabel("时间与地点").fill(info);
  await page.getByRole("button", { name: "生成海报" }).click();
  await page.clock.fastForward(1000);
  for (const field of ["p", "footer"]) {
    // 末三字应在同一行，允许不同系统字体将整句放进一行。
    const fits = await page.locator("article " + field).evaluate((node) => {
      const tail = document.createRange();
      tail.selectNodeContents(node);
      tail.setStart(node.firstChild!, node.textContent!.length - 3);
      return tail.getBoundingClientRect().height < 1.5 * parseFloat(getComputedStyle(node).lineHeight);
    });
    expect(fits, field).toBe(true);
  }
  await page.getByRole("button", { name: "复制文案" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-copied", [title, caption, info].join("\n"));
  await expectFits(page);
});

test("印场在窄屏上生成长标题，剪贴板不可用时可手动复制", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await page.goto(studio);
  await page.locator("[data-toggle-scheme]").click();
  const title = page.getByLabel("活动名称");
  const text = "M".repeat(24);
  await expect(title).toHaveCSS("height", "44px");
  await title.fill(text);
  await page.getByLabel("时间与地点").fill("W".repeat(60));
  await page.locator("#ridge").evaluate((scene) => scene.setAttribute("data-poem", "X".repeat(80)));
  await page.getByRole("button", { name: "生成海报" }).click();
  await expect(page.getByRole("region", { name: "预览" })).toBeFocused();
  await expect(page.getByRole("article")).toContainText(text);
  await page.getByRole("button", { name: "复制文案" }).click();
  const manual = page.getByLabel("手动复制文案");
  await expect(manual).toBeFocused();
  await expect(manual).toHaveValue(/^M{24}\nX{80}\nW{60}$/);
  await expectFits(page);
});
