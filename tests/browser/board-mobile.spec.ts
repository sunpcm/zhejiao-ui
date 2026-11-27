import { expect, test } from "@playwright/test";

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
