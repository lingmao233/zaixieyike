# 再捏一颗 1.1.0 · 本地验证

[网页 v6 音色与换款测试](audio-v6.md)覆盖三种音色、三档音量、图鉴对听、离线重开和备用播放器。

[网页 v5 逐款声音与图鉴试听测试](audio-v5.md)包含 200 款换款测试和三档音量的逐样本渲染。[网页 v4 音量与触摸测试](audio-v4.md)覆盖新增的响亮档、长按调音和混合采样率。下方保留网页 v3 首次优化时的对照数据及 Android 体验包记录。

2026-12-23 在 Windows 上对 [5036802](https://github.com/lingmao233/zaixieyike/commit/5036802c0c81cb531f2e758822e8374641fa5986) 和本次构建进行了对照。自动化覆盖 Chromium 159.0.8154.113 与 Windows WebKit 27.2。iPhone 13 使用 Playwright 的浏览器配置。实际 iPhone 和 Android 的扬声器、侧边静音开关、蓝牙延迟、马达、陀螺仪和原生安装仍需真机验证。

## 捏下一颗还能听到声音吗

- 首次启动无声，真实触摸后有输出。用“下一个”、图鉴和“重捏”切换，正常状态下一直复用同一条音频通道。测试中额外模拟了关闭、时钟冻结、系统中断及恢复请求长时间未完成。实际挂起后恢复时保留了可用通道。连续两次失败可回退到本地 WAV 播放。
- 每次换款都等按钮音结束且分析器回到零，再由 Chrome 触屏接口轻点中央。**200 / 200** 款都触发形变和至少两个音源。Web Audio 总线峰值在 **0.420～0.907** 之间，整轮没有重新创建音频通道。触点事件到第一个音源启动调用的中位数为 0.2 ms，95 分位 0.3 ms。这只计量脚本提交，不包含设备和扬声器延迟。
- 另做 600 次连续换款和揉捏的压力测试，每 200 次回到咸鸭蛋，等待声音结束再回收垃圾。三次取样中，计数的动态图层画布均为 12，监听器均为 201。音频通道仍处于运行状态，活动音源、触点和残影归零。此项没有测量设备总内存。
- 58 段短音均可解码、内容各异。定义起音为第一次到达片段自身峰值的 15%。`shell` 为 2.3～2.5 ms，`snap` 为 1.5～2.3 ms。上一版两个 `crisp` 片段分别为 112.74 和 207.85 ms。声音结果见 [素材检查](audio.txt)、[触摸与总线测量](touch.txt) 和 [降级播放](controls.txt)。

## 跟手性

使用同一台 Ryzen 7 8845H / Radeon 780M 电脑。390 × 664 CSS 像素，设备像素比 3，关闭声音与震动以单独比较画面。先预热 1.1 秒，每项让两根手指沿相反轨迹同步揉捏 3 秒，最后再回到第一颗。单位为每秒动画帧回调数，越高越流畅。

| 项目 | Chrome 原速，旧 → 新 | Chrome CPU 降速 4 倍，旧 → 新 | Windows WebKit，旧 → 新 |
| --- | ---: | ---: | ---: |
| 流心咸鸭蛋 | 67.5 → 142.8 | 13.7 → 67.5 | 14.5 → 30.9 |
| 海盐薄巧 | 81.0 → 143.4 | 15.6 → 70.5 | 15.0 → 31.3 |
| 牛奶豆腐 | 96.8 → 143.7 | 20.7 → 93.1 | 16.0 → 32.5 |
| 碳酸雪花 | 64.7 → 139.4 | 13.3 → 80.8 | 12.9 → 30.0 |
| 回到流心咸鸭蛋 | 68.8 → 136.2 | 14.5 → 61.1 | 15.3 → 30.8 |

在 CPU 降速 4 倍的 Chrome 首次测量中，流心咸鸭蛋更新物理和提交绘制的中位耗时从 67.2 ms 降到 12.5 ms。Chrome 保持 864 像素画布。Windows WebKit 使用了拖动期间的 432 像素画布，结束后恢复 864 像素。调度、屏幕刷新率和浏览器合成路径都会影响结果。所有运行的帧间隔、分位数、绘制后端、换款和提交耗时均在 [benchmark.json](benchmark.json)。

## 兼容性和其他回归

| 覆盖 | 结果 |
| --- | --- |
| 图鉴 200 款、42 种模式 | Chrome WebGL 2、标量和 SIMD WebAssembly、纯 JS、Windows WebKit WebGL 2 及 Chrome 后台预绘共 6 轮，每轮 200 款通过。[图鉴日志](catalog.txt) |
| 换款 | 预绘命中时切换逻辑中位耗时 3.2 ms，95 分位 7.7 ms。测试提前等候下一款准备好。同步生成也独立通过，耗时见图鉴日志。 |
| 输入与动效 | 双指揉捏、单指镜像、取消、失焦、静音、倾斜权限拒绝与允许、弹珠运动及校准通过。传感器事件为模拟输入。[触摸日志](touch.txt) |
| 工具与界面 | 六种小料、拆袋、内馅、稠度、气泡、DIY 双图层、暗色款、配方重开、随机款、17 种屏幕尺寸与横竖屏覆盖。Chrome 中额外强制 WebGL 中断、Web Audio 缺失及持续冻结。[工具日志](controls.txt) |
| 离线与更新 | 本机 HTTP 返回、原生壳桥接模拟、旧缓存迁移、离线重载及带查询参数的离线入口均通过。未观察到第三方页面请求。[网页日志](web.txt) · [截图](../screenshots/) |
| Android | 独立体验包的 v2 和 v3 签名、ZIP 对齐、压缩包完整性、入口及权限清单通过。9 项资源逐字节匹配 `dist/`。仅声明震动权限。[静态校验记录](android.txt) |

## 复现

可在仓库根目录运行。测试环境使用 Node.js 22.19.0、Python 3.13、Playwright 1.66.1、系统 Chrome 和 Playwright WebKit。构建器使用已提交的 WAV 与 WASM，无需安装数值库或编译工具。重新生成素材时使用 NumPy 2.1.2、SciPy 1.14.1 和 ziglang 0.14.1。

```sh
node zaixieyike/build_web.mjs
python -m pip install playwright
python -m playwright install webkit
python scripts/verify_audio.py
python scripts/verify_online.py
python scripts/verify_touch.py --all-sounds
python scripts/verify_features.py
python scripts/verify_features.py --webkit
python scripts/verify_catalog.py
python scripts/verify_catalog.py --webkit
python scripts/verify_catalog.py --backend wasm
python scripts/verify_catalog.py --backend scalar
python scripts/verify_catalog.py --backend js
python scripts/verify_catalog.py --preload
python scripts/benchmark_touch.py --duration 3000
python scripts/benchmark_touch.py --duration 3000 --cpu 4
python scripts/benchmark_touch.py --duration 3000 --webkit
```

`verify_online.py` 默认启动临时本机站点并写入网页记录和截图。使用 `GAME_URL` 可以指定已部署的同版本入口。图鉴的 GPU、预绘和故障注入测试需要对应环境支持这些接口。对照旧版时把旧提交的 `dist/index.html` 保存在另一个目录，性能命令增加 `--build 文件路径`。测试记录里的时间与回调数会随运行环境波动。

## iPhone 真机复核路径

1. 通过 Safari 打开新版本，确认首屏有“音效”按钮。点一下流心咸鸭蛋，听裂壳，继续画圈揉馅。
2. 点“下一个”后立即轻按海盐薄巧，再从图鉴切到牛奶豆腐。连续切换、重捏，确认能听见不同材质的敲击与揉捏。
3. 切到别的应用、锁屏、回来后再点一次。关闭音效后换款应保持静音，打开后应恢复先前音量。
4. 在安全站点主动开启倾斜流心，静止校准，再倾斜观察流心或弹珠。拒绝权限时普通触摸仍应可用。
