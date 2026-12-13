import { chromium } from "@playwright/test";
import { deepStrictEqual } from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkAppearance, checkProbes, contrast, readProbes } from "./browser-contract.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, "../..");
const fixtureDir = path.join(rootDir, "tests/theme-package/consumer");
const fixtureLockPath = path.join(fixtureDir, "package-lock.json");
const packageName = "@sunpcm/zhejiao-theme";
const packageVersion = "0.2.0";
const legacyPackageName = "zhejiao-ui";
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const commandTimeoutMs = 120_000;
const serverCloseTimeoutMs = 2_000;
const legacyRoles = [
  "accent",
  "accent-contrast",
  "accent-grad-1",
  "accent-hover",
  "accent-shadow",
  "accent-soft-bg",
  "accent-soft-bg-strong",
  "accent-soft-border",
  "accent-soft-text",
  "bg",
  "border",
  "border-soft",
  "card-shadow",
  "control-border",
  "danger",
  "danger-bg",
  "danger-border",
  "danger-contrast",
  "danger-hover",
  "danger-shadow",
  "danger-text",
  "mid-green",
  "panel-gradient",
  "success",
  "success-bg",
  "success-border",
  "success-contrast",
  "success-text",
  "surface",
  "surface-alt",
  "text",
  "text-faint",
  "text-muted",
  "warning",
  "warning-bar",
  "warning-bg",
  "warning-border",
];
const nextyRoles = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "destructive-foreground",
  "border",
  "input",
  "ring",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
  "sidebar",
  "sidebar-foreground",
  "sidebar-primary",
  "sidebar-primary-foreground",
  "sidebar-accent",
  "sidebar-accent-foreground",
  "sidebar-border",
  "sidebar-ring",
];
const legacyColorRoles = legacyRoles.filter((role) => role !== "panel-gradient");
const themes = ["qingge", "kanci", "yingbian"];
const schemes = ["light", "dark"];
const expectedExportKeys = [
  "./adapters/echotalk.css",
  "./adapters/nexty.css",
  "./package.json",
  "./profiles.css",
  "./tokens.css",
];
const expectedLegacyExportKeys = [
  "./adapters/echotalk.css",
  "./adapters/nexty.css",
  "./tokens.css",
];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function countOccurrences(text, token) {
  return text.split(token).length - 1;
}

function findActiveEchotalkRule(adapterCss) {
  const selectorPattern =
    /^\[data-zj-theme\]\[data-zj-scheme\]\[data-zj-adapter="echotalk"\](?=\s*\{)/gm;
  const selectorMatches = [...adapterCss.matchAll(selectorPattern)];
  assert(selectorMatches.length === 1, `echotalk 生效 selector 规则应唯一，实际 ${selectorMatches.length} 条`);
  const [selectorMatch] = selectorMatches;
  assert(Number.isInteger(selectorMatch.index), "无法定位 echotalk 生效 selector");
  const openBrace = adapterCss.indexOf("{", selectorMatch.index + selectorMatch[0].length);
  const closeBrace = adapterCss.indexOf("\n}", openBrace + 1);
  assert(openBrace !== -1 && closeBrace !== -1, "无法定位 echotalk 生效规则块边界");
  assert(
    /^\s*$/.test(adapterCss.slice(selectorMatch.index + selectorMatch[0].length, openBrace)),
    "echotalk selector 与规则块之间出现非空白内容",
  );
  return {
    selector: selectorMatch[0],
    selectorStart: selectorMatch.index,
    selectorEnd: selectorMatch.index + selectorMatch[0].length,
    bodyStart: openBrace + 1,
    bodyEnd: closeBrace,
  };
}

function mutateActiveEchotalkSelector(adapterCss) {
  const rule = findActiveEchotalkRule(adapterCss);
  const selectorToken = 'data-zj-adapter="echotalk"';
  const mutatedSelectorToken = 'data-zj-adapter="disabled-negative"';
  const commentToken = 'Apply data-zj-adapter="echotalk"';
  assert(countOccurrences(rule.selector, selectorToken) === 1, "生效 selector 中 adapter token 不唯一");
  const mutatedSelector = rule.selector.replace(selectorToken, mutatedSelectorToken);
  const mutatedCss =
    adapterCss.slice(0, rule.selectorStart) +
    mutatedSelector +
    adapterCss.slice(rule.selectorEnd);
  const remainingActiveRules = [
    ...mutatedCss.matchAll(
      /^\[data-zj-theme\]\[data-zj-scheme\]\[data-zj-adapter="echotalk"\](?=\s*\{)/gm,
    ),
  ];
  assert(remainingActiveRules.length === 0, "selector 负例写入后仍存在 echotalk 生效规则");
  assert(
    countOccurrences(mutatedCss, commentToken) === countOccurrences(adapterCss, commentToken),
    "selector 负例误命中头部注释",
  );
  return {
    css: mutatedCss,
    metadata: {
      activeRuleOccurrencesBefore: 1,
      activeRuleOccurrencesAfter: remainingActiveRules.length,
      selectorRuleChanged: mutatedSelector !== rule.selector,
      mutationHitComment: false,
      commentOccurrencesUnchanged: true,
      originalSelector: rule.selector,
      mutatedSelector,
    },
  };
}

function removeActiveEchotalkRole(adapterCss, role) {
  const rule = findActiveEchotalkRule(adapterCss);
  const declaration = `  --${role}: var(--zj-action-bg);\n`;
  const body = adapterCss.slice(rule.bodyStart, rule.bodyEnd);
  assert(
    countOccurrences(body, declaration) === 1,
    `echotalk 生效规则中的 --${role} 声明应唯一`,
  );
  const mutatedBody = body.replace(declaration, "");
  const mutatedCss =
    adapterCss.slice(0, rule.bodyStart) + mutatedBody + adapterCss.slice(rule.bodyEnd);
  assert(
    countOccurrences(mutatedBody, declaration) === 0,
    `role 负例写入后 --${role} 仍存在于生效规则`,
  );
  return {
    css: mutatedCss,
    metadata: {
      activeRuleOccurrences: 1,
      roleDeclarationOccurrencesBefore: 1,
      roleDeclarationOccurrencesAfter: 0,
      removedRole: `--${role}`,
      mutationHitActiveRule: true,
    },
  };
}

function validateLegacyRoles(theme, scheme, roles) {
  for (const role of legacyRoles) {
    assert(roles[role], `${theme}/${scheme} echotalk 角色 --${role} 缺失`);
    assert(
      !roles[role].includes("legacy-"),
      `${theme}/${scheme} echotalk 角色 --${role} 仍继承旧宿主值：${roles[role]}`,
    );
  }
}

function validatePackageExports(packageJson) {
  deepStrictEqual(
    packageJson.exports,
    Object.fromEntries(expectedExportKeys.map((key) => [key, key])),
    "主题包 exports 不严格",
  );
}

function restoreOmittedOptionalLibcMetadata(actualPackages, expectedPackages) {
  const supportedLibcValues = new Set(["glibc", "musl"]);
  return Object.fromEntries(
    Object.entries(actualPackages).map(([lockPath, actualPackage]) => {
      const expectedPackage = expectedPackages[lockPath];
      if (
        expectedPackage?.optional === true &&
        Array.isArray(expectedPackage.libc) &&
        expectedPackage.libc.length > 0 &&
        expectedPackage.libc.every((value) => supportedLibcValues.has(value)) &&
        actualPackage &&
        typeof actualPackage === "object" &&
        !Object.hasOwn(actualPackage, "libc")
      ) {
        return [lockPath, { ...actualPackage, libc: [...expectedPackage.libc] }];
      }
      return [lockPath, actualPackage];
    }),
  );
}

function assertToolchainLockUnchanged(actualPackages, expectedPackages) {
  deepStrictEqual(
    restoreOmittedOptionalLibcMetadata(actualPackages, expectedPackages),
    expectedPackages,
    "动态 tarball 安装改变了冻结的 dev 工具链",
  );
}

function validateToolchainLockComparison() {
  const expectedPackages = {
    "node_modules/tool": {
      version: "1.2.3",
      resolved: "https://registry.example/tool-1.2.3.tgz",
      integrity: "sha512-baseline",
      optional: true,
      dependencies: { leaf: "4.5.6" },
      os: ["linux"],
      cpu: ["x64"],
      libc: ["glibc"],
    },
  };
  const metadataOnlyActual = structuredClone(expectedPackages);
  delete metadataOnlyActual["node_modules/tool"].libc;
  assertToolchainLockUnchanged(metadataOnlyActual, expectedPackages);

  const rejectedChanges = [];
  const expectRejected = (label, mutate) => {
    const driftedPackages = structuredClone(metadataOnlyActual);
    mutate(driftedPackages);
    try {
      assertToolchainLockUnchanged(driftedPackages, expectedPackages);
    } catch (error) {
      assert(error?.code === "ERR_ASSERTION", `工具链 lockfile 负例发生非断言错误：${label}`);
      rejectedChanges.push(label);
      return;
    }
    throw new Error(`工具链 lockfile 负例未被拒绝：${label}`);
  };

  expectRejected("version", (packages) => {
    packages["node_modules/tool"].version = "1.2.4";
  });
  expectRejected("resolved", (packages) => {
    packages["node_modules/tool"].resolved = "https://registry.example/tool-1.2.4.tgz";
  });
  expectRejected("integrity", (packages) => {
    packages["node_modules/tool"].integrity = "sha512-drifted";
  });
  expectRejected("dependency graph", (packages) => {
    packages["node_modules/tool"].dependencies.leaf = "4.5.7";
  });
  expectRejected("os", (packages) => {
    packages["node_modules/tool"].os = ["darwin"];
  });
  expectRejected("cpu", (packages) => {
    packages["node_modules/tool"].cpu = ["arm64"];
  });
  expectRejected("libc value", (packages) => {
    packages["node_modules/tool"].libc = ["musl"];
  });
  expectRejected("package removal", (packages) => {
    delete packages["node_modules/tool"];
  });
  expectRejected("package addition", (packages) => {
    packages["node_modules/extra"] = {
      version: "1.0.0",
      resolved: "https://registry.example/extra-1.0.0.tgz",
      integrity: "sha512-extra",
    };
  });

  return {
    acceptedMetadataOnlyChanges: ["optional package omitted libc"],
    rejectedChanges,
  };
}

const toolchainLockCompatibilityChecks = validateToolchainLockComparison();

function run(command, args, options = {}) {
  const result = execFileSync(command, args, {
    cwd: options.cwd ?? rootDir,
    encoding: "utf8",
    env: { ...process.env, ...options.env },
    maxBuffer: 20 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
    timeout: options.timeout ?? commandTimeoutMs,
    killSignal: "SIGTERM",
  });
  if (options.echo) process.stdout.write(result);
  return result;
}

async function readJson(filePath) {
  return JSON.parse(await fs.readFile(filePath, "utf8"));
}

async function sha256(filePath) {
  return createHash("sha256").update(await fs.readFile(filePath)).digest("hex");
}

async function listFiles(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(entryPath)));
    else files.push(entryPath);
  }
  return files;
}

async function serveDirectory(directory) {
  const mimeTypes = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
  };
  const server = createServer(async (request, response) => {
    try {
      const requestPath = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
      const relativePath = requestPath === "/" ? "index.html" : requestPath.replace(/^\/+/, "");
      const filePath = path.resolve(directory, relativePath);
      assert(filePath.startsWith(`${path.resolve(directory)}${path.sep}`), `非法静态路径：${filePath}`);
      const body = await fs.readFile(filePath);
      response.writeHead(200, {
        "Cache-Control": "no-store",
        "Content-Type": mimeTypes[path.extname(filePath)] ?? "application/octet-stream",
      });
      response.end(body);
    } catch {
      response.writeHead(404).end("Not found");
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  assert(address && typeof address === "object", "静态服务未取得端口");
  return {
    server,
    url: `http://127.0.0.1:${address.port}`,
  };
}

async function closeServerBounded(server) {
  await new Promise((resolve, reject) => {
    let settled = false;
    let fallback;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(fallback);
      resolve();
    };
    fallback = setTimeout(() => {
      server.closeAllConnections?.();
      finish();
    }, serverCloseTimeoutMs);
    fallback.unref?.();
    try {
      server.close(finish);
      server.closeIdleConnections?.();
      server.closeAllConnections?.();
    } catch (error) {
      clearTimeout(fallback);
      reject(error);
    }
  });
}

async function packageInputs(distDir) {
  const files = (await listFiles(distDir)).sort();
  const hashes = {};
  for (const file of files) hashes[path.relative(distDir, file)] = await sha256(file);
  return hashes;
}

async function pathExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch (error) {
    if (error && typeof error === "object" && error.code === "ENOENT") return false;
    throw error;
  }
}

async function rewriteToLegacyExports(consumerDir) {
  const stylePath = path.join(consumerDir, "src/styles.css");
  let css = await fs.readFile(stylePath, "utf8");
  // The legacy root exports only the original three CSS entry points.
  css = css.replace('@import "@sunpcm/zhejiao-theme/profiles.css";', "");
  const replacements = [
    ["@sunpcm/zhejiao-theme/tokens.css", `${legacyPackageName}/tokens.css`],
    [
      "@sunpcm/zhejiao-theme/adapters/echotalk.css",
      `${legacyPackageName}/adapters/echotalk.css`,
    ],
    [
      "@sunpcm/zhejiao-theme/adapters/nexty.css",
      `${legacyPackageName}/adapters/nexty.css`,
    ],
  ];
  for (const [from, to] of replacements) {
    assert(css.includes(`@import "${from}"`), `旧入口夹具缺少新包 import：${from}`);
    css = css.replace(`@import "${from}"`, `@import "${to}"`);
  }
  assert(!css.includes("@sunpcm/zhejiao-theme"), "旧入口消费者仍引用新包");
  for (const [, legacyImport] of replacements) {
    assert(css.includes(`@import "${legacyImport}"`), `旧入口 import 缺失：${legacyImport}`);
  }
  await fs.writeFile(stylePath, css);
}

function summarizeFailure(error) {
  const asText = (value) => {
    if (typeof value === "string") return value;
    if (Buffer.isBuffer(value)) return value.toString("utf8");
    return "";
  };
  const text =
    (error && typeof error === "object" && asText(error.stderr)) ||
    (error && typeof error === "object" && asText(error.stdout)) ||
    (error instanceof Error ? error.stack ?? error.message : String(error));
  return text
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter(Boolean)
    .slice(-8)
    .join("\n");
}

async function expectRunFailure(label, callback) {
  try {
    callback();
  } catch (error) {
    const summary = summarizeFailure(error);
    if (error && typeof error === "object" && error.code === "ETIMEDOUT") {
      throw new Error(`${label} 负例子命令超时，不能视为预期失败：${summary}`);
    }
    return {
      rejected: true,
      summary,
    };
  }
  throw new Error(`${label} 负例未失败`);
}

async function expectBrowserFailure(label, callback, expectedFailure) {
  try {
    await callback();
  } catch (error) {
    const summary = summarizeFailure(error);
    const message = error instanceof Error ? error.message : "";
    assert(
      message.includes(expectedFailure) || summary.includes(expectedFailure),
      `${label} 负例失败原因不符；期望包含“${expectedFailure}”，实际：${message || summary}`,
    );
    return {
      rejected: true,
      expectedFailure,
      matchedExpectedFailure: true,
      message,
      summary,
    };
  }
  throw new Error(`${label} 负例未失败`);
}

async function runInstalledPackageMutationChecks({ consumerDir, browser, evidenceDir, npmEnv }) {
  const installedDir = path.join(consumerDir, `node_modules/${packageName}`);
  const packageJsonPath = path.join(installedDir, "package.json");
  const adapterPath = path.join(installedDir, "adapters/echotalk.css");
  const tokensPath = path.join(installedDir, "tokens.css");
  const originalTokens = await fs.readFile(tokensPath, "utf8");
  const distDir = path.join(consumerDir, "dist");
  const originalPackageJson = await fs.readFile(packageJsonPath, "utf8");
  const originalAdapter = await fs.readFile(adapterPath, "utf8");
  const originalBuildInputs = await packageInputs(distDir);
  await fs.mkdir(evidenceDir, { recursive: true });

  const mutationChecks = {};
  try {
    const mutatedPackage = JSON.parse(originalPackageJson);
    delete mutatedPackage.exports["./tokens.css"];
    await fs.writeFile(packageJsonPath, `${JSON.stringify(mutatedPackage, null, 2)}\n`);
    const missingExport = await expectRunFailure("缺失 tokens export", () =>
      run(npmCommand, ["run", "build"], { cwd: consumerDir, env: npmEnv }),
    );

    await fs.writeFile(packageJsonPath, originalPackageJson);
    const selectorMutation = mutateActiveEchotalkSelector(originalAdapter);
    await fs.writeFile(adapterPath, selectorMutation.css);
    run(npmCommand, ["run", "build"], { cwd: consumerDir, env: npmEnv });
    const missingSelector = {
      buildSucceeded: true,
      mutation: selectorMutation.metadata,
      ...(await expectBrowserFailure(
        "缺失 echotalk adapter selector",
        () => browserForDist(browser, distDir, evidenceDir, "negative-selector"),
        "qingge/light echotalk 角色 --accent 仍继承旧宿主值：legacy-warm-accent",
      )),
    };

    const roleMutation = removeActiveEchotalkRole(originalAdapter, "accent");
    await fs.writeFile(adapterPath, roleMutation.css);
    run(npmCommand, ["run", "build"], { cwd: consumerDir, env: npmEnv });
    const missingRoleFailure = {
      buildSucceeded: true,
      mutation: roleMutation.metadata,
      ...(await expectBrowserFailure(
        "缺失 echotalk --accent role",
        () => browserForDist(browser, distDir, evidenceDir, "negative-role"),
        "qingge/light echotalk 角色 --accent 仍继承旧宿主值：legacy-warm-accent",
      )),
    };

    await fs.writeFile(adapterPath, originalAdapter);
    const darkRule = /^\[data-zj-theme="yingbian"\]\[data-zj-scheme="dark"\]\s*\{[^{}]*\}/gm;
    const matches = [...originalTokens.matchAll(darkRule)];
    assert(
      matches.length === 1 && matches[0][0].includes("--zj-color-canvas:"),
      "硬边深色负例应命中完整且唯一的色板规则",
    );
    await fs.writeFile(tokensPath, originalTokens.replace(darkRule, ""));
    run(npmCommand, ["run", "build"], { cwd: consumerDir, env: npmEnv });
    const missingYingbianDark = {
      buildSucceeded: true,
      removedRule: matches[0][0].split("{")[0].trim(),
      ...(await expectBrowserFailure(
        "移除整段硬边深色规则",
        () => browserForDist(browser, distDir, evidenceDir, "negative-yingbian-dark"),
        "yingbian/dark 画布值漂移",
      )),
    };

    Object.assign(mutationChecks, {
      missingYingbianDark,
      missingExport,
      missingSelector,
      missingRole: missingRoleFailure,
    });
  } finally {
    await Promise.all([
      fs.writeFile(packageJsonPath, originalPackageJson),
      fs.writeFile(adapterPath, originalAdapter),
      fs.writeFile(tokensPath, originalTokens),
    ]);
    run(npmCommand, ["run", "build"], { cwd: consumerDir, env: npmEnv });
    const restoredBuildInputs = await packageInputs(distDir);
    deepStrictEqual(
      restoredBuildInputs,
      originalBuildInputs,
      "恢复安装包源文件后的构建产物哈希与变异前不一致",
    );
    const restoredBrowser = await browserForDist(
      browser,
      distDir,
      evidenceDir,
      "restored-positive",
    );
    mutationChecks.restoration = {
      buildSucceeded: true,
      buildInputsMatchBeforeMutation: true,
      buildInputs: {
        beforeMutation: originalBuildInputs,
        afterRestore: restoredBuildInputs,
      },
      browser: restoredBrowser,
    };
  }
  return mutationChecks;
}

async function browserForDist(browser, distDir, evidenceDir, entryName) {
  const staticServer = await serveDirectory(distDir);
  try {
    return await browserEvidence(browser, staticServer.url, evidenceDir, entryName);
  } finally {
    await closeServerBounded(staticServer.server);
  }
}

async function browserEvidence(browser, baseUrl, evidenceDir, entryName) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  let page;
  try {
    page = await context.newPage();
    return await inspectBrowserPage(page, baseUrl, evidenceDir, entryName);
  } finally {
    const cleanupTasks = [context.close()];
    if (page) cleanupTasks.push(page.close());
    await Promise.allSettled(cleanupTasks);
  }
}

async function inspectBrowserPage(page, baseUrl, evidenceDir, entryName) {
  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));
  await page.goto(baseUrl, { waitUntil: "networkidle" });

  const checks = [];
  for (const theme of themes) {
    for (const scheme of schemes) {
      const selector = `[data-probe-theme="${theme}"][data-probe-scheme="${scheme}"]`;
      const cardSelector = `.echotalk-probe${selector}`;
      const local = await page.evaluate(
        ({ cardSelector, legacyColorRoles, legacyRoles, nextyRoles }) => {
          const card = document.querySelector(cardSelector);
          if (!(card instanceof HTMLElement)) throw new Error(`缺少卡片：${cardSelector}`);
          const style = getComputedStyle(card);
          const input = card.querySelector("input");
          const utility = card.querySelector(".utility-probe");
          const lkCard = card.querySelector(".lk-card");
          const gradient = card.querySelector(".gradient-panel");
          const accent = card.querySelector(".accent-soft");
          const success = card.querySelector(".status-success");
          const warning = card.querySelector(".status-warning");
          const danger = card.querySelector(".status-danger");
          const action = card.querySelector(".action");
          const solidSuccess = card.querySelector(".solid-success");
          const solidDanger = card.querySelector(".solid-danger");
          const muted = card.querySelector(".muted-copy");
          if (
            !(input instanceof HTMLInputElement) ||
            !(utility instanceof HTMLElement) ||
            !(lkCard instanceof HTMLElement) ||
            !(gradient instanceof HTMLElement) ||
            !(accent instanceof HTMLElement) ||
            !(success instanceof HTMLElement) ||
            !(warning instanceof HTMLElement) ||
            !(danger instanceof HTMLElement) ||
            !(action instanceof HTMLElement) ||
            !(solidSuccess instanceof HTMLElement) ||
            !(solidDanger instanceof HTMLElement) ||
            !(muted instanceof HTMLElement)
          ) {
            throw new Error(`卡片缺少真实 DOM 消费节点：${cardSelector}`);
          }
          const roles = Object.fromEntries(
            legacyRoles.map((role) => [role, style.getPropertyValue(`--${role}`).trim()]),
          );
          const types = {
            colors: Object.fromEntries(
              legacyColorRoles.map((role) => [role, CSS.supports("color", roles[role])]),
            ),
            panelGradient: roles["panel-gradient"].includes("linear-gradient"),
          };
          const nextyCard = document.querySelector(
            `.nexty-probe[data-probe-theme="${card.dataset.probeTheme}"][data-probe-scheme="${card.dataset.probeScheme}"]`,
          );
          if (!(nextyCard instanceof HTMLElement)) throw new Error("缺少 Nexty 卡片");
          const nextyStyle = getComputedStyle(nextyCard);
          const nextyPrimary = nextyCard.querySelector(".nexty-primary");
          const nextySurface = nextyCard.querySelector(".nexty-surface");
          if (!(nextyPrimary instanceof HTMLElement) || !(nextySurface instanceof HTMLElement)) {
            throw new Error("缺少 Nexty DOM 消费节点");
          }
          return {
            card: {
              scheme: style.colorScheme,
              panel: style.borderRadius,
              control: getComputedStyle(action).borderRadius,
              body: style.fontFamily,
              display: getComputedStyle(card.querySelector("h2")).fontFamily,
              ui: getComputedStyle(action).fontFamily,
              color: style.color,
              background: style.backgroundColor,
            },
            roles,
            types,
            accent: {
              foreground: getComputedStyle(accent).color,
              background: getComputedStyle(accent).backgroundColor,
            },
            success: {
              foreground: getComputedStyle(success).color,
              background: getComputedStyle(success).backgroundColor,
            },
            warning: {
              foreground: getComputedStyle(warning).color,
              background: getComputedStyle(warning).backgroundColor,
            },
            danger: {
              foreground: getComputedStyle(danger).color,
              background: getComputedStyle(danger).backgroundColor,
            },
            action: {
              foreground: getComputedStyle(action).color,
              background: getComputedStyle(action).backgroundColor,
            },
            solidSuccess: {
              foreground: getComputedStyle(solidSuccess).color,
              background: getComputedStyle(solidSuccess).backgroundColor,
            },
            solidDanger: {
              foreground: getComputedStyle(solidDanger).color,
              background: getComputedStyle(solidDanger).backgroundColor,
            },
            muted: {
              foreground: getComputedStyle(muted).color,
              background: style.backgroundColor,
            },
            input: {
              background: getComputedStyle(input).backgroundColor,
              border: getComputedStyle(input).borderTopColor,
            },
            utility: {
              background: getComputedStyle(utility).backgroundColor,
              color: getComputedStyle(utility).color,
              border: getComputedStyle(utility).borderTopColor,
            },
            livekit: {
              background: getComputedStyle(lkCard).backgroundColor,
              color: getComputedStyle(lkCard).color,
              boxShadow: getComputedStyle(lkCard).boxShadow,
            },
            gradient: {
              backgroundImage: getComputedStyle(gradient).backgroundImage,
            },
            nexty: {
              roles: Object.fromEntries(
                nextyRoles.map((role) => [role, nextyStyle.getPropertyValue(`--${role}`).trim()]),
              ),
              surface: {
                foreground: getComputedStyle(nextySurface).color,
                background: getComputedStyle(nextySurface).backgroundColor,
              },
              primary: {
                foreground: getComputedStyle(nextyPrimary).color,
                background: getComputedStyle(nextyPrimary).backgroundColor,
              },
            },
          };
        },
        { cardSelector, legacyColorRoles, legacyRoles, nextyRoles },
      );

      validateLegacyRoles(theme, scheme, local.roles);
      checkAppearance(theme, scheme, local);
      const probes = await page.locator(`.nexty-probe${selector}`).evaluate(readProbes);
      checkProbes(theme, scheme, probes, entryName !== "legacy");
      for (const role of legacyColorRoles) {
        assert(local.types.colors[role], `${theme}/${scheme} --${role} 不是颜色`);
      }
      assert(local.types.panelGradient, `${theme}/${scheme} --panel-gradient 不是渐变`);
      assert(
        local.livekit.boxShadow !== "none" && !local.livekit.boxShadow.includes("legacy-"),
        `${theme}/${scheme} LiveKit 阴影未消费颜色角色`,
      );
      assert(local.gradient.backgroundImage.includes("linear-gradient"), `${theme}/${scheme} 面板渐变未生效`);
      assert(local.utility.background !== "rgba(0, 0, 0, 0)", `${theme}/${scheme} Tailwind 背景未生效`);
      assert(local.utility.color !== local.utility.background, `${theme}/${scheme} Tailwind 文字与背景相同`);

      const contrastChecks = {
        text: [local.card.color, local.card.background],
        accentSoft: [local.accent.foreground, local.accent.background],
        success: [local.success.foreground, local.success.background],
        warning: [local.warning.foreground, local.warning.background],
        danger: [local.danger.foreground, local.danger.background],
        action: [local.action.foreground, local.action.background],
        solidSuccess: [local.solidSuccess.foreground, local.solidSuccess.background],
        solidDanger: [local.solidDanger.foreground, local.solidDanger.background],
        muted: [local.muted.foreground, local.muted.background],
      };
      const contrastResults = {};
      for (const [name, [foreground, background]] of Object.entries(contrastChecks)) {
        const ratio = contrast(foreground, background);
        contrastResults[name] = Number(ratio.toFixed(3));
        assert(ratio >= 4.5, `${theme}/${scheme} ${name} 对比度 ${ratio.toFixed(2)} < 4.5`);
      }
      const inputRatio = contrast(local.input.border, local.input.background);
      assert(inputRatio >= 3, `${theme}/${scheme} 输入边界对比度 ${inputRatio.toFixed(2)} < 3`);

      for (const role of nextyRoles) {
        assert(local.nexty.roles[role], `${theme}/${scheme} Nexty 角色 --${role} 缺失`);
        assert(
          !local.nexty.roles[role].includes("legacy-"),
          `${theme}/${scheme} Nexty 角色 --${role} 仍继承旧宿主值`,
        );
      }
      const nextyPrimaryRatio = contrast(
        local.nexty.primary.foreground,
        local.nexty.primary.background,
      );
      assert(nextyPrimaryRatio >= 4.5, `${theme}/${scheme} Nexty primary 对比度不足`);
      const nextySurfaceRatio = contrast(
        local.nexty.surface.foreground,
        local.nexty.surface.background,
      );
      assert(nextySurfaceRatio >= 4.5, `${theme}/${scheme} Nexty surface 对比度不足`);

      const input = page.locator(`${cardSelector} input`);
      await input.focus();
      const focus = await input.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          background: getComputedStyle(element.closest(".theme-card")).backgroundColor,
          color: style.outlineColor,
          style: style.outlineStyle,
          width: style.outlineWidth,
        };
      });
      assert(focus.style !== "none", `${theme}/${scheme} 输入焦点 outline 缺失`);
      assert(Number.parseFloat(focus.width) > 0, `${theme}/${scheme} 输入焦点 outline 宽度无效`);
      const focusRatio = contrast(focus.color, focus.background);
      assert(focusRatio >= 3, `${theme}/${scheme} 焦点边界对比度 ${focusRatio.toFixed(2)} < 3`);

      const action = page.locator(`${cardSelector} .action`);
      await action.hover();
      const actionHover = await action.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          foreground: style.color,
          background: style.backgroundColor,
        };
      });
      assert(
        actionHover.foreground === local.action.foreground,
        `${theme}/${scheme} hover 不应要求宿主新增前景变量`,
      );
      const actionHoverRatio = contrast(actionHover.foreground, actionHover.background);
      assert(
        actionHoverRatio >= 4.5,
        `${theme}/${scheme} action hover 对比度 ${actionHoverRatio.toFixed(2)} < 4.5`,
      );

      if (theme === "qingge") {
        await page
          .locator(cardSelector)
          .screenshot({ path: path.join(evidenceDir, `${entryName}-qingge-${scheme}.png`) });
      }

      checks.push({
        theme,
        scheme,
        card: local.card,
        action: local.action,
        probes,
        roles: local.roles,
        roleTypes: local.types,
        contrast: {
          ...contrastResults,
          inputBorder: Number(inputRatio.toFixed(3)),
          focusBoundary: Number(focusRatio.toFixed(3)),
          actionHover: Number(actionHoverRatio.toFixed(3)),
          nextyPrimary: Number(nextyPrimaryRatio.toFixed(3)),
          nextySurface: Number(nextySurfaceRatio.toFixed(3)),
        },
        actionHover,
        livekit: local.livekit,
        gradient: local.gradient.backgroundImage,
        nextyRoles: local.nexty.roles,
      });
    }
  }

  const optOut = await page.evaluate(() => {
    const root = document.documentElement;
    const before = getComputedStyle(root).getPropertyValue("--accent").trim();
    root.dataset.theme = "cool";
    const dataThemeHost = getComputedStyle(root).getPropertyValue("--accent").trim();
    root.classList.add("dark");
    const darkHost = getComputedStyle(root).getPropertyValue("--accent").trim();
    root.dataset.zjAdapter = "nexty";
    const nextyDarkHost = getComputedStyle(root).getPropertyValue("--primary").trim();
    const expectedNextyPrimary = getComputedStyle(root).getPropertyValue("--zj-action-bg").trim();
    root.dataset.zjAdapter = "echotalk";
    root.removeAttribute("data-zj-adapter");
    const disabled = getComputedStyle(root).getPropertyValue("--accent").trim();
    root.setAttribute("data-zj-adapter", "echotalk");
    const restored = getComputedStyle(root).getPropertyValue("--accent").trim();
    root.removeAttribute("data-zj-theme");
    root.removeAttribute("data-zj-scheme");
    root.removeAttribute("data-zj-adapter");
    const noOptInColorScheme = getComputedStyle(root).colorScheme;
    root.dataset.zjTheme = "qingge";
    root.dataset.zjScheme = "light";
    root.dataset.zjAdapter = "echotalk";
    return {
      before,
      dataThemeHost,
      darkHost,
      nextyDarkHost,
      expectedNextyPrimary,
      disabled,
      restored,
      noOptInColorScheme,
    };
  });
  assert(!optOut.before.includes("legacy-"), "opt-in 前 --accent 未映射");
  assert(
    optOut.dataThemeHost === optOut.before,
    `旧 :root[data-theme] 宿主覆盖了 adapter：${optOut.dataThemeHost}`,
  );
  assert(optOut.darkHost === optOut.before, `旧 .dark 宿主覆盖了 adapter：${optOut.darkHost}`);
  assert(
    optOut.nextyDarkHost === optOut.expectedNextyPrimary,
    `旧 .dark 宿主覆盖了 Nexty adapter：${optOut.nextyDarkHost}`,
  );
  assert(
    optOut.disabled === "legacy-dark-accent",
    `关闭 opt-in 后旧宿主值未恢复：${optOut.disabled}`,
  );
  assert(optOut.restored === optOut.before, "恢复 opt-in 后主题映射未还原");
  assert(
    optOut.noOptInColorScheme === "normal",
    `未 opt-in 宿主出现 color-scheme 副作用：${optOut.noOptInColorScheme}`,
  );

  const scope = await page.evaluate(() => {
    const root = document.documentElement;
    root.dataset.theme = "warm";
    root.dataset.zjTheme = "yingbian";
    root.dataset.zjScheme = "light";
    root.dataset.zjAdapter = "echotalk";
    root.classList.remove("dark");
    const nested = document.querySelector("#nested-host");
    const portal = document.querySelector("#body-portal");
    if (!(nested instanceof HTMLElement) || !(portal instanceof HTMLElement)) {
      throw new Error("缺少嵌套或 body portal 节点");
    }
    const nestedStyle = getComputedStyle(nested);
    const portalStyle = getComputedStyle(portal);
    return {
      nested: {
        background: nestedStyle.backgroundColor,
        radius: nestedStyle.borderRadius,
        fontFamily: nestedStyle.fontFamily,
        accentSoft: nestedStyle.getPropertyValue("--accent-soft-bg").trim(),
      },
      portal: {
        isBodyChild: portal.parentElement === document.body,
        background: portalStyle.backgroundColor,
        roleBg: portalStyle.getPropertyValue("--bg").trim(),
      },
    };
  });
  assert(
    scope.nested.background === "rgb(238, 241, 243)",
    `嵌套 Kanci scope 未应用 canvas：actual=${scope.nested.background}`,
  );
  assert(scope.nested.radius === "2px", "嵌套 Kanci scope 未重置圆角");
  assert(scope.nested.fontFamily.includes("Source Serif 4"), "嵌套 Kanci scope 未重置字体");
  assert(scope.nested.accentSoft === "#f3e6e8", "嵌套 Kanci scope 未重置软强调色");
  assert(scope.portal.isBodyChild, "body portal 未直接挂到 body");
  assert(scope.portal.background === "rgb(21, 27, 36)", "body portal 未应用 Qingge dark");
  assert(scope.portal.roleBg === "#151b24", "body portal 的 --bg 角色未应用");
  assert(consoleErrors.length === 0, `浏览器控制台错误：${consoleErrors.join(" | ")}`);

  return {
    entryName,
    checks,
    optOut,
    scope,
    consoleErrors,
  };
}

async function main() {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "zhejiao-theme-consumer-"));
  const evidenceDir = path.resolve(
    process.env.ZJ_EVIDENCE_DIR ?? path.join(rootDir, "test-results/theme-package"),
  );
  await fs.mkdir(evidenceDir, { recursive: true });
  const packDir = path.join(tempRoot, "pack");
  await fs.mkdir(packDir, { recursive: true });
  const npmEnv = {
    NPM_CONFIG_CACHE: path.join(tempRoot, "npm-cache"),
  };

  try {
    const sourcePackage = await readJson(path.join(rootDir, "packages/theme/package.json"));
    validatePackageExports(sourcePackage);
    assert(sourcePackage.name === packageName, "主题包名称不符");
    assert(sourcePackage.version === packageVersion, "主题包版本不符");
    const workspaceLock = await readJson(path.join(rootDir, "package-lock.json"));
    const workspace = workspaceLock.packages["packages/theme"];
    assert(
      workspace?.name === packageName && workspace.version === packageVersion,
      "workspace 主题包锁定名称或版本不符",
    );
    assert(sourcePackage.private === true, "主题包必须保持 private");
    assert(sourcePackage.license === "UNLICENSED", "主题包许可标记不符");
    assert(!sourcePackage.dependencies, "主题包不能有运行时依赖");
    assert(!sourcePackage.optionalDependencies, "主题包不能有可选依赖");
    assert(!sourcePackage.peerDependencies, "主题包不能有 peer 依赖");

    const fixturePackage = await readJson(path.join(fixtureDir, "package.json"));
    const toolchainLock = await readJson(fixtureLockPath);
    assert(!fixturePackage.dependencies, "主消费者基础夹具不应含 production dependencies");
    deepStrictEqual(
      toolchainLock.packages[""].devDependencies,
      fixturePackage.devDependencies,
      "fixture 工具链锁与 package.json 不一致",
    );
    assert(
      !toolchainLock.packages[`node_modules/${packageName}`],
      "fixture 基线锁不能预置动态 tarball 条目",
    );
    for (const [dependency, version] of Object.entries(fixturePackage.devDependencies)) {
      assert(
        toolchainLock.packages[`node_modules/${dependency}`]?.version === version,
        `fixture 工具链锁未冻结 ${dependency}@${version}`,
      );
    }

    const packOutput = run(
      npmCommand,
      ["pack", "./packages/theme", "--json", "--pack-destination", packDir],
      { cwd: rootDir, env: npmEnv },
    );
    const [packResult] = JSON.parse(packOutput);
    assert(packResult, "npm pack 未返回产物");
    const tarballPath = path.join(packDir, packResult.filename);
    await fs.access(tarballPath);
    const packedFiles = packResult.files.map((file) => file.path.replace(/^package\//, "")).sort();
    assert(
      JSON.stringify(packedFiles) ===
        JSON.stringify([
          "README.md",
          "adapters/echotalk.css",
          "adapters/nexty.css",
          "package.json",
          "profiles.css",
          "tokens.css",
        ]),
      `tarball 白名单不符：${packedFiles.join(", ")}`,
    );
    const rootPackOutput = run(
      npmCommand,
      ["pack", ".", "--json", "--pack-destination", packDir],
      { cwd: rootDir, env: npmEnv },
    );
    const [rootPackResult] = JSON.parse(rootPackOutput);
    assert(rootPackResult, "根包 npm pack 未返回产物");
    const rootTarballPath = path.join(packDir, rootPackResult.filename);
    await fs.access(rootTarballPath);
    const packedRootFiles = rootPackResult.files
      .map((file) => file.path.replace(/^package\//, ""))
      .sort();
    assert(
      JSON.stringify(packedRootFiles) ===
        JSON.stringify([
          "README.md",
          "package.json",
          "packages/theme/adapters/echotalk.css",
          "packages/theme/adapters/nexty.css",
          "packages/theme/tokens.css",
          "src/adapters/echotalk.css",
          "src/adapters/nexty.css",
          "src/tokens.css",
        ]),
      `根包 files 白名单不符：${packedRootFiles.join(", ")}`,
    );

    const consumerA = path.join(tempRoot, "consumer-a");
    await fs.cp(fixtureDir, consumerA, { recursive: true });
    const vendorDir = path.join(consumerA, "vendor");
    await fs.mkdir(vendorDir, { recursive: true });
    const vendoredTarball = path.join(vendorDir, packResult.filename);
    await fs.copyFile(tarballPath, vendoredTarball);
    run(npmCommand, ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], {
      cwd: consumerA,
      env: npmEnv,
    });
    run(
      npmCommand,
      [
        "install",
        `./vendor/${packResult.filename}`,
        "--save-exact",
        "--ignore-scripts",
        "--no-audit",
        "--no-fund",
      ],
      { cwd: consumerA, env: npmEnv },
    );
    run(npmCommand, ["run", "build"], { cwd: consumerA, env: npmEnv, echo: true });

    const installedDir = path.join(consumerA, `node_modules/${packageName}`);
    const installedPackage = await readJson(path.join(installedDir, "package.json"));
    validatePackageExports(installedPackage);
    deepStrictEqual(installedPackage, sourcePackage, "安装后的主题包清单与源码不一致");
    for (const exportedPath of Object.values(installedPackage.exports)) {
      await fs.access(path.join(installedDir, exportedPath));
    }
    const installedFiles = (await listFiles(installedDir))
      .map((file) => path.relative(installedDir, file))
      .sort();
    deepStrictEqual(installedFiles, packedFiles, "安装内容与 tarball 白名单不符");

    const lockA = await readJson(path.join(consumerA, "package-lock.json"));
    deepStrictEqual(
      Object.keys(lockA.packages[""].dependencies ?? {}).sort(),
      [packageName],
      "主消费者 production dependency 不只有主题包",
    );
    const lockedTheme = lockA.packages[`node_modules/${packageName}`];
    assert(lockedTheme, "lockfile 缺少主题包条目");
    assert(lockedTheme.version === packageVersion, "lockfile 主题版本不符");
    assert(
      typeof lockedTheme.resolved === "string" &&
        lockedTheme.resolved.startsWith("file:vendor/") &&
        !path.isAbsolute(lockedTheme.resolved),
      `lockfile 主题来源不是相对 tarball：${lockedTheme.resolved}`,
    );
    assert(
      lockedTheme.integrity === packResult.integrity && lockedTheme.integrity?.startsWith("sha512-"),
      "lockfile 与主题 tarball 的 integrity 不符",
    );
    const productionTree = JSON.parse(
      run(npmCommand, ["ls", "--omit=dev", "--all", "--json"], {
        cwd: consumerA,
        env: npmEnv,
      }),
    );
    deepStrictEqual(
      Object.keys(productionTree.dependencies ?? {}).sort(),
      [packageName],
      "主消费者 production tree 出现额外顶层依赖",
    );
    const productionDependencies =
      productionTree.dependencies?.[packageName]?.dependencies ?? {};
    assert(
      Object.keys(productionDependencies).length === 0,
      `主题包生产依赖闭包不为空：${Object.keys(productionDependencies).join(", ")}`,
    );
    const finalToolchainPackages = Object.fromEntries(
      Object.entries(lockA.packages).filter(
        ([lockPath]) => lockPath !== "" && lockPath !== `node_modules/${packageName}`,
      ),
    );
    const baselineToolchainPackages = Object.fromEntries(
      Object.entries(toolchainLock.packages).filter(([lockPath]) => lockPath !== ""),
    );
    assertToolchainLockUnchanged(finalToolchainPackages, baselineToolchainPackages);

    const consumerB = path.join(tempRoot, "consumer-b");
    await fs.mkdir(consumerB, { recursive: true });
    for (const entry of ["index.html", "package.json", "package-lock.json", "src", "vendor", "vite.config.ts"]) {
      await fs.cp(path.join(consumerA, entry), path.join(consumerB, entry), { recursive: true });
    }
    run(npmCommand, ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], {
      cwd: consumerB,
      env: npmEnv,
    });
    run(npmCommand, ["run", "build"], { cwd: consumerB, env: npmEnv, echo: true });

    const buildA = await packageInputs(path.join(consumerA, "dist"));
    const buildB = await packageInputs(path.join(consumerB, "dist"));
    assert(JSON.stringify(buildA) === JSON.stringify(buildB), "新包迁移重装后的构建产物哈希不一致");

    const legacyConsumerA = path.join(tempRoot, "legacy-consumer-a");
    await fs.cp(fixtureDir, legacyConsumerA, { recursive: true });
    await rewriteToLegacyExports(legacyConsumerA);
    const legacyVendorDir = path.join(legacyConsumerA, "vendor");
    await fs.mkdir(legacyVendorDir, { recursive: true });
    const vendoredRootTarball = path.join(legacyVendorDir, rootPackResult.filename);
    await fs.copyFile(rootTarballPath, vendoredRootTarball);
    run(npmCommand, ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], {
      cwd: legacyConsumerA,
      env: npmEnv,
    });
    run(
      npmCommand,
      [
        "install",
        `./vendor/${rootPackResult.filename}`,
        "--save-exact",
        "--ignore-scripts",
        "--no-audit",
        "--no-fund",
      ],
      { cwd: legacyConsumerA, env: npmEnv },
    );
    run(npmCommand, ["run", "build"], { cwd: legacyConsumerA, env: npmEnv, echo: true });
    assert(
      !(await pathExists(path.join(legacyConsumerA, `node_modules/${packageName}`))),
      "旧入口消费者不应安装新主题包",
    );
    const legacyInstalledDir = path.join(legacyConsumerA, `node_modules/${legacyPackageName}`);
    const legacyPackage = await readJson(path.join(legacyInstalledDir, "package.json"));
    deepStrictEqual(
      Object.keys(legacyPackage.exports).sort(),
      expectedLegacyExportKeys,
      "根包旧 exports 不严格",
    );
    assert(legacyPackage.name === legacyPackageName, "根包名称不符");
    for (const exportedPath of Object.values(legacyPackage.exports)) {
      await fs.access(path.join(legacyInstalledDir, exportedPath));
    }
    const legacyLockA = await readJson(path.join(legacyConsumerA, "package-lock.json"));
    deepStrictEqual(
      Object.keys(legacyLockA.packages[""].dependencies ?? {}).sort(),
      [legacyPackageName],
      "旧入口消费者应只依赖根包",
    );

    const legacyConsumerB = path.join(tempRoot, "legacy-consumer-b");
    await fs.mkdir(legacyConsumerB, { recursive: true });
    for (const entry of ["index.html", "package.json", "package-lock.json", "src", "vendor", "vite.config.ts"]) {
      await fs.cp(
        path.join(legacyConsumerA, entry),
        path.join(legacyConsumerB, entry),
        { recursive: true },
      );
    }
    run(npmCommand, ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], {
      cwd: legacyConsumerB,
      env: npmEnv,
    });
    run(npmCommand, ["run", "build"], { cwd: legacyConsumerB, env: npmEnv, echo: true });
    const legacyBuildA = await packageInputs(path.join(legacyConsumerA, "dist"));
    const legacyBuildB = await packageInputs(path.join(legacyConsumerB, "dist"));
    assert(
      JSON.stringify(legacyBuildA) === JSON.stringify(legacyBuildB),
      "旧入口迁移重装后的构建产物哈希不一致",
    );

    const browser = await chromium.launch({ headless: true });
    let primaryBrowser;
    let legacyBrowser;
    let negativeConsumerChecks;
    try {
      const primaryEvidenceDir = path.join(evidenceDir, "primary");
      const legacyEvidenceDir = path.join(evidenceDir, "legacy");
      await fs.mkdir(primaryEvidenceDir, { recursive: true });
      await fs.mkdir(legacyEvidenceDir, { recursive: true });
      primaryBrowser = await browserForDist(
        browser,
        path.join(consumerB, "dist"),
        primaryEvidenceDir,
        "primary",
      );
      legacyBrowser = await browserForDist(
        browser,
        path.join(legacyConsumerB, "dist"),
        legacyEvidenceDir,
        "legacy",
      );
      negativeConsumerChecks = await runInstalledPackageMutationChecks({
        consumerDir: consumerA,
        browser,
        evidenceDir: path.join(evidenceDir, "negative"),
        npmEnv,
      });
    } finally {
      await browser.close();
    }

    const evidence = {
      generatedAt: new Date().toISOString(),
      evidenceDir,
      tempRoot,
      tempRootCleaned: !process.env.ZJ_KEEP_TEMP,
      negativeConsumerChecks,
      toolchain: {
        lockfileVersion: toolchainLock.lockfileVersion,
        devDependencies: fixturePackage.devDependencies,
        compatibilityChecks: toolchainLockCompatibilityChecks,
      },
      pack: {
        filename: packResult.filename,
        sha256: await sha256(tarballPath),
        integrity: packResult.integrity,
        files: packedFiles,
      },
      legacyPack: {
        filename: rootPackResult.filename,
        sha256: await sha256(rootTarballPath),
        integrity: rootPackResult.integrity,
        files: packedRootFiles,
        exports: legacyPackage.exports,
      },
      package: sourcePackage,
      installation: {
        lockPath: "package-lock.json",
        installedPath: `node_modules/${packageName}`,
        resolved: lockedTheme.resolved,
        integrity: lockedTheme.integrity,
        productionDependencies,
        installedFiles,
      },
      legacyInstallation: {
        installedPath: `node_modules/${legacyPackageName}`,
        exports: legacyPackage.exports,
        directDependencies: legacyLockA.packages[""].dependencies,
      },
      builds: {
        primary: {
          consumerA: buildA,
          consumerB: buildB,
          identical: true,
        },
        legacy: {
          consumerA: legacyBuildA,
          consumerB: legacyBuildB,
          identical: true,
        },
      },
      browser: {
        primary: primaryBrowser,
        legacy: legacyBrowser,
      },
    };
    await fs.writeFile(
      path.join(evidenceDir, "theme-package-evidence.json"),
      `${JSON.stringify(evidence, null, 2)}\n`,
    );
    console.log(`Theme package verification passed. Evidence: ${evidenceDir}`);
  } finally {
    if (!process.env.ZJ_KEEP_TEMP) {
      await fs.rm(tempRoot, { recursive: true, force: true });
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack : error);
  if (error && typeof error === "object" && typeof error.stdout === "string" && error.stdout) {
    console.error(`stdout:\n${error.stdout}`);
  }
  if (error && typeof error === "object" && typeof error.stderr === "string" && error.stderr) {
    console.error(`stderr:\n${error.stderr}`);
  }
  process.exitCode = 1;
});
