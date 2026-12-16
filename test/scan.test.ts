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
  const fakeGoogleKey = "AIza" + "SyD12345678901234567890123456789012";
  const f = scanText("x.ts", `const k = '${fakeGoogleKey}';`);
  assert.equal(f.length, 1);
  assert.equal(f[0].rule, "Google API key");
});

test("no false positive on normal code", () => {
  assert.equal(scanText("x.ts", "const a = 1;").length, 0);
});

test("extracts destructured env vars", () => {
  const src = `const { A, B: renamed, C = "x" } = process.env; const { VITE_X } = import.meta.env;`;
  assert.deepEqual(extractVars(src).sort(), ["A", "B", "C", "VITE_X"]);
});
