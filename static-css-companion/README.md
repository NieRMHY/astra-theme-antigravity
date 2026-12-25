# Ad Astra // LONE TRAIL — 独立零改客户端纯静态 CSS 主题（Scheme C）

> **原作致谢 / Upstream Attribution**  
> 本方案基于 MIT 协议二次开发自原项目 **[Apollyonin/astra-theme-antigravity](https://github.com/Apollyonin/astra-theme-antigravity)**（作者 [@Apollyon_33](https://space.bilibili.com/38275638)）。

完全独立运行，**不需要安装任何原生 Theme 插件**（Antigravity 的 **Settings → Appearance → Preset** 保持 `Default` 即可），**绝不修改 `app.asar`**，通过复用 `agy-capsule` 已开启的 `--remote-debugging-port=0` 单次挂载一段纯静态 `<style id="ad-astra-static-css">`。

---

## 核心视觉与性能特性

- **1:1 像素级清晰蓝图方格 + 3 层大气光晕 + 静态光学色差轨道底图**：
  - 直接绘制在 `body::before` / `body::after` 上，彻底绕开官方 Strong 高对比度模式的 55% 暗色遮罩与 SVG 缩放发虚问题；
  - 144px 莱茵青主网格 + 24px 暖白微网格 + 右上青绿地平光晕 + 中右琥珀仪器光晕 + 左下朱红氛围光晕 + 含微小红/青偏移色差的纯静态轨道与 48 刻度方位罗盘（无阅读栏左右竖线）。
- **核心色条与排版完整保留**：
  - 窗口顶边 + 标题栏底边全宽三色条；
  - 对话框顶边 3.5px 三色条 + 两侧铆钉 + 精致发送键；
  - 左侧新建对话顶色条 + **3 套克制暗色侧栏选中样式**（`slate-rail` / `amber-glass` / `minimal-teal`，彻底消除刺眼白块）；
  - 4 层清爽 Markdown 排版 + 鸿蒙黑体 `HarmonyOS Sans SC`。
- **绝对零卡顿契约（`verify.mjs` 强制校验）**：
  - `0` 个 `:has()`、`0` 个 `backdrop-filter`、`0` 个 `@keyframes` / CSS `animation`、`0` 个 `will-change`、`0` 页面内 JS 运行时（无 `MutationObserver` / 无定时器 / 无 Canvas）。

---

## 使用方式（Windows / Linux / macOS 通用，Node 22+）

```powershell
# 1) 若之前装过方案 A（ad-astra-native），先在 Appearance -> Preset 切回 Default 并删除插件目录
Remove-Item -Recurse -Force "$env:USERPROFILE\.gemini\config\plugins\ad-astra-native" -ErrorAction SilentlyContinue

# 2) 拉取最新 native-theme 分支
cd D:\Workspace\Antigravity\plugins\astra-theme-antigravity
git -c http.proxy=http://127.0.0.1:7897 -c https.proxy=http://127.0.0.1:7897 pull

# 3) 一键单次注入（零常驻后台进程，1 秒生效）
node static-css-companion\astra-static-css.mjs apply

# 4) 实时对比 3 套侧栏选中框设计（无需重启，秒切）
node static-css-companion\astra-static-css.mjs apply --row slate-rail    # 默认：暗岩浮雕 + 左侧 3.5px 四色微条
node static-css-companion\astra-static-css.mjs apply --row amber-glass   # 备选：暖琥珀微透 + 左侧 3px 琥珀灯带
node static-css-companion\astra-static-css.mjs apply --row minimal-teal  # 备选：极简冷青暗浮 + 左侧 3px 青绿细轨

# 5) 如希望 Reload Window / 新窗口自动补挂（可选后台静默守护）
.\static-css-companion\apply-static-css.ps1 -Action watch -Row slate-rail -Hidden

# 6) 查看状态 / 一键秒卸载恢复官方原生外观
node static-css-companion\astra-static-css.mjs status
node static-css-companion\astra-static-css.mjs remove
```

如修改了 `build-css.mjs`，重新生成并自检：

```bash
node static-css-companion/build-css.mjs && node static-css-companion/verify.mjs
```
