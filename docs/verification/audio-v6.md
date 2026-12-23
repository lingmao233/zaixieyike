# 网页 v6 · 音色和触摸测试

[手机试玩](https://lingmao233.github.io/zaixieyike/?v=6) · [图鉴试听](https://lingmao233.github.io/zaixieyike/?v=6&listen=1) · [逐款对应表](../material-sounds.md)

## 对听方法

先选[流心咸鸭蛋](https://lingmao233.github.io/zaixieyike/?v=6&listen=1&toy=1)，点图听一次，再切换“低沉”“柔和”“清脆”。切换音色会用同一段录音重放，点同一张图会换另一段。接着试[海盐薄巧](https://lingmao233.github.io/zaixieyike/?v=6&listen=1&toy=2)、[蜂蜜黄油薯片](https://lingmao233.github.io/zaixieyike/?v=6&listen=1&toy=170)和[极光水晶簇](https://lingmao233.github.io/zaixieyike/?v=6&listen=1&toy=114)。长按游戏页的扬声器按钮也可以调音色。

## 声音变化

- 默认使用柔和音色。原有的音量、静音、进度和 DIY 配方不变。切换音色不会重建音频通道。
- 对 34 组拟音分别调整音高和原声比例。糖片和晶石的尖响降得更多。咸鸭蛋保留第一声和碎片落下之间的间隔，流心声更轻。限制高速揉动时的升调。
- 高音调整仅在首次读取对应音色的录音时进行。相同音色的混音、音频缓冲区和备用 WAV 可重复使用。没有新增网络音频请求。

## 量化对照

2026-12-23 在 Windows 上使用 Chrome 159，将正式播放器接到 48 kHz 单声道 OfflineAudioContext。使用图鉴的破壳和揉动音量，每次固定一条录音，关闭随机变速。每个音量和音色组合渲染 200 款共 598 个破壳、608 个揉动片段。三档音量乘三种音色共 10,854 次。每个组合内分别比较破壳和揉动，未发现静音、重复波形或重建峰值越界。

与 [v5](https://github.com/lingmao233/zaixieyike/commit/b85444680ff4dd0bd81426844a13e5a309914fe7) 逐个片段配对。先求每段变化，再取中位数。高频使用 2.8 至 8.7 kHz 的四阶 Butterworth 带通测量。全频和高频都取最强连续 50 毫秒的均方根值。

| 柔和音色 | 破壳高频 | 破壳全频 | 揉动高频 | 揉动全频 |
| --- | ---: | ---: | ---: | ---: |
| 标准音量 | −6.9 dB | −0.3 dB | −6.1 dB | −0.4 dB |
| 响亮音量 | −6.5 dB | −0.2 dB | −6.0 dB | −0.4 dB |

以下为标准音量下的信号中位数，单位为 dBFS。所有档位的起音均在 10 毫秒以内，按首次达到各段重建峰值 15% 的时刻计算。峰值使用四倍插值估计。

| 音色 | 破壳高频 | 破壳全频 | 揉动高频 | 揉动全频 |
| --- | ---: | ---: | ---: | ---: |
| 低沉 | −28.5 | −12.9 | −33.4 | −16.6 |
| 柔和 | −24.2 | −13.0 | −28.8 | −16.6 |
| 清脆 | −21.0 | −13.0 | −25.4 | −16.3 |

## 交互与回归

- Chrome 在换款音效停止后逐款轻点，200 款都有信号，整轮复用同一音频通道。从触摸事件到提交第一个音源的中位数为 0.3 毫秒，95 分位为 0.7 毫秒。另做 600 次连续切换音色、换款和揉捏，每 200 次检查一次，待播放结束后活动音源、触点和残影均归零。
- Chrome 和 Playwright WebKit 27.2 都检查了 200 款的触摸与切换、九种屏幕尺寸的图鉴试听、同段对听、快速切换取消尾声、静音和设置记忆。Windows WebKit 主要验证界面及交互。音频波形由 Chrome 测量。
- 检查音频中断、冻结、关闭和备用播放器。备用 WAV 中三种音色波形不同，切回原档可得到相同波形。测试离线缓存从 v5 升到 v6，重开保留静音、音量和音色。
- 以上为浏览器与信号测试。尚未使用实体 iPhone 测量扬声器、触摸到听见声音的总延迟、电话中断及震动。

## 复查命令

从仓库根目录执行，环境说明见[源码说明](../../zaixieyike/README.md)。

```sh
node zaixieyike/build_web.mjs
python scripts/verify_audio.py
python scripts/verify_mix.py
python scripts/verify_materials.py --tone all --level 1
python scripts/verify_materials.py --tone all --level 2
python scripts/verify_materials.py --tone all --level 3
python scripts/verify_audition.py
python scripts/verify_touch.py --all-sounds
python scripts/verify_features.py
python scripts/verify_features.py --webkit
python scripts/verify_catalog.py
python scripts/verify_catalog.py --webkit
```
