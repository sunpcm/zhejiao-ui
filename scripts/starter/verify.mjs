import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { chromium } from "@playwright/test";

const root = resolve(import.meta.dirname, "../..");
const work = await mkdtemp(join(tmpdir(), "zj-starter-"));
const theme = "@sunpcm/zhejiao-theme";
const tarball = "vendor/sunpcm-zhejiao-theme-0.2.0.tgz";
const run = promisify(execFile);
const env = { ...process.env, npm_config_cache: join(work, "npm"), npm_config_offline: "true" };
const options = { cwd: root, env, timeout: 60_000 };
const read = (dir, file) => readFile(join(dir, file), "utf8");

async function checkProtection() {
  const dir = join(work, "保护");
  const empty = join(dir, "empty");
  const link = join(dir, "link");
  await mkdir(empty, { recursive: true });
  await symlink(empty, link);
  await symlink(join(dir, "missing"), join(dir, "dangling"));
  await writeFile(join(dir, ".keep"), "保留");
  const before = await readdir(dir);
  const create = (...args) => run(process.execPath, ["scripts/starter/create.mjs", ...args], options);
  for (const args of [[], [empty, "../basic"], [empty, "basic", "extra"]]) {
    await assert.rejects(create(...args), /用法/);
  }
  await assert.rejects(create(dir), /非空/);
  await assert.rejects(create(join(dir, ".keep")), /不是目录/);
  for (const target of [link, join(link, "child"), join(dir, "dangling")]) {
    await assert.rejects(create(target), /软链接/);
  }
  // 模拟临时目录已创建，但 npm 无法启动。失败后不能清理原目录或留下半成品。
  await assert.rejects(run(process.execPath, ["scripts/starter/create.mjs", empty], {
    ...options, env: { ...env, PATH: empty },
  }), /ENOENT/);
  assert.deepEqual(await readdir(dir), before);
  assert.deepEqual(await readdir(empty), []);
  assert.equal(await read(dir, ".keep"), "保留");
  assert.ok((await lstat(link)).isSymbolicLink());
  console.log("通过：参数、非空目录、文件、软链接及异常退出保护");
}

async function checkPackage(dir, template) {
  const pkg = JSON.parse(await read(dir, "package.json"));
  const lock = JSON.parse(await read(dir, "package-lock.json"));
  assert.deepEqual(pkg.dependencies, { [theme]: `file:${tarball}` });
  assert.deepEqual(Object.keys(lock.packages).sort(), ["", `node_modules/${theme}`]);
  const entry = lock.packages[`node_modules/${theme}`];
  assert.equal(entry.version, "0.2.0");
  assert.equal(entry.resolved, pkg.dependencies[theme]);
  assert.equal(entry.integrity, "sha512-" + createHash("sha512").update(await readFile(join(dir, tarball))).digest("base64"));
  assert.ok((await lstat(join(dir, "node_modules", theme))).isDirectory());
  assert.equal(JSON.parse(await read(dir, `node_modules/${theme}/package.json`)).private, true);
  const files = [".gitignore", "README.md", "DESIGN.md", "app.js", "index.html", "style.css", "server.mjs", "package.json", "package-lock.json"];
  assert.deepEqual((await readdir(dir)).sort(), [...files, "vendor", "node_modules"].sort());
  for (const file of files) {
    const text = await read(dir, file);
    assert.ok(!text.includes(root) && !text.includes(work), `${file} 引用了本机路径`);
  }
  const source = join(root, "examples/vanilla", template);
  for (const file of ["index.html", "app.js", "DESIGN.md"]) {
    assert.equal(await read(dir, file), await read(source, file));
  }
  assert.deepEqual((await read(dir, "style.css")).split("\n", 2), [
    `@import "./node_modules/${theme}/tokens.css";`,
    `@import "./node_modules/${theme}/profiles.css";`,
  ]);
}

async function preview(dir, test) {
  // 让系统分配端口。npm 和它的子进程在独立进程组内一起回收。
  const child = spawn("npm", ["start"], {
    cwd: dir, env: { ...env, PORT: "0" }, detached: true, stdio: ["ignore", "pipe", "inherit"],
  });
  const closed = once(child, "close");
  let timer;
  try {
    const url = await new Promise((accept, reject) => {
      timer = setTimeout(() => reject(new Error("npm start 启动超时")), 15_000);
      let output = "";
      child.stdout.on("data", (chunk) => {
        output += chunk;
        const match = output.match(/http:\/\/127\.0\.0\.1:\d+\//);
        if (match) accept(match[0]);
      });
      closed.then(() => reject(new Error(output)), reject);
    });
    await test(url);
  } finally {
    clearTimeout(timer);
    if (child.pid && child.exitCode === null && !child.signalCode) process.kill(-child.pid, "SIGTERM");
    await closed;
  }
}

async function checkBasic(page) {
  const field = page.getByLabel("校对内容");
  const add = page.getByRole("button", { name: "添加到清单" });
  await field.fill("   ");
  const border = await field.evaluate((el) => getComputedStyle(el).borderColor);
  await add.click();
  assert.equal(await field.getAttribute("aria-invalid"), "true");
  assert.notEqual(await field.evaluate((el) => getComputedStyle(el).borderColor), border);
  assert.ok(await field.evaluate((el) => el === document.activeElement));
  assert.ok(await page.getByRole("alert").isVisible());
  await field.fill("<校对> " + "x".repeat(30));
  await add.click();
  assert.equal(await field.getAttribute("aria-invalid"), null);
  assert.equal(await field.evaluate((el) => getComputedStyle(el).borderColor), border);
  assert.equal(await page.getByRole("alert").textContent(), "");
  const selected = page.locator('.pick[aria-pressed="true"]');
  assert.match(await selected.textContent(), /<校对>/);
  await page.locator(".pick").nth(1).click();
  assert.match(await selected.textContent(), /地图/);
  await page.keyboard.press("Tab");
  assert.ok(await page.locator(".complete").nth(1).evaluate((el) => el.matches(":focus-visible")));
  for (const theme of ["qingge", "kanci", "yingbian"]) {
    for (const scheme of ["light", "dark"]) {
      const colors = await page.evaluate(([theme, scheme]) => {
        Object.assign(document.documentElement.dataset, { zjTheme: theme, zjScheme: scheme });
        const focus = getComputedStyle(document.activeElement);
        return [focus.outlineStyle, focus.outlineColor, focus.borderColor, getComputedStyle(document.activeElement.parentElement).backgroundColor];
      }, [theme, scheme]);
      assert.equal(colors[0], "solid");
      const [outline, border, row] = colors.slice(1).map(luminance);
      for (const color of [outline, border]) {
        assert.ok((Math.max(color, row) + 0.05) / (Math.min(color, row) + 0.05) >= 3, `${theme}/${scheme} 行内对比度不足`);
      }
    }
  }
  await page.evaluate(() => Object.assign(document.documentElement.dataset, { zjTheme: "qingge", zjScheme: "light" }));
  await page.setViewportSize({ width: 360, height: 800 });
  for (const [surface, size, line, height] of [["reading", 18, 1.75, 48], ["infra", 14, 1.45, 32], ["product", 16, 1.65, 44]]) {
    await page.getByLabel("版面").selectOption(surface);
    const actual = await add.evaluate((el) => {
      const body = getComputedStyle(document.body);
      return [parseFloat(body.fontSize), parseFloat(body.lineHeight), el.offsetHeight, document.documentElement.scrollWidth];
    });
    assert.deepEqual(actual, [size, size * line, height, 360]);
  }
  await page.getByLabel("筛选状态").selectOption("done");
  await page.getByRole("button", { name: /撤回/ }).click();
  const reset = page.getByText("查看全部事项");
  assert.ok(await reset.isVisible());
  await reset.click();
  assert.equal(await page.locator(".pick:visible").count(), 5);
}

function luminance(rgb) {
  const [r, g, b] = rgb.match(/\d+/g).map((v) => v / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

async function checkPage(browser, dir, template, moved) {
  await preview(dir, async (url) => {
    const page = await browser.newPage({ serviceWorkers: "block" });
    page.setDefaultTimeout(5_000);
    const failures = [];
    const requests = new Set();
    page.on("pageerror", (error) => failures.push(error.message));
    page.on("response", (res) => { if (!res.ok()) failures.push(res.url()); });
    await page.route("**/*", (route) => {
      const href = route.request().url();
      if (!href.startsWith(url)) {
        failures.push(href);
        return route.abort();
      }
      requests.add(href.slice(url.length));
      return route.continue();
    });
    try {
      await page.goto(url);
      const toggle = page.locator("[data-toggle-scheme]");
      for (const [step, mode] of ["light", "dark", "light"].entries()) {
        if (step) await toggle.click();
        assert.deepEqual(await page.evaluate(() => {
          const html = document.documentElement;
          const body = getComputedStyle(document.body);
          return [html.lang, html.dataset.zjTheme, html.dataset.zjScheme, html.dataset.surface, body.fontSize, body.backgroundColor];
        }), ["zh-CN", "qingge", mode, "product", "16px", mode === "light" ? "rgb(251, 252, 252)" : "rgb(21, 27, 36)"]);
      }
      for (const file of ["app.js", "style.css", `node_modules/${theme}/tokens.css`, `node_modules/${theme}/profiles.css`]) {
        assert.ok(requests.has(file), `缺少请求 ${file}`);
      }
      if (template === "basic" && moved) {
        await checkBasic(page);
        for (const file of ["package.json", ".gitignore", "server.mjs", "DESIGN.md", tarball, `node_modules/${theme}/package.json`, "%2e%2e%2fpackage.json"]) {
          assert.equal((await fetch(url + file)).status, 404);
        }
        assert.equal((await fetch(url, { method: "POST" })).status, 405);
        await rename(join(dir, "app.js"), join(dir, "saved.js"));
        await symlink(join(dir, "package.json"), join(dir, "app.js"));
        assert.equal((await fetch(url + "app.js")).status, 404);
      }
      assert.deepEqual(failures, []);
    } finally {
      await page.close();
    }
  });
}

async function verify(browser, template) {
  const dir = join(work, `空 目录 ${template}`);
  const moved = join(work, `迁移后 ${template}`);
  if (template === "basic") await mkdir(dir, { mode: 0o700 });
  // 父路径是普通文件，用户缓存不可写，即使在高权限 CI 中也成立。
  const noCache = join(work, "file", "cache");
  await run("npm", ["run", "starter", "--", dir, ...(template === "basic" ? [] : [template])], {
    ...options, env: { ...env, npm_config_cache: noCache },
  });
  assert.ok(!(await readdir(work)).some((name) => name.startsWith(".zhejiao-")));
  if (template === "basic") assert.equal((await lstat(dir)).mode & 0o777, 0o700);
  await checkPackage(dir, template);
  await checkPage(browser, dir, template, false);
  await rename(dir, moved);
  await rm(join(moved, "node_modules"), { recursive: true });
  await run("npm", ["ci", "--offline"], { ...options, cwd: moved, env: { ...env, npm_config_cache: join(work, `cold-${template}`) } });
  await checkPackage(moved, template);
  await checkPage(browser, moved, template, true);
  if (template === "basic") console.log("通过：表单恢复、选中行六套焦点与边界、三档窄屏密度、空状态、静态文件白名单");
  console.log(`通过：${template} 离线生成、相对路径锁、迁移冷重装、npm start 与明暗切换`);
}

try {
  await writeFile(join(work, "file"), "阻止共享缓存写入");
  await checkProtection();
  const browser = await chromium.launch();
  try {
    for (const template of ["basic", "chat", "studio"]) await verify(browser, template);
  } finally {
    await browser.close();
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
