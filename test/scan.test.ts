import { test } from "node:test";
import assert from "node:assert/strict";
import { extractVars } from "../src/scan.js";
import { scanText } from "../src/secrets.js";

test("extracts process.env and import.meta.env vars", () => {
  const src = `const a = process.env.API_URL; const b = process.env["DB_URL"]; const c = import.meta.env.VITE_KEY;`;
  assert.deepEqual(extractVars(src).sort(), ["API_URL", "DB_URL", "VITE_KEY"]);
});

test("ignores runtime built-ins", () => {
  assert.deepEqual(extractVars("if (process.env.NODE_ENV) {}"), []);
});

test("detects an AWS key", () => {
  const f = scanText("x.ts", "const k = 'AKIAABCDEFGHIJKLMNOP';");
  assert.equal(f.length, 1);
  assert.equal(f[0].rule, "AWS access key ID");
});

test("detects a Google API key", () => {
  const f = scanText("x.ts", "const k = 'AIzaSyD1234567890abcdefghijklmnopqrstuv';");
  assert.equal(f.length, 1);
  assert.equal(f[0].rule, "Google API key");
});

test("detects a Google API key ending in a hyphen", () => {
  // Built by concatenation so no key-shaped literal lands in the repo.
  const key = "AIza" + "A".repeat(34) + "-";
  const f = scanText("x.ts", `const k = '${key}';`);
  assert.equal(f.length, 1);
  assert.equal(f[0].rule, "Google API key");
});

test("does not match an over-long Google API key run", () => {
  // 36 characters after the prefix: longer than a real key, so no finding.
  const overLong = "AIza" + "A".repeat(36);
  assert.equal(scanText("x.ts", `const k = '${overLong}';`).length, 0);
  // A hyphen followed by more key characters is part of a longer run too.
  const dashRun = "AIza" + "A".repeat(34) + "-a";
  assert.equal(scanText("x.ts", `const k = '${dashRun}';`).length, 0);
});

test("no false positive on normal code", () => {
  assert.equal(scanText("x.ts", "const a = 1;").length, 0);
});

test("extracts destructured env vars", () => {
  const src = `const { A, B: renamed, C = "x" } = process.env; const { VITE_X } = import.meta.env;`;
  assert.deepEqual(extractVars(src).sort(), ["A", "B", "C", "VITE_X"]);
});
