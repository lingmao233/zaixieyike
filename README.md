# 再捏一颗 · 脆皮捏捏模拟器（Android + 在线）

> 原版：抖音小游戏《再捏一颗》，作者 **@🐟**；原视频：烤拉拉 2026-12-20。
> 本交付是 EDY 自用复刻版，不是官方版本。
>
> GitHub 仓库：<https://github.com/lingmao233/zaixieyike> · [v1.0.0 Release（APK + 源码 bundle）](https://github.com/lingmao233/zaixieyike/releases/tag/v1.0.0)

| 要什么 | 直接拿 |
| --- | --- |
| **安卓 APK（Android 13 手机安装）** | [`release/zaixieyike-android-v1.0.0.apk`](release/zaixieyike-android-v1.0.0.apk) |
| **在线版 / PWA（刚更新过声音，旧缓存用这个）** | **<https://lingmao233.github.io/zaixieyike/?v=2>**（手机浏览器直接开；可“添加到主屏幕”） |
| 在线版 / PWA（新用户） | <https://lingmao233.github.io/zaixieyike/> |
| GitHub 仓库（完整源码 + 在线版） | <https://github.com/lingmao233/zaixieyike> |
| APK SHA-256 | `68f77478bbd8ebe43bb856535f8feda77131c4cb64c64671f48121d0f87485e6`（2,307,470 bytes） |
| 在线版单文件 | [`dist/index.html`](dist/index.html)（2,738,437 bytes，SHA-256 `0e02b94d…`） |
| 源码 | [`zaixieyike/`](zaixieyike/)（Web/Canvas 游戏）+ [`android/`](android/)（离线 WebView 壳）+ [`scripts/`](scripts/) |

![首屏](docs/screenshots/01-home.png)

## 2026-12-22 声音与反馈更新（v2）

iPhone 用户反馈“没有脆皮声、基本没反馈”。定位到四个叠加原因，已经全部处理：

1. **iOS 静音/解锁**：Safari 的 Web Audio 默认受硬件静音键影响，而且 AudioContext 必须在真实触摸手势内同步启动。现在页面加载即设 `navigator.audioSession.type = 'playback'`（iOS 16.4+ 可忽略静音键）；在 `pointerdown / touchstart / touchend / pointerup / click / keydown` 的 **capture 阶段**创建/恢复 AudioContext，并同步播放 1 sample 的静音 buffer 解锁；`statechange`、`pageshow`、`focus`、`visibilitychange` 都会恢复被系统打断的上下文。
2. **原素材太轻**：72 段原录音峰值只有 0.17–0.23，属于几乎听不清的音量；现已统一峰值归一到 0.78（约 +12 dB），默认音量从“轻声”改为“标准”。原文件备份在 `zaixieyike/audio-original/`。
3. **没有真正的脆响**：用 Seedance 声音工坊（Seed Audio 1.5，账号已有权限）生成了两条新素材：任务 **#42 脆皮裂壳**（2.0s，密集高频 crackle）和 **#43 奶油软芯挤压**（1.8s，湿润 squish + 小气泡）。首弹 24 款的硬壳/脆皮类首裂叠加 `crisp` 层（shell/snap/flake/nut 等），软糯类叠加 `squishy` 层；每层各有音高/时长略不同的 A/B 两个版本。新文件在 `zaixieyike/audio/crisp*.wav`、`squishy*.wav`，原始生成稿与提示词在 `zaixieyike/sounds-source/` 与 `SOURCE_NOTICE.md`。总音效库 74 段。
4. **iPhone 网页没有马达震动**：Safari 不支持 `navigator.vibrate`，原来的反馈只有很轻的 1.4% 缩放 + 2.5px 位移。现在把按压/裂壳的视觉冲击加到约 2.6% 挤压 + 最多 5.8px 位移 + 更长更亮的按压涟漪（即使“震动”开关关掉，画面涟漪仍触发）；无马达设备同时走低频声学 thump；新增一次性的“脆皮声已开启 · 轻按听咔嚓”提示；iOS 首次进入若还没触摸，会提示“轻点屏幕任意处，开启脆皮声效”。iPhone 如需真实马达触感只能用原生 App；网页端以“响亮脆响 + 流心湿声 + 涟漪/挤压/震屏”补足。
5. **声音总线**：所有 WebAudio 节点改走 master gain 0.82 + DynamicsCompressor（-12dB / 4.5:1），叠加新层时不会硬削波；`sfx` 允许最多 4 个并发，叠加层不再挡住后续揉捏声。

> **如果你之前打开过这个链接**：Safari 可能还缓存着旧版 Service Worker。请用带版本号的 **<https://lingmao233.github.io/zaixieyike/?v=2>** 打开一次；新版 Service Worker 已改成“文档网络优先、离线回退缓存”，之后正常链接即可。如果你把旧版加到了主屏幕，建议删除旧图标后重新“添加到主屏幕”。**不需要关静音键**（iOS 16.4+）；更老的 iOS 请把侧边静音开关拨到响铃。

## 1. 手机上怎么装 / 怎么玩

1. 把 [`zaixieyike-android-v1.0.0.apk`](release/zaixieyike-android-v1.0.0.apk) 发到 Android 13 手机（微信文件传输、数据线、网盘均可）。
2. 点开 APK，按系统提示允许“安装未知应用/此来源”后安装。应用名：**再捏一颗**；包名：`com.lingmao.zaixieyike`。
3. 打开即 01 / 24「流心咸鸭蛋」。**按住并拖动** → 青壳裂开、蛋黄流心；松手看慢回弹；也可**双指捏合/拉伸**。
4. 底部「重捏」恢复，「下一个」按 01–24 顺时针切换；点顶部「图鉴」看四个原版分类。
5. 右上方「震动」点一下开关；长按约半秒可进入手感/音量设置。
6. 首屏中间的小药丸「··· 更多玩法」会展开：拆袋、双指模式、加小料、调馅、DIY。收起后首屏回到极简原版。
7. 图鉴里前四个标签是原版 **脆皮 / 奶糯 / 果香 / 混搭**（各 6 款）；往右滑还有「全部 200」和 12 个扩展系列。进入扩展图鉴后才有搜索/随机按钮，不会干扰原版 24 款。

APK 只申请 **VIBRATE**（震动）权限，没有 INTERNET、存储、相机等权限；游戏资源全在 APK 内，飞行模式也能玩。进度、已捏记录、震动/音量设置留在本机。

### 如果安装/启动遇到问题

- 这是**自签名 release APK**，不是应用商店包，系统可能会提示“未知来源”；允许本次安装即可。
- 本机 Android 13 模拟器没有成功启动（见下方“验证边界”），所以 **APK 还没有在真机上点开过的证据**。在线版和全部游戏代码已做过完整自动化验证。
- 如果打开出现白屏/闪退：请把手机型号、Android 版本、WebView 版本（设置→应用→Android System WebView）和截图发回来；代码侧已做静态校验，优先排查 WebView 版本与 logcat。

## 2. “A + C” 具体保留了什么、删了什么

**A = 按原版做 1:1；C = 用 GitHub 社区版的成熟能力。** 以原版教程/原视频为准，把两者合在一起：

保留原版 / 做回原版：
- 默认从 **01 / 24 流心咸鸭蛋** 开始；首屏是原版极简结构：图鉴、01/24、标题、震动、提示、重捏、下一个。
- 第一弹严格 24 款、四类各 6 款；分类顺序为 **脆皮 → 奶糯 → 果香 → 混搭**；不再以「第二弹」开场。
- 校正名称：**05 开心果巧克力圈**（社区版原写“开心果甜甜圈”）、**11 牛奶豆腐**（社区版原写“牛奶蜜橙”）。
- 按 @🐟 教程视频校正提示语：01“沿裂缝挤，把流心推开”→“试试双指向中间挤”；02、24“试试双指向中间挤”；15“双指慢慢拉出糖丝”；18“按住拖动，或用双指捏”。
- 图鉴顶部进度改为全 24 款的累计已收集数（原版 13/24、24/24）；原版分类标签不显示数量；经典图鉴不显示搜索/随机。
- 原版首页没有的“第二弹”徽标、顶部系列切换点击、5 个常驻工具按钮，全部收走或隐藏。点 `01 / 24` 不再误触跳系列。

从社区版保留并重组成“更多玩法 / 扩展图鉴”：
- 高分辨率 2.5D 程序化美术（首弹 24 款 + 扩展共 200 款）、72 段录音音效、按压力度/碎壳/流心/慢回弹的物理反馈。
- 拆袋/套袋、双指镜像模式、6 种加小料、调馅配色与稠度、DIY 史莱姆工坊。
- 200 款扩展图鉴、搜索、随机一款、我的 DIY、已收集勾选与本地存档。
- 手机触屏适配：魔改自社区 `web/`，按钮粗指针最小触控尺寸（主钮 48px，工具 44px），
  避免 360×640 小屏工具行溢出；桌面浏览器保持 486px 居中竖屏舞台。

明确删掉 / 不打包：
- **上游 `analytics.js` 不进入构建**：原版会向 `abacus.jasoncameron.dev` 发 PV/UV 统计请求。本版本运行时**零第三方请求**；Online 版经实测网络请求只有自身域名与图标。
- 不保留社区版“默认第二弹 / 首页直接展示 200 款 / 全系列标签直接铺开”的噪声。
- 不搬原视频/原作者的图、音文件；画面全部由社区源码里的 Canvas 程序化绘制生成，图标取自本游戏渲染的咸鸭蛋截图。

![压碎流心](docs/screenshots/05-egg-broken.png)
![更多玩法](docs/screenshots/06-more-tools.png)
![图鉴](docs/screenshots/02-album-classic.png)

## 3. 验证结果

### 在线版 / PWA（全部通过）
用 Playwright + 桌面 Chrome 的 Android 13 设备模拟，在公网地址上实测：

- 首屏：`01 / 24 流心咸鸭蛋`、提示“捏裂青壳，挤出咸蛋黄”、单一“更多玩法”折叠位。
- 原版四分类、各 6 款；05/11 名称校正；原版图鉴 0/24 与拖拽后 1/24 的进度保存。
- 拖拽破壳后提示切换为“试试双指向中间挤”；`tried` 记录写入；重载恢复当前款。
- 扩展图鉴 200 款 + 搜索“美乃滋”；调馅对话框；更多玩法展开/收起。
- Service Worker 注册成功，**断网后仍可打开**并显示 1/24 已收集。
- 无 console/page error；无任何第三方网络请求。
- 360×640 小屏工具行不溢出/不压页脚；1440×900 桌面居中竖屏舞台。
- 原生壳 mock：8 次震动回调；`__nienieBack` 依次关闭图鉴/对话框；主屏返回 false 供双击退出；原生壳内跳过 Service Worker。
- **v2 声音/反馈（新增实测）**：带 `audioSession` 的 iPhone UA 配置下，第一个 `pointerdown` 后 AudioContext 立刻 `running`、`audioSession=playback`、`crisp/squishy/shell/yolk` 4 个 buffer 预载成功、提示“脆皮声已开启”；拖拽过程中 `previous` 记录到 `crisp` 与 `shell` 同时播放；`震动` 关掉后按压仍有视觉涟漪（`hapticKick.ring > 0`）；无 console error。WebKit/iPhone 13 配置下真实触摸可触发画面、无 page error（Windows 版 WebKit 没有 AudioContext，只能验证非音频路径）。

完整记录：[`docs/verification/web.txt`](docs/verification/web.txt)、[`docs/verification/audio.txt`](docs/verification/audio.txt)；复跑脚本：[`scripts/verify_online.py`](scripts/verify_online.py)。

### Android APK（构建与静态验证通过；真机启动待确认）
- 签名：`apksigner verify` 通过（v2、v3）；本地自签名 release key，证书 SHA-256 `d8a4c79a…`。
- `zipalign -c -p 4` 通过；zip 完整性通过；包名/版本/minSdk 26/targetSdk 34/竖屏/硬件加速等清单项均核对。
- 权限只有 `VIBRATE`；APK 内无 `INTERNET` 权限、无网络请求。
- `assets/www/index.html` 与在线版 `dist/index.html` 逐字节相同。
- **验证边界**：这台电脑的 Android 13 模拟器（API 33 x86_64；WHPX 报告 operational）在启动后 guest 不执行、adb 一直 offline；换 headless/GUI、WHPX/TCG、wipe-data 都未启动成功，所以没能在本机模拟器里把 APK 点开。需要你在新手机上做最后一步安装确认；有异常发截图即可定位。

完整记录：[`docs/verification/android.txt`](docs/verification/android.txt)。

## 4. 来源、许可与诚实说明

- **原版**：抖音小游戏《再捏一颗》，作者 **@🐟**（抖音号 11850575），教程视频 2026-12-19；
  原视频由烤拉拉 2026-12-20 发布：<https://v.douyin.com/_XpWX0pIZK0/>（aweme 7721269355942218347，19,328 赞）。
- **本轮公开检索没有找到官方源程序**；原版更像是抖音内小游戏，未拿到官方素材包。首弹 24 款名称/配色/工序依据 67 秒原视频、@🐟 的入口教程、作者主页作品封面，以及以下社区重制的首弹数据补齐。
- **社区重制基线**：[Tyler-Ruiche/zainieyike](https://github.com/Tyler-Ruiche/zainieyike)（commit `f53db150180135cbc0e1945616925e10473d93d1`，2026-12-21）。这个仓库 **没有 LICENSE 文件**；本次按 EDY 个人自用、非商业方式改造，并在页面 HTML 注释/在线仓库 README 保留来源与署名。若要公开分发、商用或上架，请先换用 MIT 底座（如 [online-squishy-model](https://github.com/yangtianxu920-arch/online-squishy-model)）或取得原作者/社区作者许可。
- 其余参考：`ytzsuying/cuipi-nienie-demo`（只作界面参考）；`online-squishy-model`、`crispy-squishy-pro`、`crunchy-squish-lab` 等 MIT 项目是 3D 路线备选，不是本视频原版。
- 未拿到原版四类图鉴的完整截图；未出现在视频里的款式暂用社区版首弹命名。如果之后能拿到原版入口/图鉴截图，可以继续把名称、排序、提示语改成更精确的版本。

详细来源与差异：[`SOURCE_NOTICE.md`](SOURCE_NOTICE.md)、[`PRODUCT.md`](PRODUCT.md)、[`DESIGN.md`](DESIGN.md)。

## 5. 从源码重建

构建机需要 JDK 17、Android SDK platform 34 与 build-tools 34（本机放在 `_tools/`，未上传 GitHub），无需 Android Studio：

```powershell
# 音频：峰值归一 72 段原录音 + 把 Seedance #42/#43 转成 22.05k mono + 生成 A/B 变体
python scripts/prepare_audio.py

# Web 单文件 + PWA 资源 -> dist/
node zaixieyike/build_web.mjs

# 同步 Android 资产 + 编译资源/Java/d8 + zipalign + 签名 + 校验 -> release/
powershell -ExecutionPolicy Bypass -File android/build_android.ps1
```

- 游戏源在 [`zaixieyike/web/`](zaixieyike/web/)；构建脚本 [`zaixieyike/build_web.mjs`](zaixieyike/build_web.mjs)；PWA 壳 [`zaixieyike/pwa/`](zaixieyike/pwa/)。
- Android 源：[`android/src/com/lingmao/zaixieyike/MainActivity.java`](android/src/com/lingmao/zaixieyike/MainActivity.java)、[`android/AndroidManifest.xml`](android/AndroidManifest.xml)、[`android/build_android.ps1`](android/build_android.ps1)。
- 签名密钥和 `signing.properties` 只留在本机，未上传 GitHub；仓库只含 `android/signing/README.md` 与 `signing.properties.example`，重建时按说明填自己的 key（或用 `keytool` 生成）。
- 只重新构建 Web 时不需要 JDK/Android SDK；重新打包 APK 需要上述工具链。

## 6. 这次交付包含什么

| 路径 | 内容 |
| --- | --- |
| [`release/zaixieyike-android-v1.0.0.apk`](release/zaixieyike-android-v1.0.0.apk) | 最终签名 APK（直接装到 Android 13） |
| [`release/SHA256SUMS.txt`](release/SHA256SUMS.txt)、[`release/apk-verification.txt`](release/apk-verification.txt) | 校验与签名结果 |
| [Release 源码 bundle](https://github.com/lingmao233/zaixieyike/releases/download/v1.0.0/zaixieyike-source-v1.0.0.zip)（本地也在 `release/`） | 源码 bundle（web + android + scripts + docs；不含工具链/大参考仓库） |
| [`dist/`](dist/) | 在线版构建（单 HTML + manifest + sw + 图标） |
| 仓库根 `index.html`、`manifest.webmanifest`、`sw.js`、`icon-*.png`、`.nojekyll` | GitHub Pages 在线版根文件（由 `dist/` 同步） |
| [`docs/screenshots/`](docs/screenshots/) | 最终手机/桌面/WebKit 截图 11 张 |
| [`docs/verification/`](docs/verification/) | 在线版与 APK 验证记录 |
| [`zaixieyike/`](zaixieyike/)、[`android/`](android/)、[`scripts/`](scripts/) | 可改可重建的完整源码/脚本 |
| `_research/`、`_tools/` | 本地调研素材/参考项目与工具链，**未上传 GitHub**（体积大；`_research` 含第三方参考克隆与临时凭据） |
