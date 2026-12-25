import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildTree, STAR_Y, Y0, Y1 } from './tree.js';
import { buildSky, buildGround, buildSnow, buildComet, Fireworks, WishText } from './world.js';
import { Gifts } from './gifts.js';
import { Magic } from './magic.js';
import { Music } from './music.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer: coarse)').matches;
const quality = small
  ? { sprigs: 1900, needles: 52, bulbs: 520, dust: 4200, snow: 1500, fire: 7, text: 5000, samples: 2 }
  : { sprigs: 3600, needles: 72, bulbs: 760, dust: 8000, snow: 3200, fire: 12, text: 8500, samples: 4 };

const canvas = $('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  document.querySelector('.fallback').hidden = false;
  document.querySelector('.gate').hidden = true;
  throw e;
}
let pixelRatio = Math.min(devicePixelRatio, 2);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const U = {
  uTime: { value: 0 }, uMorph: { value: 1 }, uLit: { value: 0 }, uPR: { value: 1 }, uStar: { value: 0 },
  uStorm: { value: 0 }, uFall: { value: 0 }, uWind: { value: 0 }, uCandy: { value: 0 }, uWarm: { value: 0 },
  uFlash: { value: new THREE.Color(0, 0, 0) },
  uWave: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -99, 0, 0)) },
};

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 700);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 5.75, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.autoRotate = !calm;
controls.autoRotateSpeed = 0.45;
controls.maxPolarAngle = Math.PI * 0.545;
controls.minPolarAngle = Math.PI * 0.2;
controls.minDistance = 13;

// 金属彩球需要有东西可反射：用一圈暖光与冷光小灯烘一张环境图
{
  const env = new THREE.Scene();
  env.background = new THREE.Color(0.012, 0.022, 0.05);
  const ball = new THREE.SphereGeometry(1, 12, 8);
  for (let i = 0; i < 46; i++) {
    const warm = i % 4 !== 0;
    const m = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: new THREE.Color(warm ? '#ffb257' : '#7fb0ff').multiplyScalar(warm ? 9 : 6) }));
    const a = i * 2.4, y = Math.sin(i * 1.7) * 0.8, r = Math.sqrt(1 - y * y);
    m.position.set(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(11);
    m.scale.setScalar(0.35 + (i % 5) * 0.16);
    env.add(m);
  }
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.9, 2.6), side: THREE.DoubleSide }));
  panel.position.set(-6, 8, 6); panel.lookAt(0, 0, 0);
  env.add(panel);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, 0.015).texture;
  pmrem.dispose();
}

const moonLight = new THREE.DirectionalLight('#8fb2ff', 0.5);
moonLight.position.set(-6, 9, 8);
const fill = new THREE.HemisphereLight('#5c7cc4', '#2a1a10', 0.35);
const glowLights = [0, 1, 2].map((i) => {
  const l = new THREE.PointLight('#ffa347', 0, 16, 1.6);
  const a = (i / 3) * Math.PI * 2 + 0.9;
  l.position.set(Math.cos(a) * 5.4, 2.6, Math.sin(a) * 5.4);
  return l;
});

const tree = buildTree(U, quality);
const gifts = new Gifts(U, camera, calm);
const fireworks = new Fireworks(U, quality.fire);
const comet = buildComet(U);
const wishText = new WishText(U, quality.text);
scene.add(buildSky(U), buildGround(U), tree.group, gifts.group, buildSnow(U, quality.snow), fireworks.group, comet.points, camera, moonLight, fill, ...glowLights);

camera.add(wishText.points);

const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: quality.samples });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.62, 0.72, 0.72);
composer.addPass(bloom);
composer.addPass(new OutputPass());

let baseDistance = 0;
function resize() {
  const w = innerWidth, h = innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(w, h);
  U.uPR.value = (pixelRatio * h) / 900;
  const half = Math.tan((camera.fov * Math.PI) / 360);
  const next = Math.max(21.8, 6.3 / (half * camera.aspect));
  const off = camera.position.clone().sub(controls.target);
  if (!baseDistance) off.set(0.1, -0.115, 1).setLength(next * 1.32);
  else off.multiplyScalar(next / baseDistance);
  baseDistance = next;
  controls.maxDistance = next * 1.7;
  camera.position.copy(controls.target).add(off);
}
addEventListener('resize', resize);
resize();

// ---- 状态 ----
const music = new Music();
let litAt = null, ignited = false, morphTarget = 1, starPulse = 0, nextShow = Infinity, wave = 0;
const ease = (k) => k * k * (3 - 2 * k);
const clamp01 = (k) => Math.min(Math.max(k, 0), 1);
const ray = new THREE.Raycaster();

function skyPoint(x, y, dist) {
  ray.setFromCamera(new THREE.Vector2(x, y), camera);
  const p = ray.ray.at(dist, new THREE.Vector3());
  p.y = Math.max(p.y, 3);
  return p;
}
function volley(n) {
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    fireworks.launch(skyPoint(side * (0.3 + Math.random() * 0.55), 0.3 + Math.random() * 0.5, baseDistance + 14 + Math.random() * 6), undefined, i * 0.28 + Math.random() * 0.2);
  }
}
fireworks.onBurst = () => music.firework();
wishText.onArrive = () => { starPulse = 1.6; music.shimmer(); volley(4); };

function pulse(note) {
  // C4 到 A5 映射到树底至树顶
  const y = Y0 + 0.6 + clamp01((note.midi - 58) / 24) * (Y1 - Y0 - 1.4);
  U.uWave.value[wave].set(y, U.uTime.value, note.vel, 0);
  wave = (wave + 1) % U.uWave.value.length;
  starPulse = Math.max(starPulse, 0.22 * note.vel);
}

const magic = new Magic(U, { camera, fireworks, skyPoint, volley, pulse, music, wishText, distance: () => baseDistance });
scene.add(magic.group);
let nextRide = Infinity;

// ---- 界面 ----
const labels = { play: $('play').querySelector('span'), galaxy: $('galaxy').querySelector('span') };

$('light').addEventListener('click', () => {
  if (litAt !== null) return;
  litAt = U.uTime.value;
  document.body.classList.remove('waiting');
  music.onSong = (s) => { $('song-title').textContent = s.title; $('song-en').textContent = s.en; };
  // 浏览器没放行声音时，按钮会显示「播放」，不会假装正在播放
  music.onState = showPlaying;
  music.start();
});

function showPlaying() {
  document.body.classList.toggle('paused', !music.audible);
  labels.play.textContent = music.audible ? '暂停' : '播放';
}
$('play').addEventListener('click', () => music.setPlaying(!music.audible));
$('next').addEventListener('click', () => music.next());
$('fire').addEventListener('click', () => volley(small ? 4 : 6));
$('gift').addEventListener('click', () => { if (ignited) gifts.openNext(camera); });

// 开盒时整个屏幕让给礼物
const blessing = document.querySelector('.blessing');
let returnFocus = null;
gifts.onPresent = () => {
  returnFocus = document.activeElement;
  form.hidden = true;
  $('wish').setAttribute('aria-expanded', 'false');
  blessing.textContent = '';
  document.querySelector('.hint').classList.remove('show');
  document.querySelector('.controls').inert = true;
  document.body.classList.add('unwrapping');
  controls.enabled = false;
};
gifts.onOpen = (it) => {
  setTimeout(() => music.shimmer(), 380);
  setTimeout(() => {
    blessing.textContent = it.blessing;
    document.body.classList.add('revealed');
    $('keep').focus({ preventScroll: true });
  }, 1250);
};
gifts.onDismiss = (it) => {
  magic.after(0.75, () => magic.release(it.treat));
  if (gifts.items.every((x) => x.open)) magic.after(calm ? 4 : 7, () => magic.finale());
  document.body.classList.remove('unwrapping', 'revealed');
  document.querySelector('.controls').inert = false;
  controls.enabled = true;
  if (returnFocus === $('gift')) returnFocus.focus({ preventScroll: true });
};
$('keep').addEventListener('click', () => gifts.dismiss());
addEventListener('keydown', (e) => { if (e.key === 'Escape') gifts.dismiss(); });
$('galaxy').addEventListener('click', (e) => {
  morphTarget = morphTarget ? 0 : 1;
  e.currentTarget.setAttribute('aria-pressed', String(!morphTarget));
  labels.galaxy.textContent = morphTarget ? '化作星河' : '聚成树';
});

const form = $('wish-form');
function toggleWish(open) {
  form.hidden = !open;
  document.querySelector('.hint').classList.remove('show');
  $('wish').setAttribute('aria-expanded', String(open));
  if (open) $('wish-text').focus(); else $('wish').focus();
}
$('wish').addEventListener('click', () => toggleWish(form.hidden));
form.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleWish(false); });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('wish-text').value.trim();
  if (!text) return;
  if (wishText.show(text, camera)) { $('wish-text').value = ''; toggleWish(false); }
});

const pointer = new THREE.Vector2();
function giftAt(x, y) {
  ray.setFromCamera(pointer.set(x, y), camera);
  return gifts.pick(ray, camera);
}
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons || !ignited) return;
  if (gifts.active) { canvas.style.cursor = 'pointer'; return; }
  canvas.style.cursor = giftAt((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2) ? 'pointer' : '';
});
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || !ignited) return;
  if (gifts.active) { gifts.dismiss(); down = null; return; }
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7 && performance.now() - down.t < 400) {
    const x = (e.clientX / innerWidth) * 2 - 1, y = 1 - (e.clientY / innerHeight) * 2;
    const gift = giftAt(x, y);
    if (gift) gifts.toggle(gift);
    else fireworks.launch(skyPoint(x, y, baseDistance + 13));
  }
  down = null;
});

// ---- 主循环 ----
let last = performance.now(), slow = 0, frames = 0;
renderer.setAnimationLoop((now) => {
  // 首帧的时间戳可能早于模块初始化完成的时刻，不能让时间倒流
  const raw = Math.max((now - last) / 1000, 0);
  last = now;
  const dt = Math.min(raw, 0.05);
  const time = (U.uTime.value += dt);

  if (litAt !== null) {
    const e = time - litAt, climb = clamp01((e - 0.3) / 4.4);
    const k = climb < 1 ? ease(climb) * 0.35 + climb * 0.65 : 1;
    comet.set(e < 5 ? k : 1 + (e - 4.7) * 0.4);
    U.uLit.value = k;
    if (e < 7) {
      const off = camera.position.clone().sub(controls.target);
      const goal = baseDistance * (1.32 - 0.32 * ease(clamp01(e / 6)));
      if (!calm || e < 0.1) camera.position.copy(controls.target).add(off.setLength(calm ? baseDistance : goal));
    }
    if (!ignited && climb >= 1) {
      ignited = true;
      starPulse = 2.4;
      music.shimmer();
      volley(calm ? 2 : small ? 5 : 8);
      nextShow = time + 14;
      nextRide = calm ? Infinity : time + 32;
      const hint = document.querySelector('.hint');
      setTimeout(() => { if (!gifts.active) hint.classList.add('show'); }, 2500);
      setTimeout(() => document.body.classList.add('ready'), 4000);
      setTimeout(() => hint.classList.remove('show'), 9500);
    }
    if (ignited) U.uStar.value = Math.min(U.uStar.value + dt * 2.5, 1);
    if (time > nextShow) { if (!calm && !document.hidden) volley(2); nextShow = time + 11 + Math.random() * 8; }
  }
  if (music.audible) for (const n of music.drain()) pulse(n);

  // 圣诞老人偶尔自己路过
  if (time > nextRide) { if (!document.hidden && !gifts.active) magic.ride(); nextRide = time + 80 + Math.random() * 40; }
  magic.update(dt, time, camera);

  const m = U.uMorph.value;
  if (m !== morphTarget) {
    const step = dt / 3.2;
    U.uMorph.value = m < morphTarget ? Math.min(m + step, 1) : Math.max(m - step, 0);
  }
  const lit = U.uLit.value;
  starPulse *= Math.exp(-dt * 2.6);
  const starBase = U.uStar.value;
  scene.environmentIntensity = 0.22 + lit * 0.85;
  for (const l of glowLights) l.intensity = lit * 17;
  tree.update(time, U.uMorph.value, starBase * (1 + starPulse), magic.dance);
  U.uStar.value = starBase * (1 + starPulse);
  if (gifts.active) U.uStar.value *= 1 - 0.9 * gifts.active.s; // 树顶星的光芒不要盖住镜头前的礼物
  fireworks.update(dt);
  wishText.update(dt, camera, 6 + (STAR_Y - 6) * ease(U.uMorph.value));
  controls.update();
  gifts.update(dt, time, camera, ignited);
  composer.render(dt);
  U.uStar.value = starBase;

  // 设备吃力时逐级降低分辨率
  if (raw < 0.2) { slow += raw; frames++; }
  if (frames === 80) {
    if (slow / frames > 1 / 38 && pixelRatio > 0.8) { pixelRatio = Math.max(pixelRatio * 0.78, 0.75); resize(); }
    slow = frames = 0;
  }
});
