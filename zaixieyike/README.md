# 游戏源码

Web、PWA 与新构建的 Android WebView 使用同一份本地内容。此前打包的 APK 不随网页 v4 更新。整体使用说明见 [项目首页](../README.md)。社区来源、作者署名和旧版素材记录见 [SOURCE_NOTICE](../SOURCE_NOTICE.md) 及 [原上游 README](UPSTREAM_README.md)。

## 生成网页

从仓库根目录执行 `node zaixieyike/build_web.mjs`。只需要 Node.js。构建器会校验拟音文件，依次拼接界面、绘图、渲染内核和交互代码，并把音频 PCM、WebAssembly 和着色器放进 HTML。输出同步到 `index.html`、`dist/index.html` 和 `zaixieyike/index.html`。线上托管使用整个 `dist/`，本机单独打开 HTML 也可玩。

| 修改目的 | 文件 |
| --- | --- |
| 手指、双指镜像、静音、换款和图鉴 | [game.js](web/game.js)、[page.html](web/page.html)、[ui.css](web/ui.css) |
| 裂纹、碎片、形变与液体 | [physics.js](web/physics.js)、[liquid.js](web/liquid.js)、[toppings.js](web/toppings.js) |
| 姿态权限、方向校准和节电 | [tilt.js](web/tilt.js) |
| 音量、音色、敲击与裂壳触觉 | [feedback.js](web/feedback.js)、[materials.js](web/materials.js) |
| 声音生命周期、音频中断恢复与备用播放器 | [playback.js](web/playback.js)、[samples.js](web/samples.js) |
| 材质绘制与低性能回退 | [surface.js](web/surface.js)、[glSurface.js](web/glSurface.js)、[renderer/](renderer/) |
| 后台准备下一款插图 | [preload.js](web/preload.js)、[art.js](web/art.js) |
| 离线缓存和历史缓存迁移 | [sw.js](pwa/sw.js) |

## 重做声音

`foley/` 已含全部 58 段单声道 PCM。普通构建无需再次访问声音工坊。需要修改素材时，从四条 [原始拟音](sounds-source/) 调整剪辑与混合。

```sh
python -m pip install numpy scipy
python scripts/make_foley.py
python scripts/verify_audio.py
node zaixieyike/build_web.mjs
```

生成脚本中剪辑位置和时长单位均为毫秒。网页 v4 的 8 段主裂声保留原稿 44.1 kHz，另外 50 段使用 22.05 kHz。构建器逐段读取采样率，Web Audio 和备用 WAV 播放器共享时长与音量设置。可用 `python scripts/verify_mix.py` 检查主裂声的响度和峰值，见[测试条件](../docs/verification/audio-v4.md)。`knock`、`press` 表示壳与软芯的接触。`shell`、`snap`、`chip`、`crumb`、`crush` 对应壳裂、脆断、细碎屑、酥脆与揉碎。`cream`、`knead`、`pop`、`juice` 对应软馅、揉泥、爆珠与汁液。`lift`、`bag` 是松手与包装。`audio/`、`audio-original/` 与 `scripts/prepare_audio.py` 来自历史版本，不参与当前构建。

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
