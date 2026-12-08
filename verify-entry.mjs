// verify-entry.mjs — reproduksi kondisi grader untuk program/v1 ini.
// Gate (dari competition.yaml): /output/entry.txt UTF-8, 1..1000 karakter,
// bukan hanya whitespace. Plus: determinisme (dua run byte-identik),
// main.ts jalan di node22 tanpa dependensi, tanpa network, tanpa secret.
// Usage: node verify-entry.mjs [path-ke-dir-entry]
// Exit 0 bila semua lolos, 1 bila ada yang gagal. Tulis ringkasan ke stdout.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync } from "node:fs";

const dir = process.argv[2] ?? ".";
const main = `${dir}/main.ts`;
const fails = [];
const passes = [];
function check(name, ok, detail = "") {
  (ok ? passes : fails).push(name);
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
}

if (!existsSync(main)) {
  console.log("FAIL main.ts missing");
  process.exit(1);
}
const src = readFileSync(main, "utf8");
check("no-network", !/fetch\(|http|WebSocket|net\.connect|child_process/.test(src));
check("no-secrets", !/sk-ant-|sk-proj-|AIza|BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY/.test(src));
check("no-env-reads", !/process\.env/.test(src), "program murni, tanpa env");

const hashes = [];
for (let run = 1; run <= 2; run++) {
  rmSync("/output", { recursive: true, force: true });
  try {
    execFileSync("node", [main], { timeout: 55000, stdio: "pipe" });
  } catch (e) {
    check(`run-${run}-exits-0`, false, String(e.message).slice(0, 200));
    process.exit(1);
  }
  check(`run-${run}-exits-0`, true);
  if (!existsSync("/output/entry.txt")) {
    check(`run-${run}-entry-exists`, false);
    process.exit(1);
  }
  check(`run-${run}-entry-exists`, true);
  const buf = readFileSync("/output/entry.txt");
  hashes.push(createHash("sha256").update(buf).digest("hex"));
  let text = null;
  try {
    text = buf.toString("utf8");
    new TextDecoder("utf-8", { fatal: true }).decode(buf);
    check(`run-${run}-strict-utf8`, true);
  } catch {
    check(`run-${run}-strict-utf8`, false);
    process.exit(1);
  }
  check(`run-${run}-gate-1..1000-chars`, text.length >= 1 && text.length <= 1000, `${text.length} chars`);
  check(`run-${run}-not-only-whitespace`, text.trim().length > 0);
  check(`run-${run}-no-trailing-whitespace`, text === text.trimEnd(), "entry.txt harus tanpa whitespace akhir (hemat byte, tie-break ukuran)");
  if (run === 2) {
    check("deterministic-two-runs", hashes[0] === hashes[1], hashes[0].slice(0, 16));
  }
}
console.log(`\n${passes.length} passed, ${fails.length} failed — sha256 ${hashes[0]}`);
process.exit(fails.length ? 1 : 0);
