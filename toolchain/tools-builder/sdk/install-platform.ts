/**
 * 插件沙箱平台垫片安装器（entry 第一执行位）。
 *
 * 为什么必须最先执行：@ctoolx/ui 的 platform 单例默认是 web 兜底实现，
 * 其 storage 用 localStorage（store2 命名空间），而插件运行在 sandbox.html 的
 * 不透明源 iframe 中，任何 localStorage 访问都会抛 SecurityError。
 * 在后续任何 sdk/ui 模块（会顶层读取 platform.runtime.storage 等）执行前，
 * 先把运行时替换为 compat-platform 的沙箱垫片，行为与旧 alias 替换方案一致。
 */
import platform from "@ctoolx/ui/helper/platform";
import compatPlatform from "./compat-platform";

platform.setRuntime(compatPlatform.runtime);

export default platform;
