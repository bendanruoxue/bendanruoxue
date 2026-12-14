/**
 * 给两个页面同时打上新的资源版本号，避免手机端吃旧缓存。
 * 用法：node tools/bump.mjs
 */

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const v = Date.now().toString(36);

for (const file of ["index.html", "letter.html"]) {
  const p = join(root, file);
  let html = await readFile(p, "utf8");
  const before = html;

  // 资源版本号
  html = html.replace(/\?v=[A-Za-z0-9]+/g, "?v=" + v);

  // 跳到信封页的链接也带版本号（微信对裸 URL 会拦，带参数的能过）
  html = html.replace(/href="letter\.html(\?v=[A-Za-z0-9]+)?"/g, `href="letter.html?v=${v}"`);

  if (html !== before) {
    await writeFile(p, html, "utf8");
    console.log(file, "->", v);
  } else {
    console.log(file, "没找到版本号，跳过");
  }
}
