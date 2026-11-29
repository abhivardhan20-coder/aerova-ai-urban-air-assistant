import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

const maxGitOutput = 20 * 1024 * 1024;
const maxBlobBatchOutput = maxGitOutput + 128;
function git(args, options = {}) {
  try {
    return execFileSync("git", args, {
      encoding: "utf8",
      maxBuffer: maxGitOutput,
      stdio: "pipe",
      ...options,
    });
  } catch {
    // Git subprocess errors can contain raw blob data from stdout.
    throw Error(`git ${args[0]} failed during the source audit.`);
  }
}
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
  const separator = line.indexOf("\t");
  const [, sha] = line.slice(0, separator).split(" ");
  add(sha, line.slice(separator + 1));
}
for (const line of git(["rev-list", "--objects", "--all"]).split("\n")) {
  if (!line) continue;
  const separator = line.indexOf(" ");
  const sha = separator === -1 ? line : line.slice(0, separator);
  add(sha, (separator === -1 ? "" : line.slice(separator + 1)) || sha);
}

function scanBlobBatch(blobs, flagged) {
  if (!blobs.length) return;
  const contents = git(["cat-file", "--batch"], {
    input: Buffer.from(blobs.map(({ sha }) => sha + "\n").join("")),
    encoding: "buffer",
    maxBuffer: maxBlobBatchOutput,
  });
  let offset = 0;
  for (const { sha, header, size } of blobs) {
    const start = offset + header.length;
    const end = start + size;
    if (
      !contents.subarray(offset, start).equals(header) ||
      contents[end] !== 10
    ) {
      throw Error(`Invalid Git blob response for ${sha}.`);
    }
    const blob = contents.toString("utf8", start, end);
    if (secrets.some((re) => re.test(blob))) flagged.push(objects.get(sha));
    offset = end + 1;
  }
  if (offset !== contents.length) throw Error("Unexpected Git blob response.");
}

const flagged = [];
const objectIds = [...objects.keys()];
const metadataBatchSize = 4096;
for (let start = 0; start < objectIds.length; start += metadataBatchSize) {
  const ids = objectIds.slice(start, start + metadataBatchSize);
  const metadata = git(["cat-file", "--batch-check"], {
    input: ids.join("\n") + "\n",
  })
    .trimEnd()
    .split("\n");
  if (metadata.length !== ids.length)
    throw Error("Incomplete Git object metadata.");

  let blobs = [];
  let batchBytes = 0;
  for (const [index, line] of metadata.entries()) {
    const [sha, type, length] = line.split(" ");
    const size = Number(length);
    if (sha !== ids[index] || !Number.isSafeInteger(size) || size < 0) {
      throw Error(`Invalid Git object metadata for ${ids[index]}.`);
    }
    if (type !== "blob") continue;

    const header = Buffer.from(line + "\n");
    const frameBytes = header.length + size + 1;
    if (size > maxGitOutput) {
      throw Error(`Git blob exceeds the audit read limit: ${objects.get(sha)}.`);
    }
    if (batchBytes + frameBytes > maxBlobBatchOutput) {
      scanBlobBatch(blobs, flagged);
      blobs = [];
      batchBytes = 0;
    }
    blobs.push({ sha, header, size });
    batchBytes += frameBytes;
  }
  scanBlobBatch(blobs, flagged);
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
