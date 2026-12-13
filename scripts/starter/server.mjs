import { readFile, realpath } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";

const port = Number(process.env.PORT ?? 4178);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("PORT 无效");

const files = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/style.css", "style.css"],
  ["/app.js", "app.js"],
  ["/node_modules/@sunpcm/zhejiao-theme/tokens.css", "node_modules/@sunpcm/zhejiao-theme/tokens.css"],
  ["/node_modules/@sunpcm/zhejiao-theme/profiles.css", "node_modules/@sunpcm/zhejiao-theme/profiles.css"],
]);
const types = { html: "text/html", css: "text/css", js: "text/javascript" };

const server = createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.writeHead(405, { Allow: "GET, HEAD" }).end();
  }
  const file = files.get(req.url.split("?")[0]);
  if (!file) return res.writeHead(404).end();
  try {
    const path = join(import.meta.dirname, file);
    if (await realpath(path) !== path) return res.writeHead(404).end();
    const data = await readFile(path);
    res.writeHead(200, {
      "Content-Type": `${types[file.split(".").at(-1)]}; charset=utf-8`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    }).end(data);
  } catch {
    res.writeHead(404).end();
  }
});

server.listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${server.address().port}/`));
