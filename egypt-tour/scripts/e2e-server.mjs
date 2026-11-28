import { spawn } from "node:child_process";
import { mkdir, appendFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const logPath = resolve(process.env.E2E_SERVER_LOG || "test-results/e2e-server.log");
if (!process.env.E2E_EMAIL_PREVIEW_FILE) throw new Error("The private E2E email preview bridge is required.");
const emailPreviewPath = resolve(process.env.E2E_EMAIL_PREVIEW_FILE);
await mkdir(dirname(logPath), { recursive: true });
await mkdir(dirname(emailPreviewPath), { recursive: true });
const nextBin = resolve("node_modules/next/dist/bin/next");
const child = spawn(process.execPath, [nextBin, "start", "--port", "3100"], { stdio: ["ignore", "pipe", "pipe"], env: process.env });
const previews = [];
let pending = "";
let writeQueue = Promise.resolve();

async function emitLine(line) {
  const matched = line.match(/\[local email preview\] (Verify|Password reset) ([^:\s]+): (https?:\/\/\S+)/);
  let safeLine = line;
  if (matched) {
    previews.push({ kind: matched[1], email: matched[2], url: matched[3] });
    await writeFile(emailPreviewPath, JSON.stringify(previews), { mode: 0o600 });
    safeLine = line.replace(matched[0], `[local email preview] ${matched[1]} ${matched[2]}: [token redacted]`);
  }
  process.stdout.write(`${safeLine}\n`);
  await appendFile(logPath, `${safeLine}\n`);
}

for (const stream of [child.stdout, child.stderr]) stream.on("data", (chunk) => {
  pending += chunk.toString();
  const lines = pending.split(/\r?\n/);
  pending = lines.pop() || "";
  for (const line of lines) writeQueue = writeQueue.then(() => emitLine(line));
});
const stop = () => child.kill("SIGTERM");
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
child.on("exit", async (code) => {
  if (pending) writeQueue = writeQueue.then(() => emitLine(pending));
  await writeQueue;
  process.exit(code ?? 0);
});
