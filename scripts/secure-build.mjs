import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { responseHeaders } from "./headers.mjs";

const root = path.resolve(".next/server/app");
const files = (await readdir(root, { recursive: true })).filter((f) =>
  f.endsWith(".html"),
);
const scripts = new Set();
for (const file of files) {
  const html = await readFile(path.join(root, file), "utf8");
  for (const match of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    if (match[2] && !/\bsrc\s*=/.test(match[1]))
      scripts.add(
        "'sha256-" +
          createHash("sha256").update(match[2]).digest("base64") +
          "'",
      );
  }
}
if (!scripts.size)
  throw new Error("Prerendered application scripts were not found.");
const headers = responseHeaders([...scripts]);
const manifestFile = ".next/routes-manifest.json";
const manifest = JSON.parse(await readFile(manifestFile, "utf8"));
for (const route of manifest.headers) {
  for (const header of route.headers)
    if (header.key in headers) header.value = headers[header.key];
}
await writeFile(manifestFile, JSON.stringify(manifest));
await writeFile(".next/aerova-headers.json", JSON.stringify(headers));
console.log(
  `Secured ${files.length} prerendered pages with ${scripts.size} inline script hashes.`,
);
