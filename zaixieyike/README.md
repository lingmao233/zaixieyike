# 游戏源码

Web、PWA 与新构建的 Android WebView 使用同一份本地内容。此前打包的 APK 不随网页 v6 更新。整体使用说明见 [项目首页](../README.md)。社区来源、作者署名和旧版素材记录见 [SOURCE_NOTICE](../SOURCE_NOTICE.md) 及 [原上游 README](UPSTREAM_README.md)。

## 生成网页

从仓库根目录执行 `node zaixieyike/build_web.mjs`。只需要 Node.js。构建器会校验拟音文件，依次拼接界面、绘图、渲染内核和交互代码，并把音频 PCM、WebAssembly 和着色器放进 HTML。输出同步到 `index.html`、`dist/index.html` 和 `zaixieyike/index.html`。线上托管使用整个 `dist/`，本机单独打开 HTML 也可玩。

| 修改目的 | 文件 |
| --- | --- |
| 手指、双指镜像、静音、换款和图鉴 | [game.js](web/game.js)、[page.html](web/page.html)、[ui.css](web/ui.css) |
| 裂纹、碎片、形变与液体 | [physics.js](web/physics.js)、[liquid.js](web/liquid.js)、[toppings.js](web/toppings.js) |
| 姿态权限、方向校准和节电 | [tilt.js](web/tilt.js) |
| 构建时调整拟音的音高和原声比例 | [master_foley.mjs](master_foley.mjs) |
| 每款的拟音、时间间隔和图鉴试听说明 | [sound-design.tsv](sound-design.tsv)、[soundDesign.js](web/soundDesign.js) |
| 音量、音色、敲击与裂壳触觉 | [feedback.js](web/feedback.js)、[materials.js](web/materials.js) |
| 声音生命周期、音频中断恢复与备用播放器 | [playback.js](web/playback.js)、[samples.js](web/samples.js) |
| 材质绘制与低性能回退 | [surface.js](web/surface.js)、[glSurface.js](web/glSurface.js)、[renderer/](renderer/) |
| 后台准备下一款插图 | [preload.js](web/preload.js)、[art.js](web/art.js) |
| 离线缓存和历史缓存迁移 | [sw.js](pwa/sw.js) |

## 重做声音

网页 v6 沿用的 67 组 215 个单声道 WAV 已放在 `foley/`。普通构建无需运行剪辑脚本。八个 `shell` 和 `snap` 主裂片段为 44.1 kHz，其余为 22.05 kHz。历史脚本 `scripts/make_foley.py` 只负责从 [Seed Audio 原稿](sounds-source/) 重切原来的 58 段。上版新增的 157 个 Sound 片段已作为处理好的素材随源码提供。

在 [sound-design.tsv](sound-design.tsv) 中按图鉴名称定位。主声和副声组成第一次破开，内芯和颗粒决定后续揉捏。间隔以毫秒为单位，速度以原速的百分比表示。每组音源使用同名的小写字母和数字编号，如 `ice0.wav`，至少两条。构建时检查两个组合在各款之间都不重复。

[master_foley.mjs](master_foley.mjs) 在构建时对部分声音降调，并按各组指定的比例混入原来的起音。输出仍然只含一份等长 PCM。源 WAV 保持原样。每个音色的高频调整和变速范围见 [samples.js](web/samples.js)。播放时缓存的混音、AudioBuffer 和本地 WAV 都区分音色。图鉴中切音色时锁定同一条录音，避免随机变化影响比较。

[soundDesign.js](web/soundDesign.js) 按动作和材质安排片段。每个动作合成一个短缓冲区，Web Audio 和备用本地 WAV 共用混音。图鉴试听依次触发破开和揉捏，离开、换款或切到后台会取消尾声。查看[逐款参考](../docs/material-sounds.md)和[验证记录](../docs/verification/audio-v6.md)。

```sh
node zaixieyike/build_web.mjs
python scripts/verify_audio.py
python scripts/verify_materials.py --tone all
python scripts/verify_audition.py
```

后两个脚本需要 Playwright 和 Chrome。音频渲染还需要 NumPy 和 SciPy，试听界面还使用 Playwright WebKit。

Web Audio 在页面范围内复用。按下时在真实手势中请求启动，换款会短暂淡出上一款。Safari 在失去焦点后曾出现 [状态正常但声音停止的情况](https://bugs.webkit.org/show_bug.cgi?id=276016)。播放器同时检查状态和音频时钟，退到后台就清理旧计时器。遇到关闭、时钟停滞或无法恢复的中断，下一次交互会建立新通道。连续失败时暂时改用本地 WAV 播放。声音开关独立于震动开关。

## 重编渲染模块

`renderer/surface.c` 维护共享网格、碎壳几何和 CPU 着色。`surface.frag` 在支持的 WebGL 2 环境中处理逐像素合成。源文件旁已附两个小型预编译模块，只有修改 C 代码才需重编。

```sh
python -m pip install ziglang==0.14.1
python scripts/build_surface.py
node zaixieyike/build_web.mjs
```

优先用可用的 GPU。着色器编译期间、创建失败或 WebGL 上下文丢失时继续用 WebAssembly 绘制。无法启用 SIMD 时用标量内核。浏览器禁用 WebAssembly 时走纯 JavaScript。拖动连续五帧慢于 35 毫秒时，按实测帧间隔临时调整最后一层画布。模拟网格及手指坐标保持不变。

后台绘图仅处理下一款内置插图。命中时直接接收位图和像素数据。用户直接从图鉴跳转、浏览器缺少 OffscreenCanvas 或内存有限时可同步绘制。DIY 图片始终留在本页面。

[测试命令、对照数据与设备限制](../docs/verification/README.md)
