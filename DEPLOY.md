# 部署指南

目标地址：

```
https://<你的GitHub用户名>.github.io/bendanruoxue/
```

仓库名 `bendanruoxue` 决定网址最后那一级，别改名。

---

## 关于「国内能打开」

先说清楚：**`*.github.io` 在国内不稳定**，时通时不通，主要原因是 DNS 污染。所以单靠 GitHub Pages 没法保证。

| 方案 | 国内可用性 | 成本 | 难度 |
| --- | --- | --- | --- |
| ① GitHub Pages | 不稳定 | 免费 | 低 |
| ② 自己的域名 + Cloudflare 代理 | 大多数网络能开 | 域名 ¥30/年左右 | 中 |
| ③ 单文件离线版，直接发给对方 | 100%（不依赖网络） | 免费 | 极低 |

**NFC 场景建议至少做 ①+③**：能打开最好；万一他那网络不行，把 `standalone.html` 发过去，双击一样有声音有字幕。

---

## 一、部署到 GitHub Pages

### 1. 建仓库

1. 打开 https://github.com/new
2. Repository name 填 `bendanruoxue`（必须完全一致）
3. 选 **Public**
4. 不要勾任何 "Initialize this repository with"
5. Create repository

### 2. 推送代码

在 `bendanruoxue` 文件夹里：

```bash
git init
git add .
git commit -m "给若雪的小惊喜"
git branch -M main
git remote add origin https://github.com/<你的用户名>/bendanruoxue.git
git push -u origin main
```

第一次 push 会弹浏览器让你登录，登录一次就行。

### 3. 开启 Pages

仓库 → **Settings** → 左侧 **Pages** → Source 选 `Deploy from a branch` → Branch 选 `main`、目录 `/ (root)` → **Save**。

等 1～2 分钟，页面上会出现网址。首次部署可能要 3～5 分钟，期间访问 404 属正常。

---

## 二、NFC 标签怎么写

### 挑标签

- 选 **NTAG213 / 215 / 216** 都行。网址约 45 个字符，NTAG213（144 字节）足够。
- 想做得像礼物，可以买「NFC 卡片」或「NFC 贴纸」，贴纸可以直接贴在礼物盒、圣诞卡背面。

### 写入（iPhone）

1. App Store 装 **NFC Tools**（免费）
2. 打开 → **写入** → 添加记录 → **URL/URI** → 填你的网址 → 写入
3. 把手机顶部靠近标签，提示成功即可

### 写入（Android）

1. 装 **NFC Tools**，或小米/华为等自带「NFC 写入」
2. 同上：写一条 URL 记录

### 写完之后

- **一定要锁定它**（NFC Tools 里有「其他 → 锁定标签」）。锁定后不能再改，但能防止别人误改或误擦。
- 先自己用手机贴一次，确认能打开再送出去。
- iPhone 需要 iPhone 7 及以上、iOS 13 以上，锁屏状态下贴一下就会弹出通知，点开即打开网页。

> 如果网址太长（比如以后换了长域名），可以先用短链接服务压短再写入，标签容量就不会紧张。

---

## 三、让国内更稳（可选）

### 买域名 + Cloudflare

1. 买一个便宜域名（`.top` / `.xyz`，一年二三十块）
2. 域名 NS 改到 Cloudflare
3. 仓库里新建文件 `CNAME`，内容就一行：你的域名，如 `ruoxue.top`
4. GitHub → Settings → Pages → Custom domain 填同一个域名，勾 Enforce HTTPS
5. Cloudflare DNS 加两条，都开橙色云：

   | 类型 | 名称 | 内容 |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | CNAME | `www` | `<你的用户名>.github.io` |

6. Cloudflare 的 SSL/TLS 设为 **Full**

这一步**不需要备案**（内容在 GitHub），大多数国内网络能打开，但不保证 100%。

### 真要 100%：单文件版

```bash
node tools/inline.mjs
```

生成 `standalone.html`（约 820 KB，语音和字幕全部内嵌，零外部请求）：

- 双击就能在本地打开，有声音、有字幕
- 可以直接发微信，对方存下来点开即可
- 改完页面后重新跑一次这个命令

---

## 四、语音和字幕怎么改

| 想改什么 | 改哪里 |
| --- | --- |
| 换语音文件 | 替换 `assets/audio/christmas-wish.m4a`（保持同名最省事） |
| 字幕文字 | `assets/voice-lines.js` 里每条的 `text` |
| 字幕出现时间 | `assets/voice-lines.js` 里每条的 `t` / `end`（单位：秒） |
| 某句改成逐字蹦出 | 在那一条加 `beats: [{text, t}, ...]`，`t` 填真实发音时间 |
| 开关上的文字 | `index.html` 里 `#voice` 的 `data-label-*` 属性 |
| 信纸上的四句话 | `index.html` 里的 `.l1` ~ `.l4` |
| 三张卡片 | `index.html` 里的 `.card` |
| 整体配色 | `assets/style.css` 顶部 `:root` 的颜色变量 |

字幕时间轴是用语音识别拿到词级时间、再对齐到真实停顿点标出来的，所以每句都在开口那一刻出现。如果哪句文字听错了，直接改 `text` 就行，不用动时间。

**关于逐字弹出**：最后那句是「前半句整句出现，大！笨！蛋！三个字分别在真实发音的那一刻蹦出来」：

```js
{
  t: 33.55, end: 36.67,
  text: "你在我这永远都是个大！笨！蛋！",
  beats: [
    { text: "大！", t: 35.38 },   // 音频里「大」的起音时间
    { text: "笨！", t: 35.75 },   // 「笨」的起音时间
    { text: "蛋！", t: 36.15 },   // 「蛋」的起音时间
  ],
}
```

这三个时间是**从音频波形里量出来的**（每个字的能量峰值位置），不是估算。字与字之间有声的停顿 0.20 秒，所以看起来是「大……笨……蛋！」这样一下一下蹦。

想换别的字逐字：把 `text` 里那部分拆进 `beats`，每个给一个时间点即可。
另外也支持简单写法：`char: true`（整句均摊）或 `char: "某几个字"`（按字数均摊）。

暂停时字符动画也会一起停住。

改完记得重新生成单文件版。

---

## 五、以后更新

```bash
git add .
git commit -m "改了点东西"
git push
```

1～2 分钟后自动生效。

---

## 常见问题

**打开是 404**
等几分钟；确认 Pages 里分支是 `main`、目录是 `/ (root)`。

**页面样式全丢**
`assets` 文件夹要一起传，路径保持 `assets/style.css`、`assets/main.js`。

**没有声音**
- iPhone 静音键！侧边的静音开关打开时，网页音频默认不出声。
- 自动播放被拦：点一下页面中间的圆形开关即可。

**中文乱码**
所有文件必须存 UTF-8。`style.css` 千万别带 BOM —— 带 BOM 的 CSS 内联后会破坏样式（这个坑踩过）。

**字幕不出现**
检查 `assets/voice-lines.js` 里 `window.VOICE_LINES` 是否为空数组。
