# envguard

Catch missing, unused, and leaked environment variables **before** they break your deploy.

`.env` drift between laptops, CI, and hosting is a classic cause of "works on my machine". envguard scans your source for `process.env.X` / `import.meta.env.X`, compares it with your `.env.example`, and fails your CI if they disagree or a secret is committed.

[![npm](https://img.shields.io/npm/v/@tatendalanceganyani/envguard)](https://www.npmjs.com/package/@tatendalanceganyani/envguard)

## Install

```bash
npm install --save-dev @tatendalanceganyani/envguard
# or run once
npx @tatendalanceganyani/envguard
```

## Usage

```bash
npx envguard                  # scan current directory
npx envguard ./apps/web       # scan a specific directory
npx envguard --example .env.sample
npx envguard --json           # machine-readable output
npx envguard --no-unused      # don't fail on unused variables
```

Example output:

```
✖ missing in .env.example: STRIPE_KEY
✖ unused: OLD_FLAG
✖ possible secret (AWS access key ID) at src/config.ts:4
```

Exit code is `1` if anything is found, `0` otherwise, so it drops straight into CI:

```yaml
- run: npx envguard
```

## Monorepos

Run envguard once per package from the repository root. Each scan compares
the code in that directory with its own `.env.example`. A variable used by
`web` cannot hide an unused entry in `api`.

```bash
npx envguard ./packages/web
npx envguard ./packages/api
```

The `--example` path is relative to the scanned directory. For example,
`npx envguard ./packages/api --example .env.sample` reads
`packages/api/.env.sample`.

For GitHub Actions, install envguard at the repository root and commit
the updated `package.json` and `package-lock.json`:

```bash
npm install --save-dev @tatendalanceganyani/envguard
```

This matrix reports both results even if one package fails. Replace
`web` and `api` with your package directories.

```yaml
name: Check package environments
on: [push, pull_request]
jobs:
  envguard:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        package: [web, api]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx envguard ./packages/${{ matrix.package }}
```

## What it checks

| Check | Meaning |
|---|---|
| Missing | Variable used in code but absent from `.env.example` |
| Unused | Variable in `.env.example` that no code reads |
| Secrets | Likely API keys/tokens committed in source files |

Scanned: `.js .jsx .ts .tsx .mjs .cjs .vue .svelte`. Ignored: `node_modules`, `.git`, `dist`, `build`, `.next`.

## Programmatic API

```ts
import { check } from "@tatendalanceganyani/envguard";
const result = check("./my-project");
console.log(result.missing, result.unused, result.secrets);
```

## Roadmap

- [ ] `envguard.config.json` (ignore lists, custom example path, custom secret rules)
- [ ] `.envignore` support
- [ ] Destructured env access (`const { A } = process.env`)
- [ ] Schema validation (required vs optional, types)
- [ ] Generate TypeScript types for env vars
- [ ] Official GitHub Action
- [ ] Framework detectors (Vite `VITE_`, Next.js `NEXT_PUBLIC_`)
- [ ] Netlify / Vercel config checks
- [ ] Monorepo support
- [ ] Plugin API

See the [issues](../../issues) for starter tasks labelled `good first issue`.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
