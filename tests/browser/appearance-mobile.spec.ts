import { expect, test } from "@playwright/test";

test("390px 外观设置支持键盘打开、关闭、离焦收起和持久化", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/patterns", { waitUntil: "domcontentloaded" });

  const trigger = page.getByRole("button", { name: /^外观/ });
  const themeGroup = page.getByRole("group", { name: "主题" });
  const schemeGroup = page.getByRole("group", { name: "明暗偏好" });

  await expect(trigger).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(themeGroup).toBeHidden();
  await expect(schemeGroup).toBeHidden();
  await expect
    .poll(() =>
      page.locator(".mast").evaluate((element) => Math.round(element.getBoundingClientRect().height)),
    )
    .toBeLessThanOrEqual(130);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.getAttribute("data-zj-scheme")))
    .toBe("light");

  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(themeGroup).toBeVisible();

  await schemeGroup.getByRole("button", { name: "深色" }).focus();
  await page.keyboard.press("Enter");
  await expect
    .poll(() =>
      page.evaluate(() => ({
        scheme: document.documentElement.getAttribute("data-zj-scheme"),
        stored: localStorage.getItem("zhejiao-scheme"),
      })),
    )
    .toEqual({ scheme: "dark", stored: "dark" });

  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
  await expect(themeGroup).toBeHidden();

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.getAttribute("data-zj-scheme")))
    .toBe("dark");
  await expect(trigger).toContainText("深色");

  await trigger.focus();
  await page.keyboard.press("Enter");
  await schemeGroup.getByRole("button", { name: "深色" }).focus();
  await page.keyboard.press("Tab");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(schemeGroup).toBeHidden();
});
