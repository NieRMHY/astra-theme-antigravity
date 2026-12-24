# Ad Astra // LONE TRAIL — Antigravity 零注入原生主题插件（`native-theme` 分支）

> **原作致谢 / Upstream Attribution**  
> 本仓库基于 MIT 协议二次开发自原项目 **[Apollyonin/astra-theme-antigravity](https://github.com/Apollyonin/astra-theme-antigravity)**（作者 [@Apollyon_33](https://space.bilibili.com/38275638)）。  
> - `main` 分支保持与上游基线同步（用于评估和按需合并上游更新）；  
> - **`native-theme` 分支** 新增 `native-plugin/` 独立零注入原生主题包，与上游 `packages/` 目录物理隔离。

## 为什么做零注入原生版？

上游完整版通过 `patch_asar.py` 解包重写 Antigravity 安装目录的 `Resources/app.asar`（或在 macOS 上通过 `--remote-debugging-port=0` 走 CDP 注入）实现开机动画与 DOM 改造。

本分支仅使用 **Antigravity 2.42.0+ 官方原生 UI 主题插件规范**（`~/.gemini/config/plugins/<dir>/`）：

- **零修改 `app.asar`**：官方客户端二进制与归档 100% 保持原样；
- **零 CDP 调试注入 / 零常驻进程 / 零联网请求**；
- **Antigravity 升级零破坏**：不随版本更新失效；
- **支持与右侧栏终末地风 Monitor 共存碰撞**：主窗口走本家《明日方舟：孤星》NASA-Punk 航天座舱色板与轨道蓝图壁纸，右侧 Monitor 侧栏保持终末地 Dark Carbon 工业风。

## 包含的 3 组深浅成对孤星相位（共 6 套主题）

配色直接取自上游 `packages/design-tokens/src/palettes.ts` 并经 WCAG AA 对比度校准（正文/主控 `≥ 4.5:1`，强调/注释 `≥ 3:1`）：

| 预设名称（Preset Label） | 深色相位（Dark） | 浅色相位（Light） | 风格特征 |
|---|---|---|---|
| **Ad Astra · Orbital** | `RL-02 Starfield`（`#111317`） | `RL-01 Lunar`（`#f3f1e8`） | 经典孤星：朱红 + 琥珀 + 莱茵青四色条、双层蓝图格与倾斜椭圆轨道 |
| **Ad Astra · Survey** | `RL-04 Stasis`（`#161615`） | `RL-03 Rhine`（`#f2ecdf`） | 先驱卷宗：焦糖橙 + 琥珀 + 铁锈红纯暖谱（零青色） |
| **Ad Astra · CRT 525i** | `RL-06 Cathode`（`#131313`） | `RL-05 Monochrome`（`#f6f6f6`） | 弗里斯顿 / 保存者：无彩显像管灰阶 + 525i 扫描线与测试卡水印 |

每套主题均内置 3 层离线纯 SVG 壁纸（`wallpapers.home` / `wallpapers.chat` / `wallpapers.chatColumn`），所有动效均尊重系统 `prefers-reduced-motion: reduce`。

## 一键安装与验证

```bash
# 如改动了配色或 SVG 模板，先重新生成并校验 WCAG AA 对比度与 SVG 合法性
python3 native-plugin/build_themes.py

# 安装至 Antigravity 官方插件目录（~/.gemini/config/plugins/ad-astra-native）
python3 native-plugin/install.py install

# 校验安装完整性
python3 native-plugin/install.py verify

# 如需卸载
python3 native-plugin/install.py uninstall
```

安装后在 Antigravity 中进入 **Customizations → Installed → ad-astra-native → Themes** 点击对应主题卡片的 **Apply**，或随时在 **Settings → Appearance → Preset** 切换/还原为 `Default`。
