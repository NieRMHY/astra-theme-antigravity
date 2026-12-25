# Ad Astra // LONE TRAIL — 零改客户端纯静态原生插件（`ad-astra-static`）

> **原作致谢 / Upstream Attribution**  
> 本方案基于 MIT 协议二次开发自原项目 **[Apollyonin/astra-theme-antigravity](https://github.com/Apollyonin/astra-theme-antigravity)**（作者 [@Apollyon_33](https://space.bilibili.com/38275638)）。

面向 **Windows 桌面端 + SSH 远端多窗口** 重度开发场景设计的极简纯静态版本：封装为 **Antigravity 原生 Sidecar 插件**（生命周期机制与 `agy-capsule` 一致），**零修改 `app.asar`、零动画、零页面 JS 运行时、零手动守护进程**。

---

## 一、核心静态设计思路

### 1. 性能硬红线（由 `verify.mjs` 构建期自动校验）
- **零页面内 JS 运行时**：不注入任何常驻脚本，无 `MutationObserver`、无 `setInterval`、无 `requestAnimationFrame`、无 `getBoundingClientRect` 强制回流。
- **零高开销 CSS 特性**：`0` `:has()` 选择器、`0` `backdrop-filter` 实时模糊、`0` `@keyframes` / `animation`、`0` `will-change` 图层爆炸。
- **零侵入宿主程序**：不解包、不改写 `app.asar` 或 `language_server`，随 Antigravity 官方升级永不损坏客户端。

### 2. 视觉分层与统一画布
- **底层连续轨道画布（`body::before` + `body::after`）**：1:1 清晰 24px/144px 蓝图网格 + 3 层大气光晕 + 含红/青光学色差的纯静态矢量轨道 SVG；去掉阅读栏两侧竖线，清除 Tailwind v3/v4 对话框上方原生黑渐变遮罩条。
- **单一 `<html>` 极性锁定 + 高对比度兼容**：所有 `--astra-*` 颜色令牌锚定在 `<html>`，杜绝明暗混搭错位；完整兼容 Antigravity `Strong` 高对比度模式且不触发官方壁纸 55% 暗色遮罩。
- **带色调的半透明左侧栏**：摒弃纯黑不透明底与单调灰透，在连续轨道底图之上叠加带色彩倾向的大气洗色与彩色分隔线，面板实时切换 4 套氛围：
  - `rhine-teal`（星海青蓝 · 默认）
  - `warm-amber`（孤星暖琥珀）
  - `deep-indigo`（深空靛蓝）
  - `crimson-dusk`（莱茵赤霞）
  - 搭配 3 套克制暗色选中框（`slate-rail` 暗岩四色竖条 / `amber-glass` 暖琥珀微透 / `minimal-teal` 极简冷青）。
- **对话元素减法设计**：
  - **顶栏 & 输入框**：保留莱茵三色条与角落铆钉；
  - **用户提问气泡**：顶部三色条 + 右上/右下 `L` 卡尺角标（去掉左侧厚红条，兼容 `agy-capsule` 单条标色）；
  - **AI 回复标识**：纯左侧全段统一高亮度遥测纵轨（琥珀起标 + 全程等亮莱茵青绿竖条 + 底部横脚，无背景填充、无外框、无底部渐暗）；
  - **Markdown 排版**：保留 4 层编辑级标题/引用/代码/链接/表格视觉层次与 `HarmonyOS Sans SC` / `JetBrains Mono` 字体栈。

### 3. 多插件精准透底与兼容策略
- **保护第三方 Sidecar（如 `agy-capsule`）不泛白**：`html` / `body` 保持实体 `--background: var(--astra-bg)`，确保未声明 `color-scheme: dark`、直接通过 `theme-change` 读取宿主 `--background` 的第三方插件继续渲染深色底，绝不触发 Chromium 跨色域白屏回退。
- **`#root` 内部精准透底**：仅在 `#root` 布局树内部将 `--background` / `--content` / `--shell` 等画布变量设为 `transparent`（并在弹窗、菜单、Tooltip、输入框、Monaco、xterm 显式恢复实体底色），让右侧栏空标签页、`Ad Astra Static` 控制面板（采用 `--aa-*` 私有前缀避免被 `sidecar_sdk/preload.js` 覆盖）与 **`antigravity-codex-monitor`** 共享同一张连续轨道主画布。
- **与 `antigravity-codex-monitor` 协同与双向深浅联动**：Monitor 深色/浅色模式均自带四角对称圆角微透边框与统一连续遮罩，AI 回复气泡采用半透明暗碳/暖瓷卡片（深色 `0.66` / 浅色 `0.74`），隐约透出 Monitor 右侧斜条纹线条（`.ef-stage-field`）与淡淡的主背景；通过顶栏快捷 `☀ 浅色 / ☾ 深色` 按钮、`Alt+Shift+T`、控制面板按钮或 Monitor 自身深浅切换按钮，均可实现 **主界面 + 控制面板 + Monitor 双向实时同步**。

---

## 二、Windows 端安装与日常维护

> 由于桌面窗口外壳与本地 CDP 位于 Windows 端，`ad-astra-static` **只需安装在 Windows 本机（`This computer`）**，启用后即可同时美化本机与所有 SSH 远端窗口（本地插件不随官方商店远程同步）。

```powershell
cd D:\Workspace\Antigravity\plugins\astra-theme-antigravity
git -c http.proxy=http://127.0.0.1:7897 -c https.proxy=http://127.0.0.1:7897 pull

# 安装到 %USERPROFILE%\.gemini\config\plugins\ad-astra-static
# （会自动停止旧版手动 watch 进程并清理旧开机自启快捷方式）
.\static-css-companion\install-plugin.ps1 -Action install
```

日常使用：
1. 在 Antigravity 左下角确认位于 **`This computer`** → 打开 **插件** → 启用 **`Ad Astra · 孤星纯静态主题`**（首次安装如未刷新列表，重开一次 Antigravity 即可看到）；
2. 在窗口右侧栏打开 **`Ad Astra Static`** 控制面板，实时调节相位、高对比度、左侧栏底色氛围、选中框样式与 AI 纵轨开关；
3. 后续更新直接在面板点击 **「从 GitHub 一键更新」**（支持自定义 HTTP 代理）或 **「本地仓库 git pull 并同步」**——纯 CSS 更新 1 秒热生效，涉及 `panel.html` / `server.mjs` 时再点一次 **「重启插件服务」**；
4. 遇到右侧栏遮挡排查可点 **「透底诊断」**；如需卸载，先在插件页停用后执行 `.\static-css-companion\install-plugin.ps1 -Action uninstall`。

---

## 三、开发构建与校验

```bash
# 重新生成 ad-astra-static.css 并同步到插件目录
node static-css-companion/build-css.mjs

# 强制校验零卡顿红线、双份 CSS 一致性、脚本语法与插件清单
node static-css-companion/verify.mjs
```
