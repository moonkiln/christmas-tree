import * as THREE from 'three';
import { COMMON, STAR_Y } from './tree.js';

const rand = Math.random;
const attr = (arr, n) => new THREE.BufferAttribute(new Float32Array(arr), n);

const NOISE = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return s; }
const vec3 HORIZON = vec3(.0085, .019, .05);
`;

const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

export function buildSky(U) {
  const m = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: NOISE + /* glsl */ `
      uniform float uTime, uLit, uWarm; varying vec3 vD;
      vec3 stars(vec3 d) {
        vec3 c = vec3(0.);
        for (int k = 0; k < 2; k++) {
          float s = k == 0 ? 70. : 130.;
          vec3 p = d * s, i = floor(p), f = fract(p) - .5;
          float h = hash3(i + float(k) * 7.);
          float on = step(k == 0 ? .955 : .93, h);
          float tw = .65 + .35 * sin(uTime * (1. + h * 3.) + h * 900.);
          vec3 tint = mix(vec3(.65, .78, 1.), vec3(1., .86, .66), fract(h * 57.));
          c += tint * on * smoothstep(.32, .0, length(f)) * tw * (k == 0 ? .95 : .4);
        }
        return c;
      }
      // 三层极光帘幕：底边随方位起伏，向上拖出竖直光柱
      vec3 aurora(vec3 d) {
        vec2 az = normalize(d.xz);
        vec3 c = vec3(0.);
        for (int k = 0; k < 3; k++) {
          float fk = float(k);
          float edge = .13 + fk * .085 + .07 * (noise(az * 2.2 + fk * 9. + uTime * .02) - .3) + .025 * noise(az * 9. + uTime * .06 + fk);
          float h = d.y - edge;
          float body = smoothstep(-.012, .03, h) * exp(-max(h, 0.) * (7. - fk));
          float ray = .35 + .65 * pow(noise(az * (34. + fk * 13.) + vec2(uTime * .13, -uTime * .09) + fk * 5.), 1.6);
          float area = smoothstep(.36, .72, noise(az * 1.7 + vec2(uTime * .018, fk * 4.)));
          vec3 tint = mix(vec3(.04, .82, .46), vec3(.52, .16, .85), smoothstep(.0, .26, h + fk * .035));
          tint = mix(tint, mix(vec3(1., .5, .08), vec3(1., .12, .36), smoothstep(.0, .24, h + fk * .035)), uWarm);
          c += tint * body * ray * mix(area, 1., uWarm * .6) * (.6 - fk * .1) * (1. + uWarm * .5);
        }
        return c;
      }
      float ridge(vec2 az, float f, float o) { return fbm(az * f + o) ; }
      void main() {
        vec3 d = normalize(vD);
        vec2 az = normalize(d.xz);
        vec3 col = mix(HORIZON * 1.5, vec3(.0035, .007, .026), smoothstep(0., .5, d.y));
        float up = smoothstep(.02, .16, d.y);
        vec3 a = aurora(d);
        col += stars(d) * up * (1. - min(dot(a, vec3(.7)), .8));
        col += a * .5;

        vec3 md = normalize(vec3(-.52, .33, -.8));
        float md1 = dot(d, md);
        float disc = smoothstep(.99962, .99972, md1);
        vec2 mp = vec2(dot(d, normalize(cross(md, vec3(0, 1, 0)))), d.y - md.y) * 110.;
        col = mix(col, vec3(1., .9, .72) * (.34 + .62 * smoothstep(.25, .7, fbm(mp + 4.))), disc);
        col += vec3(.42, .5, .72) * (pow(max(md1, 0.), 1400.) * .16 + pow(max(md1, 0.), 70.) * .035);

        // 流星
        float slot = floor(uTime / 6.), ph = fract(uTime / 6.) * 7.;
        if (ph < 1.) {
          float ang = hash(vec2(slot, 3.)) * 6.283, el = .3 + hash(vec2(slot, 8.)) * .2;
          vec3 p0 = normalize(vec3(cos(ang), el, sin(ang)));
          vec3 v = normalize(vec3(-sin(ang), -.42, cos(ang)));
          vec3 q = d - p0; float along = dot(q, v), head = ph * .55;
          float off = length(q - v * along);
          col += vec3(.9, .95, 1.) * smoothstep(.0028, .0, off) * smoothstep(head - .16, head, along) * step(along, head) * sin(ph * 3.14159) * 1.6;
        }

        float r1 = .012 + ridge(az, 3.2, 3.) * .085, r2 = -.004 + ridge(az, 6.5, 20.) * .06;
        vec3 far = mix(vec3(.02, .042, .094), vec3(.055, .09, .16), smoothstep(r1 - .035, r1, d.y) * noise(az * 60. + d.y * 60.));
        col = mix(col, far, smoothstep(r1 + .0015, r1 - .0015, d.y));
        float pine = r2 + .011 * abs(fract(az.x * 95. + az.y * 71.) - .5) * noise(az * 80.);
        col = mix(col, vec3(.007, .016, .038), smoothstep(pine + .001, pine - .001, d.y));
        col = mix(col, HORIZON, smoothstep(.012, -.012, d.y));
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 32), m);
  sky.renderOrder = -1;
  return sky;
}

export function buildGround(U) {
  const g = new THREE.CircleGeometry(110, 96);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    uniforms: U, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: COMMON.replace(/vec3 place[\s\S]*?return p;\n}/, '') + NOISE + /* glsl */ `
      uniform vec3 uFlash; varying vec3 vP;
      void main() {
        vec2 p = vP.xz; float r = length(p);
        float n = fbm(p * .45), dx = fbm(p * .45 + vec2(.12, 0.)) - n;
        float detail = noise(p * 5.) * .5 + noise(p * 13.) * .5;
        float snow = .78 + n * .3 + dx * 2.4 + detail * .08;
        vec3 moon = vec3(.02, .037, .08) * snow * mix(.28, 1., smoothstep(1.2, 5.2, r));
        float lit = smoothstep(0., .4, uLit);
        vec3 warm = vec3(1., .5, .16) * snow * lit * (1.5 * exp(-r * .46) * smoothstep(0., 3.6, r) + .006 * exp(-r * .06)) * mix(.55, 1., uMorph);
        vec3 col = moon + warm;
        vec2 cell = floor(p * 9.); float h = hash(cell);
        vec2 f = fract(p * 9.) - .5;
        float gl = step(.965, h) * smoothstep(.34, 0., length(f)) * pow(.5 + .5 * sin(uTime * (1. + h * 2.) + h * 800.), 6.);
        col += gl * (vec3(.4, .55, .9) * .6 + warm * 6.) * smoothstep(32., 8., r);
        for (int i = 0; i < 6; i++) {
          float dt = uTime - uWave[i].y;
          float rr = 3. + dt * 8.;
          float k = (r - rr) * (1.5 - min(dt, 1.) * .8);
          col += vec3(1., .62, .24) * exp(-k * k) * exp(-dt * 1.9) * uWave[i].z * .2 * snow * step(0., dt);
        }
        col += uFlash * snow * .16;
        col = mix(col, HORIZON, smoothstep(14., 85., r));
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  // 只当背景画，不写深度：全屏开盒时近处的雪地才不会挡在暗幕前
  const ground = new THREE.Mesh(g, m);
  ground.renderOrder = -0.5;
  return ground;
}

export function buildSnow(U, count) {
  const pos = [], seed = [];
  // 前 count 片常驻，其余只在大雪魔法时出现（aSeed.z 是出现的门槛）
  for (let i = 0; i < count * 6; i++) { pos.push((rand() - 0.5) * 56, rand() * 26, (rand() - 0.5) * 56); seed.push(rand(), rand(), i < count ? -1 : rand() * 0.8); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', attr(pos, 3));
  g.setAttribute('aSeed', attr(seed, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: U, ...additive,
    vertexShader: /* glsl */ `
      uniform float uTime, uPR, uStorm, uFall, uWind; attribute vec3 aSeed; varying float vA;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - uFall * (.55 + aSeed.x * .75), 26.);
        p.x = mod(p.x + uWind * (.7 + aSeed.y * .6) + 28., 56.) - 28.;
        p.x += sin(uTime * .5 + aSeed.y * 30.) * .7; p.z += cos(uTime * .4 + aSeed.x * 30.) * .7;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        vA = smoothstep(1.5, 6., -mv.z) * smoothstep(0., .8, p.y) * (.3 + .5 * aSeed.y) * smoothstep(0., .2, uStorm - aSeed.z) * (1. + uStorm * .7);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(uPR * (32. + 62. * aSeed.x * aSeed.x) * (1. + uStorm * .8) / -mv.z, 13. * uPR);
      }`,
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.72, .84, 1.) * smoothstep(1., .1, d) * vA * .62, 1.); }',
  });
  const s = new THREE.Points(g, m);
  s.frustumCulled = false;
  s.renderOrder = 7;
  return s;
}

// 点亮仪式：一颗彗星盘旋而上，经过哪里，哪里的灯就亮
export function buildComet(U) {
  const n = 2600, pos = [], seed = [];
  for (let i = 0; i < n; i++) { pos.push(0, 0, 0); seed.push(rand() ** 1.6, rand() - 0.5, rand() - 0.5, rand() - 0.5); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', attr(pos, 3));
  g.setAttribute('aSeed', attr(seed, 4));
  const uHead = { value: -1 };
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uHead }, ...additive,
    vertexShader: /* glsl */ `
      uniform float uHead, uPR, uTime; attribute vec4 aSeed; varying float vI; varying float vK;
      void main() {
        float s = uHead - aSeed.x * .3;
        float c = clamp(s, 0., 1.);
        float y = .3 + c * 10.75;
        float R = 4.15 * pow(max(1. - (y - 1.) / 9.6, 0.), .92) * step(1., y) + 4.15 * step(y, 1.);
        float a = 1.2 + c * 6.28318 * 3.4;
        vec3 p = vec3(cos(a), 0., sin(a)) * (min(R, 4.15) + .75 * (1. - c)); p.y = y;
        p += aSeed.yzw * (.12 + aSeed.x * 1.5);
        p.y -= aSeed.x * aSeed.x * .9;
        vK = aSeed.x;
        vI = step(0., s) * step(s, 1.) * pow(1. - aSeed.x, 1.7) * (.6 + .4 * sin(uTime * 22. + aSeed.y * 80.));
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uPR * (60. + 190. * pow(1. - aSeed.x, 9.)) / -mv.z;
      }`,
    fragmentShader: 'varying float vI, vK; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(1., .93, .75), vec3(1., .5, .14), min(vK * 2., 1.)) * pow(max(1. - d, 0.), 1.8) * vI * .62, 1.); }',
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false; p.visible = false; p.renderOrder = 8;
  return { points: p, set(h) { uHead.value = h; p.visible = h > 0 && h < 1.32; } };
}

const FIRE = [['#ffcf70', '#ff5a2a'], ['#ff4a4a', '#ffd9a0'], ['#59f0b0', '#e8fff0'], ['#7fb2ff', '#d9a6ff'], ['#fff1cf', '#ffb648'], ['#ff7ac0', '#ffe0a8']];

export const HEART = 3, FLAKE = 4;
// 平面图案的烟花：心形和雪花
function flatShapes(trail) {
  const heart = [], flake = [];
  for (let i = 0; i < 190; i++) {
    const t = (i / 190) * Math.PI * 2, k = i % 4 ? 1 : 0.62;
    heart.push([(16 * Math.sin(t) ** 3 * k) / 15, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k + 2) / 15]);
  }
  for (let arm = 0; arm < 6; arm++) {
    const a = (arm * Math.PI) / 3 + Math.PI / 6, c = Math.cos(a), s = Math.sin(a);
    const put = (x, y) => flake.push([c * x - s * y, s * x + c * y]);
    for (let j = 1; j <= 12; j++) put(j / 11, 0);
    for (const [at, len] of [[0.42, 0.3], [0.7, 0.26]]) for (const side of [-1, 1]) for (let j = 1; j <= 4; j++) put(at + (len * j * 0.6) / 4, (side * len * j) / 4);
  }
  return [heart, flake].map((dots) => {
    const pos = [], r = [];
    for (const [x, y] of dots) {
      const rn = rand();
      for (let k = 0; k < trail; k++) { pos.push(x, y, 0); r.push(k / (trail - 1), rn); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', attr(pos, 3));
    g.setAttribute('aR', attr(r, 2));
    return g;
  });
}

export class Fireworks {
  constructor(U, pool) {
    this.U = U; this.live = []; this.group = new THREE.Group(); this.onBurst = () => {};
    const TRAIL = 8, shapes = [];
    for (let kind = 0; kind < 3; kind++) {
      const pos = [], r = [];
      for (let i = 0; i < 190; i++) {
        const y = 1 - (2 * (i + 0.5)) / 190, a = i * 2.399963, q = Math.sqrt(1 - y * y);
        let v = [Math.cos(a) * q, y, Math.sin(a) * q], sp = 0.85 + rand() * 0.22;
        if (kind === 1 && i % 3 === 0) { const b = (i / 190) * Math.PI * 2; v = [Math.cos(b) * 1.3, Math.sin(b) * 0.35, Math.sin(b) * 1.25]; sp = 1; }
        else if (kind === 1) sp *= 0.6;
        if (kind === 2) sp = i % 2 ? 1 : 0.5;
        const rn = rand();
        for (let k = 0; k < TRAIL; k++) { pos.push(v[0] * sp, v[1] * sp, v[2] * sp); r.push(k / (TRAIL - 1), rn); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', attr(pos, 3));
      g.setAttribute('aR', attr(r, 2));
      shapes.push(g);
    }
    shapes.push(...flatShapes(TRAIL));
    this.shapes = shapes;
    this.pool = Array.from({ length: pool }, () => {
      const u = { uT: { value: 0 }, uO: { value: new THREE.Vector3() }, uFrom: { value: new THREE.Vector3() }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uSize: { value: 5 }, uYaw: { value: 0 }, uPR: U.uPR };
      const m = new THREE.ShaderMaterial({
        uniforms: u, ...additive,
        vertexShader: /* glsl */ `
          uniform float uT, uSize, uPR, uYaw; uniform vec3 uO, uFrom, uA, uB; attribute vec2 aR; varying vec3 vC;
          void main() {
            float cy = cos(uYaw), sy = sin(uYaw);
            vec3 dir = vec3(cy * position.x + sy * position.z, position.y, cy * position.z - sy * position.x);
            vec3 p; float i, s = 1.;
            if (uT < 0.) {
              float k = clamp(1. + uT / 1.05 - aR.x * .12 - aR.y * .05, 0., 1.);
              k = 1. - (1. - k) * (1. - k);
              p = mix(uFrom, uO, k) + dir * .1 * aR.x;
              i = (1. - aR.x) * .06; s = .6;
              vC = vec3(1., .78, .42) * i;
            } else {
              float t = max(uT - aR.x * .2, 0.);
              p = uO + dir * uSize * (1. - exp(-2.3 * t)) ;
              p.y -= .62 * t * t;
              float life = 1.9 + aR.y * 1.0;
              i = pow(1. - aR.x, 1.4) * smoothstep(life, life * .3, uT);
              i *= mix(1., .35 + .65 * step(.5, fract(aR.y * 17. + uT * 9.)), smoothstep(.8, 1.5, uT));
              vC = mix(uA, uB, smoothstep(.1, 1.3, uT)) * i * 1.7 + vec3(1.) * exp(-uT * 9.) * .5;
              s = 1. - aR.x * .5;
            }
            vec4 mv = modelViewMatrix * vec4(p, 1.);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = uPR * 165. * s / -mv.z;
          }`,
        fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * pow(max(1. - d, 0.), 1.5) * 1.5, 1.); }',
      });
      const p = new THREE.Points(shapes[0], m);
      p.frustumCulled = false; p.visible = false; p.renderOrder = 2;
      this.group.add(p);
      return { p, u, busy: false };
    });
  }

  launch(target, size = 5 + rand() * 2.5, delay = 0, { shape, colors, yaw = 0 } = {}) {
    const f = this.pool.find((x) => !x.busy);
    if (!f) return;
    const [a, b] = colors ?? FIRE[Math.floor(rand() * FIRE.length)];
    f.busy = true; f.popped = false; f.t = -1.05 - delay;
    f.p.geometry = this.shapes[shape ?? Math.floor(rand() * 3)];
    f.u.uYaw.value = yaw;
    f.u.uO.value.copy(target);
    f.u.uFrom.value.set(target.x + (rand() - 0.5) * 3, 0, target.z);
    f.u.uA.value.set(a); f.u.uB.value.set(b); f.u.uSize.value = size;
  }

  update(dt) {
    const flash = this.U.uFlash.value;
    flash.multiplyScalar(Math.exp(-dt * 3.2));
    for (const f of this.pool) {
      if (!f.busy) continue;
      f.t += dt;
      f.u.uT.value = f.t;
      f.p.visible = f.t > -1.05;
      if (!f.popped && f.t >= 0) {
        f.popped = true;
        flash.r += f.u.uA.value.r * 0.5; flash.g += f.u.uA.value.g * 0.5; flash.b += f.u.uA.value.b * 0.5;
        this.onBurst();
      }
      if (f.t > 3) { f.busy = false; f.p.visible = false; }
    }
  }
}

// 愿望：文字由光点聚成，停留片刻后飞向树顶的星
export class WishText {
  constructor(U, max) {
    this.max = max; this.t = -1; this.onArrive = () => {};
    const g = new THREE.BufferGeometry(), seed = [];
    for (let i = 0; i < max; i++) seed.push(rand(), rand(), rand(), rand());
    g.setAttribute('position', attr(new Float32Array(max * 3), 3));
    g.setAttribute('aSeed', attr(seed, 4));
    this.u = { uP: { value: 0 }, uStarAt: { value: new THREE.Vector3() }, uDot: { value: 1 } };
    const m = new THREE.ShaderMaterial({
      uniforms: { ...U, ...this.u }, ...additive, depthTest: false,
      vertexShader: /* glsl */ `
        uniform float uP, uTime, uPR, uDot; uniform vec3 uStarAt; attribute vec4 aSeed; varying float vI; varying float vS;
        void main() {
          float a = smoothstep(0., 1., clamp(uP * 1.5 - aSeed.x * .5, 0., 1.));
          float b = clamp((uP - 1.) * 1.6 - aSeed.y * .6, 0., 1.); b = b * b * (3. - 2. * b);
          vec3 from = position + (aSeed.xyz - .5) * vec3(9., 6., 5.) + vec3(0., -4., 0.);
          vec3 p = mix(from, position, a) + sin(uTime * 1.6 + aSeed.xyz * 40.) * .012;
          vec3 arc = (aSeed.zwx - .5) * 3.; 
          p = mix(p, uStarAt, b) + arc * sin(b * 3.14159);
          vI = a * (1. - smoothstep(.93, 1., b)) * (.65 + .35 * sin(uTime * 5. + aSeed.w * 60.));
          vS = aSeed.z;
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uDot * uPR;
        }`,
      fragmentShader: 'varying float vI, vS; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(1., .52, .12), vec3(1., .82, .48), vS) * pow(max(1. - d, 0.), 1.3) * vI * .42, 1.); }',
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false; this.points.visible = false; this.points.renderOrder = 9;
    // 字后面垫一层柔和的暗影，免得和树上的灯混在一起
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      uniforms: { uK: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uK; varying vec2 vUv; void main(){ float a = smoothstep(1., .45, abs(vUv.y)) * smoothstep(1., .7, abs(vUv.x)); gl_FragColor = vec4(.008, .012, .035, a * uK); }',
    }));
    this.shade.renderOrder = 8;
    this.points.add(this.shade);
  }

  show(text, camera) {
    const c = document.createElement('canvas');
    const x = c.getContext('2d', { willReadFrequently: true });
    const font = '600 120px "Songti SC", "Noto Serif SC", "SimSun", serif';
    x.font = font;
    c.width = Math.ceil(x.measureText(text).width) + 20; c.height = 170;
    x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    x.fillText(text, 10, 88);
    const data = x.getImageData(0, 0, c.width, c.height).data, hits = [];
    for (let j = 0; j < c.height; j += 2) for (let i = 0; i < c.width; i += 2) if (data[(j * c.width + i) * 4 + 3] > 130) hits.push(i, j);
    const n = hits.length / 2;
    if (!n) return false;
    const dist = 12, vh = 2 * dist * Math.tan((camera.fov * Math.PI) / 360), vw = vh * camera.aspect;
    const w = Math.min(vw * 0.82, (vh * 0.15 * c.width) / 120), k = w / c.width;
    const pos = this.points.geometry.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < this.max; i++) {
      const h = Math.floor(rand() * n) * 2;
      v.set((hits[h] + rand() * 2 - c.width / 2) * k, (c.height / 2 - hits[h + 1] - rand() * 2) * k + vh * 0.04, -dist);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
    this.shade.position.set(0, vh * 0.04, -dist);
    this.shade.scale.set(w * 1.35, k * 170 * 2.1, 1);
    this.u.uDot.value = Math.max((innerHeight / vh) * k * 5.5, 2.2);
    this.t = 0; this.arrived = false; this.points.visible = true;
    return true;
  }

  // 文字挂在相机下，坐标都用相机空间
  update(dt, camera, starY = STAR_Y) {
    if (this.t < 0) return;
    this.t += dt;
    camera.updateMatrixWorld();
    camera.worldToLocal(this.u.uStarAt.value.set(0, starY, 0));
    const gather = Math.min(this.t / 1.7, 1), fly = Math.max((this.t - 4.4) / 2, 0);
    this.u.uP.value = gather + Math.min(fly, 1);
    this.shade.material.uniforms.uK.value = 0.72 * gather * Math.max(1 - fly * 2, 0);
    if (!this.arrived && fly > 0.75) { this.arrived = true; this.onArrive(); }
    if (fly >= 1.05) { this.t = -1; this.points.visible = false; }
  }
}
