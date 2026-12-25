// 给 index.html 引用的脚本和样式加上内容哈希，发布后访客立刻拿到新版本
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

let html = readFileSync('index.html', 'utf8');
for (const f of ['app.js', 'style.css']) {
  const hash = createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 10);
  html = html.replace(new RegExp('"' + f.replace('.', '\\.') + '(\\?v=\\w+)?"'), '"' + f + '?v=' + hash + '"');
}
writeFileSync('index.html', html);
