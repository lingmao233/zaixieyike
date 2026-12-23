# 再捏一颗 · 前端源码（zaixieyike）

这是从社区重制项目 [Tyler-Ruiche/zainieyike](https://github.com/Tyler-Ruiche/zainieyike)（commit `f53db150180135cbc0e1945616925e10473d93d1`）拷贝并改造的 Web 游戏源码；**不是原版官方源码**。原版为抖音小游戏《再捏一颗》，作者 @🐟。上游原始 README 保存在 [`UPSTREAM_README.md`](UPSTREAM_README.md)，本次改造与证据见上级目录 [`SOURCE_NOTICE.md`](../SOURCE_NOTICE.md)。

## 构建

```powershell
cd zaixieyike
node build_web.mjs
```

- 输入：`web/`（HTML/CSS/JS 源）、`audio/*.wav`（74 段，含 v2 Seedance crisp/squishy）、`pwa/`（manifest、sw、图标）。
- 输出：`../dist/index.html`（单文件 + PWA 资源）、`zaixieyike/index.html`（同步副本）。
- 构建不需要 npm 依赖，也没有外部 CDN；运行期没有网络请求。
- 旧的上游 `build.mjs`（会生成微信/抖音小游戏并调用 ffmpeg）和 `verify.cjs`（依赖 `@napi-rs/canvas`）本次未保留；交付只走 Web 路线。上游版的完整文件仍在 `_research/zainieyike/`。

## 这个副本里改了什么

- `web/food.js`：05「开心果甜甜圈」→ **开心果巧克力圈**；11「牛奶蜜橙」→ **牛奶豆腐**（含标签、提示文案、馅色）。
- `web/materials.js`：02、24 的破壳提示 →「试试双指向中间挤」；18 →「按住拖动，或用双指捏」；11 改成豆腐提示。
- `web/physics.js`：01 的提示阈值改为 `opened > 6` →「试试双指向中间挤」；v2 增强按压视觉冲击（涟漪位移、缩放、震屏、触点亮环）。
- `web/extraArtLib.js`：`CATALOG_SERIES` 顺序改为原版四分类优先（脆皮/奶糯/果香/混搭），再全部 200、各扩展系列，最后我的 DIY。
- `web/game.js`：默认从 01 开始；经典 24 内循环且不跳扩展；原版四类图鉴隐藏搜索/随机并按全 24 款算进度；点击进度不再切系列；折叠式“更多玩法”；原生壳 `__nienieBack` / `__nieniePause` / `__nienieResume`。
- `web/page.html`：新标题/描述/PWA 元信息；`#count` 由 button 改 div；`moreToggle`、`toolsCollapse`；Android 震动桥预加载；原生壳内跳过 Service Worker。
- `web/ui.css`：更多玩法/收起、经典图鉴布局、粗指针最小触控尺寸（主钮 48px、工具 44px）。
- `web/analytics.js`：**删除**（上游会向 abacus.jasoncameron.dev 上报 PV/UV）；`build_web.mjs` 的模块列表不含 analytics。
- `pwa/`、`build_web.mjs`：本次新增的 PWA 壳与纯 Web 构建器。
- `web/feedback.js`（v2）：iOS `audioSession.type='playback'`；capture 阶段首触 AudioContext 解锁 + 静音 buffer；`statechange/pageshow/focus/visibilitychange` 恢复；master gain + DynamicsCompressor；`crisp/squishy` 预载并在首弹 24 款首裂时叠加；默认音量“标准”；`震动` 关掉时视觉涟漪仍响应；一次性的“脆皮声已开启”提示。
- `audio/*` + `scripts/prepare_audio.py`（v2）：72 段原录音峰值归一到 0.78（原 0.16–0.23）；Seedance 声音工坊任务 #42/#43 新 `crisp`/`squishy` 各两个变体；原录音在 `audio-original/`，原始生成稿在 `sounds-source/`。
- `pwa/sw.js`：v2 网络优先文档 + `nienie-classic-v2` 缓存，保证回访 iPhone 能拿到新版。

## 未改动的核心能力

200 款物品（首弹 24 + 扩展 176 + DIY）、74 段 WAV 录音、Canvas 2.5D 程序化美术、碎壳/流心/慢回弹物理、拆袋/套袋、小料、调馅、DIY、音效、触觉反馈与存档。音频/物品的原始来源说明见上级目录 `SOURCE_NOTICE.md`。

## 许可

上游 `Tyler-Ruiche/zainieyike` 没有 LICENSE 文件；本副本仅按 EDY 个人自用、非商业方式改造。公开分发/商用前请先取得相关授权或改用 MIT 底座。
