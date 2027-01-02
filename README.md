# CtoolX-Plugins · 公共插件库

作者：Nemo。插件源码基于 [baiy/Ctool](https://github.com/baiy/Ctool)（MIT）编译而来，保留上游版权声明（见 [LICENSE](./LICENSE)）。

本仓库只存放 CtoolX 的插件源码与编译产物，**与内核代码完全分离**。

- 公共目录地址（GitHub Pages）：`https://blknemo.github.io/CtoolX-Plugins/catalog.json`
- 国内加速镜像（jsDelivr）：`https://cdn.jsdelivr.net/gh/blknemo/CtoolX-Plugins@main/catalog/catalog.json`

在 CtoolX 扩展「插件管理 → 插件库地址」填入上述任一地址即可浏览、按需安装并校验 SHA-256。已安装插件常驻本地，断网或目录暂时不可达时仍可使用。

## 目录结构

```text
plugins/<plugin-id>/   # 每个插件独立目录：manifest.json + src/ + i18n/
catalog/               # 由 CI 生成并静态托管：catalog.json + plugins/*.html
toolchain/             # 插件工具链（自包含）：builder + sdk + 构建依赖 workspace
.github/workflows/     # catalog-pages.yml：增量构建 + 部署 Pages
.github/CODEOWNERS     # 按插件目录指派 reviewer
```

## 新增插件

见 [CONTRIBUTING.md](./CONTRIBUTING.md)。维护者只需提交 `plugins/<你的插件ID>/`，不需要接触内核代码，也不需要手动修改 `catalog.json`（CI 自动生成并校验 SHA-256）。

## 与内核仓的关系

插件工具链（`tools-builder/builder`、`tools-builder/sdk`、`tools-builder/_template` 及构建所需的 `packages/ctool-core` 构建依赖 workspace）已整体迁入本仓 `toolchain/` 目录，**本仓 CI 完全自包含，不依赖内核仓**。

内核仓 `blknemo/CtoolX-Microkernel` 只负责扩展宿主本身（沙箱、`$ctool` 桥、插件管理器），可以随时自由切换公有/私有，不影响本仓的构建、上架与协作。工具链协议（manifest 字段、`needs` 能力、`window.$ctool` 桥接口）以本仓 `toolchain/tools-builder/README.md` 为准；内核升级仅通过 catalog.json 的 `format`/`version` 字段与插件协商，**内核发版与本仓上架互不依赖**。
