import * as THREE from 'three';
import { TREATS, part, mat } from './gifts.js';
import { HEART, FLAKE } from './world.js';

const rand = Math.random;
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const attr = (arr, n) => new THREE.BufferAttribute(new Float32Array(arr), n);

// ---- 圣诞老人的雪橇，车头朝 +x ----
function buildDeer(leader) {
  const g = new THREE.Group();
  const fur = mat('#8a5530', { roughness: 0.85, clearcoat: 0, emissive: '#3a1e0c' }), pale = mat('#d9b58c', { roughness: 0.9, clearcoat: 0, emissive: '#4a3420' });
  const horn = mat('#caa06a', { roughness: 0.7, emissive: '#5a3d1c' }), red = mat('#c3122a', { emissive: '#4a0410' });
  part(g, new THREE.CapsuleGeometry(0.17, 0.42, 6, 14), fur, 0, 0.66).rotation.z = Math.PI / 2;
  part(g, new THREE.CapsuleGeometry(0.085, 0.3, 5, 12), fur, 0.4, 0.88).rotation.z = -0.6;
  const head = part(g, new THREE.SphereGeometry(0.11, 14, 10), fur, 0.58, 1.09);
  head.scale.set(1.55, 0.95, 0.85); head.rotation.z = -0.25;
  part(g, new THREE.SphereGeometry(leader ? 0.06 : 0.038, 12, 8), leader ? new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.25, 0.12) }) : mat('#1c100a'), 0.75, 1.05);
  part(g, new THREE.SphereGeometry(0.07, 10, 8), pale, -0.4, 0.74);
  part(g, new THREE.TorusGeometry(0.178, 0.022, 6, 22), red, 0.12, 0.66).rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) {
    const v = (x, y, z) => new THREE.Vector3(x, y, z * s);
    const main = new THREE.CatmullRomCurve3([v(0.5, 1.17, 0.05), v(0.4, 1.36, 0.14), v(0.44, 1.56, 0.2), v(0.58, 1.68, 0.17)]);
    part(g, new THREE.TubeGeometry(main, 12, 0.018, 5), horn);
    for (const [a, b] of [[v(0.41, 1.36, 0.14), v(0.58, 1.44, 0.15)], [v(0.43, 1.54, 0.2), v(0.3, 1.66, 0.2)]]) part(g, new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, 0.014, 5), horn);
    part(g, new THREE.ConeGeometry(0.035, 0.13, 7), fur, 0.47, 1.18, s * 0.11).rotation.set(s * 1.1, 0, 0.5);
  }
  const legs = [];
  for (const [x, z, ph] of [[0.24, 0.09, 0], [0.24, -0.09, 0.5], [-0.24, 0.09, Math.PI], [-0.24, -0.09, Math.PI + 0.5]]) {
    const leg = new THREE.Group(), shin = new THREE.Group();
    leg.position.set(x, 0.58, z);
    part(leg, new THREE.CapsuleGeometry(0.042, 0.2, 4, 8), fur, 0, -0.13);
    shin.position.y = -0.27;
    part(shin, new THREE.CapsuleGeometry(0.027, 0.22, 4, 8), pale, 0, -0.13);
    leg.add(shin);
    g.add(leg);
    legs.push({ leg, shin, ph });
  }
  g.userData.legs = legs;
  return g;
}

function buildSleigh() {
  const g = new THREE.Group();
  const paint = mat('#b30d22', { roughness: 0.25, clearcoat: 1, emissive: '#3d030c' }), gold = mat('#f0b84c', { metalness: 0.9, roughness: 0.25, emissive: '#6b4310' });
  const coat = mat('#c3122a', { roughness: 0.8, clearcoat: 0, emissive: '#4a0410' }), white = mat('#f6f3ec', { roughness: 0.9, clearcoat: 0, emissive: '#4c4a46' }), skin = mat('#eab08c', { emissive: '#4a2c1c' });
  const s = new THREE.Shape();
  s.moveTo(-0.85, 1.0);
  s.quadraticCurveTo(-0.98, 0.26, -0.55, 0.22);
  s.lineTo(0.45, 0.22);
  s.quadraticCurveTo(0.98, 0.24, 0.92, 0.86);
  s.quadraticCurveTo(0.78, 0.6, 0.45, 0.58);
  s.lineTo(-0.25, 0.58);
  s.quadraticCurveTo(-0.5, 0.62, -0.55, 1.02);
  s.quadraticCurveTo(-0.7, 1.12, -0.85, 1.0);
  part(g, new THREE.ExtrudeGeometry(s, { depth: 0.62, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 14 }), paint, 0, 0, -0.31);
  for (const z of [-0.33, 0.33]) {
    const run = new THREE.CatmullRomCurve3([[-1.0, 0.02], [-0.4, 0], [0.6, 0], [1.05, 0.12], [1.2, 0.38], [1.06, 0.56], [0.93, 0.44]].map(([x, y]) => new THREE.Vector3(x, y, z)));
    part(g, new THREE.TubeGeometry(run, 40, 0.028, 7), gold);
    for (const x of [-0.45, 0.35]) part(g, new THREE.CylinderGeometry(0.02, 0.02, 0.24, 6), gold, x, 0.12, z);
  }
  part(g, new THREE.SphereGeometry(0.36, 18, 14), mat('#7a4a22', { roughness: 0.95, clearcoat: 0, emissive: '#2c1708' }), -0.5, 1.06).scale.set(0.9, 1.1, 0.85);
  part(g, new THREE.SphereGeometry(0.29, 20, 16), coat, 0.06, 0.88).scale.y = 1.12;
  part(g, new THREE.TorusGeometry(0.285, 0.035, 8, 26), mat('#15110d'), 0.06, 0.82).rotation.x = Math.PI / 2;
  part(g, new THREE.SphereGeometry(0.15, 16, 12), skin, 0.1, 1.27);
  part(g, new THREE.SphereGeometry(0.135, 16, 12), white, 0.17, 1.19).scale.set(0.9, 1.15, 1.05);
  const hat = new THREE.Group();
  TREATS.hat(hat);
  hat.scale.setScalar(0.46); hat.position.set(0.08, 1.5, 0); hat.rotation.y = Math.PI;
  g.add(hat);
  for (const z of [-0.2, 0.2]) {
    part(g, new THREE.CapsuleGeometry(0.075, 0.26, 5, 10), coat, 0.28, 1.0, z).rotation.z = 1.25;
    part(g, new THREE.SphereGeometry(0.07, 10, 8), white, 0.46, 1.05, z);
    const rein = new THREE.CatmullRomCurve3([[0.46, 1.05, z], [1.4, 0.82, z * 1.2], [2.6, 0.9, z * 1.3], [3.75, 0.86, z], [4.75, 0.9, z * 0.5]].map((p) => new THREE.Vector3(...p)));
    part(g, new THREE.TubeGeometry(rein, 40, 0.01, 4), gold);
  }
  const deer = [];
  for (const [x, z] of [[2.05, 0.3], [2.05, -0.3], [3.3, 0.3], [3.3, -0.3], [4.55, 0]]) {
    const d = buildDeer(z === 0);
    d.position.set(x, 0.15, z);
    d.userData.phase = x * 1.3 + z;
    g.add(d);
    deer.push(d);
  }
  return { group: g, deer };
}

// 飞行轨迹：画面坐标系里从左到右的一条起伏弧线，雪橇和金粉尾迹共用
const PATH = /* glsl */ `vec3 path(float t) { float k = t / uDur; return vec3(mix(-uSpan, uSpan, k), 14.2 + sin(k * 3.14159) * 1.5 + sin(t * 1.7) * .28, -15.); }`;

class Sleigh {
  constructor(U) {
    this.frame = new THREE.Group();
    this.frame.visible = false;
    const { group, deer } = buildSleigh();
    this.body = group; this.deer = deer; this.t = -1;
    this.u = { uT: { value: 0 }, uDur: { value: 8 }, uSpan: { value: 20 }, uPR: U.uPR };
    const seed = [];
    for (let i = 0; i < 900; i++) seed.push(rand(), rand() - 0.5, rand() - 0.5, rand());
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', attr(new Float32Array(900 * 3), 3));
    geo.setAttribute('aSeed', attr(seed, 4));
    const dust = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: this.u, ...ADD,
      vertexShader: 'uniform float uT, uDur, uSpan, uPR; attribute vec4 aSeed; varying float vI, vH;\n' + PATH + /* glsl */ `
        void main() {
          float life = 1.6 + aSeed.w * 1.4, born = aSeed.x * uDur, age = uT - born;
          vec3 p = path(born) + vec3(-1.6 + aSeed.w * 2., .3, 0.) + vec3(aSeed.y, aSeed.z, aSeed.y * aSeed.z * 4.) * (.5 + age * .9);
          p.y -= age * age * .32;
          vI = step(0., age) * smoothstep(life, 0., age) * (.55 + .45 * sin(age * 13. + aSeed.w * 60.));
          vH = aSeed.w;
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uPR * (110. + 150. * aSeed.w * aSeed.w) / -mv.z;
        }`,
      fragmentShader: 'varying float vI, vH; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(1., .55, .16), vec3(1., .88, .62), vH) * pow(max(1. - d, 0.), 1.5) * vI * 1.9, 1.); }',
    }));
    dust.frustumCulled = false;
    this.frame.add(group, dust);
    this.at = (t, v) => {
      const k = t / this.u.uDur.value, span = this.u.uSpan.value;
      return v.set(-span + 2 * span * k, 14.2 + Math.sin(k * Math.PI) * 1.5 + Math.sin(t * 1.7) * 0.28, -15);
    };
    this.a = new THREE.Vector3(); this.b = new THREE.Vector3();
  }

  get flying() { return this.t >= 0; }

  launch(camera, distance) {
    if (this.flying) return false;
    const halfW = (distance + 15) * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    this.scale = camera.aspect < 1 ? 1.05 : 1.45;
    const span = halfW + 7 * this.scale;
    this.u.uSpan.value = span;
    this.u.uDur.value = (2 * span) / (camera.aspect < 1 ? 4.6 : 7);
    this.t = 0;
    return true;
  }

  update(dt, camera) {
    if (!this.flying) return;
    this.t += dt;
    // 跟着镜头的方位走，自动旋转时也始终从画面后方飞过
    this.frame.rotation.y = Math.atan2(camera.position.x, camera.position.z);
    this.frame.visible = true;
    this.u.uT.value = this.t;
    this.at(this.t, this.a); this.at(this.t + 0.12, this.b);
    this.body.position.copy(this.a);
    this.body.scale.setScalar(this.scale);
    this.body.rotation.z = Math.atan2(this.b.y - this.a.y, this.b.x - this.a.x);
    this.body.rotation.y = 0.16;
    for (const d of this.deer) {
      const p = this.t * 9 + d.userData.phase;
      d.position.y = 0.15 + Math.sin(p) * 0.06;
      d.rotation.z = Math.cos(p) * 0.07;
      for (const { leg, shin, ph } of d.userData.legs) { leg.rotation.z = Math.sin(p + ph) * 0.75; shin.rotation.z = -0.35 - Math.max(Math.cos(p + ph), 0) * 0.9; }
    }
    if (this.t > this.u.uDur.value + 2.6) { this.t = -1; this.frame.visible = false; }
  }
}

class Meteors {
  constructor(U) {
    const n = 22, trail = 46, start = [], r = [];
    for (let i = 0; i < n; i++) {
      const s = [(rand() * 2 - 0.7) * 1.1, 9 + rand() * 20, -18 - rand() * 26], delay = i * 0.3 + rand() * 0.25, big = rand();
      for (let k = 0; k < trail; k++) { start.push(...s); r.push(k / (trail - 1), delay, big); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', attr(start, 3));
    g.setAttribute('aR', attr(r, 3));
    this.u = { uT: { value: -1 }, uSpan: { value: 24 }, uPR: U.uPR };
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.u, ...ADD,
      vertexShader: /* glsl */ `
        uniform float uT, uSpan, uPR; attribute vec3 aR; varying float vI, vK;
        void main() {
          float t = uT - aR.y, life = 1.15 + aR.z * .5;
          vec3 p = position; p.x *= uSpan;
          p += vec3(-1., -.52, 0.) * (t * (15. + aR.z * 9.) - aR.x * (3.5 + aR.z * 4.));
          vI = step(0., t) * smoothstep(life, life * .5, t) * smoothstep(0., .15, t) * pow(1. - aR.x, 1.8);
          vK = aR.x;
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uPR * (170. + 170. * aR.z) * (1. - aR.x * .7) / -mv.z;
        }`,
      fragmentShader: 'varying float vI, vK; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(1., .97, .88), vec3(.4, .62, 1.), min(vK * 1.6, 1.)) * pow(max(1. - d, 0.), 1.7) * vI * 1.5, 1.); }',
    }));
    this.points.frustumCulled = false;
    this.points.visible = false;
  }

  launch(camera, distance) {
    this.u.uSpan.value = (distance + 28) * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    this.u.uT.value = 0;
  }

  update(dt, camera) {
    const t = this.u.uT;
    if (t.value < 0) return;
    t.value += dt;
    this.points.rotation.y = Math.atan2(camera.position.x, camera.position.z);
    this.points.visible = true;
    if (t.value > 9) { t.value = -1; this.points.visible = false; }
  }
}

// 每件礼物收下后，在场景里放出一种魔法；九件集齐还有大结局
export class Magic {
  constructor(U, ctx) {
    this.U = U; this.ctx = ctx; this.queue = []; this.now = 0; this.dance = 0;
    this.sleigh = new Sleigh(U);
    this.meteors = new Meteors(U);
    this.group = new THREE.Group();
    this.group.add(this.sleigh.frame, this.meteors.points);
    this.until = { uStorm: -1, uCandy: -1, uWarm: -1, dance: -1 };
  }

  after(delay, fn) { this.queue.push({ at: this.now + delay, fn }); }
  hold(key, seconds) { this.until[key] = this.now + seconds; }

  shapes(shape, colors, spots) {
    const { camera, fireworks, skyPoint, distance } = this.ctx;
    spots.forEach(([x, y, size, delay]) => this.after(delay, () => {
      const narrow = camera.aspect < 1 ? 0.62 : 1;
      fireworks.launch(skyPoint(x * (camera.aspect < 1 ? 0.78 : 1), y, distance() + 14), size * narrow, 0, { shape, colors, yaw: Math.atan2(camera.position.x, camera.position.z) });
    }));
  }

  ride() {
    const { camera, distance, music } = this.ctx;
    if (!this.sleigh.launch(camera, distance())) return;
    for (let i = 0; i < 26; i++) this.after(0.4 + i * 0.24, () => music.jingle());
  }

  release(treat) {
    const { camera, distance, music, pulse } = this.ctx;
    switch (treat) {
      case 'star': this.meteors.launch(camera, distance()); music.chime([96, 93, 89, 84, 81, 77], 0.12); break;
      case 'heart': this.shapes(HEART, ['#ff3d5c', '#ff9db0'], [[-0.52, 0.55, 5.2, 0], [0.55, 0.5, 5.6, 0.5], [0, 0.72, 4.4, 1.1], [-0.6, 0.3, 4, 1.8], [0.62, 0.3, 4, 2.2]]); break;
      case 'snowflake': this.shapes(FLAKE, ['#bfe4ff', '#5aa2ff'], [[0.5, 0.58, 5.6, 0], [-0.55, 0.5, 5.4, 0.45], [0.05, 0.75, 4.6, 1], [0.62, 0.25, 4, 1.7], [-0.62, 0.7, 4.2, 2.1]]); break;
      case 'snowman': this.hold('uStorm', 15); break;
      case 'canes': this.hold('uCandy', 16); break;
      case 'cocoa': this.hold('uWarm', 17); break;
      case 'gingerbread': this.hold('dance', 13); break;
      case 'hat': this.ride(); break;
      case 'bell':
        // 铃声一层层爬上树再落下来，灯跟着亮
        [60, 64, 67, 72, 76, 79, 82, 79, 76, 72, 67, 64, 60, 67, 76, 82].forEach((midi, i) => this.after(i * 0.26, () => {
          pulse({ midi, vel: 1.5 });
          music.chime([midi + 12], 0);
        }));
        break;
    }
  }

  finale() {
    const { camera, distance, wishText, volley } = this.ctx;
    this.after(0, () => wishText.show('圣诞快乐', camera));
    this.after(1, () => this.hold('uCandy', 14));
    this.after(5.2, () => this.meteors.launch(camera, distance()));
    this.after(6.6, () => this.ride());
    this.after(7.5, () => this.shapes(HEART, ['#ff3d5c', '#ffc27a'], [[-0.55, 0.5, 5.4, 0], [0.55, 0.5, 5.4, 0.3]]));
    this.after(9.5, () => volley(8));
    this.after(12, () => volley(6));
    this.after(3, () => this.hold('dance', 15));
  }

  update(dt, time, camera) {
    this.now = time;
    const due = this.queue.filter((q) => q.at <= time);
    if (due.length) { this.queue = this.queue.filter((q) => q.at > time); due.forEach((q) => q.fn()); }
    const go = (value, key) => { const goal = time < this.until[key] ? 1 : 0; return goal > value ? Math.min(value + dt / 1.6, 1) : Math.max(value - dt / 2.4, 0); };
    for (const key of ['uStorm', 'uCandy', 'uWarm']) this.U[key].value = go(this.U[key].value, key);
    this.dance = go(this.dance, 'dance');
    this.U.uFall.value += dt * (1 + this.U.uStorm.value * 2.6);
    this.U.uWind.value += dt * this.U.uStorm.value * 3.4;
    this.sleigh.update(dt, camera);
    this.meteors.update(dt, camera);
  }
}
