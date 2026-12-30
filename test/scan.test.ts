import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { extractVars, scanDir } from "../src/scan.js";
import { scanText } from "../src/secrets.js";

test("extracts process.env and import.meta.env vars", () => {
  const src = `const a = process.env.API_URL; const b = process.env["DB_URL"]; const c = import.meta.env.VITE_KEY;`;
  assert.deepEqual(extractVars(src).sort(), ["API_URL", "DB_URL", "VITE_KEY"]);
});

test("scans env usage in Svelte scripts and Astro frontmatter", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "envguard-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const svelte = join(dir, "App.svelte");
  const astro = join(dir, "Page.astro");
  writeFileSync(svelte, "<script>const api = import.meta.env.VITE_API_URL;</script>");
  writeFileSync(astro, "---\nconst site = import.meta.env.PUBLIC_SITE_URL;\n---\n");

  const usage = scanDir(dir);
  assert.deepEqual(usage.get("VITE_API_URL"), [svelte]);
  assert.deepEqual(usage.get("PUBLIC_SITE_URL"), [astro]);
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

test("no false positive on normal code", () => {
  assert.equal(scanText("x.ts", "const a = 1;").length, 0);
});

test("extracts destructured env vars", () => {
  const src = `const { A, B: renamed, C = "x" } = process.env; const { VITE_X } = import.meta.env;`;
  assert.deepEqual(extractVars(src).sort(), ["A", "B", "C", "VITE_X"]);
});
