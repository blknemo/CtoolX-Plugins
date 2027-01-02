# CtoolX 插件工具链（toolchain/）

简体中文 | [English](README.en.md)

本目录是插件库仓（CtoolX-Plugins）自带的**插件构建工具链**，自包含、可独立演进。插件构建、CI 与维护者协作**完全不依赖内核仓**——内核仓可以随时自由切换公有/私有。

公共层（插件契约 `@ctoolx/plugin-api` 与共享 UI/工具库 `@ctoolx/ui`）统一来自公共仓 [CtoolX-SDK](https://github.com/blknemo/CtoolX-SDK)，本目录的 `package.json` 以 GitHub tag + 子目录方式锁定：

```jsonc
"@ctoolx/plugin-api": "git+https://github.com/blknemo/CtoolX-SDK.git#v1.1.3&path:/packages/plugin-api",
"@ctoolx/ui": "git+https://github.com/blknemo/CtoolX-SDK.git#v1.1.3&path:/packages/ui"
```

## 目录结构

```text
toolchain/
├── package.json / pnpm-workspace.yaml / pnpm-lock.yaml / tsconfig.json
└── tools-builder/
    ├── builder/             # build.mjs：目录驱动插件构建器（产出 catalog/plugins/<id>.html）
    ├── sdk/                 # 插件兼容运行时（$ctool 桥、组件注册、serialize/editor 组件）
    └── _template/           # 新插件骨架模板
```

本目录不再携带任何内核源码副本：components / helper / store / i18n / 配置模型等公共代码全部来自 `@ctoolx/ui`（装在 `toolchain/node_modules/@ctoolx/ui`），平台运行时由 `tools-builder/sdk/install-platform.ts` 在插件入口第一行注入沙箱垫片。

## 为什么这样切分

- 插件运行在扩展 `sandbox.html` 的独立 iframe 中，只通过 `window.$ctool` 调用宿主能力。构建期把宿主 API 替换为 `sdk/` 兼容层，因此**插件产物不包含内核宿主实现**；
- 真正需要私有的内核部分（扩展后台、沙箱宿主、bridge、插件管理器、平台适配器）在内核仓；
- 与内核的对接统一来自 `@ctoolx/plugin-api`（公共仓内）：`sdk/` 里的类型化宿主桥、`build.mjs` 写入的 catalog `format`/`version` 与插件 `apiVersion` 都从它 import，不再各写一份。内核升级与本仓发版互不依赖。

## 维护者使用

```bash
# 首次（一次性）
cd toolchain
pnpm install --frozen-lockfile   # 拉取 SDK tag 依赖并锁定版本

# 构建单个插件自检（不改 catalog.json）
node toolchain/tools-builder/builder/build.mjs --only=<plugin-id>

# 模拟 CI 增量合并
node toolchain/tools-builder/builder/build.mjs --only=<plugin-id> --merge-catalog

# 全量重建 + 重写 catalog.json（CI 迁移/发布用）
node toolchain/tools-builder/builder/build.mjs --prune
```

builder 会自动发现本仓路径（`toolchain/` 上一级即插件库仓根）；`CTOOLX_KERNEL_ROOT` / `CTOOLX_PLUGINS_ROOT` 环境变量仍可显式覆盖，行为向后兼容。

## 可复现性约定

- **依赖版本**：以本目录 `pnpm-lock.yaml` 为准（CI 使用 `--frozen-lockfile`），其中解析到公共仓的固定 tag；升级依赖或升级 SDK tag 属于工具链变更，重建的插件 SHA-256 会随 PR 更新到 catalog.json；
- **换行符**：本仓已用 `.gitattributes` 强制 LF；builder 也会在产物内把 CSS 归一化为 LF。JS 由 esbuild 转译时自动归一化；
- **平台 tsconfig**：本目录根的 `tsconfig.json` 与 `@ctoolx/ui` 包内源码参与 esbuild 编译决策（如 `useDefineForClassFields`），**不可删除**，否则类字段降级策略改变会导致产物漂移；
- 产物字节级一致性已验证：本工具链对全部插件的构建产物与迁移前 catalog 的 SHA-256 完全一致（见工作日志）。

## 扩展工具链时

共享组件 / helper / 配置模型的修改请提交到公共仓 [CtoolX-SDK](https://github.com/blknemo/CtoolX-SDK) 的 `packages/ui`，发新 tag 后在本仓 `package.json` 升级引用并重建；只服务插件构建的代码（builder、sdk 垫片、模板）留在本目录。
