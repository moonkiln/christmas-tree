// 把乐谱离线渲染成 *.m4a（需要 macOS 的 afconvert 和 Google Chrome）
// 用法：node tools/render-music.mjs [乐谱模块] [输出目录]，默认渲染圣诞颂歌到 music/
import http from 'node:http';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';

const root = path.resolve(import.meta.dirname, '..');
const work = await mkdtemp(path.join(tmpdir(), 'carols-'));
const [score = 'src/synth.js', outDir = 'music'] = process.argv.slice(2);
const entry = `
  import { LEAD_IN, arrange, Synth } from './src/synth.js';
  import * as score from './${score}';
  const { SONGS } = score;
  const RATE = 44100;
  for (const song of SONGS) {
    const seconds = score.secondsOf?.(song) ?? LEAD_IN + (arrange(song).beats * 60) / song.bpm + 2;
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
    const synth = new Synth(ctx);
    if (score.perform) score.perform(synth, song); else synth.perform(song);
    const out = await ctx.startRendering();
    const l = out.getChannelData(0), r = out.getChannelData(1);
    let peak = 0;
    for (let i = 0; i < l.length; i++) peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
    const pcm = new Int16Array(l.length * 2), k = (0.86 * 32767) / peak, fade = RATE;
    for (let i = 0; i < l.length; i++) {
      const g = k * Math.min(1, (l.length - i) / fade);
      pcm[i * 2] = l[i] * g; pcm[i * 2 + 1] = r[i] * g;
    }
    await fetch('/save/' + song.file, { method: 'POST', body: pcm.buffer });
  }
  await fetch('/done', { method: 'POST' });
`;
const bundle = await build({ stdin: { contents: entry, resolveDir: root }, bundle: true, format: 'esm', write: false });

function wav(pcm) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

let finish;
const done = new Promise((r) => { finish = r; });
const server = http.createServer(async (req, res) => {
  if (req.method === 'POST') {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const name = /^\/save\/([a-z-]+)$/.exec(req.url)?.[1];
    if (name) {
      const src = path.join(work, name + '.wav'), out = path.join(root, outDir, name + '.m4a');
      await writeFile(src, wav(Buffer.concat(chunks)));
      execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '112000', '-q', '127', src, out]);
      console.log(name);
    } else finish();
    res.end();
  } else if (req.url === '/app.js') { res.setHeader('content-type', 'text/javascript'); res.end(bundle.outputFiles[0].text); }
  else { res.setHeader('content-type', 'text/html'); res.end('<script type="module" src="/app.js"></script>'); }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.on('listening', r));
await mkdir(path.join(root, outDir), { recursive: true });
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + path.join(work, 'profile'), 'http://127.0.0.1:' + server.address().port + '/'], { stdio: 'ignore' });
await done;
chrome.kill();
server.closeAllConnections();
server.close();
await new Promise((r) => chrome.on('exit', r));
await rm(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
