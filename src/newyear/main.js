import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Fireworks, HEART } from '../world.js';
import { Synth } from '../synth.js';
import { buildSky, buildCity, waterMaterial, Digits, DIGIT_Z, buildFlock, Wishes } from './scene.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer: coarse)').matches;
const Q = small ? { dots: 7000, fire: 9, flock: 46, samples: 2 } : { dots: 13000, fire: 18, flock: 90, samples: 4 };

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  document.querySelector('.fallback').hidden = false;
  document.querySelector('.gate').hidden = true;
  throw e;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
let pixelRatio = Math.min(devicePixelRatio, 2);

const U = {
  uTime: { value: 0 }, uPR: { value: 1 }, uH: { value: 0.3 }, uAspect: { value: 1 }, uDawn: { value: 0 },
  uFlash: { value: new THREE.Color(0, 0, 0) },
};
const FOV = 40, VIEW = 2 * Math.tan((FOV * Math.PI) / 360);
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 300);
const scene = new THREE.Scene(), front = new THREE.Scene();
const fireworks = new Fireworks(U, Q.fire);
const digits = new Digits(U, Q.dots);
const flock = buildFlock(U, Q.flock);
const wishes = new Wishes(U);
scene.add(buildSky(U), fireworks.group, buildCity(U), digits.points, flock.points);
front.add(wishes.group);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Q.samples }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new ShaderPass(waterMaterial(U)));
const over = new RenderPass(front, camera);
over.clear = false;
composer.addPass(over);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.55, 0.7, 0.8));
composer.addPass(new OutputPass());

function resize() {
  const w = innerWidth, h = innerHeight;
  camera.aspect = U.uAspect.value = w / h;
  U.uH.value = w < h ? 0.33 : 0.3;
  camera.updateProjectionMatrix();
  // 镜头平视，用移轴把地平线放到画面下方
  camera.projectionMatrix.elements[9] = 1 - 2 * U.uH.value;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(w, h);
  U.uPR.value = (pixelRatio * h) / 900;
  if (digits.text) draw(digits.text, { duration: 0.01 });
}

// ---- 时间：z 是距离零点的秒数，零点前为负。彩排和重温只是把时钟拨一下 ----
const MIDNIGHT = new Date(2027, 0, 1).getTime();
const REPLAY = -11.4, SHOW_END = 96;
let offset = 0, waitingLate = Date.now() >= MIDNIGHT, started = false;
const isPast = () => Date.now() >= MIDNIGHT;
const clock = () => (Date.now() + offset - MIDNIGHT) / 1000;
const pad = (n) => String(n).padStart(2, '0');

function textAt(z) {
  if (waitingLate) return '2026';
  if (z >= 0) return '2027';
  const s = Math.ceil(-z);
  if (s <= 10) return String(s);
  return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
}

function rowsFor(text) {
  const tall = U.uAspect.value < 1, a = U.uAspect.value;
  if (text.length > 4) {
    if (!tall) { const cap = Math.min(0.235, (a * 0.8) / 5.36); return [{ text, cap, y: 0.355 - cap / 2 }]; }
    const cap = Math.min(0.115, (a * 0.84) / 3.44), sec = Math.min(0.2, (a * 0.8) / 1.52);
    const base = 0.165;
    return [{ text: text.slice(0, -3), cap, y: base + sec + 0.035 }, { text: text.slice(-2), cap: sec, y: base }];
  }
  if (text.length === 4) {
    if (!tall) { const cap = Math.min(0.27, (a * 0.8) / 3.04); return [{ text, cap, y: 0.355 - cap / 2 }]; }
    const cap = Math.min(0.15, (a * 0.8) / 1.52);
    return [{ text: text.slice(0, 2), cap, y: 0.15 + cap + 0.032 }, { text: text.slice(2), cap, y: 0.15 }];
  }
  const cap = tall ? Math.min(0.3, (a * 0.8) / 1.52) : 0.36;
  return [{ text, cap, y: 0.35 - cap / 2 }];
}
function draw(text, opts) { digits.show(text, rowsFor(text), DIGIT_Z * VIEW, innerHeight * pixelRatio, opts); }

// ---- 声音：乐曲用媒体元素播放，iPhone 静音模式下也能响；滴答和烟花声用 Web Audio ----
const player = new Audio();
player.setAttribute('playsinline', '');
const tracks = { vigil: 'music/vigil.m4a', midnight: 'music/midnight.m4a' };
let playing = false, track = '', fx = null;
const audible = () => playing && !player.paused;
function showPlaying() {
  document.body.classList.toggle('paused', !audible());
  $('play').querySelector('span').textContent = audible() ? '暂停音乐' : '播放音乐';
}
for (const type of ['play', 'playing', 'pause']) player.addEventListener(type, showPlaying);
player.addEventListener('ended', () => playTrack('vigil'));
function playTrack(name) {
  track = name;
  player.src = tracks[name];
  player.loop = name === 'vigil';
  if (playing) player.play().catch(showPlaying);
}
// 提前把两首都下载好，零点那一下不等网络
function preload() {
  for (const name of Object.keys(tracks)) {
    fetch(tracks[name]).then((r) => (r.ok ? r.blob() : null)).then((b) => { if (b) tracks[name] = URL.createObjectURL(new Blob([b], { type: 'audio/mp4' })); }).catch(() => {});
  }
}
function wake(e) {
  if (!playing || e?.target.closest?.('#play')) return;
  if (player.paused) player.play().catch(showPlaying);
  if (fx?.ctx.state !== 'running') fx?.ctx.resume().catch(() => {});
}
for (const type of ['touchend', 'click', 'keydown']) document.addEventListener(type, wake, true);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) wake();
  else if (matchMedia('(pointer: coarse)').matches && playing) player.pause();
});
const canSound = () => audible() && fx?.ctx.state === 'running';
function tick(n) {
  if (!canSound()) return;
  const at = fx.ctx.currentTime;
  fx.tone('sine', n <= 3 ? 98 : 73, at, 0.42, 0.004, 0.4, fx.master);
  fx.tone('triangle', n <= 3 ? 880 : 660, at, 0.09, 0.003, 0.22, fx.bus);
}
fireworks.onBurst = () => { if (canSound()) fx.firework(); };

// ---- 烟花 ----
const D = 42;
const skyAt = (nx, y) => new THREE.Vector3(nx * 0.5 * VIEW * D * U.uAspect.value, Math.max(y - U.uH.value, 0.12) * VIEW * D, -D);
function burst(nx = (Math.random() - 0.5) * 1.7, y = 0.62 + Math.random() * 0.3, scale = 1, opts) {
  const narrow = U.uAspect.value < 1 ? 0.62 : 1;
  fireworks.launch(skyAt(nx, y), (3.6 + Math.random() * 2.8) * narrow * scale, 0, opts);
}
let nextBurst = 0;
function show(z, time) {
  if (time < nextBurst) return;
  if (z >= -1.05 && z < 40) {
    if (z < 0.2) for (const x of [-0.72, -0.36, 0.36, 0.72]) burst(x, 0.7 + Math.random() * 0.18, 1.15);
    else if (z > 14 && z < 16) for (const x of [-0.55, 0.55]) burst(x, 0.74, 1.05, { shape: HEART, colors: ['#ff4a5e', '#ffc08a'] });
    else { burst(); if (z > 30 && Math.random() > 0.4) burst(); }
    nextBurst = time + (calm ? 2.4 : z < 12 ? 0.42 : z > 30 ? 0.4 : 0.8) * (small ? 1.35 : 1) + (z < 0.2 ? 0.9 : 0);
  } else {
    // 守夜时远处偶尔有人先放一两朵
    if (started && z < -13 && !calm) burst(undefined, 0.5 + Math.random() * 0.2, 0.55);
    nextBurst = time + (z < -13 ? 5 + Math.random() * 6 : 0.05);
  }
}

// ---- 界面 ----
const lines = $('headline'), sub = $('sub');
let mood = '';
function setMood(next) {
  if (next === mood) return;
  mood = next;
  document.body.dataset.mood = next;
  const copy = {
    late: ['新的一年已经到了', '再过一遍 2026 年的最后十秒'],
    vigil: ['距离 2027 年还有', ''],
    final: ['', ''],
    midnight: ['新年快乐', ''],
    dawn: ['新年快乐', '2027 年的第一次日出'],
  }[next];
  lines.textContent = copy[0]; sub.textContent = copy[1];
}
function setRehearsal() {
  const on = offset !== 0 && !isPast();
  document.body.classList.toggle('rehearsing', on);
  $('rehearse').querySelector('span').textContent = isPast() ? '重温零点' : on ? '停止彩排' : '彩排零点';
}
function jump(z) { offset = MIDNIGHT + z * 1000 - Date.now(); nextBurst = 0; setRehearsal(); }
function backToNow() { offset = 0; if (playing) playTrack('vigil'); setRehearsal(); }

$('start').addEventListener('click', () => {
  if (started) return;
  started = true;
  document.body.classList.remove('waiting');
  playing = true;
  const z = clock();
  if (waitingLate || z > 20) { waitingLate = false; jump(REPLAY); }
  playTrack(clock() >= 0 ? 'midnight' : 'vigil');
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    fx = new Synth(new (window.AudioContext || window.webkitAudioContext)());
    fx.ctx.resume().catch(() => {});
  } catch { /* 没有音效也不影响音乐 */ }
  preload();
  setRehearsal();
  setTimeout(() => $('hint').classList.add('show'), 2600);
  setTimeout(() => $('hint').classList.remove('show'), 9000);
});
$('play').addEventListener('click', () => {
  playing = !audible();
  if (playing) player.play().catch(showPlaying); else player.pause();
});
$('fire').addEventListener('click', () => { for (let i = 0; i < (small ? 3 : 5); i++) setTimeout(() => burst(), i * 170); });
$('rehearse').addEventListener('click', () => {
  if (offset !== 0 && !isPast()) return backToNow();
  jump(REPLAY);
  if (track !== 'vigil') playTrack('vigil');
});

const form = $('wish-form');
function toggleWish(open) {
  form.hidden = !open;
  $('hint').classList.remove('show');
  $('wish').setAttribute('aria-expanded', String(open));
  if (open) $('wish-text').focus(); else $('wish').focus();
}
$('wish').addEventListener('click', () => toggleWish(form.hidden));
form.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleWish(false); });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  wishes.release($('wish-text').value.trim() || '平安喜乐');
  $('wish-text').value = '';
  toggleWish(false);
});
$('scene').addEventListener('pointerdown', (e) => {
  if (started) burst((e.clientX / innerWidth) * 2 - 1, 1 - e.clientY / innerHeight);
});

// ---- 主循环 ----
let last = performance.now(), prevZ = null, slow = 0, frames = 0, spoken = '';
const smooth = (a, b, x) => { const k = Math.min(Math.max((x - a) / (b - a), 0), 1); return k * k * (3 - 2 * k); };
function frame(now) {
  const raw = Math.max((now - last) / 1000, 0);
  last = now;
  const dt = Math.min(raw, 0.05), time = (U.uTime.value += dt);
  let z = clock();
  if (offset !== 0 && z > SHOW_END && !isPast()) { backToNow(); z = clock(); }

  const text = textAt(z);
  if (text !== digits.text) {
    const zero = text === '2027' && z < 3;
    draw(text, digits.text === null ? { duration: 2.2, burst: 0 } : zero ? { duration: calm ? 0.8 : 2.8, burst: calm ? 0 : 9 } : { duration: text.length === 4 ? 1.6 : 0.5 });
    if (text.length <= 2) tick(+text);
    if (zero && !calm) U.uFlash.value.setRGB(2.2, 1.5, 0.9);
    // 读屏每分钟播报一次，最后十秒逐个报数
    const say = text.length > 4 ? text.slice(0, 5) : text;
    if (say !== spoken) { spoken = say; $('timer').textContent = text.length > 4 ? '还有 ' + +text.slice(0, 2) + ' 小时 ' + +text.slice(3, 5) + ' 分' : text; }
  }
  if (prevZ !== null && prevZ < 0 && z >= 0 && z < 3 && started) playTrack('midnight');
  if (prevZ !== null && prevZ < 0 && z >= 0) setRehearsal();
  prevZ = z;

  setMood(waitingLate ? 'late' : z < -10 ? 'vigil' : z < 1.6 ? 'final' : z < 62 ? 'midnight' : 'dawn');
  const dawn = waitingLate || z < 0 ? 0 : smooth(42, 82, z);
  U.uDawn.value += Math.min(Math.max(dawn - U.uDawn.value, -dt / 2.5), dt / 2.5);
  flock.uShow.value += Math.min(Math.max((z > 7 && !waitingLate ? 1 : 0) - flock.uShow.value, -dt / 2), dt / 14);
  digits.u.uGlow.value = 1 - 0.35 * U.uDawn.value;

  if (!document.hidden && !waitingLate) show(z, time);
  digits.update(dt);
  fireworks.update(dt);
  wishes.update(dt);
  composer.render(dt);

  // 设备吃力时逐级降低分辨率
  if (raw < 0.2) { slow += raw; frames++; }
  if (frames === 80) {
    if (slow / frames > 1 / 38 && pixelRatio > 0.8) { pixelRatio = Math.max(pixelRatio * 0.78, 0.75); resize(); }
    slow = frames = 0;
  }
}

if (waitingLate) $('start').textContent = '重温零点';
resize();
addEventListener('resize', resize);
Promise.race([document.fonts.load('700 100px "Bodoni Moda"', '0123456789:'), new Promise((r) => setTimeout(r, 2500))])
  .catch(() => {})
  .then(() => { last = performance.now(); renderer.setAnimationLoop(frame); });
