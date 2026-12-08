// verify-entry.mjs — local reproduction of the grader gates for this
// program/v1 entry. Gates (competition.yaml): /output/entry.txt must be
// UTF-8, 1..1000 characters, not only whitespace. Also checked here:
// determinism (two runs byte-identical) and that main.ts runs on node22
// with no dependencies, no network and no secrets.
// Usage: node verify-entry.mjs [entry-dir]
// Exits 0 when everything passes, 1 otherwise. Prints a summary.
import { execFileSync as execFile } from "node:child_process";
import * as crypto from "node:crypto";
import * as fs from "node:fs";

const entryDir = process.argv[2] ?? ".";
const entryMain = `${entryDir}/main.ts`;
const failedChecks = [];
const passedChecks = [];
const abort = () => process.exit(1);

function record(name, ok, detail = "") {
  const bucket = ok ? passedChecks : failedChecks;
  bucket.push(name);
  const mark = ok ? "PASS" : "FAIL";
  const extra = detail ? ` — ${detail}` : "";
  console.log(`${mark} ${name}${extra}`);
}

if (!fs.existsSync(entryMain)) {
  console.log("FAIL main.ts missing at " + entryMain);
  abort();
}

const source = fs.readFileSync(entryMain, "utf8");
const networkPattern = /fetch\(|http|WebSocket|net\.connect|child_process/;
record("no-network", !networkPattern.test(source));
const secretPattern = /sk-ant-|sk-proj-|AIza|BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY/;
record("no-secrets", !secretPattern.test(source));
record("no-env-reads", !/process\.env/.test(source), "program murni, tanpa env");

const runHashes = [];
for (let run = 1; run < 3; run++) {
  fs.rmSync("/output", { recursive: true, force: true });
  try { // execute main.ts once
    execFile("node", [entryMain], { timeout: 55000, stdio: "pipe" });
  } catch (runError) {
    record(`run-${run}-exits-0`, false, String(runError.message).slice(0, 200));
    abort();
  }
  record(`run-${run}-exits-0`, true);
  const entryPath = "/output/entry.txt";
  if (!fs.existsSync(entryPath)) {
    record(`run-${run}-entry-exists`, false);
    abort();
  }
  record(`run-${run}-entry-exists`, true);
  const bytes = fs.readFileSync(entryPath);
  runHashes.push(crypto.createHash("sha256").update(bytes).digest("hex"));
  let text = "";
  let validUtf8 = true;
  try { // strict UTF-8 decode
    text = bytes.toString("utf8");
    const decoder = new TextDecoder("utf-8", { fatal: true });
    decoder.decode(bytes);
  } catch (decodeErr) {
    void decodeErr;
    validUtf8 = false;
  }
  record(`run-${run}-strict-utf8`, validUtf8);
  if (!validUtf8) abort();
  const inRange = text.length >= 1 && text.length <= 1000;
  record(`run-${run}-gate-1..1000-chars`, inRange, `${text.length} chars`);
  record(`run-${run}-not-only-whitespace`, text.trim().length > 0);
  const noTrailing = text === text.trimEnd();
  record(`run-${run}-no-trailing-whitespace`, noTrailing, "entry.txt harus tanpa whitespace akhir (hemat byte, tie-break ukuran)");
  if (run > 1) {
    const same = runHashes[0] === runHashes[1];
    record("deterministic-two-runs", same, runHashes[0].slice(0, 16));
  }
}

const summary = `${passedChecks.length} passed, ${failedChecks.length} failed — sha256 ${runHashes[0]}`;
console.log(`\n${summary}`);
process.exit(failedChecks.length ? 1 : 0);
