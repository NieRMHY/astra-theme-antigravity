<div align="center">

<sub>RHINE LAB　 /　 TRIMOUNT　 /　 FLIGHT CONTROL</sub>

# Ad Astra // LONE TRAIL (孤星) v1.3.2

**以《明日方舟：孤星》为灵感的 NASA-Punk 航天座舱与 Rhine OS 主题套件**  
Google Antigravity Desktop · 2.40.x / 2.41.x

**简体中文** · [English](./README.en.md)

[![最新稳定版](https://img.shields.io/github/v/release/Apollyonin/astra-theme-antigravity?style=flat-square&label=%E6%9C%80%E6%96%B0%E7%A8%B3%E5%AE%9A%E7%89%88&color=b93a32)](https://github.com/Apollyonin/astra-theme-antigravity/releases/latest)
![Antigravity 2.40+ / 2.41+](https://img.shields.io/badge/Antigravity-2.40%2B%20%2F%202.41%2B-23272d?style=flat-square)
![Windows / macOS / Linux](https://img.shields.io/badge/Platform-Windows%20%2F%20macOS%20%2F%20Linux-41474d?style=flat-square)
![Lossless ASAR + MCP Studio](https://img.shields.io/badge/Architecture-Lossless%20ASAR%20%2B%20MCP%20Studio-b85422?style=flat-square)
[![MIT](https://img.shields.io/badge/License-MIT-485953?style=flat-square)](./LICENSE)

[核心特性](#核心特性) · [6 套孤星相位](#6-套孤星相位) · [快速安装](#快速安装) · [自动注入与 Studio](#自动注入与-studio) · [发行与签名](#发行与签名) · [生态协同](#生态协同) · [作者](#作者) · [特别致谢](#特别致谢)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/real-home-starfield.png">
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/real-home-lunar.png">
  <img src="./docs/assets/real-home-lunar.png" width="100%" alt="Antigravity 新建对话页 · Ad Astra Lunar / Starfield">
</picture>

<sub>实机截图 · Antigravity v2.41.1 + Ad Astra v1.3.0 · [Lunar](./docs/assets/real-home-lunar.png) · [Starfield](./docs/assets/real-home-starfield.png)</sub>

</div>

> **安装前请留意**　Ad Astra 是独立社区项目，与 Google 或《明日方舟》官方无隶属关系。上游主线（`main` 分支）的 Studio 启动时会修改本地 `app.asar`；**如果你想要零修改 `app.asar`、零动画、零卡顿的纯静态 UI 版本，请直接使用本分支（`native-theme`）的原生 Sidecar 插件 `ad-astra-static`（见下方说明）。**

---

## `native-theme` 分支 · 零改客户端纯静态原生插件（`ad-astra-static`）设计思路

> 本静态方案基于 MIT 协议二次开发自原项目 **[Apollyonin/astra-theme-antigravity](https://github.com/Apollyonin/astra-theme-antigravity)**，完整代码位于 [`static-css-companion/`](./static-css-companion/)。

### 1. 为什么做这一版纯静态方案

- **解决实机卡顿**：完整 ASAR 版即便关闭动效，在 Windows + SSH 多窗口长期开发中仍会受页面内 `MutationObserver`、`getBoundingClientRect` 强制回流、嵌套 `:has()` 选择器与 `backdrop-filter` / `will-change` 图层合成开销影响，且客户端升级需反复修补 `app.asar`。
- **绕开原生主题限制**：Antigravity 2.42+ 官方原生 Theme 插件在 `Strong` 高对比度模式下会给壁纸强制叠加 55% 暗色遮罩，也无法定制输入框三色条、Markdown 排版层级、气泡样式或左右多栏透底。
- **核心原则**：**只保留孤星 UI 视觉设计骨架，做到零修改 `app.asar`、零动画、零页面 JS 运行时、零手动守护进程**。

### 2. 架构与零卡顿性能契约

- **Antigravity 原生 Sidecar 插件托管**：采用与 `agy-capsule` 相同的官方 `sidecar_sdk` + 本地事件驱动 CDP 机制，只需安装在桌面宿主本机（`This computer`），即可同时覆盖本地与所有 SSH 远端窗口；在插件页**开启即自动挂载**、**关闭即自动清理 `<style id="ad-astra-static-css">` 还原官方原生界面**。
- **自动化性能守门（`node static-css-companion/verify.mjs`）**：构建期强制校验 **`0` `:has()`、`0` `backdrop-filter`、`0` `@keyframes`/`animation`、`0` `will-change`、`0` 页面内 JS 运行时**（无任何常驻脚本、无 `MutationObserver`、无定时器、无布局测量）。
- **单一 `<html>` 极性锚点 + 高对比度兼容**：全部 `--astra-*` 颜色令牌锁定在 `<html>`，注入时一次性探测明暗与对比度，彻底避免半浅半深错位；原生兼容 `Strong` 高对比度（锐利边框 + 高对比文字）且不触发官方壁纸 55% 暗罩。
- **自带右侧栏控制面板 + 深浅快捷按钮与 Monitor 双向联动**：内置 `Ad Astra Static` 面板，实时切换配色相位（Orbital / Survey / CRT）、高对比度、深浅极性、4 套左侧栏色调、3 套侧栏选中框、AI 回复纵轨开关；顶栏内置轻量化 `☀ 浅色 / ☾ 深色` 快捷按钮（亦支持 `Alt+Shift+T` 或面板顶部按钮）并与右侧 `antigravity-codex-monitor` 双向联动切换深浅模式；支持 **从 GitHub Raw 一键更新（可选本地 HTTP 代理）**、**本地仓库 `git pull` 同步**、**透底诊断** 与 **重启插件服务**，纯 CSS 改动 1 秒热生效。

### 3. 视觉与多插件分层透底设计

| 区域 | 静态视觉与工程设计 |
| :--- | :--- |
| **全窗口连续轨道画布** | `body::before` 绘制 1:1 清晰 24px/144px 蓝图方格与 3 层大气光晕，`body::after` 绘制含红/青光学色差的纯静态矢量轨道 SVG；去掉阅读栏两侧多余竖线，并用零 `:has()` 规则清除输入框上方原生黑渐变遮罩条。 |
| **带色调半透明左侧栏** | 摒弃纯黑不透明底与单调灰透，在连续主画布之上叠加带色彩倾向的半透明大气洗色与细分隔线，面板提供 4 套实时切换：**星海青蓝（`rhine-teal` · 默认）**、**孤星暖琥珀（`warm-amber`）**、**深空靛蓝（`deep-indigo`）**、**莱茵赤霞（`crimson-dusk`）**，搭配 3 套克制的暗色选中框设计。 |
| **双气泡与编辑排版** | 顶栏与输入框保留标志性莱茵三色条与铆钉；用户提问气泡采用「顶三色条 + 右侧上下 `L` 卡尺角标」（去除厚重左红条）；AI 回复采用**纯左侧全段统一高亮度遥测纵轨**（琥珀起标 + 全程等亮莱茵青绿竖条，无外框无底色，阅读更清爽）；保留 4 层 Markdown 排版层级。 |
| **右侧栏与第三方插件协同** | **`html`/`body` 保留实体 `--background: var(--astra-bg)`**，保证 `agy-capsule` 等未声明 `color-scheme: dark`、直接读取宿主 `--background` 的第三方 Sidecar 插件始终维持深色、绝不因 Chromium 跨色域回退泛白；**仅在 `#root` 内部布局树将画布变量设为 `transparent`**，使空标签页、`Ad Astra Static` 面板（内部采用 `--aa-*` 变量前缀避免 `preload.js` 覆盖）以及声明 `color-scheme: dark` 的 **`antigravity-codex-monitor`** 无缝透出同一张孤星主背景（Monitor 侧搭配 `0.68` 主区 / `0.76` 侧栏暗碳轻遮罩，既融于主画布又完整保留终末地深碳卡片与右侧斜条纹区）。 |

### 4. 纯静态插件快速安装（Windows 示例）

```powershell
git clone -b native-theme https://github.com/NieRMHY/astra-theme-antigravity.git
cd astra-theme-antigravity

# 安装原生 Sidecar 插件至 %USERPROFILE%\.gemini\config\plugins\ad-astra-static
.\static-css-companion\install-plugin.ps1 -Action install
```

安装后在 Antigravity 左下角确认位于 **`This computer`** → 打开 **插件** → 启用 **`Ad Astra · 孤星纯静态主题`**，在右侧栏打开 **`Ad Astra Static`** 即可实时调优与一键更新。详细说明与开发校验命令见 [`static-css-companion/README.md`](./static-css-companion/README.md)。

---

## 核心特性（上游完整 ASAR 版参考）

| 原版 Antigravity | Ad Astra · Lunar |
| :---: | :---: |
| ![原版 Antigravity](./docs/assets/real-stock-antigravity.png) | ![Ad Astra · Lunar](./docs/assets/real-home-lunar.png) |

### v1.3.1 · 一键更新

Studio 检测到新版本后，点击「立即更新」即可下载并安装。安装前会校验文件哈希并备份，完成后重载或重启 Antigravity 即可生效。

### v1.3.0　/　里程碑更新

| 01 · 身份资料确认 | 02 · 系统读取 | 03 · 欢迎进入 Rhine OS |
| :---: | :---: | :---: |
| ![01 · 身份资料确认](./docs/assets/real-boot-beat1.png) | ![02 · 系统读取](./docs/assets/real-boot-beat2.png) | ![03 · 欢迎进入 Rhine OS](./docs/assets/real-boot-beat3.png) |

经典 Rhine OS 三拍节奏回到 Astra 启动画面。Nasalization 矢量字标穿过 2.5D 折射玻璃，Noto Serif SC 题词在最后一拍落定。静态轮廓省去启动时的字形计算，GPU 合成负责连续转场，减少首屏卡顿。

| 座舱视图 | 本次变化 |
| :--- | :--- |
| 轨道背景 | 透明的 `#adastra-fx-canvas` 绘制实时轨道，`body::before` 铺设 24 px 细格与 144 px 主格。窗口留白处可以看到轨迹和游标刻度。 |
| 新建对话 | 「莱茵生命 · 孤星工作组」以无边框蓝图刻字标记主页。闪烁的 `RL-OS://TRIMOUNT/TERMINAL > _` 下方排列三张任务卡，从 `[CMD // 01]` 到 `[CMD // 03]`。 |
| 安装与更新 | 外置主进程脚本与纯 Node 的 ASAR v3 补丁配合。Studio 支持一键注入，启动时检查 Stable 强制更新基线，版本过低时在窗口顶部显示 Rhine OS 横幅。 |
| 多插件协同 | 双主题同时启用时可指定新建对话页。AGY Capsule 与 Antigrative Dashboard 的遥测条跟随开关和 BYPASS 状态。 |

<details>
<summary><strong>五层离线排版</strong> · 从启动字标到中文题词</summary>

| 层级 | 字体与用途 |
| :--- | :--- |
| 01 标识 | Nasalization 静态矢量轮廓，固定启动字标的形状与间距 |
| 02 仪表 | 由 `@fontsource` 打包 Bruno Ace SC、Audiowide、Saira、Tektur 与 JetBrains Mono，覆盖标题、读数和命令行 |
| 03 专用字形 | 自制 AstraHUD 字体，使用 WOFF2（`wOF2`）格式 |
| 04 正文 | Noto Sans SC 与 Glow Sans SC，用于中文界面与标签 |
| 05 题词 | Noto Serif SC，用于开机引文和章节题词 |

</details>

[完整发布记录](https://github.com/Apollyonin/astra-theme-antigravity/releases)

## 6 套孤星相位

| Lunar | Starfield |
| :---: | :---: |
| ![Lunar](./docs/assets/real-home-lunar.png) | ![Starfield](./docs/assets/real-home-starfield.png) |

| Rhine | Stasis |
| :---: | :---: |
| ![Rhine](./docs/assets/real-preset-rhine.png) | ![Stasis](./docs/assets/real-preset-stasis.png) |

| Monochrome | Cathode |
| :---: | :---: |
| ![Monochrome](./docs/assets/real-preset-monochrome.png) | ![Cathode](./docs/assets/real-preset-cathode.png) |

在 Studio 的「昼夜自动日程」中分别选择日间与夜间相位。默认关闭，开启后按本地时间 **07:00 切入 Lunar，19:00 切入 Starfield**。两个整点和相位都可调整。下表使用简写代号，配色取自[相位定义](./packages/design-tokens/src/palettes.ts)。

| 相位 | 明暗 | 底色 | 视觉风格 | 建议日程 |
| :--- | :---: | :--- | :--- | :--- |
| **TRM-01 Lunar** | 浅 | `#F3F1E8` | 特里蒙穹顶，暖白仪表与朱红刻度 | 日间默认 |
| **ORB-02 Starfield** | 深 | `#111317` | 星荚破穹，深空灰与信号红 | 夜间默认 |
| **RL-03 Rhine** | 浅 | `#F2ECDF` | 莱茵卷宗，米色纸张与橙色批注 | 日间 |
| **ST-04 Stasis** | 深 | `#161615` | 静止大厅，暖黑面板与琥珀指示灯 | 夜间 |
| **PR-05 Monochrome** | 浅 | `#F6F6F6` | 保存者，黑白档案与 525i 显像质感 | 日间 |
| **FR-06 Cathode** | 深 | `#131313` | 弗里斯顿，石棺终端的灰白磷光 | 夜间 |

## 快速安装

### 从 AGY Market 安装 · 无需命令行

1. 在 AGY Market 安装并启用 **Ad Astra Studio**（`ad-astra-studio`），打开侧栏中的 Studio。
2. 查看注入状态。若尚未就绪，点击 **一键注入 ASAR**。如提示等待退出，保存工作并完全退出 Antigravity，待替换完成后重新打开。
3. 在 Studio 切换相位，打开新对话确认主页效果。后续更新可直接在 Studio 选择 **Stable** 或 **Beta**，检查更新并一键安装，按提示重启。

> [市场清单](./agy-market.json) 目前仅列出 Windows。macOS 会探测 `/Applications/Antigravity.app/Contents`。Linux 或自定义安装可将 `ANTIGRAVITY_INSTALL_DIR` 指向 `.app`、`Contents` 或包含 `Resources/app.asar` 的目录。
>
> **macOS 只读策略**：Ad Astra 不会写入任何已签名的 `.app`；一键注入会明确返回“只读”状态并清理旧版遗留的暂存任务。完整主题需在用户目录构建并签名副本：先运行 `python packages/deployer/patch_asar.py --sync-assets` 把 `overlay.js` / `overlay.css` 与 `deploy.json` 同步到 `~/.gemini/antigravity/ad-astra`（若自定义 `AD_ASTRA_HOME`，Studio 与挂载模块需使用同一路径），再 `--dry-run`，然后运行 `python packages/deployer/macos_offline_build.py --source /Applications/Antigravity.app --dest "$HOME/Applications/Ad Astra Antigravity.app"`。官方应用保持不变；详见 [macOS 只读策略与离线签名副本](./docs/MACOS_OFFLINE_BUILD.md)。
>
> 注意：更新 `Info.plist` 中的 `ElectronAsarIntegrity` 不等于启用对应 Electron fuse——是否实际校验取决于官方构建的 fuse 配置；`--sign -` 是 ad-hoc 签名，不等同于 Developer ID 签名或公证，Gatekeeper 仍可能拦截。真实 `codesign` 与启动结果必须在 macOS 上验证，本仓库未在真机确认“重签后必定能启动”。仅调色板/壁纸需求可优先使用 Antigravity 2.42.0+ 官方主题插件（`~/.gemini/config/plugins`），它不支持 Ad Astra 的完整 CSS/JS Overlay。

### 实验：macOS 运行时加载器（不改包）

不想构建签名副本时，可用 `packages/deployer/runtime_loader/` 的运行时方案试用完整主题：不改 `.app`、不装后台服务，用官方自带的本地调试桥（`--remote-debugging-port=0`）启动你已安装的 Antigravity，再把打包好的 `overlay.js` / `overlay.css` 注入到它自己启动的那个窗口；停止加载器即还原。

```sh
python packages/deployer/pack_runtime_loader.py
# 生成 release/ad-astra-runtime-loader-v<X.Y.Z.N>-beta-macos.zip
```

- 测试包入口：[GitHub Releases](https://github.com/Apollyonin/astra-theme-antigravity/releases) 的 Beta 预发布；以下示例中的 `<X.Y.Z.N>` 请替换为实际版本号。
- 要求 macOS 12+ 与 **Node.js 22+**（使用内置 `WebSocket`，无需 `npm install`）；运行前先 `Cmd+Q` 完全退出 Antigravity，检测到仍在运行会直接退出且不做任何改动。
- 解压后双击 `Ad Astra Runtime.command`；终端出现 `overlay <X.Y.Z.N> is active in the Antigravity window.` 才算注入成功（此时 API 已装载且 `--astra-*` 样式在页面中实际生效，否则判失败并自动还原）。`Ctrl+C` 或关闭终端只卸载主题、恢复原版界面，Antigravity 继续运行且调试端口仍开着；要关闭调试端口请在 Antigravity 中按 `Cmd+Q` 完全退出。
- 若 macOS 因开发者验证或 Gatekeeper 拦截了加载器，请停止运行并按 [runtime_loader/README.md](./packages/deployer/runtime_loader/README.md) 第 8 节反馈，不要关闭系统安全保护。
- 只连自己启动的进程：优先解析子进程 stderr 的 DevTools 横幅，回退读取 `DevToolsActivePort` 并校验属主、权限 `0600`、非符号链接与本次写入时间，最后用 `lsof` 证明监听均为回环地址且唯一 PID 就是该子进程。每次读写都在同一页面执行上下文内原子校验顶层帧、锁定 origin、路径黑名单与 AGY preload 标识；只注入同源 Hub 页面（导航历史须有同源 `/` 入口），`iframe`、预览、`/viewer`、`/api` 一律拒绝；配置按字段白名单清洗，无远程下载。当前版本只注入首个通过校验的窗口，且不会覆盖或清理页面中已有的其他 `__AD_ASTRA__` 引擎。`--verbose` 仅输出安全分类，不打印原始 stderr、端口/UUID、`err.details` 或路径；反馈只附退出码、版本与现象。
- 与 Studio 的注入状态无关：它不会让 Studio 显示“已注入”，也不冒充 ASAR 挂载。
- **诚实说明**：注入、重载、配置热更新与退出还原已由真实 Chromium 隔离页面自动化测试覆盖，但本版本**尚未在 macOS 真机上对 Antigravity 2.42.0 做端到端人工验证**；上手步骤、退出方式、风险与反馈清单见 [runtime_loader/README.md](./packages/deployer/runtime_loader/README.md)。
- 回归测试：`python -m unittest packages/deployer/test_runtime_loader.py -v`。

### 手动注入与还原

在含有部署脚本的仓库根目录操作。源码首次使用先运行 `npm install` 和 `npm run build`。修改前完全退出宿主。若要长期恢复原版，先停用 Studio，避免下次启动时重新注入。

**Python** · 先检查状态，再按需选择应用或还原

```sh
python packages/deployer/patch_asar.py --check
python packages/deployer/patch_asar.py --apply
```

还原原版归档 — `python packages/deployer/patch_asar.py --restore`

**Windows PowerShell** · 应用并重启

```powershell
.\packages\deployer\apply_astra.ps1 -Action apply -RestartAntigravity
```

如需还原，将 `-Action apply` 改为 `-Action restore`。

---

## 自动注入与 Studio

| Ad Astra Studio · 相位选择 | 强制更新横幅 |
| :---: | :---: |
| ![Ad Astra Studio · 相位选择](./docs/assets/real-studio.png) | ![强制更新横幅](./docs/assets/real-update-banner.png) |

| 组件 | 职责 |
| :--- | :--- |
| [Studio](./packages/mcp-studio/server/index.ts) · MCP App | 管理相位、密度、启动词与更新。设置保存在 `~/.gemini/antigravity/ad-astra/config.json`，与插件目录分离。 |
| [注入器](./packages/mcp-studio/server/auto-inject.ts) · ASAR v3 | 纯 Node 补丁保留原版基线，建立宿主入口。已接入的宿主可加载外置 [ad-astra-main.js](./packages/deployer/ad-astra-main.js)，日常脚本更新无需反复重写归档。 |
| [工作台](./packages/host-overlay/src/main.ts) · Overlay | 读取[设计令牌](./packages/design-tokens/src/index.ts)，绘制仪表、主页与轨道层。内置浏览器的 BrowserView 区域保留透明开孔，避免背景遮挡网页。 |

Windows 上若宿主占用文件，注入器通过 WMI 启动独立于宿主 Job Object 的一次性进程，等待退出后替换归档。无需常驻补丁守护进程，不代理网络请求，也不修改 `CLOUD_CODE_URL`。

### 发布通道

| 通道 | 分支 | [GitHub Releases](https://github.com/Apollyonin/astra-theme-antigravity/releases) |
| :--- | :--- | :--- |
| **Stable** | `main` | 三段式 `X.Y.Z`，标记为 Latest，提供强制更新基线 |
| **Beta** | `beta` | 新改动先以 `X.Y.Z.N` 预发布，标签为 `vX.Y.Z.N-beta`，保留当前 Latest |

> Studio 的版本徽章直接读取 GitHub 的 `releases/latest`，因此徽章只反映最新稳定版；Beta 标签不会改变它。

## 发行与签名

发布脚本通过 GitHub API 把筛选过的工作区文件提交到远端，并用 `gh release upload --clobber` 上传资产，覆盖同名文件。发布后请拉取远端分支，核对本地差异后再同步工作区。

### 本地历史归档

`release/` 只保留 manifest 指向的当前包，其余旧运行时会移入 `release/archive/`，并记录 SHA-256 索引：

```sh
python scripts/archive-history.py --dry-run   # 只看计划
python scripts/archive-history.py --apply     # 移入 release/archive/
python scripts/archive-history.py --verify    # 用 archive-index.json 校验
python scripts/archive-history.py --restore ad-astra-runtime-v1.3.0.json.gz --apply
```

工具只处理 `release/` 根目录下形如 `ad-astra-runtime-v<版本>.json.gz` 的文件，manifest、Studio 包与 `promo/` 一律不动；目标同名且哈希不同时直接报错，不会覆盖已归档的历史包，也不做任何删除。

### Ed25519 签名

从 Beta 1.3.1.1 起，Studio 安装更新前必须验证清单签名。旧客户端首次升级仍使用原有哈希校验。发布脚本会对包含两个包哈希的最终清单签名，并在发布前使用[内置公钥](./packages/mcp-studio/server/release-public-key.ts)复验。

请把 `~/.ad-astra-signing/private.pem` 保存在仓库之外，并做好离线备份。更换密钥需要先设计旧客户端可信的过渡版本。当前发布脚本会拒绝不匹配的密钥。

## 生态协同

**Obsidian Prism v1.1.0-beta.5**　两款主题同时运行时，Studio 才显示「新建对话页风格（覆盖优先级）」。选择孤星终端或 Prism 主页工坊即可避免双层叠加。如果 Prism 暂时离线，工作台自动回退到孤星，恢复后重新按偏好显示。明暗配色、底栏与光效通过宿主接口协调，无需改动 Prism 源码。

**AGY Capsule 与 Antigrative Dashboard**　遥测组件关闭时隐藏对应插件原生条，重新开启时恢复。切到 **BYPASS** 后，Ad Astra 解除显示控制，由各插件自行管理。

## 作者

**[@Apollyon_33](https://space.bilibili.com/38275638)** · GitHub: [Apollyonin/astra-theme-antigravity](https://github.com/Apollyonin/astra-theme-antigravity)

## 特别致谢

| 项目 | B站 | GitHub |
| :--- | :--- | :--- |
| **Obsidian Prism** | [@泷MvI-ng](https://space.bilibili.com/263821388) | [RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism) |
| **AGY Capsule** | [@鹿介](https://space.bilibili.com/12052601) | [Lumidarin/agy-capsule](https://github.com/Lumidarin/agy-capsule) |
| **Antigrative Dashboard** | [@不会起名字啊哈啊](https://space.bilibili.com/1677673651) | [ATtacK030130/antigrative-dashboard](https://github.com/ATtacK030130/antigrative-dashboard) |

---

<div align="center">

**PER ASPERA AD ASTRA**  
<sub>循此苦旅，以达天际</sub>

[设计规范](./docs/DESIGN_SYSTEM.md) · [验收清单](./docs/ACCEPTANCE_CHECKLIST.md) · [MIT](./LICENSE)

</div>
