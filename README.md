# CtoolX-Plugins · 公共插件库

简体中文 | [English](README.en.md)

作者：Nemo。插件源码基于 [baiy/Ctool](https://github.com/baiy/Ctool)（MIT）编译而来，保留上游版权声明（见 [LICENSE](./LICENSE)）。

本仓库只存放 CtoolX 的插件源码与编译产物，**与内核代码完全分离**。

- 公共目录地址（GitHub Pages）：`https://blknemo.github.io/CtoolX-Plugins/catalog.json`
- 国内加速镜像（jsDelivr）：`https://cdn.jsdelivr.net/gh/blknemo/CtoolX-Plugins@main/catalog/catalog.json`

在 CtoolX 扩展「插件管理 → 插件库地址」填入上述任一地址即可浏览、按需安装并校验 SHA-256。已安装插件常驻本地，断网或目录暂时不可达时仍可使用。

## 目录结构

```text
plugins/<plugin-id>/   # 每个插件独立目录：manifest.json + src/ + i18n/
catalog/               # 由 CI 生成并静态托管：catalog.json + plugins/*.html
toolchain/             # 插件工具链（自包含）：builder + sdk + 模板；公共依赖来自 CtoolX-SDK
.github/workflows/     # catalog-pages.yml：增量构建 + 部署 Pages
.github/CODEOWNERS     # 按插件目录指派 reviewer
```

## 新增插件

见 [CONTRIBUTING.md](./CONTRIBUTING.md)。维护者只需提交 `plugins/<你的插件ID>/`，不需要接触内核代码，也不需要手动修改 `catalog.json`（CI 自动生成并校验 SHA-256）。

## 三个仓库的关系

依赖方向是「微内核仓 → 公共仓 ← 插件仓（本仓）」，内核与本仓之间没有直接依赖，都只依赖公共仓：

| 仓库 | 可见性 | 职责 |
| --- | --- | --- |
| `blknemo/CtoolX-Microkernel` | 可私有 | 扩展宿主：沙箱、`$ctool` 桥实现、插件管理器、平台适配器 |
| [`blknemo/CtoolX-SDK`](https://github.com/blknemo/CtoolX-SDK) | 公开 | 公共层：`@ctoolx/plugin-api`（契约：清单 / 协议 / 目录格式、版本协商、插件侧客户端）+ `@ctoolx/ui`（共享 UI/工具库） |
| `blknemo/CtoolX-Plugins`（本仓） | 公开 | 插件源码、公共目录与自包含工具链（`toolchain/`） |

插件工具链（`toolchain/tools-builder/builder`、`sdk`、`_template` 与 `toolchain/package.json` 的构建依赖）全部在本仓 `toolchain/` 目录内，公共代码以 GitHub tag 子目录依赖引用公共仓（`git+https://github.com/blknemo/CtoolX-SDK.git#v1.1.3&path:/packages/...`），**本仓 CI 完全自包含，不依赖内核仓**。

内核仓只负责扩展宿主本身，可以随时自由切换公有/私有，不影响本仓的构建、上架与协作。给插件作者的权威 API 文档见公共仓 [CtoolX-SDK · packages/plugin-api/README.md](https://github.com/blknemo/CtoolX-SDK/blob/main/packages/plugin-api/README.md)；工具链自身说明（manifest 字段、`needs` 能力、构建参数）见 `toolchain/tools-builder/README.md`。
