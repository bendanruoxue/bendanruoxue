/**
 * 把 index.html + style.css + main.js + 语音文件
 * 打成一个自包含的 HTML 文件。
 *
 * 用途：国内网络环境不确定时，可以直接把生成的文件发给对方，
 * 双击就能打开，不需要联网、也不需要任何服务器。
 *
 * 用法：
 *   node tools/inline.mjs
 * 输出：standalone.html
 */

import { readFile, writeFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

// 注意：带 BOM 的 CSS 内联进 <style> 后，BOM 会落在样式块中间，
// 导致紧跟其后的第一条规则失效（这个坑踩过一次）。所以读进来先剥掉。
const stripBom = (s) => s.replace(/^\uFEFF/, "");

const read = async (p) => stripBom(await readFile(join(root, p), "utf8"));

const exists = async (p) => {
  try {
    await access(join(root, p));
    return true;
  } catch {
    return false;
  }
};

const html = await read("index.html");
let css = await read(join("assets", "style.css"));
const js = await read(join("assets", "main.js"));

// 手写字体也内嵌成 base64，单文件版才有手写效果
const FONT_REF = "fonts/handwriting.woff2";
if (await exists("assets/" + FONT_REF)) {
  const fontBytes = await readFile(join(root, "assets", FONT_REF));
  const fontUri = `data:font/woff2;base64,${fontBytes.toString("base64")}`;
  css = css.split(FONT_REF).join(fontUri);
}

// 允许带 ?v= 缓存版本号
const cssTag = /<link\s+rel="stylesheet"\s+href="assets\/style\.css(?:\?[^"]*)?"\s*\/?>/;
const jsTag = /<script\s+src="assets\/main\.js(?:\?[^"]*)?"\s*><\/script>/;
const linesTag = /<script\s+src="assets\/voice-lines\.js(?:\?[^"]*)?"\s*><\/script>/;

if (!cssTag.test(html) || !jsTag.test(html)) {
  throw new Error("index.html 里没找到预期的 <link> 或 <script> 标签，检查一下路径。");
}

// 语音文件也塞进去，单文件版离线也能听到声音
const AUDIO_REF = "assets/audio/christmas-wish.m4a";
let body = html;
let audioNote = "无语音";

if (await exists(AUDIO_REF)) {
  const bytes = await readFile(join(root, AUDIO_REF));
  const dataUri = `data:audio/mp4;base64,${bytes.toString("base64")}`;
  body = body.split(AUDIO_REF).join(dataUri);
  audioNote = `含语音 ${Math.round(bytes.length / 1024)} KB`;
}

// 字幕时间轴也内联进去，否则单文件版没有字幕
const linesJs = await read("assets/voice-lines.js");

// 信件原图也内嵌，单文件版离线也能翻看
const IMG_DIR = "assets/images";
let imgNote = "";
if (await exists(IMG_DIR)) {
  const { readdir } = await import("node:fs/promises");
  const files = (await readdir(join(root, IMG_DIR))).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
  let total = 0;

  for (const f of files) {
    const bytes = await readFile(join(root, IMG_DIR, f));
    total += bytes.length;
    const mime = /\.png$/i.test(f) ? "image/png" : /\.webp$/i.test(f) ? "image/webp" : "image/jpeg";
    body = body.split(`assets/images/${f}`).join(`data:${mime};base64,${bytes.toString("base64")}`);
  }

  imgNote = `含图片 ${files.length} 张 ${Math.round(total / 1024)} KB`;
}

const out = body
  .replace(cssTag, `<style>\n${css}\n</style>`)
  .replace(linesTag, `<script>\n${linesJs}\n</script>`)
  .replace(jsTag, `<script>\n${js.replace(/<\/script/gi, "<\\/script")}\n</script>`)

if (out.includes("assets/audio/") || out.includes("assets/images/") || out.includes('src="assets/')) {
  throw new Error("还有外部资源没内联，单文件版会缺东西");
}

await writeFile(join(root, "standalone.html"), out, "utf8");

const kb = Math.round(Buffer.byteLength(out) / 1024);
console.log(`standalone.html 已生成，${kb} KB（单文件，可离线打开，${audioNote}${imgNote ? "，" + imgNote : ""}）`);
