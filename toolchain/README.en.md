# CtoolX Plugin Toolchain (`toolchain/`)

[简体中文](README.md) | English

This directory is the **self-contained plugin build toolchain** bundled with `CtoolX-Plugins`. Plugin builds, CI and maintainer collaboration **do not depend on the kernel repo at all** — the kernel repo can freely switch between public and private.

The shared layer (plugin contract `@ctoolx/plugin-api` and shared UI/utility library `@ctoolx/ui`) comes from [CtoolX-SDK](https://github.com/blknemo/CtoolX-SDK), pinned in this directory's `package.json` via GitHub tag + subdirectory dependencies:

```jsonc
"@ctoolx/plugin-api": "git+https://github.com/blknemo/CtoolX-SDK.git#v1.1.3&path:/packages/plugin-api",
"@ctoolx/ui": "git+https://github.com/blknemo/CtoolX-SDK.git#v1.1.3&path:/packages/ui"
```

## Directory structure

```text
toolchain/
├── package.json / pnpm-workspace.yaml / pnpm-lock.yaml / tsconfig.json
└── tools-builder/
    ├── builder/             # build.mjs: catalog-driven plugin builder (outputs catalog/plugins/<id>.html)
    ├── sdk/                 # plugin compatibility runtime ($ctool bridge, component registration, serialize/editor)
    └── _template/           # skeleton for new plugins
```

This directory carries no kernel source copies: shared components / helpers / store / i18n / config model all come from `@ctoolx/ui` (installed at `toolchain/node_modules/@ctoolx/ui`), and the platform runtime is injected as a sandbox shim on the first line of every plugin entry by `tools-builder/sdk/install-platform.ts`.

## Why this split

- Plugins run in an isolated iframe of the extension's `sandbox.html` and call host capabilities only through `window.$ctool`. At build time, host APIs are replaced by the `sdk/` compatibility layer, so **plugin outputs contain no kernel host implementation**;
- The genuinely private kernel parts (extension background, sandbox host, bridge, plugin manager, platform adapters) stay in the kernel repo;
- All integration with the kernel comes from `@ctoolx/plugin-api` (in the shared repo): the typed host bridge in `sdk/`, the catalog `format`/`version` and plugin `apiVersion` written by `build.mjs` all import from it instead of duplicating definitions. Kernel upgrades and plugin releases are independent.

## Maintainer usage

```bash
# First time (one-off)
cd toolchain
pnpm install --frozen-lockfile   # pull SDK tag dependencies and lock versions

# Build one plugin for self-check (does not change catalog.json)
node toolchain/tools-builder/builder/build.mjs --only=<plugin-id>

# Simulate CI incremental merge
node toolchain/tools-builder/builder/build.mjs --only=<plugin-id> --merge-catalog

# Full rebuild + rewrite catalog.json (CI migration / release)
node toolchain/tools-builder/builder/build.mjs --prune
```

The builder auto-discovers this repo's paths (`toolchain/`'s parent is the plugin repository root); `CTOOLX_KERNEL_ROOT` / `CTOOLX_PLUGINS_ROOT` remain available as explicit overrides for backwards compatibility.

## Reproducibility rules

- **Dependency versions**: governed by `pnpm-lock.yaml` (CI uses `--frozen-lockfile`), which resolves to fixed tags of the shared repo. Upgrading dependencies or the SDK tag is a toolchain change, and rebuilt plugin SHA-256 values are updated in `catalog.json` by the PR;
- **Line endings**: `.gitattributes` enforces LF; the builder also normalizes CSS to LF in outputs, and esbuild normalizes JS automatically;
- **Platform tsconfig**: the root `tsconfig.json` of this directory and the sources inside `@ctoolx/ui` affect esbuild compilation decisions (e.g. `useDefineForClassFields`), and **must not be deleted**, otherwise class-field downleveling changes and outputs drift;
- Byte-for-byte reproducibility has been verified: this toolchain's outputs for all plugins matched the pre-migration catalog SHA-256 values exactly.

## Extending the toolchain

Send changes to shared components / helpers / config models to `packages/ui` in [CtoolX-SDK](https://github.com/blknemo/CtoolX-SDK), publish a new tag, then bump the reference in this repo's `package.json` and rebuild. Code that only serves plugin building (builder, sdk shims, template) stays in this directory.
