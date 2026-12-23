# 网页 v5 · 材质声音与触摸验证

[手机试玩](https://lingmao233.github.io/zaixieyike/?v=5) · [图鉴试听](https://lingmao233.github.io/zaixieyike/?v=5&listen=1) · [逐款参考和定位](../material-sounds.md)

## 如何对听

先听[薯片](https://lingmao233.github.io/zaixieyike/?v=5&listen=1&toy=170)、[可颂](https://lingmao233.github.io/zaixieyike/?v=5&listen=1&toy=52)和[芝麻蛋卷](https://lingmao233.github.io/zaixieyike/?v=5&listen=1&toy=174)。这三款以前共用同一组破开和揉捏声。现在分别为薄片单断、酥皮带巧克力和卷层连续碎裂。再比较[牛奶豆腐](https://lingmao233.github.io/zaixieyike/?v=5&listen=1&toy=11)、[爆珠奶茶杯](https://lingmao233.github.io/zaixieyike/?v=5&listen=1&toy=28)和[弹珠汽水](https://lingmao233.github.io/zaixieyike/?v=5&listen=1&toy=40)的软颤、水泡和瓶口碰响。

## 覆盖范围

2026-12-23 在 Windows 上测试，使用 Chrome 159 和 Playwright WebKit 27.2。触摸和屏幕尺寸包含模拟 iPhone 13。扬声器的实际音量、系统静音键、硬件延时、震动与真实 iOS 后台中断仍需真机核对。

- 67 组 215 段 PCM 通过完整性检查。200 款中，主声和副声的有序组合互不重复，内芯和颗粒的有序组合也互不重复。每个动作都从不同短录音中选取变体。不同玩具可以共享某种材质的片段。
- 对每款分别做触摸、松手和拖动。Chrome、WebKit 中的 200 组接触及首捏事件都通过。另测了预加载、WebAssembly、标量和纯 JS 渲染路径。
- Chrome 逐款切换，在上一个声音结束后再按，实测 200 款均有波形输出，整轮复用音频通道。连续 600 次换款与揉捏后，待声音结束，触点、残影和活动音源均为零。
- 关闭或冻结 Web Audio 时测试备用 WAV 播放，检查其中 18 款的真实 WAV 开头，均有信号且互不相同。静音状态下保持无声。离线测试从 v4 缓存切换到 v5，并保留其他路径的数据。
- 图鉴测试包含快速切换、离开取消尾声、静音与主动开启、按质感搜索、随机试听、直接定位、进入捏捏、恢复上次选款。7 种宽高下检测到按钮无重叠、声音提示无裁切。

## 信号检查

将正式播放器接到 48 kHz 单声道 OfflineAudioContext，固定随机变速为零，逐一选择各主声的不同录音。每档 598 次首捏、608 次揉捏。每个动作在同一档位内的结果按 16 位 PCM 比对，无完全相同的输出。波形不同不能保证人耳能盲听分出全部 200 款。

| 音量 | 首捏 RMS50 中位数 | 揉捏 RMS50 中位数 | 单次动作最高重建峰值 |
| --- | ---: | ---: | ---: |
| 轻声 | −20.6 dBFS | −24.2 dBFS | −3.58 dBTP |
| 标准 | −12.7 dBFS | −16.0 dBFS | −1.81 dBTP |
| 响亮 | −10.7 dBFS | −13.7 dBFS | −1.39 dBTP |

RMS50 取片段最强的连续 50 毫秒，峰值按 4 倍插值估算。标准档从开始渲染到信号达到自身峰值的 15%，首捏中位数 3.15 毫秒、最大 7.27 毫秒，揉捏中位数 3.19 毫秒、最大 8.79 毫秒。这里测的是音频片段和混音图，未计入触摸识别、输出设备缓冲和空气传播。

## 复查命令

在项目根目录使用 Node.js、Python、NumPy、SciPy、Playwright、系统 Chrome 和 Playwright WebKit。

```sh
node zaixieyike/build_web.mjs
python scripts/verify_audio.py
python scripts/verify_mix.py
python scripts/verify_materials.py --level 1
python scripts/verify_materials.py --level 2
python scripts/verify_materials.py --level 3
python scripts/verify_audition.py
python scripts/verify_catalog.py
python scripts/verify_catalog.py --webkit
python scripts/verify_features.py
python scripts/verify_features.py --webkit
python scripts/verify_touch.py --all-sounds
```
