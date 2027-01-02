# CtoolX 插件工具链（toolchain/）

本目录是从内核仓 `CtoolX-Microkernel` 抽离出来的**插件构建工具链**，自包含、可独立演进。插件库仓（本仓）的构建、CI、维护者协作**完全不依赖内核仓**——内核仓可以随时自由切换公有/私有。

## 目录结构

```text
toolchain/
├── package.json / pnpm-workspace.yaml / pnpm-lock.yaml   # workspace 根（与内核仓同构）
├── packages/
│   ├── ctool-core/          # 插件构建所需的共享源码子集 + 构建依赖（vite/vue/组件库…）
│   │   └── src/             # components、helper、store、event、directive、i18n、statics…
│   ├── ctool-config/        # 共享配置包（tsup 构建）
│   ├── ctool-adapter/       # 平台运行时薄壳（base/chrome/edge/firefox/tauri/utools/web）
│   └── ctool-site/          # 仅为保持 workspace 结构与 lockfile 一致而保留
└── tools-builder/
    ├── builder/             # build.mjs：目录驱动插件构建器（产出 catalog/plugins/<id>.html）
    ├── sdk/                 # 插件兼容运行时（$ctool 桥、组件注册、serialize/editor 组件）
    └── _template/           # 新插件骨架模板
```

## 为什么这样切分

- 插件运行在扩展 `sandbox.html` 的独立 iframe 中，只通过 `window.$ctool` 调用宿主能力。构建期把宿主 API 替换为 `sdk/` 兼容层，因此**插件产物不包含内核宿主实现**；
- 真正需要私有的内核部分（扩展后台、沙箱宿主、bridge、插件管理器）不在本目录；
- 两个稳定契约对接内核：`window.$ctool` 桥接口、catalog.json 的 `format`/`version` 字段。内核升级与本仓发版互不依赖。

## 维护者使用

```bash
# 首次（一次性）
cd toolchain
pnpm install --frozen-lockfile   # 与内核仓同一份 lockfile，依赖版本逐位一致
pnpm run initialize              # 构建 ctool-config / ctool-adapter 等 workspace 包
cd ..

# 构建单个插件自检（不改 catalog.json）
node toolchain/tools-builder/builder/build.mjs --only=<plugin-id>

# 模拟 CI 增量合并
node toolchain/tools-builder/builder/build.mjs --only=<plugin-id> --merge-catalog

# 全量重建 + 重写 catalog.json（CI 迁移/发布用）
node toolchain/tools-builder/builder/build.mjs --prune
```

builder 会自动发现本仓路径（`toolchain/` 上一级即插件库仓根）；`CTOOLX_KERNEL_ROOT` / `CTOOLX_PLUGINS_ROOT` 环境变量仍可显式覆盖，行为向后兼容。

## 可复现性约定

- **依赖版本**：以本目录 `pnpm-lock.yaml` 为准（CI 使用 `--frozen-lockfile`）。升级依赖属于工具链变更，重建的插件 SHA-256 会随 PR 更新到 catalog.json；
- **换行符**：本仓已用 `.gitattributes` 强制 LF；builder 也会在产物内把 CSS 归一化为 LF。JS 由 esbuild 转译时自动归一化；
- **平台 tsconfig**：`packages/ctool-core` 与本目录根的 `tsconfig.json` 参与 esbuild 编译决策（如 `useDefineForClassFields`），**不可删除**，否则类字段降级策略改变会导致产物漂移；
- 产物字节级一致性已验证：本工具链对全部 74 个插件的构建产物与迁移前 catalog 的 SHA-256 完全一致。

## 从内核仓同步

工具链源码以本目录为准。若内核侧修改了插件共享的组件/兼容层，需要把对应文件同步回 `toolchain/packages/ctool-core/src` 或 `toolchain/tools-builder/sdk`（这是有意保留的手动环节：内核可以私有演进，只要不动这两个稳定契约，不同步也不影响线上插件）。
