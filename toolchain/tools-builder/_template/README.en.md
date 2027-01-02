# Plugin Template · Quick Start

[简体中文](README.md) | English

See [`../README.md`](../README.en.md) for the full protocol and menu grouping rules.

Copy the entire `_template/` directory into **this repository** at `plugins/<your-plugin-id>/`, then update 4 places:

1. `manifest.json`: `id`, `tool`, `feature`, `order`, `nameZh` / `nameEn` (format `Group · Feature`), `directory`, `component`, `category` / `categoryName`.
   - To merge into an existing tool group: use the same `tool` value and a distinct `feature`; `order` controls tab order.
   - To stand alone as a tool: leave `tool` and `feature` empty (or remove them) and set `order` to 0.
2. `src/myPlugin/Demo.vue`: replace with your business component (split into multiple files as needed, all under your plugin's own `src/`).
3. `i18n/zh_CN.json` and `i18n/en.json`: add every `$t(...)` key used by your component, with matching Chinese and English entries.
4. Build self-check (run from this repository root; the toolchain is embedded, no environment variables needed):
   ```bash
   # First time: initialize the toolchain (one-off)
   cd toolchain && pnpm install --frozen-lockfile && pnpm run initialize && cd ..

   # Build your plugin
   node toolchain/tools-builder/builder/build.mjs --only=<your-plugin-id>
   ```
   Output: `catalog/plugins/<id>.html`.

Inside the sandbox you can only call host capabilities via `window.$ctool`. Do not use external resource links or `new URL('./worker', import.meta.url)`.
