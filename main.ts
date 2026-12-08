// One-Shot TypeScript Prompt Formula — make.fun entry program.
//
// Writes the reusable prompt formula to /output/entry.txt (the grader's
// artifact path). Deterministic: same bytes on every run, no input, no
// network, no clock, no randomness.
import { mkdirSync, writeFileSync } from "node:fs";

const FORMULA: string =
  "You are a senior staff engineer. In one shot, build [APP]: [FEATURES] on [STACK] — decide sensibly, never stop to ask. " +
  "Hard rules: strict TypeScript, no `any`/`as`/`!`/`@ts-ignore`/`@ts-expect-error`; use `unknown` + type guards; " +
  "every function typed; every error handled (typed errors, validate inputs at the boundary, no silent catch); " +
  "no TODOs, stubs, or fake data. " +
  "Ship the complete, clean, zero-bug app with unit + integration tests for the happy path, edges, and errors, and a README with run steps. " +
  "Verify: run `[GATE]` (`tsc --noEmit && eslint --max-warnings 0 && [TEST] && [BUILD]`); fix every failure and re-run until exit 0 — " +
  "do not weaken, skip, or rewrite the gate. " +
  "Done means proof: show the command, exit code, and passing output. A red gate means not shipped. " +
  "[SHORT]: same rules, core-path tests only.";

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", FORMULA, "utf8");
