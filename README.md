# 再捏一颗 · 脆皮捏捏

**1.1.0 体验版 · 网页 v6**　轻点听壳裂开，按住滑动把碎片揉进馅里。双指从两侧向里捏，可以把流心挤出来。保留经典 24 款、扩展 176 款和 DIY。

**[手机直接试玩](https://lingmao233.github.io/zaixieyike/?v=6)** · [点图试听](https://lingmao233.github.io/zaixieyike/?v=6&listen=1) · [200 款声音和参考](docs/material-sounds.md) · [单文件网页](index.html) · [局域网试玩](手机试玩.cmd) · [测试记录](docs/verification/README.md) · [来源说明](SOURCE_NOTICE.md)

<img src="docs/screenshots/01-home.png" width="260" alt="流心咸鸭蛋首屏"> <img src="docs/screenshots/05-egg-broken.png" width="260" alt="捏开蛋壳后推动流心">

## 试玩

- **手机直接打开**　用 Safari 或 Chrome 打开 [GitHub Pages 体验版](https://lingmao233.github.io/zaixieyike/?v=6)。试捏流心咸鸭蛋，再点“下一个”听海盐薄巧。**长按首页的扬声器按钮**可分别调整音量和音色。默认音色为“柔和”，还想再低一点可选“低沉”。
- **电脑**　用浏览器打开下载后的 `index.html`。左右方向键换款，R 重捏，按住 Shift 拖动可模拟双指。将焦点移到食物后可用空格按压。
- **iPhone 或 Android 手机**　电脑和手机接入同一个可信 Wi-Fi。在装有 Python 3 的 Windows 电脑双击 `手机试玩.cmd`。按电脑页面上的地址在 Safari 或 Chrome 打开，装有 OpenCV 的电脑还会显示本地生成的二维码。关掉命令窗口即可停止分享。其他系统可运行 `python scripts/preview.py --lan --show`。
- **离线安装与倾斜**　将 [dist](dist/) 内的文件一起部署到可用的 HTTPS 站点。Safari 中可用“分享 → 添加到主屏幕”。局域网 HTTP 试玩只用于测试触摸和声音。仓库已有的 [v1.0.0 APK](release/zaixieyike-android-v1.0.0.apk) 和 [历史发布页](https://github.com/lingmao233/zaixieyike/releases/tag/v1.0.0) 对应旧版。本地构建不会自动更新 GitHub Pages。

## 先听再选

在图鉴左上角点“试听”。点一张图，先听破开，再听揉动。切换「低沉 / 柔和 / 清脆」会用同一段录音重放，再次点图才会换一段。音色会自动记住，静音时仍保持安静。连续点不同款，上一款会立刻收声。选好后点“捏这款”进入游戏。只试听不会记入进度。切到“全部”可以搜名称，也能搜“拉丝”“气泡”“脆断”等声音特征。

<img src="docs/screenshots/12-audition.png" width="260" alt="图鉴里点图试听，右上角可以直接捏这款">

## 怎么玩

1. 在流心咸鸭蛋上轻点一下，再按住慢慢画圈。按压时有薄膜轻响，壳破的一瞬有一声脆裂，接着是几颗更轻的碎声。手指下的碎片变细、裹上馅以后，摩擦声会逐渐变软。按住不动时不会反复播放一整段录音。
2. 点击“下一个”切到海盐薄巧，再去“图鉴 → 奶糯”选牛奶豆腐。声音和震动分别控制。轻点首页的扬声器按钮可以静音，再点一次恢复上次选择的音量。
3. “更多玩法”里可拆袋、启用双指镜像、撒小料、调馅和 DIY。长按“震动”也能进入手感设置。DIY 配方和进度存在浏览器本地，导入的图片仅在本次会话使用。
4. 支持方向感应的安全页面可在“更多玩法 → 调馅 → 倾斜流心”中选择开启。先保持手机静止，再轻轻倾斜。捏开的液体和弹珠会跟随方向移动。可随时校准或关闭，未授权也能正常玩。iPhone 网页的马达反馈取决于系统和浏览器。

## 这一版改了什么

- **声音**　调低了薄巧、糖壳、水晶、弹珠等材质里突出的尖响，减轻触碰声，限制快速揉动时的升调幅度。咸鸭蛋破开时，等壳裂开后再听到流心。200 款分别配置了破开和揉动的声音。67 组、215 个短片段构成音效库。比如海盐薄巧是短促的折断，芝麻蛋卷是卷层连续碎裂，珍珠奶茶有颗粒弹动和液体晃动。每款有多个变化，换款只淡出旧音，保留音频通道。详见[声音表](docs/material-sounds.md)和[音频与触摸验证](docs/verification/audio-v6.md)。
- **跟手性**　触点立即产生形变，快速松手也能触发破壳。第一次按到圆环或配料中央的空隙时，可压到近旁的真实壳边或配料。重捏复用原画。支持后台绘图时只提前准备下一款。
- **绘制**　借助 WebGL 2 和 WebAssembly 加速裂纹、液体和表面形变。保留标量和纯 JavaScript 路径。持续掉帧时临时降低拖动时的画布分辨率，停止后自动恢复。小屏横屏分开摆放食物和操作区。
- **离线版**　网页内嵌音效和渲染代码，PWA 更新只清理本游戏对应路径的旧缓存。Android 壳保持离线，修正了马达脉冲的起始时序。

## 构建与验证

在项目根目录运行以下命令。网页构建只需要 Node.js，仓库已包含处理好的声音和渲染模块。

```sh
node zaixieyike/build_web.mjs
python scripts/preview.py
```

默认预览地址为 [本机 8780 端口](http://127.0.0.1:8780/)。只提供 `dist/` 中列出的游戏文件。构建器同步根目录、`dist/` 和 `zaixieyike/` 的三个 HTML 入口。如何重新剪辑音效、编译内核和运行完整回归见 [开发说明](zaixieyike/README.md) 与 [验证记录](docs/verification/README.md)。

在 Windows 配好 JDK、Android SDK Platform 34、Build Tools 34.0.0 和 Python 后，可用 PowerShell 构建体验包。

```powershell
./android/build_android.ps1 -Preview
```

输出为 `artifacts/zaixieyike-android-v1.1.0-preview.apk`，包名 `com.lingmao.zaixieyike.preview`，使用本地测试签名。可与历史正式包共存，两边存档独立。正式升级需使用原签名，参见 [签名说明](android/signing/README.md)。

## 署名

原作《再捏一颗》作者 **@🐟**，原视频来自 **@烤拉拉**。本项目在 [lingmao233/zaixieyike](https://github.com/lingmao233/zaixieyike) 的基础上改进，沿用 [Tyler-Ruiche/zainieyike](https://github.com/Tyler-Ruiche/zainieyike) 的社区实现。该个人自用版本与官方无关，素材来源及原项目许可说明见 [SOURCE_NOTICE.md](SOURCE_NOTICE.md)。
