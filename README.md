# 再捏一颗 · 脆皮捏捏（在线版）

打开即玩：**<https://lingmao233.github.io/zaixieyike/>**

这是给 EDY 自用的《再捏一颗》脆皮捏捏模拟器在线/PWA 版本，与 Android APK 使用同一套离线前端：

- 首弹 24 款，原版四类：**脆皮 / 奶糯 / 果香 / 混搭**；01/24 流心咸鸭蛋。
- 单指按 / 拖，双指捏合 / 拉开；蜡壳裂开、流心挤出、松手慢回弹；音效 + 手机短震。
- 原版首屏只保留 图鉴 / 震动 / 重捏 / 下一个；“更多玩法”里收纳拆袋、双指模式、加小料、调馅、DIY。
- 图鉴往右滑可见 200 款扩展与 DIY；默认不混进首弹 24 款。
- 支持“添加到主屏幕”（PWA）与 Service Worker 离线缓存；APK 则完全不申请网络权限。

## 来源与署名

- **原版**：抖音小游戏《再捏一颗》，作者 **@🐟**（抖音号 11850575）。本页面不是官方版本，也没有拿到官方源码或原版素材包。
- **原视频**：烤拉拉（2026-12-20）<https://v.douyin.com/_XpWX0pIZK0/>；@🐟 的入口教程（2026-12-19）。
- **社区重制基线**：[Tyler-Ruiche/zainieyike](https://github.com/Tyler-Ruiche/zainieyike)，2026-12-21 版（commit f53db150180135cbc0e1945616925e10473d93d1）。这个仓库没有 LICENSE 文件，本次仅按 EDY 个人自用、非商业方式改造。
- 本次改造：首弹 24 款设为默认，还原原版轻盈首屏、名称/提示校正、扩展图鉴收纳、更多玩法折叠、PWA 离线缓存以及 Android 离线 WebView 壳。

如果后续要公开分发、商用或上架，请改用有明确许可的底座或先取得原版作者与社区作者的许可。

## 2026-12-22 声音与反馈 v2

- 修复 iPhone Safari 无脆皮声：`navigator.audioSession.type = 'playback'`（iOS 16.4+ 忽略硬件静音键）；在 capture 阶段的第一个触摸手势里同步创建/恢复 AudioContext 并播放 1-sample 静音 buffer；`statechange/pageshow/focus/visibilitychange` 自动恢复被系统打断的 AudioContext。
- 72 段原录音统一峰值归一（0.17–0.23 → 0.78，约 +12 dB）；默认音量改为“标准”。
- 使用 Seedance 声音工坊（Seed Audio 1.5，任务 #42 脆皮裂壳、#43 奶油软芯挤压）新增 `crisp` / `squishy` 两层，首弹 24 款的硬壳/软糯首裂各叠一层（A/B 两版）；总音效库 74 段。
- iPhone 网页没有马达震动：增强按压视觉涟漪/挤压/震屏，并在无震动设备上叠加低频声学 thump；“震动”关掉时视觉涟漪仍触发。
- 旧用户请用 **<https://lingmao233.github.io/zaixieyike/?v=2>** 打开一次绕过旧 Service Worker 缓存；新 SW 为网络优先文档 + `nienie-classic-v2` 缓存，之后正常链接即可。
- 完整验证见本地交付的 `docs/verification/web.txt` 与 `docs/verification/audio.txt`。