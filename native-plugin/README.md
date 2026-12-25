# Ad Astra // LONE TRAIL — 零改客户端纯静态双层方案（方案 A + 方案 C）

> **原作致谢 / Upstream Attribution**  
> 本分支基于 MIT 协议二次开发自原项目 **[Apollyonin/astra-theme-antigravity](https://github.com/Apollyonin/astra-theme-antigravity)**（作者 [@Apollyon_33](https://space.bilibili.com/38275638)）。  
> - `main` 分支保留完整版 ASAR 外置 Overlay；
> - **`native-theme` 分支** 专供 **零修改 `app.asar`、零动效、零卡顿** 的双层纯静态方案（与 `packages/` 目录物理隔离）。

---

## 一、双层解耦架构（可单用方案 A，也可叠加方案 C）

| 层级 | 目录 | 机制 | 承担的孤星 UI 要素 | 性能与维护特征 |
|---|---|---|---|---|
| **方案 A（必装打底）** | `native-plugin/` | Antigravity 官方原生 UI Theme Plugin | 深/浅 4 组共 8 套孤星色板 + 代码语法高亮 + **100% 静态 SVG 轨道底图**（双层蓝图格、倾斜琥珀/青绿椭圆轨道、方位罗盘 `INC 51.6°`、顶三色条、四角卡尺标线、阅读栏左右边线） | 零改 `app.asar`、零 JS、零动画、官方升级永不失效 |
| **方案 C（可选叠加）** | `static-css-companion/` | 复用 `agy-capsule` 已开启的本机 CDP（`--remote-debugging-port=0`）单次挂载纯静态 `<style>` | **顶栏底边全宽三色条 + 对话框顶边三色条（含铆钉） + 左侧选中会话四色竖条反色胶囊 + 新建对话顶色条 + 4 层清爽 Markdown（标题/引用琥珀左色条、无框暖琥珀行内代码、青绿虚线链接） + 鸿蒙黑体 `HarmonyOS Sans SC`** | 零改 `app.asar`、零动画、零 `:has()`、零 `backdrop-filter`、零 `MutationObserver`、零重排、不碰原生顶栏与右侧终末地 Monitor |

---

## 二、方案 A：官方原生静态主题（4 组深浅成对，共 8 套）

所有 SVG 壁纸均经自动化校验，**严格保证 0 `@keyframes` / 0 动画**，色板全量通过 WCAG AA 对比度校验：

| Preset 名称 | 深色相位（Dark） | 浅色相位（Light） | 说明 |
|---|---|---|---|
| **Ad Astra · Orbital**（推荐） | `RL-02 Starfield`（`#111317`） | `RL-01 Lunar`（`#f3f1e8`） | 完整静态轨道底图 + 方位罗盘 + 顶三色条 + 四角卡尺标线（最贴合孤星座舱风格） |
| **Ad Astra · Orbital Clean** | `RL-02 Starfield Clean` | `RL-01 Lunar Clean` | 首页保留完整静态轨道，对话区仅留极淡蓝图格与顶三色条（极致专注极简版） |
| **Ad Astra · Survey** | `RL-04 Stasis`（`#161615`） | `RL-03 Rhine`（`#f2ecdf`） | 先驱卷宗暖橙色系，纯静态轨道底图 |
| **Ad Astra · CRT 525i** | `RL-06 Cathode`（`#131313`） | `RL-05 Monochrome`（`#f6f6f6`） | 弗里斯顿 525i 无彩灰阶 + 静态扫描线与测试卡 |

### 安装步骤（Windows 与 Linux 通用）

```powershell
# 1) 如之前在 Windows 打过 app.asar 补丁，先停用 ad-astra-studio 并还原官方原版客户端
python packages\deployer\patch_asar.py --restore
# （务必手动彻底退出 Antigravity，再用平时带 --remote-debugging-port=0 的快捷方式重开）

# 2) 切换到 native-theme 分支并拉取最新
git fetch origin
git checkout native-theme
git pull

# 3) 安装纯静态原生主题插件（安装至 ~/.gemini/config/plugins/ad-astra-native）
python native-plugin\install.py install
python native-plugin\install.py verify
```

安装完成后，在 Antigravity 中进入 **Settings → Appearance → Preset** 选择 **`Ad Astra · Orbital`**（或 **`Ad Astra · Orbital Clean`**）即可立即生效。

---

## 三、方案 C：叠加“对话框色条 + 顶色条 + 鸿蒙黑体 + Markdown 色条”（零改 `app.asar`）

前提：Antigravity 已用你平时给 `agy-capsule` 用的快捷方式启动（含 `--remote-debugging-port=0 --remote-debugging-address=127.0.0.1`），且本机有 Node.js 22+。

### 1. 一键单次注入（零常驻后台进程，最轻量）

```powershell
node static-css-companion\astra-static-css.mjs apply
# 或使用 PowerShell 包装脚本：
.\static-css-companion\apply-static-css.ps1 -Action apply
```

执行后 1 秒内生效并自动断开退出，不留任何常驻进程、不在页面里挂任何 JS 监听器。

### 2. 可选：静默守护模式（`Reload Window` / 重开窗口自动补挂）

```powershell
# 前台运行（Ctrl+C 退出）
node static-css-companion\astra-static-css.mjs watch

# Windows 后台静默启动
.\static-css-companion\apply-static-css.ps1 -Action watch -Hidden
```

### 3. 切换色系 / 查看状态 / 一键秒还原

```powershell
# 匹配 Survey 暖橙或 CRT 灰阶色条（默认 orbital）
node static-css-companion\astra-static-css.mjs apply --phase survey
node static-css-companion\astra-static-css.mjs apply --phase crt

# 查看当前挂载状态
node static-css-companion\astra-static-css.mjs status

# 一键移除静态 CSS（无需 Reload，瞬间回到纯方案 A）
node static-css-companion\astra-static-css.mjs remove
```

---

## 四、自动化自检命令

```bash
python3 native-plugin/build_themes.py
python3 native-plugin/install.py verify
node static-css-companion/verify.mjs
```
