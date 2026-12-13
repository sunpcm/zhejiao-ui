import { execFile } from "node:child_process";
import { copyFile, lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const root = path.resolve(import.meta.dirname, "../..");
const theme = "@sunpcm/zhejiao-theme";
const run = promisify(execFile);
const interrupt = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => interrupt.abort(new Error("已中止生成。")));
}

// 逐段检查，连悬空链接也拒绝。macOS 自带的两个临时目录别名单独规范化。
async function checkDestination(target) {
  const { root: volume } = path.parse(target);
  let current = volume;
  for (const part of target.slice(volume.length).split(path.sep)) {
    current = path.join(current, part);
    const stat = await lstat(current).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
    if (!stat) return;
    if (stat.isSymbolicLink()) {
      if (process.platform === "darwin" && ["/tmp", "/var"].includes(current)
          && await realpath(current) === `/private${current}`) continue;
      throw new Error(`路径中有软链接，未写入 ${current}`);
    }
    if (!stat.isDirectory()) throw new Error(`路径不是目录，未写入 ${current}`);
    if (current === target) {
      if ((await readdir(target)).length) throw new Error(`目标目录非空，未写入 ${target}`);
      return stat.mode & 0o777;
    }
  }
}

async function materialize(dir, template, cache) {
  const source = path.join(root, "examples/vanilla", template);
  for (const name of ["index.html", "app.js", "DESIGN.md"]) {
    await copyFile(path.join(source, name), path.join(dir, name));
  }
  const css = (await readFile(path.join(source, "style.css"), "utf8")).replaceAll("\r\n", "\n");
  const imports = ["tokens", "profiles"].map((file) => `@import "${theme}/${file}.css";`).join("\n");
  if (!css.startsWith(imports)) throw new Error("样张缺少主题或版面入口。");
  await writeFile(path.join(dir, "style.css"), css.replace(imports, imports.replaceAll(theme, `./node_modules/${theme}`)));
  await copyFile(path.join(import.meta.dirname, "server.mjs"), path.join(dir, "server.mjs"));
  await copyFile(path.join(import.meta.dirname, "README.md"), path.join(dir, "README.md"));
  await writeFile(path.join(dir, ".gitignore"), "node_modules/\n");

  const npm = async (...args) => {
    const { stdout } = await run("npm", [
      ...args, "--offline", "--ignore-scripts", "--no-audit", "--no-fund", "--workspaces=false",
      "--prefix", dir, "--cache", cache,
    ], { cwd: dir, signal: interrupt.signal, timeout: 90_000 });
    return stdout;
  };
  await mkdir(path.join(dir, "vendor"));
  const [packed] = JSON.parse(await npm("pack", path.join(root, "packages/theme"), "--pack-destination", "vendor", "--json"));
  const dependency = `file:vendor/${packed.filename}`;
  const manifest = {
    name: `zhejiao-${template}`,
    version: "1.0.0",
    private: true,
    type: "module",
    scripts: { start: "node server.mjs" },
    dependencies: { [theme]: dependency },
  };
  await writeFile(path.join(dir, "package.json"), JSON.stringify(manifest, null, 2) + "\n");
  await npm("install", "--package-lock=true");
  const lock = JSON.parse(await readFile(path.join(dir, "package-lock.json"), "utf8"));
  const installed = lock.packages[`node_modules/${theme}`];
  if (packed.name !== theme || Object.keys(lock.packages).length !== 2
      || installed?.resolved !== dependency || installed.integrity !== packed.integrity) {
    throw new Error("主题包或相对路径锁文件校验失败。");
  }
  for (const file of ["tokens.css", "profiles.css"]) {
    await readFile(path.join(dir, "node_modules", theme, file));
  }
}

async function create([destination, template = "basic", ...extra]) {
  if (!destination?.trim() || !["basic", "chat", "studio"].includes(template) || extra.length) {
    throw new Error("用法：npm run starter -- <目标目录> [basic|chat|studio]");
  }
  const target = path.resolve(destination);
  const parent = path.dirname(target);
  const mode = await checkDestination(target);
  await mkdir(parent, { recursive: true });
  // npm 的 --prefix 和子进程 cwd 必须指向同一物理路径，否则 macOS /tmp 下会生成跨目录锁。
  const stage = await mkdtemp(path.join(await realpath(parent), ".zhejiao-"));
  const project = path.join(stage, "project");
  try {
    await mkdir(project, { mode });
    await materialize(project, template, path.join(stage, "cache"));
    // 安装期间目标可能已被写入。只发布完整目录，绝不递归删除用户的目标。
    if (await checkDestination(target) !== mode) throw new Error("生成期间目标目录发生变化，已停止写入。");
    interrupt.signal.throwIfAborted();
    await rename(project, target);
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
  console.log(`已生成 ${template} 样张。进入目录 ${target} 后执行 npm start。`);
}

create(process.argv.slice(2)).catch((error) => {
  console.error("生成失败。", interrupt.signal.reason?.message ?? error.message);
  process.exitCode = 1;
});
