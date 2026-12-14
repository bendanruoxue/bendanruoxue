/**
 * 打包单文件版：把 letter.html 的全部资源内联，并把开场粒子树塞回最前面。
 *
 * 用法：node tools/inline.mjs
 * 输出：standalone.html（双击可看，音频、图片、字体、粒子树全在里面）
 */

import { readFile, writeFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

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

let html = await read("letter.html");
let css = await read("assets/style.css");
const mainJs = await read("assets/main.js");
const linesJs = await read("assets/voice-lines.js");
const introJs = await read("assets/intro.js");
const indexHtml = await read("index.html");

/* ---------- 字体 ---------- */
const FONT_REF = "fonts/handwriting.woff2";
if (await exists("assets/" + FONT_REF)) {
  const bytes = await readFile(join(root, "assets", FONT_REF));
  css = css.split(FONT_REF).join(`data:font/woff2;base64,${bytes.toString("base64")}`);
}

/* ---------- 语音 ---------- */
const AUDIO_REF = "assets/audio/christmas-wish.m4a";
let audioNote = "无语音";
if (await exists(AUDIO_REF)) {
  const bytes = await readFile(join(root, AUDIO_REF));
  html = html.split(AUDIO_REF).join(`data:audio/mp4;base64,${bytes.toString("base64")}`);
  audioNote = `含语音 ${Math.round(bytes.length / 1024)} KB`;
}

/* ---------- 图片 ---------- */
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
    html = html.split(`assets/images/${f}`).join(`data:${mime};base64,${bytes.toString("base64")}`);
  }
  imgNote = `含图片 ${files.length} 张 ${Math.round(total / 1024)} KB`;
}

/* ---------- 把开场块塞回最前面 ---------- */
const m = indexHtml.match(/<div class="intro" id="intro">[\s\S]*?\n<\/div>/);
if (!m) throw new Error("index.html 里找不到开场块");

let introBlock = m[0].replace(/href="letter\.html[^"]*"/g, 'href="#"');

if (!html.includes('id="intro"')) {
  html = html.replace(/(<body[^>]*>)/, `$1\n${introBlock}\n`);
}

/* ---------- 替换标签 ---------- */
const cssTag = /<link\s+rel="stylesheet"\s+href="assets\/style\.css(?:\?[^"]*)?"\s*\/?>/;
const jsTag = /<script\s+src="assets\/main\.js(?:\?[^"]*)?"\s*><\/script>/;
const linesTag = /<script\s+src="assets\/voice-lines\.js(?:\?[^"]*)?"\s*><\/script>/;

if (!cssTag.test(html) || !jsTag.test(html) || !linesTag.test(html)) {
  throw new Error("letter.html 里没找到预期的资源标签");
}

const safe = (s) => s.replace(/<\/script/gi, "<\\/script");

let out = html
  .replace(cssTag, `<style>\n${css}\n</style>`)
  .replace(linesTag, `<script>\n${safe(linesJs)}\n</script>`)
  .replace(jsTag, `<script>\n${safe(mainJs)}\n</script>`)
  .replace(
    "</body>",
    `<script>window.__INLINE__ = true;</script>\n<script>\n${safe(introJs)}\n</script>\n</body>`
  );

// 只看真实的标签/样式引用，注释里出现的 "assets/..." 不算
const leftover = /(?:src|href)="assets\/|url\(\s*["']?assets\//.test(out);

if (leftover) {
  const i = out.search(/(?:src|href)="assets\/|url\(\s*["']?assets\//);
  console.error("残留外部资源：", JSON.stringify(out.slice(Math.max(0, i - 70), i + 50)));
  throw new Error("还有外部资源没内联");
}

await writeFile(join(root, "standalone.html"), out, "utf8");

const kb = Math.round(Buffer.byteLength(out) / 1024);
console.log(`standalone.html 已生成，${kb} KB（含开场粒子树，${audioNote}${imgNote ? "，" + imgNote : ""}）`);
