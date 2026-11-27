import {
  readdir,
  readFile,
  mkdir,
  writeFile,
  mkdtemp,
  rm,
} from "node:fs/promises";
import { gzipSync } from "node:zlib";
import path from "node:path";
import { build } from "esbuild";

const types = {
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
};
const assets = {};
async function addAsset(url, file) {
  const type = types[path.extname(file)];
  if (!type) return;
  const buffer = await readFile(file);
  assets[url] = [type, gzipSync(buffer, { level: 9 }).toString("base64")];
}
async function directory(dir, url) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name),
      key = url + "/" + encodeURIComponent(entry.name);
    if (entry.isDirectory()) await directory(file, key);
    else await addAsset(key, file);
  }
}
await directory("public", "");
await directory(".next/static", "/_next/static");
const manifest = JSON.parse(
  await readFile(".next/prerender-manifest.json", "utf8"),
);
for (const key of Object.keys(manifest.routes)) {
  if (key.startsWith("/_") || key.startsWith("/api/")) continue;
  await addAsset(
    key,
    key === "/"
      ? ".next/server/app/index.html"
      : path.join(".next/server/app", key.slice(1) + ".html"),
  );
}
await addAsset("/404", ".next/server/app/_not-found.html");
const headers = JSON.parse(await readFile(".next/aerova-headers.json", "utf8"));
const temp = await mkdtemp(path.resolve(".next/worker-build-"));
try {
  await writeFile(path.join(temp, "assets.json"), JSON.stringify(assets));
  await writeFile(path.join(temp, "headers.json"), JSON.stringify(headers));
  await mkdir("dist/server", { recursive: true });
  await mkdir("dist/.openai", { recursive: true });
  await build({
    entryPoints: ["scripts/worker.ts"],
    outfile: "dist/server/index.js",
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    minify: true,
    alias: {
      "aerova:assets": path.join(temp, "assets.json"),
      "aerova:headers": path.join(temp, "headers.json"),
    },
    legalComments: "none",
  });
  await writeFile(
    "dist/.openai/hosting.json",
    await readFile(".openai/hosting.json"),
  );
  console.log(
    `Packaged ${Object.keys(assets).length} static resources and three API handlers.`,
  );
} finally {
  await rm(temp, { recursive: true });
}
