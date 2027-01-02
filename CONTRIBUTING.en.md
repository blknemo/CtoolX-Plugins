# Maintainer Guide: Add Only Your Plugin

[简体中文](CONTRIBUTING.md) | English

This repository uses L3 build-time isolation: each plugin lives in its own directory, cannot see other plugins' sources, and requires no changes to the kernel or the public catalog.

This repository **ships its own plugin toolchain** (`toolchain/`); building and local self-checks do not need the kernel repo `CtoolX-Microkernel` — the kernel repo can switch between public and private freely without affecting collaboration here.

The host capabilities available to plugins (`window.$ctool`), manifest fields and the meaning of `apiVersion` are defined in the contract package `@ctoolx/plugin-api` in [CtoolX-SDK](https://github.com/blknemo/CtoolX-SDK) (`packages/plugin-api/README.en.md`). This repo's `toolchain/` is merely a consumer of that contract (the shared UI/utility library lives in `packages/ui` of the same repo).

## 1. Fork and touch only your directory

1. Fork `blknemo/CtoolX-Plugins` to your account, clone it, and add an `upstream` remote pointing to the main repo;
2. Copy the skeleton from `toolchain/tools-builder/_template/` into `plugins/<plugin-id>/`;
3. **Modify only files under `plugins/<plugin-id>/`** — do not edit `catalog/` (CI-generated), other plugin directories, `toolchain/`, or workflows.

## 2. Fill in `manifest.json`

Key fields (full field protocol in `toolchain/tools-builder/README.en.md`):

| Field | Meaning |
|---|---|
| `id` | Unique plugin ID, starts with a letter, only letters/digits/`_`/`-` |
| `tool` / `feature` / `order` | Menu groups by `tool`; tabs within a group ordered by `order` |
| `nameZh` / `nameEn` | Recommended format `Group · Feature` |
| `category` / `categoryName` | Category ID and bilingual display names |
| `keywords` / `search` | **Must be arrays of strings** (objects or numbers crash search) |
| `needs` | Build capabilities: `serialize`, `formatter`, `polyfills` |
| `component` | Component entry, e.g. `/tools/myTool/Encoder.vue` |

## 3. Local self-check

The builder lives in this repo's `toolchain/`. Install toolchain dependencies once:

```bash
cd toolchain
pnpm install --frozen-lockfile   # installs build deps incl. CtoolX-SDK tag dependencies
cd ..
```

Then build your plugin to verify (in embedded mode the builder auto-discovers this repo's paths, no environment variables needed):

```bash
node toolchain/tools-builder/builder/build.mjs --only=<plugin-id>
```

This only generates `catalog/plugins/<plugin-id>.html` without rewriting `catalog.json`. To simulate CI's incremental merge, add `--merge-catalog` (updates local `catalog.json`; **do not include `catalog/` changes in your PR** — CI generates them):

```bash
node toolchain/tools-builder/builder/build.mjs --only=<plugin-id> --merge-catalog
```

Checklist:
- Sources do not import other plugin directories (copy shared cross-tool code into your own `src/`);
- Output is a single inline `<script>` + `<style>` with zero external links; Workers use inline Blobs;
- Cross-origin requests go through `window.$ctool.proxyFetch` (must be in the kernel whitelist), never direct `fetch`;
- Both Chinese and English i18n keys are complete; menu grouping and tab order are correct; verify real input/output inside the sandbox.

## 4. Open a PR

- PR contains changes only in `plugins/<plugin-id>/`;
- `.github/CODEOWNERS` automatically adds the corresponding maintainer as reviewer;
- CI does five things: detect changed IDs → build only those plugins → incrementally merge `catalog.json` and compute SHA-256 → verify catalog integrity then deploy Pages → **commit the generated `catalog/` back to `main`** (so the next PR's incremental baseline never drifts back to an old catalog);
- If any plugin fails to build, CI exits non-zero and blocks deployment without affecting already-published plugins.

## 5. Delete or rename a plugin

Delete `plugins/<plugin-id>/` and open a PR; CI's `--prune` removes the corresponding `catalog.json` entry and HTML. Changing `id` is equivalent to "delete old ID + add new ID" — do not rename the directory without updating `manifest.json`.
