# 网页 v4 的破壳音效

[手机试玩](https://lingmao233.github.io/zaixieyike/?v=4) · [素材生成](../../scripts/make_foley.py) · [浏览器混音检查](../../scripts/verify_mix.py)

## 手机试听

轻点流心咸鸭蛋，听按压后突然裂开的第一声和随后几颗更轻的碎响。长按扬声器按钮约半秒可选轻声、标准、响亮。调好后点“完成”。轻点按钮仍可静音和恢复。也能从“更多玩法 → 调馅”进入同一组设置。

## 测量方法

2026-12-23 在 Windows 的 Chromium 159 上运行。取四段 `shell` 首裂，在 48 kHz 输出、播放速率 0.965 下分别寻找能量最大的 50 毫秒。表中数值为四个片段各自的 RMS 电平在分贝刻度上的平均值。频段一列使用 1.8～8 kHz 带通滤波后独立寻找最大窗口。基线为 [v3](https://github.com/lingmao233/zaixieyike/commit/18b04a8e8fa6083e3a912ba27a5b99f2eb9e52e3) 的原有片段和输出链路，首裂增益 0.94。v4 使用新片段和新链路，首裂增益 1。

| 流心咸鸭蛋 | 全频段 dBFS | 1.8～8 kHz dBFS |
| --- | ---: | ---: |
| v3 标准 | -13.91 | -18.79 |
| v4 轻声 | -19.15 | -21.04 |
| v4 标准 | -11.32 | -13.31 |
| v4 响亮 | -9.54 | -11.62 |

八段 `shell` 和 `snap` 分别以 44.1 和 48 kHz 输出，覆盖三档音量和五个播放速率。240 次离线 Web Audio 渲染均有信号，同一片段随档位逐级增响。对输出做四倍插值后，最高估计真峰值为 -1.05 dBTP。这些数据反映浏览器送出的数字信号。实际 iPhone 外放声压、静音开关、蓝牙和系统中断仍需真机确认。

## 回归与复现

Chrome 移动触摸测试逐个切换 200 款并在切换音结束后点按，检查触摸、形变、音源数量和总线信号。另测长按、静音、恢复、离线重开、音频通道关闭、冻结与中断。禁用 Web Audio 并将媒体音量设为只读后，备用 WAV 的三档电平仍有区别。Chrome 和 Windows WebKit 另测了 17 种窗口尺寸与常用工具。

```sh
node zaixieyike/build_web.mjs
python -m pip install numpy scipy playwright
python -m playwright install webkit
python scripts/verify_audio.py
python scripts/verify_mix.py
python scripts/verify_touch.py --all-sounds
python scripts/verify_features.py
python scripts/verify_features.py --webkit
```

测试默认调用本机安装的 Chrome。重做拟音可先运行 `python scripts/make_foley.py`，然后重新构建网页。所有输入都在 `zaixieyike/sounds-source/` 内。
