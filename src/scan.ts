import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const IGNORE_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", ".netlify", "coverage"]);
const EXTENSIONS = new Set([".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".vue", ".svelte", ".astro"]);

// process.env.FOO, process.env["FOO"], import.meta.env.FOO
const PATTERNS: RegExp[] = [
  /process\.env\.([A-Za-z_][A-Za-z0-9_]*)/g,
  /process\.env\[\s*["'`]([A-Za-z_][A-Za-z0-9_]*)["'`]\s*\]/g,
  /import\.meta\.env\.([A-Za-z_][A-Za-z0-9_]*)/g,
];

// const { A, B: renamed, C = "x" } = process.env
const DESTRUCTURE = /\{([^}]*)\}\s*=\s*(?:process\.env|import\.meta\.env)\b/g;

// Built-ins that are set by runtimes, not by the user.
const BUILTINS = new Set(["NODE_ENV", "MODE", "DEV", "PROD", "SSR", "BASE_URL"]);

export function extractVars(source: string): string[] {
  const found = new Set<string>();
  for (const re of PATTERNS) {
    for (const m of source.matchAll(re)) found.add(m[1]);
  }
    for (const m of source.matchAll(DESTRUCTURE)) {
    for (const part of m[1].split(",")) {
      const name = part.trim().split(/[:=]/)[0].trim();
      if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) found.add(name);
    }
  }
  return [...found].filter((v) => !BUILTINS.has(v));
}

export function walk(dir: string, files: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (IGNORE_DIRS.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, files);
    else if (EXTENSIONS.has(extname(name))) files.push(full);
  }
  return files;
}

/** Returns a map of variable name -> files that use it. */
export function scanDir(dir: string): Map<string, string[]> {
  const usage = new Map<string, string[]>();
  for (const file of walk(dir)) {
    for (const v of extractVars(readFileSync(file, "utf8"))) {
      usage.set(v, [...(usage.get(v) ?? []), file]);
    }
  }
  return usage;
}
