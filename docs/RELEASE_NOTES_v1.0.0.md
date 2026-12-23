# 再捏一颗 · 脆皮捏捏模拟器 v1.0.0（含 iPhone 声音修复 v2）

原版：抖音小游戏《再捏一颗》，作者 **@🐟**；原视频：烤拉拉 2026-12-20。本仓库是 EDY 个人自用的非官方复刻，不是官方发行。

## 直接试

- **在线版 / PWA（v2 声音修复）**：<https://lingmao233.github.io/zaixieyike/?v=2>
- **Android 13 APK**：[`zaixieyike-android-v1.0.0.apk`](https://github.com/lingmao233/zaixieyike/releases/download/v1.0.0/zaixieyike-android-v1.0.0.apk)（2,307,470 bytes；SHA-256 `68f77478bbd8ebe43bb856535f8feda77131c4cb64c64671f48121d0f87485e6`）
- **源码 bundle**：`zaixieyike-source-v1.0.0.zip`（本 Release 资产；完整源码也在仓库里）

## 本次更新重点

- **iPhone Safari 无脆皮声修复**：`navigator.audioSession.type = 'playback'`（iOS 16.4+ 忽略硬件静音键）；capture 阶段首个触摸手势内同步创建/恢复 AudioContext 并播放 1-sample 静音 buffer；`statechange/pageshow/focus/visibilitychange` 自动恢复被系统打断的音频。
- **声音真的大了**：72 段原录音峰值 0.17–0.23 → 0.78（约 +12 dB）；默认音量“轻声”→“标准”。
- **Seedance 声音工坊新增脆响/流心层**：任务 #42 脆皮裂壳（`crisp.wav` / `crisp1.wav`）、#43 奶油软芯挤压（`squishy.wav` / `squishy1.wav`）；首弹 24 款首裂时叠在材质录音上。
- **iPhone 无马达反馈补强**：更长更亮的按压涟漪、约 2.6% 挤压、最多 5.8px 位移、加强震屏与低频声学 thump；“震动”关掉时视觉涟漪仍触发。
- **PWA 缓存**：Service Worker 升级 `nienie-classic-v2`，文档网络优先，回访用户用带 `?v=2` 的链接可立即拿到新版。

## 这个仓库里有什么

- `zaixieyike/`：Web/Canvas 游戏源、PWA、74 段 WAV（含原录音备份与 Seedance 原稿）、`build_web.mjs`
- `android/`：离线 WebView 壳源码、`build_android.ps1`、签名说明（真实 keystore 未上传）
- `scripts/`：音频准备与在线版回归验证脚本
- `docs/`：截图、验证记录、本说明
- `dist/`：在线版单文件构建；仓库根的 `index.html` 是 GitHub Pages 入口
- `release/`：APK、校验与签名记录

## 已知边界

- 官方源程序未获得；原版 24 款名称/配色/提示依据原视频、@🐟 教程与社区重制补齐。
- 上游社区重制仓库 Tyler-Ruiche/zainieyike 没有 LICENSE；本仓库按 EDY 自用、非商业复刻保留，公开再分发/商用前请先解决授权。
- 本机 Android 13 模拟器没能启动，APK 已构建/签名/静态核对但真机启动仍待 EDY 在手机上确认。
- iPhone 的实际听感需真机确认；本机 Chromium 音频链与 WebKit 触摸路径已自动化验证（Windows 版 WebKit 没有 AudioContext）。
