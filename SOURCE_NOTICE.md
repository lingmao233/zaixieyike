# 来源与许可说明 / Source Notice

## 原版作品

- **游戏名**：《再捏一颗》；图鉴页名「捏捏图鉴」。
- **作者**：抖音账号 **@🐟**（抖音号 `11850575`，主页 <https://www.douyin.com/user/MS4wLjABAAAAofCWaXyF7ohHd56m7-ymSHs7nYnFbogFrx47t0BuflA>）。作者简介“持续更新游戏 喜欢可以关注我”。
- **原视频**：烤拉拉 2026-12-20 14:28 发布，aweme `7721269355942218347`，<https://v.douyin.com/_XpWX0pIZK0/>。文案“不允许任何人没玩过这个电子版捏捏作者@🐟”。
- **作者教程**：@🐟 2026-12-19 发布，aweme `7720997369538975419`，标题区标签 `#捏捏乐 #脆皮捏捏 #声控解压 #小游戏`；画面显示 `01/24 流心咸鸭蛋`、`02/24 海盐薄巧`、`15/24 爆浆烤红薯`、`18/24 糖炒栗子`、`24/24 薄荷生巧` 与「捏捏图鉴」四分类。
- **官方源程序 / 原版素材包**：本轮公开检索（Google/百度/Bing、GitHub 仓库与代码搜索、抖音公开页）未找到。原版运行在抖音客户端内；不冒充官方，也没有把原视频画面或原版音效直接当素材打包。

## 社区重制基线

- 仓库：[Tyler-Ruiche/zainieyike](https://github.com/Tyler-Ruiche/zainieyike)
- 使用提交：`f53db150180135cbc0e1945616925e10473d93d1`（2026-12-21 23:34 +0800，“Fix WeChat DevTools code quality audits (lazyCodeLoading + 157KB MP3 audio)”）
- **许可状态**：仓库顶层没有 LICENSE / COPYING / NOTICE 文件。按 EDY 明确确认的“自用”范围改造；如果后续公开分发、商用或上架，应先换用有明确许可的底座或取得上游与原作者许可。
- 基线提供：200 款物品定义与程序化 Canvas 2D 美术（`web/food.js`、`web/extraArtLib.js`、`web/catalogExtra1..6.js`）、软体/破壳/流心物理（`web/physics.js`、`web/liquid.js`）、72 段 WAV 录音（`audio/*.wav`）、音效与震动层（`web/feedback.js`）、界面与交互（`web/page.html`、`web/ui.css`、`web/game.js`）、PWA/构建思路（原 `build.mjs`）。
- 上游还有微信小游戏、微信小程序、抖音小游戏工程；本次交付**只使用 Web 构建路径**，不打包这些小程序工程（Android APK 是原生 WebView 壳 + 同一单文件 Web 应用）。

## 网页 v6 音色调整

沿用下面列出的 215 段 Seed Audio 和 OpenAI Sound 拟音。用[分组调音脚本](zaixieyike/master_foley.mjs)处理薄壳、糖片、晶石等材质，并在[播放器](zaixieyike/web/samples.js)中提供低沉、柔和、清脆三种音色。用户提供的实拍仅用于对照，没有打包到游戏中。

## 网页 v5 材质拟音

本次用 OpenAI Sound 生成八组拟音原稿，分别处理薄壳、鲜果、软馅、冰饮、晶石、捏捏玩具、面包米食、液体。剪取瞬态、调整采样速度和响度并淡化切口，得到 54 组 157 个独立片段。它们和先前的 Seed Audio 拟音共同组成 [foley](zaixieyike/foley/) 中的 215 段素材。不同动作根据[逐款配声表](zaixieyike/sound-design.tsv)混合播放。

公开的[逐款参考](docs/material-sounds.md)和用户提供的视频用于对照声音、动作或质感。游戏不包含这些参考来源的音视频，也不在运行时访问外站。

## 网页 v4 破壳声更新

沿用仓库中已有的四条工坊原稿。对照过[脆片系列](https://www.bilibili.com/video/BV1d28i6rEhT/?t=8)、[黄油捏捏厚度对比](https://www.bilibili.com/video/BV1EWYv6JESL/?t=9)和[脆皮软心砖](https://www.bilibili.com/video/BV1kSNVeyEL9/?t=1)的断裂节奏。实拍音频只用来试听，没有混入游戏或提交到仓库。生成过程见[拟音脚本](scripts/make_foley.py)。

## 1.1.0 声音与交互更新

此次改动从 [lingmao233/zaixieyike 的 5036802](https://github.com/lingmao233/zaixieyike/commit/5036802c0c81cb531f2e758822e8374641fa5986) 继续开发。保留现有程序化插图。下方早期改造清单和素材记录仅描述仓库历史。

- 用 [Crinklet 的实物捏压录音](https://crinklet.com/zh#the-sound) 比较敲击、裂壳、细碎摩擦与软芯的相对音色和节奏。没有把参考录音放入项目。
- 经用户授权，在声音工坊用 Seed Audio 1.5 提交两次付费生成。去掉容器元数据后保存为 `zaixieyike/sounds-source/seed-audio-01-wax.wav` 和 `seed-audio-02-knead.wav`。约 7.07 秒的第一条包含敲蜡、开裂、细屑和揉碎，约 3 秒的第二条着重碎壳混入软泥的质感。
- [make_foley.py](scripts/make_foley.py) 将这两条与仓库已有的两条工坊原稿（#42、#43）分层剪辑、过滤、调节瞬态及响度，得到 13 组共 58 段短音。当前 Web 和体验 APK 只打包 `zaixieyike/foley/` 下的拟音。旧版 `audio/`、`audio-original/` 保留供对照。
- 新增渲染内核及着色器源码在 [renderer/](zaixieyike/renderer/)。应用内的 DIY 图片仅保留在当前页面内存中，传感器读数仅用于物理模拟。
- 1.1.0 的测试截图由本地构建生成。验证条件与限制见 [本地测试记录](docs/verification/README.md)。

## 历史改造清单（至 v2）

| 文件 | 改动 |
| --- | --- |
| `web/food.js` | 05 名称改回 **开心果巧克力圈**；11 改为 **牛奶豆腐**（含标签/提示/馅色）；首屏仍是 24 款。 |
| `web/materials.js` | 4 条提示语对齐原版教程：02、24 破壳后“试试双指向中间挤”；18“按住拖动，或用双指捏”；11 改为豆腐文案。 |
| `web/physics.js` | 01 的“沿裂缝挤，把流心推开”→“试试双指向中间挤”阈值改为 `opened > 6`（拖拽到第 7 次破壳事件时切换，已测）。 |
| `web/extraArtLib.js` | `CATALOG_SERIES` 顺序：脆皮/奶糯/果香/混搭 4 个原版分类最前，接着全部 200、第二弹、各扩展系列，最后我的 DIY；未知项回退到“全部”。 |
| `web/game.js` | 默认首页从 32 改为 0；新增 `getBrowseOrder`（经典 24 内循环；从扩展进入后只在扩展内循环）；禁用 count 误触切系列；原版四类图鉴模式的计数、隐藏搜索；折叠式“更多玩法”；`__nienieBack`/`__nieniePause`/`__nienieResume` 原生钩子。 |
| `web/page.html` | 更新标题/描述/PWA manifest/图标；count 由 button 改为 div；新增 moreToggle 与收起按钮；加入 Android 震动桥的预加载脚本；原生壳内不注册 Service Worker。 |
| `web/ui.css` | 新增 moreToggle 与收起按钮；原版经典图鉴隐藏 .shelf-tools 并把卡片上移；粗指针下放大最小触控尺寸（主钮 48px，工具 44px）；深色扩展款适配。 |
| `web/feedback.js` | v2：iOS `audioSession.type='playback'`；capture 阶段首触 AudioContext 解锁 + 1-sample 静音 buffer；statechange/pageshow/focus/visibilitychange 恢复；master gain + DynamicsCompressor；`crisp/squishy` 预载与首裂叠加；默认“标准”音量；视觉涟漪在“震动”关掉时也响应；一次性的“脆皮声已开启”提示。 |
| `web/physics.js`（v2） | 视觉冲击增强：按压涟漪最长约 5.8px 位移、缩放 2.6%、震屏加大；`hapticKick` 不再要求 `level>0`；经典 24 款触点光环 15px。 |
| `web/analytics.js` | **删除，不进入构建**。上游版本会向 `abacus.jasoncameron.dev` 上报 PV/UV；本交付要求离线、零第三方请求。 |
| `build_web.mjs` | 新增的纯 Web 构建脚本：WAV 校验→base64 内嵌→拼装单 HTML→复制 PWA 资源→输出 `dist/` 与 `zaixieyike/index.html`；强制 LF 行尾；校验 74 段 WAV 与 crisp/squishy 对。 |
| `pwa/*` | 新写 manifest、Service Worker 离线壳；图标源自本游戏渲染的 01 流心咸鸭蛋截图；v2 Service Worker 改网络优先文档 + 缓存版本 `nienie-classic-v2`。 |
| `scripts/prepare_audio.py`、`audio/*`（v2） | 72 段原录音峰值归一（0.17–0.23→0.78）；Seedance 生成 crisp/squishy 并用 FFmpeg 转 22.05k mono、生成 A/B 变体；原录音备份在 `audio-original/`。 |
| `android/*` | 新增原生 WebView 壳、离线虚拟源、震动桥、Back 钩子、文件选择器、保存状态、构建与签名脚本。 |
| `scripts/verify_online.py` | 新写的在线版回归测试（Playwright）。 |

## 早期版本的本地证据文件（不随源码分发）

- `_research/keyframes/`：从原视频抽出的 720×1280 关键帧（包括 01/24 流心咸鸭蛋、02/24 海盐薄巧、05/24 开心果巧克力圈、11/24 牛奶豆腐、15/24 爆浆烤红薯、13/24 图鉴等）。
- `_research/tutorial_original_01.jpg` 与 `_research/tutorial_sheet.jpg`：@🐟 教程的逐秒帧；用于核对原版 UI 结构、提示语和名称。
- `_research/author_covers_sheet.jpg`：@🐟 主页 9 张作品封面（封面里写有“再捏一颗”“入口教程”“本游戏完全免费，谨防上当受骗”）。
- `_research/compare_reference_vs_clone.jpg`：原版教程画面 vs 社区基线在本地运行的首屏对比。
- `_research/zainieyike/`：未修改的上游克隆，便于 diff 追溯；`_research/online-squishy-model/`、`crispy-squishy-pro/`、`crunchy-squish-lab/` 等模型/参考项目。

## 旧版音频与图片素材（至 v2）

- **上游 72 段 WAV**：复制自社区基线 `audio/`（`sounds/build_sounds.py` 及录音见上游仓库；README 称其中一部分由 ElevenLabs 生成）。v2 前峰值只有 0.16–0.23，现全部按峰值 0.78 归一（约 +12 dB），时长/采样率不变；未改内容的原文件完整备份在 `zaixieyike/audio-original/`。
- **Seedance 新增音效**（2026-12-22，使用 EDY 授权的 Seedance 声音工坊 admin 账号，Seed Audio 1.5 文生音频）：
  - 任务 **#42**：`crisp` 脆皮裂壳/碎屑拟音。提示词约 2.2s，`[0.0–0.3] 干脆爆裂咔嚓`、`[0.3–1.1] 咔啦咔啦密集脆裂`、`[1.1–1.6] 捻碎壳渣`、`[1.6–2.2] 碎屑收尾`；明确“只生成音效，不要旁白/人声/音乐/环境铺底”。服务端 usage 2200ms，成品 2.045s → 裁剪为 `crisp.wav` 1.92s / `crisp1.wav` 1.72s（1.085× 音高变体）。原始生成稿 `zaixieyike/sounds-source/seedance-task42-crack.wav`。
  - 任务 **#43**：`squishy` 奶油软芯挤压拟音。提示词约 2.0s，`[0–0.5] 黏糯咕叽`、`[0.5–1.1] 湿润拉丝`、`[1.1–1.6] 小气泡啵叽`、`[1.6–2.0] 收束`；同样纯音效。服务端 usage 2000ms，成品 1.801s → `squishy.wav` 1.80s / `squishy1.wav` 1.84s（0.955× 音高变体）。原始生成稿 `zaixieyike/sounds-source/seedance-task43-squish.wav`。
  - 任务 ID 与生成时间：`/api/audio/tasks` #42、#43，2026-12-22 18:40（Asia/Shanghai）；状态 succeeded。任务输出仅用于本次 EDY 自用项目。
- **使用方式**：`feedback.js` 在首弹 24 款首裂时叠加：硬脆类（shell/snap/flake/icing/nut）叠加 `crisp`，软糯类（foam/puff/milk/mochi/squish/fruit/citrus/pop/peel/bite）叠加 `squishy`；各带 A/B 两个变体。其它材质/扩展款仍用原音效库（已归一化）。
- 所有物品图像：由 `web/food.js`、`web/extraArtLib.js` 等在运行时 Canvas 程序化绘制，没有单独的外部图片文件。
- 应用图标 / PWA icon：从我们本地渲染的 `docs/screenshots/01-home.png` 裁切咸鸭蛋+包装袋，再由 Pillow 缩放；非原版官方图标。
- 早期版本曾用 `scripts/verify_online.py` 对线上页面截图。当前脚本默认验证本地 `dist/`。

## 结论

- 这是**基于公开社区重制代码的二次改造**，不是官方源码，也不宣称对原版美术/音频拥有版权。
- 当前交付仅用于 EDY 本人手机自用；公开再分发前请先解决上游无 LICENSE 与原版权利归属问题。
