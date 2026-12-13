import { test as base } from "@playwright/test";

export { expect, type Page } from "@playwright/test";

// 只在实验室回归中使用本机字体，覆盖同一上下文中另开的首帧探针页面。
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(/^https:\/\/(?:fonts\.(?:googleapis|gstatic)\.com|(?:api|cdn)\.fontshare\.com)\//, (route) =>
      route.abort(),
    );
    await use(context);
  },
});
