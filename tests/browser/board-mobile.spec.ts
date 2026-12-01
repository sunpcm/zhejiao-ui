import { expect, test } from "@playwright/test";

for (const width of [390, 320]) {
  test(`${width}px 全局零结果只显示一个清除入口，清除后可键盘打开并返回工单`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const scheme = width === 390 ? "light" : "dark";
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/product", { waitUntil: "domcontentloaded" });

    const search = page.getByRole("textbox", { name: "搜索" });
    const priority = page.getByLabel("优先级");
    const filters = page.locator(".board-filters");
    const count = page.locator(".board-filter-count");
    const board = page.locator(".board");
    const empty = board.getByRole("region", { name: "没有符合条件的工单" });
    const clear = page.getByRole("button", { name: "清除筛选", exact: true });
    const ticket = board.locator('[data-ticket-id="GD-1048"]');

    const filterColor = scheme === "light" ? "rgb(242, 245, 245)" : "rgb(28, 37, 47)";
    const raisedColor = scheme === "light" ? "rgb(255, 255, 255)" : "rgb(35, 45, 56)";
    await expect(filters).toHaveCSS("background-color", filterColor);
    await search.fill("   ");
    await expect(count).toHaveText("当前 10 条");
    await expect(empty).toHaveCount(0);

    await search.fill("GD-1048");
    await expect(count).toHaveText("当前 1 条");
    await expect(ticket).toBeVisible();
    await expect(board.locator(".column")).toHaveCount(4);
    await expect(board.getByText("暂无工单", { exact: true })).toHaveCount(3);
    await expect(empty).toHaveCount(0);

    await search.fill("样例邮箱");
    await expect(search).toBeFocused();
    await expect(empty).toBeVisible();
    await expect(filters).toHaveCSS("background-color", filterColor);
    await expect(empty).toHaveCSS("background-color", raisedColor);
    await expect(empty).toContainText("未找到与「样例邮箱」匹配的记录。");
    await expect(count).toHaveText("当前 0 条");
    await expect(count).toHaveAttribute("aria-live", "polite");
    await expect(count).toHaveAttribute("aria-atomic", "true");
    await expect(page.locator(".board-page [aria-live]")).toHaveCount(1);
    await expect(board.locator(".column, .ticket")).toHaveCount(0);
    await expect(page.locator(".board-detail")).toHaveCount(0);
    await expect(clear).toHaveCount(1);
    await expect(empty.getByRole("button", { name: "清除筛选" })).toBeVisible();

    await search.fill("GD-1048");
    await priority.selectOption("低");
    await expect(empty).toContainText("未找到与「GD-1048」匹配且优先级为「低」的记录。");
    await expect(count).toHaveText("当前 0 条");

    // Long unbroken queries must wrap in the empty panel, not enlarge the viewport.
    await search.fill("nonmatching".repeat(25));
    await expect(empty).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await clear.evaluate((button) => button.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);

    await page.keyboard.press("Tab");
    await expect(priority).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(clear).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(search).toBeFocused();
    await expect(search).toHaveValue("");
    await expect(priority).toHaveValue("全部");
    await expect(count).toHaveText("当前 10 条");
    await expect(empty).toHaveCount(0);
    await expect(board.locator(".column")).toHaveCount(4);
    await expect(ticket).toBeVisible();

    await page.keyboard.press("Tab");
    await expect(priority).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(ticket).toBeFocused();
    await page.keyboard.press("Enter");
    const detail = page.locator(".board-detail");
    await expect(board).toBeHidden();
    await expect(detail).toBeFocused();
    await expect(detail.getByRole("heading", { name: "东门读卡器无心跳" })).toBeVisible();
    if (width === 390) {
      await detail.getByRole("button", { name: "返回工单列表" }).click();
    } else {
      await page.keyboard.press("Escape");
    }
    await expect(board).toBeVisible();
    await expect(ticket).toBeFocused();
    await expect(detail).toHaveCount(0);
    await expect(page).toHaveURL(/\/product$/);
  });
}

test("390px 手机从工单进入详情、推进状态并返回同一条工单", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/product", { waitUntil: "domcontentloaded" });

  const ticket = page.locator('[data-ticket-id="GD-1048"]');
  await expect(page.locator(".board-detail")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "返回工单列表" })).toHaveCount(0);
  expect(await ticket.getAttribute("aria-controls")).toBeNull();
  await expect(ticket).toBeVisible();
  await ticket.click();

  const detail = page.locator(".board-detail");
  await expect(page.locator(".board-filters")).toBeHidden();
  await expect(page.locator(".board")).toBeHidden();
  await expect(detail).toBeVisible();
  await expect(detail).toBeFocused();
  expect(await ticket.getAttribute("aria-controls")).toBeTruthy();
  await expect(detail.getByRole("heading", { name: "东门读卡器无心跳" })).toBeVisible();

  const action = detail.getByRole("button", { name: "开始处理" });
  await expect(action).toBeVisible();
  expect(
    await action.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return bounds.top >= 0 && bounds.bottom <= window.innerHeight;
    }),
  ).toBe(true);

  await action.click();
  await expect(detail.getByRole("button", { name: "提交验收" })).toBeVisible();
  await detail.getByRole("button", { name: "返回工单列表" }).click();

  await expect(page.locator(".board-filters")).toBeVisible();
  await expect(ticket).toBeVisible();
  await expect(ticket).toBeFocused();
  await expect(page.locator('section[aria-labelledby="col-doing"]')).toContainText("GD-1048");
  await expect(page.locator(".board-detail")).toHaveCount(0);
});

test("820px 两列看板同样进入详情并可用 Escape 精确返回", async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 900 });
  await page.goto("/product", { waitUntil: "domcontentloaded" });

  const board = page.locator(".board");
  const ticket = page.locator('[data-ticket-id="GD-1052"]');
  await expect(board).toBeVisible();
  await expect(page.locator(".board-detail")).toHaveCount(0);
  await expect(ticket).toBeVisible();
  await ticket.click();

  const detail = page.locator(".board-detail");
  await expect(board).toBeHidden();
  await expect(detail).toBeFocused();
  await expect(detail.getByRole("button", { name: "返回工单列表" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(board).toBeVisible();
  await expect(ticket).toBeFocused();
  await expect(page.locator(".board-detail")).toHaveCount(0);
});

test("1440px 保持四列和常驻详情，点选不抢详情焦点", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/product", { waitUntil: "domcontentloaded" });

  const board = page.locator(".board");
  const ticket = page.locator('[data-ticket-id="GD-1048"]');
  await expect(board).toBeVisible();
  await expect(page.locator(".board-detail")).toBeVisible();
  await expect(page.getByRole("button", { name: "返回工单列表" })).toBeHidden();
  expect(
    await board.evaluate((element) =>
      getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length,
    ),
  ).toBe(4);

  await ticket.click();
  await expect(board).toBeVisible();
  await expect(page.locator(".board-detail")).toBeVisible();
  await expect(ticket).toBeFocused();
});

test("1440px 全局零结果不重复显示详情空态，清除后恢复原选中工单", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/product", { waitUntil: "domcontentloaded" });
  const ticket = page.locator('[data-ticket-id="GD-1048"]');
  const detail = page.locator(".board-detail");
  await ticket.click();
  await expect(ticket).toHaveAttribute("aria-pressed", "true");

  const search = page.getByRole("textbox", { name: "搜索" });
  await search.fill("样例邮箱");
  await expect(search).toBeFocused();
  await expect(page.getByRole("heading", { name: "没有符合条件的工单" })).toBeVisible();
  await expect(detail).toHaveCount(0);
  await expect(page.locator(".board-page [aria-live]")).toHaveCount(1);
  const clear = page.getByRole("button", { name: "清除筛选", exact: true });
  await expect(clear).toHaveCount(1);
  await clear.click();
  await expect(search).toBeFocused();
  await expect(ticket).toHaveAttribute("aria-pressed", "true");
  await expect(detail.getByRole("heading", { name: "东门读卡器无心跳" })).toBeVisible();
});
