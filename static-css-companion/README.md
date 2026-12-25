# Ad Astra // LONE TRAIL — 独立零改客户端纯静态插件（`ad-astra-static`）

> **原作致谢 / Upstream Attribution**  
> 本方案基于 MIT 协议二次开发自原项目 **[Apollyonin/astra-theme-antigravity](https://github.com/Apollyonin/astra-theme-antigravity)**（作者 [@Apollyon_33](https://space.bilibili.com/38275638)）。

封装为 **Antigravity 原生 Sidecar 插件**（机制与 `agy-capsule` 一致），**零修改 `app.asar`、零动画、零页面 JS 运行时、零手动守护进程**：

- **插件生命周期全自动托管**：在 Antigravity **插件（`This computer`）** 开启即自动美化全部 Win + SSH + 新开窗口；关闭插件即自动清掉样式、瞬间还原官方原生界面；
- **自带右侧栏控制面板 + 一键更新按钮**：在右侧栏打开 **`Ad Astra Static`** 可实时切换相位、高对比度兼容、侧栏选中框（3 套）、AI 回复长竖条气泡开关，并支持**从 GitHub 一键更新（含本地代理配置）**或**从本地仓库 `git pull` 同步**，CSS 变更 1 秒热生效；
- **视觉与性能契约（`verify.mjs` 强制把关）**：
  - 1:1 清晰 24px/144px 蓝图方格 + 3 层光晕 + 红/青光学色差静态轨道（兼容高对比度且无 55% 遮罩）；
  - 彻底清除对话框上方原生大黑条；
  - 提问气泡：顶三色条 + 右上/右下 `L` 角标（无左侧红条，兼容 `agy-capsule` 单条标色）；
  - AI 回复：莱茵遥测纵轨长竖条气泡（琥珀起标 → 莱茵青绿渐隐纵轨 + 微透暗底）；
  - 左侧栏：克制微方格 + 上下淡光晕 + 3 套暗色选中框；
  - **`0` `:has()`、`0` `backdrop-filter`、`0` `@keyframes`/`animation`、`0` `will-change`、`0` 页面内 JS 运行时**。

---

## Windows 端安装（只需装在 Windows 本机，覆盖 Win + SSH 全部窗口）

```powershell
cd D:\Workspace\Antigravity\plugins\astra-theme-antigravity
git -c http.proxy=http://127.0.0.1:7897 -c https.proxy=http://127.0.0.1:7897 pull

# 安装到 %USERPROFILE%\.gemini\config\plugins\ad-astra-static
# （会自动停止旧版手动 watch 进程并清理旧开机自启快捷方式）
.\static-css-companion\install-plugin.ps1 -Action install
```

安装完成后：
1. 在 Antigravity 左下角切到 **`This computer`** → 打开 **插件** → 启用 **`Ad Astra · 孤星纯静态主题`**（如首次未出现在列表，点刷新或重启一次 Antigravity 即可发现）；
2. 在窗口右侧栏 `+` / 插件扩展入口打开 **`Ad Astra Static`** 面板，即可实时调参数或点 **「从 GitHub 一键更新」**；
3. 后续卸载：在插件页停用后执行 `.\static-css-companion\install-plugin.ps1 -Action uninstall`。
