# Ad Astra // LONE TRAIL — 独立零改客户端纯静态 CSS 主题（Scheme C）

> **原作致谢 / Upstream Attribution**  
> 本方案基于 MIT 协议二次开发自原项目 **[Apollyonin/astra-theme-antigravity](https://github.com/Apollyonin/astra-theme-antigravity)**（作者 [@Apollyon_33](https://space.bilibili.com/38275638)）。

完全独立运行，**不需要任何原生 Theme 插件**（Antigravity 的 **Settings → Appearance → Preset** 保持 `Default` 即可），**绝不修改 `app.asar`**，通过复用 `agy-capsule` 已开启的 `--remote-debugging-port=0` 仅向 Antigravity 页面挂载一段纯静态 `<style id="ad-astra-static-css">`。

---

## 核心特性

- **单一根源极性锁定**：所有深/浅色变量统一绑定在 `<html>` 上，彻底杜绝半白半黑错位。
- **完整兼容高对比度（`--contrast strong`）**：支持与 Antigravity 的 `Strong` 高对比度模式共存，提供更锐利的边框（`#495468` / `#5c6a82`）、更高对比文字（`#ffffff` / `#cbd2de`）与更深侧栏层次，**且不会触发官方壁纸的 55% 暗色遮罩**。
- **1:1 像素级清晰方格 + 3 层光晕 + 静态光学色差轨道**：`144px` 莱茵青主网格 + `24px` 暖白微网格 + 3 层径向光晕 + 红/青微偏移色差静态轨道（无阅读栏左右竖线）。
- **核心色条与卡片齐全**：顶栏/窗口顶边三色条、对话框顶边 3.5px 三色条+铆钉、莱茵提问指令卡（兼容 `agy-capsule` 单条标色）、3 套暗色侧栏选中框（`slate-rail` / `amber-glass` / `minimal-teal`）、4 层 Markdown 排版 + 鸿蒙黑体 `HarmonyOS Sans SC`。
- **覆盖全部已开 / 新开 / SSH / 重载窗口**：`watch` 模式事件驱动自动监听新窗口与 `Reload Window`，并支持一键注册 Windows 开机静默自启（`-InstallAutoStart`）。
- **绝对零卡顿契约（`verify.mjs` 强制校验）**：`0` `:has()`、`0` `backdrop-filter`、`0` `@keyframes`/`animation`、`0` `will-change`、`0` 页面内 JS 运行时。

---

## Windows 使用速查（Node 22+）

```powershell
cd D:\Workspace\Antigravity\plugins\astra-theme-antigravity
git -c http.proxy=http://127.0.0.1:7897 -c https.proxy=http://127.0.0.1:7897 pull

# 1) 单次注入当前所有已打开窗口（深色 + 兼容高对比度示例）
node static-css-companion\astra-static-css.mjs apply --contrast strong --row slate-rail

# 2) 实时对比 3 套侧栏选中样式（1 秒生效）
node static-css-companion\astra-static-css.mjs apply --contrast strong --row slate-rail
node static-css-companion\astra-static-css.mjs apply --contrast strong --row amber-glass
node static-css-companion\astra-static-css.mjs apply --contrast strong --row minimal-teal

# 3) 后台静默守护（自动覆盖已开 + 后续新开 Win / SSH + Reload Window 所有窗口）
.\static-css-companion\apply-static-css.ps1 -Action watch -Contrast strong -Row slate-rail -Hidden

# 4) 一步配置 Windows 开机静默自启 + 立即启动守护
.\static-css-companion\apply-static-css.ps1 -InstallAutoStart -Contrast strong -Row slate-rail

# 5) 停止守护 / 取消开机自启 / 一键还原官方原生界面
.\static-css-companion\apply-static-css.ps1 -Action stop
.\static-css-companion\apply-static-css.ps1 -UninstallAutoStart
node static-css-companion\astra-static-css.mjs remove
```
