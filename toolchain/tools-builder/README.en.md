# CtoolX Official Plugin Development Spec (Maintainer Guide)

[简体中文](README.md) | English

This directory is the **build-time isolation zone for official plugins**, located in `CtoolX-Plugins/toolchain/` and fully self-contained. The host (private kernel repo `CtoolX-Microkernel/packages/host`) and the shared library (public repo `CtoolX-SDK`) contain no tool business code; each plugin is a self-contained directory at `../../plugins/<id>/`, building into `../../catalog/plugins/<id>.html` (single-file HTML with all CSS/JS/images inlined) and `../../catalog/catalog.json` (with SHA-256).

> **Three-repository convention (important)**: This repository's `.github/workflows/catalog-pages.yml` invokes `builder/build.mjs` in this directory to build and deploy GitHub Pages. The official catalog URL is `https://blknemo.github.io/CtoolX-Plugins/catalog.json`. Shared dependencies `@ctoolx/plugin-api` and `@ctoolx/ui` come from `CtoolX-SDK`; the kernel repo may switch between public and private freely without affecting builds or plugin distribution here. The builder resolves dependencies from `toolchain/` and auto-discovers the plugin repository root — `CTOOLX_KERNEL_ROOT` / `CTOOLX_PLUGINS_ROOT` are only kept for backwards compatibility with older scripts.

New maintainers only need this guide to independently add, modify, group and publish plugins — no understanding of kernel internals required.

---

## 1. Layering and isolation (L3)

```
tools-builder/
├── builder/build.mjs      # catalog-driven builder: knows only the manifest protocol, no concrete tool names
├── builder/order.mjs      # menu layout defaults (category order / tool order / defaults) written into catalog.json
├── sdk/                   # plugin shared compat runtime ($ctool bridge, component registration, empty router, etc.)
├── (plugin sources live at repo root plugins/<id>/, 75 official plugins)
│   ├── manifest.json      # plugin manifest (build-time + runtime protocol)
│   ├── src/...            # business sources, shared cross-tool code copied into each plugin
│   └── i18n/{zh_CN,en}.json
├── _template/             # skeleton for a new plugin
└── generated/             # temporary build output (do not edit)
```

The builder's aliases for `/tools/` and `@/tools/` point **only to the current plugin directory**, so plugins cannot see each other's sources at build time or in source. If you need extra capabilities, declare them in `manifest.needs` instead of importing another plugin.

---

## 2. Two plugin forms

| Form | Location | Use case | Entry |
|---|---|---|---|
| **Official catalog plugin** | Repo root `plugins/<id>/` | Distributed via the public catalog, with version and SHA-256 verification | `node tools-builder/builder/build.mjs` |
| **Hand-written single-file HTML** | Extension UI: "Plugin Manager → My Plugins → Add" | Personal ad-hoc tools, quick validation | Write HTML directly and call host capabilities via `window.$ctool` |

Both share the same runtime path: `installCustomPlugin()` → keyed storage in `chrome.storage.local` → `applyAll()` → execution in the sandbox iframe.

---

## 3. `manifest.json` field protocol

Example from `plugins/base64-decoder/manifest.json`:

```json
{
  "id": "base64-decoder",
  "tool": "base64",
  "feature": "decoder",
  "order": 1,
  "directory": "base64",
  "component": "/tools/base64/Decoder.vue",
  "nameZh": "Base64 · 解码",
  "nameEn": "Base64 · Decoder",
  "description": "Base64",
  "category": "encryption",
  "categoryName": { "zh": "加解密/签名", "en": "Encryption / Signature" },
  "categories": ["encryption", "encoder_decoder"],
  "keywords": ["base64", "decoder", "Base64", "解码", "Decoder"],
  "search": ["base64", "decoder", "解码", "jiema", "jm"],
  "version": "1.0.0",
  "source": "ctool",
  "needs": {
    "serialize": false,
    "formatter": false,
    "polyfills": ["buffer", "process"]
  }
}
```

### Required and core fields

| Field | Description |
|---|---|
| `id` | Globally unique, matches `^[a-zA-Z][a-zA-Z0-9_-]*$`. Also the storage key, HTML filename and import/export primary key; **uppercase letters are allowed** (18 IDs from upstream Ctool such as `arm-armToHex` contain uppercase). |
| `tool` | **Logical tool group name**, determines menu grouping. Multiple plugins declaring the same `tool` merge into one tool with top tabs, matching upstream Ctool. Defaults to `id` (standalone group). |
| `feature` | **Feature name within a group**, determines tab label and last route segment. Defaults to `"default"`. |
| `order` | Tab sort order within a group (ascending); ties broken alphabetically by `feature`. Derived from upstream Ctool `_tools[tool].feature` indices; new plugins may choose freely. |
| `nameZh` / `nameEn` | Display names, convention **`Group · Feature`** (e.g. `Base64 · 解码` / `Base64 · Decoder`). The kernel splits on ` · ` to generate the tool name and tab label. |
| `toolName` / `toolNameEn` | Optional explicit override of the group display name; defaults to the part before ` · ` in `nameZh` / `nameEn`. |
| `directory` / `component` | Build-time entry: `/tools/<directory>/<Xxx>.vue`, relative to the current plugin's `src/`. |
| `category` | Category key (e.g. `encryption`, `conversion`, `check`, `generate`, `encoder_decoder`, `other`, `plugin`). All plugins in a group should declare the same category; the first one wins. |
| `categoryName` | Bilingual category display names `{zh, en}`; the kernel locale pack contains no domain category names, so menu category labels are driven entirely by this field. |
| `categories` | Additional categories for catalog filtering (a plugin can appear under multiple categories). |
| `keywords` / `search` | Search keywords and pinyin lookup terms, matched at runtime; **must be arrays of strings** (e.g. `["base64", "解码"]`). The kernel normalizes non-array values from catalogs, imported bundles and old storage (comma-splitting strings, ignoring other invalid values), but new plugins must declare arrays to avoid losing search terms. |
| `version` | Semantic version used by the catalog to detect updates. |
| `needs` | Build capability declaration, see Section 6. |

---

## 4. Menu aggregation rules (important)

This is the key convention that lets **sources stay finely split while the menu matches upstream** — read carefully before writing a plugin:

1. **Grouping key is `tool`**: kernel `applyAll()` groups all enabled plugins by `(record.tool || record.id)` and calls `registerRuntimeTool(tool, category, [feature1, feature2, ...])` once, reusing Ctool's native `Tool / Feature / Category` model.
2. **Tab order** is ascending `order`, ties broken alphabetically by `feature`. So `base64-encoder(order=0)` + `base64-decoder(order=1)` render as `Encode / Decode`, matching upstream.
3. **Legacy data upgrade**: plugin records written by older versions lack `tool`/`feature`/`order`; `registry.initialize()` fills them in by `id` from the configured public catalog and persists them. If the catalog is unreachable, it infers the uniform `<tool>-<feature>` rule shared by the 75 upstream IDs — no manual reinstall required.
4. **i18n injection rules**:
   - Multi-tab group: `tool_<tool>` ← group name (`toolName` or text before ` · ` in `name`), `tool_<tool>_<feature>` ← tab label (text after ` · `). Example: `tool_base64 = "Base64"`, `tool_base64_decoder = "解码"`.
   - Single-feature group: `tool_<tool>` ← full name (e.g. `tool_hash = "哈希(hash)"`), no tab row shown.
   - `tool_<id>` is also kept so strings can be looked up directly by plugin ID.
5. **On-demand install takes effect dynamically**: with only `base64-decoder` installed, the menu shows one `Base64` tool with no tab row; after installing `base64-encoder`, `Encode / Decode` tabs appear automatically. Uninstalling one removes its tab immediately.
6. **Route mapping**:
   - Single-feature: `/tool/plugin/<tool>`
   - Multi-tab: `/tool/plugin/<tool>/<feature>`
   `Content.vue` validates `operate.access` using `(tool, feature)`; `PluginHost.vue` calls `registry.resolvePluginRecord(tool, feature)` to find the actual plugin record and load its sandbox iframe.
7. **Custom grouping for hand-written plugins**: fill in "Tool group / Feature name" in the Add Plugin form to join an existing group, e.g. `tool = base64`, `feature = encoder`, `name = "Base64 · 编码"` merges with catalog plugins of the same group; leave blank for a standalone tool.
8. **Category order and "Favorites" (layout metadata, configured rather than sandbox plugins)**: the top level of `catalog.json` may deliver `categoryOrder` (category bar order), `categoryToolOrder` (tool order within each category), and `common` (default favorites), generated by `tools-builder/builder/order.mjs`; the kernel hardcodes no order.
   - The kernel only sorts **installed** tools according to this list; uninstalled tools never appear, preserving on-demand semantics.
   - "Favorites" sits first in the category bar as in upstream, following the drag order in "Settings → Favorite Tools"; once the user drags once, `ctoolx_common_customized` is written and later catalog `common` values no longer override personal preference.
   - To distribute a "layout pack", simply host a `catalog.json` with different `categoryOrder` / `common` — no kernel changes and no plugin code execution required.

> Naming convention: `nameZh`/`nameEn` must contain the ` · ` separator, otherwise the kernel cannot split out group and tab names (the whole string becomes the group name, and multiple tabs end up with duplicate names).

---

## 5. Add a new official plugin from scratch

Example: adding two features, `My Tool · Encode` and `My Tool · Decode`:

1. **Copy the skeleton** (run from the plugin repository root):
   ```bash
   cp -r toolchain/tools-builder/_template plugins/myTool-encoder
   cp -r toolchain/tools-builder/_template plugins/myTool-decoder
   ```
2. **Edit `manifest.json`**:
   - `id`: `myTool-encoder` / `myTool-decoder` (unique)
   - `tool`: both `myTool` (this is the grouping key)
   - `feature`: `encode` / `decode`; `order`: `0` / `1`
   - `nameZh`: `我的工具 · 编码` / `我的工具 · 解码`; `nameEn` correspondingly
   - `directory`: `myTool`; `component`: `/tools/myTool/Encoder.vue` / `Decoder.vue`
   - `category` and `categoryName` consistent; adjust `needs` as needed
3. **Write business components**: place at `src/myTool/Encoder.vue`, `Decoder.vue`. Copy shared cross-tool code into your plugin's `src/`; do not import another plugin directory.
4. **Write private i18n entries**: `i18n/zh_CN.json`, `i18n/en.json` containing only keys used by this plugin (common UI strings are injected by the builder from the shared locale pack).
5. **Single-plugin build self-check** (run under `toolchain/`, outputs HTML only, does not rewrite `catalog.json`):
   ```bash
   cd toolchain
   node tools-builder/builder/build.mjs --only=myTool-encoder,myTool-decoder
   ```
6. **Full rebuild and refresh catalog** (rewrites SHA-256 and grouping metadata for all plugins in `catalog/catalog.json`):
   ```bash
   cd toolchain
   node tools-builder/builder/build.mjs
   ```
   A full build of 75 plugins may trigger Node OOM on low-memory machines; build in batches and then generate `catalog.json` uniformly.

---

## 6. `needs` capabilities and sandbox constraints

| `needs` field | Effect |
|---|---|
| `serialize: true` | Switch to `compat-register-serialize.ts`, registering components such as `SerializeInput` |
| `formatter: true` | Do not apply the identity shim `compat-formatter.ts`; include the real formatting engine |
| `polyfills: [...]` | Inject `vite-plugin-node-polyfills` (e.g. `buffer`, `process`, `crypto`) |

The sandbox is an opaque-origin iframe of `sandbox.html`, therefore:

- **All CSS and JS must be inlined** (the builder does this; hand-written single-file HTML must write `<style>` / `<script>` itself); external JS/CSS/images will not load.
- **Workers must use inline Blobs**: `new URL('./worker', import.meta.url)` requests a nonexistent `/worker-*.js` inside the single-file sandbox; see `bcrypt` / `sign` for the Blob pattern.
- Host capabilities go through `window.$ctool`: `copy(text)`, `paste()`, `notify(msg, level)`, `storage.get/getAll/set/remove(key)` (namespaced by plugin ID), `openUrl(url)`, `proxyFetch({url, method, headers, body})`, `getTheme()`, `getLocale()`. **The authoritative interface, protocol envelope and `apiVersion` policy live in `@ctoolx/plugin-api`** (see `packages/plugin-api/README.en.md` in [CtoolX-SDK](https://github.com/blknemo/CtoolX-SDK)); this section only lists common items. The builder writes `apiVersion` for every catalog entry from the linked SDK contract version, and the kernel checks compatibility on install.
- **Online capabilities**: the sandbox has no extension host permissions, so cross-origin requests must go through `$ctool.proxyFetch` issued by the host, constrained by the intersection of the `domains` whitelist in `@ctoolx/ui` (`packages/ui/src/config-impl/proxy.ts`) and manifest `host_permissions` (currently only `armconverter.com`, `api.jdoodle.com`), without user cookies. Official plugins use `@/helper/proxy`, wired to this bridge by `sdk/compat-proxy.ts` at build time; when "Network Request Proxy" is enabled, the host uniformly adds the `Ctool-Proxy-Url` header and plugins need no changes.
- **History**: plugins use `@/store/action` / `@/helper/history`, written via `sdk/compat-storage.ts` to `tool_history_<tool>_<feature>`; the host bridge mirrors that key to the host history panel, so the History icon, badge, viewing and loading work automatically with no extra API.
- `localStorage` is unavailable in the opaque-origin sandbox; always use `$ctool.storage`.
- Plugin-private data lives in the host extension page's localStorage (key prefix `ctool_plugin_data_<id.length>_<id>_`, length prefix avoids cross-plugin key ambiguity); **plugin manifests and HTML sources live in `chrome.storage.local`**, so clearing browser cache does not lose them.

---

## 7. Release and acceptance checklist

1. Host `catalog/` statically (GitHub Pages / jsDelivr / your own server) and enter the `catalog.json` URL in Plugin Manager, then refresh the catalog.
2. Plugin distribution is **completely independent of kernel Releases**: plugins are always downloaded on demand from this repository's Pages catalog and persisted in `chrome.storage.local`. The kernel extension package (`ctoolx_chrome.zip`, built from `packages/host/dist` + `manifest.json`) contains **no plugin HTML**, and making the kernel repo private does not affect the plugin catalog.
3. Before committing:
   - [ ] `id` matches the regex and does not collide; `tool` / `feature` / `order` correct; both `nameZh` and `nameEn` contain ` · `
   - [ ] `categoryName` has both languages; `i18n/zh_CN.json` and `i18n/en.json` contain all keys used by the component
   - [ ] Output is a single inline `<script>` + `<style>`, zero external links; `catalog.json` `sha256` matches the actual HTML
   - [ ] Install the plugin from the catalog → menu grouping and tab order correct → test real input/output inside the sandbox
   - [ ] Verify menu tab behavior when only one feature of a group is installed, when both are installed, and after uninstalling one
   - [ ] Export plugin bundle → import plugin bundle, ensuring `tool` / `feature` / `order` survive
