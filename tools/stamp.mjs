// 给 index.html 引用的脚本和样式加上内容哈希，发布后访客立刻拿到新版本
// 用法：node tools/stamp.mjs [页面目录]
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const dir = process.argv[2] ?? '.';
const page = path.join(dir, 'index.html');
let html = readFileSync(page, 'utf8');
for (const f of ['app.js', 'style.css']) {
  const hash = createHash('sha256').update(readFileSync(path.join(dir, f))).digest('hex').slice(0, 10);
  html = html.replace(new RegExp('"' + f.replace('.', '\\.') + '(\\?v=\\w+)?"'), '"' + f + '?v=' + hash + '"');
}
writeFileSync(page, html);
