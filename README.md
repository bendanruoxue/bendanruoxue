# bendanruoxue

一个手机优先的静态网页：点开信封 → 语音祝福自动播放 → 字幕跟着音频一句一句弹出来。

纯 HTML + CSS + JavaScript，没有构建步骤、没有外部依赖，直接丢到 GitHub Pages 就能跑。

访问地址形如：

```
https://<你的用户名>.github.io/bendanruoxue/
```

部署、NFC 标签写法、国内访问方案都在 [DEPLOY.md](DEPLOY.md)。

## 本地预览

双击 `index.html` 即可。或者：

```powershell
npx serve .
```

## 文件说明

```
bendanruoxue/
├── index.html                    页面结构 + 全部文案
├── assets/
│   ├── style.css                 样式、动画、圣诞配色
│   ├── main.js                   拆信动画、打字机、彩纸、飘雪、语音、字幕
│   ├── voice-lines.js            ★ 字幕时间轴（改文案改这里）
│   └── audio/christmas-wish.m4a  语音文件
├── standalone.html               单文件版（语音+字幕全内嵌，可离线发微信）
├── tools/inline.mjs              重新生成 standalone.html
├── DEPLOY.md                     部署 / NFC / 国内访问
└── .nojekyll                     让 GitHub Pages 不要走 Jekyll
```

## 交互流程

1. 首屏一封蜡封信，点一下 → 信封翻开、彩纸炸开、音乐同时响起
2. 信纸上的四句话逐字打出来
3. 底部出现圆形开关，显示「语音祝福播放中」，底下跟着语音字幕
4. 点开关 → 暂停，字幕停在当前那句；再点 → 继续，字幕接着弹
5. 语音结束 → 字幕自动消失，开关变回「打开语音祝福」，可以重听

## 改内容

| 想改什么 | 改哪里 |
| --- | --- |
| 信纸四句话 | `index.html` 的 `.l1` ~ `.l4` |
| 署名 | `index.html` 的 `.sign-name` |
| 三张卡片 | `index.html` 的 `.card` 部分 |
| 字幕文字 / 时间 | `assets/voice-lines.js` |
| 开关上的字 | `index.html` 里 `#voice` 的 `data-label-*` |
| 配色 | `assets/style.css` 顶部 `:root` |

改完跑一次 `node tools/inline.mjs` 更新单文件版。
