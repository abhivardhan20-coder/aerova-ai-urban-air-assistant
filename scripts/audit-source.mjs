import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
const git = (args, options = {}) =>
  execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
    ...options,
  });
const files = git(["ls-files", "-z"]).split("\0").filter(Boolean);
if (!files.length)
  throw Error("No tracked files found. Stage the source before auditing.");
const denied =
  /(^|\/)(node_modules|\.next|dist|out|work|coverage|test-results|playwright-report|\.env(?:\.[^/]+)?)(\/|$)/i;
const badFiles = files.filter((f) => f !== ".env.example" && denied.test(f));
const secrets = [
  /AIza[A-Za-z0-9_-]{35}/,
  /gh[pousr]_[A-Za-z0-9]{30,}/,
  /github_pat_[A-Za-z0-9_]{45,}/,
  /sk-(?:proj-)?[A-Za-z0-9_-]{40,}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
];
const objects = new Map();
const add = (sha, f) => {
  if (!objects.has(sha)) objects.set(sha, f);
};
for (const line of git(["ls-files", "-s", "-z"]).split("\0").filter(Boolean)) {
  const [identity, f] = line.split("\t");
  add(identity.split(" ")[1], f);
}
const hasHead = (() => {
  try {
    git(["rev-parse", "--verify", "HEAD"], {
      stdio: ["ignore", "pipe", "ignore"],
    });
    return true;
  } catch {
    return false;
  }
})();
if (hasHead)
  for (const line of git(["rev-list", "--objects", "--all"])
    .trim()
    .split("\n")) {
    const i = line.indexOf(" ");
    if (i > 0) add(line.slice(0, i), line.slice(i + 1));
  }
const flagged = [];
for (const [sha, f] of objects) {
  if (git(["cat-file", "-t", sha]).trim() !== "blob") continue;
  const blob = git(["cat-file", "blob", sha]);
  if (secrets.some((re) => re.test(blob))) flagged.push(f);
}
const bytes = files.reduce((n, f) => n + statSync(f).size, 0);
const stats = Object.fromEntries(
  git(["count-objects", "-v"])
    .trim()
    .split("\n")
    .map((l) => l.split(": ")),
);
const objectKiB = Number(stats.size) + Number(stats["size-pack"]);
console.log(
  JSON.stringify(
    {
      trackedFiles: files.length,
      trackedBytes: bytes,
      gitObjectKiB: objectKiB,
      flaggedPaths: [...new Set([...badFiles, ...flagged])],
    },
    null,
    2,
  ),
);
if (
  bytes >= 10_000_000 ||
  objectKiB * 1024 >= 10_000_000 ||
  badFiles.length ||
  flagged.length
)
  process.exitCode = 1;
