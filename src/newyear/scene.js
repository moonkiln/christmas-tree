import * as THREE from 'three';

const rand = Math.random;
const attr = (arr, n) => new THREE.BufferAttribute(new Float32Array(arr), n);
const ADD = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending };
const NOISE = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return s; }
`;

// 天空：夜里有星和城市的微光，uDawn 从 0 到 1 时天亮、日出
export function buildSky(U) {
  const m = new THREE.ShaderMaterial({
    uniforms: U, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `
      uniform float uTime, uH, uAspect, uDawn; uniform vec3 uFlash; varying vec2 vUv;
      ` + NOISE + /* glsl */ `
      void main() {
        float h = max(vUv.y - uH, 0.);
        vec2 q = vec2((vUv.x - .5) * uAspect, h);
        vec3 night = mix(vec3(.020, .040, .078), vec3(.0022, .0045, .014), smoothstep(0., .55, h));
        night += vec3(.16, .066, .024) * exp(-h * 9.) * .55;
        vec2 g = q * 210.; vec2 id = floor(g); float s = hash(id);
        float star = step(.985, s) * smoothstep(.42, .0, length(fract(g) - .5 - (vec2(hash(id + 3.), hash(id + 7.)) - .5) * .5));
        night += star * vec3(.8, .9, 1.) * (.25 + .75 * hash(id + 11.)) * (.6 + .4 * sin(uTime * (1. + s * 2.) + s * 900.)) * smoothstep(.08, .35, h) * .8;
        float cloud = fbm(vec2(q.x * 2.2 + uTime * .006, q.y * 8.));
        night += (uFlash * .11 + vec3(.006, .009, .016)) * smoothstep(.35, .8, cloud) * exp(-h * 1.6);
        night += uFlash * .035 * exp(-h * 2.2);

        // 日出
        float up = smoothstep(.25, 1., uDawn);
        vec2 sun = vec2(0., mix(-.07, .062, up));
        float d = length(q - sun);
        vec3 day = mix(vec3(1.0, .46, .16), vec3(.80, .30, .25), smoothstep(0., .16, h));
        day = mix(day, vec3(.30, .24, .36), smoothstep(.12, .36, h));
        day = mix(day, vec3(.075, .15, .30), smoothstep(.3, .75, h));
        day *= mix(.35, .85, up);
        float streak = smoothstep(.42, .75, fbm(vec2(q.x * 1.5 + 4. + uTime * .004, q.y * 13.)));
        day = mix(day, vec3(1.15, .42, .24) * mix(.5, 1., up), streak * smoothstep(.5, .06, h) * .6);
        day += vec3(1., .52, .2) * (.030 / (d * d + .025)) * up * .55;
        day = mix(day, vec3(5.2, 3.1, 1.35), smoothstep(.0385, .036, d) * smoothstep(.3, .6, uDawn));
        gl_FragColor = vec4(mix(night, day, smoothstep(0., .8, uDawn)), 1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  mesh.frustumCulled = false; mesh.renderOrder = 0;
  return mesh;
}

// 城市剪影画在一张贴图上：R 窗灯，G 远近，B 航标灯。中间留出江口，太阳从那里升起
const CITY_W = 3.4, CITY_H = 0.3;
function drawCity() {
  const c = document.createElement('canvas');
  c.width = 4096; c.height = Math.round((4096 * CITY_H) / CITY_W);
  const x = c.getContext('2d'), k = c.width / CITY_W, W = c.width, H = c.height;
  let seed = 20270101;
  const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const col = (win, layer, red = 0) => 'rgb(' + Math.round(win * 255) + ',' + Math.round(layer * 255) + ',' + Math.round(red * 255) + ')';
  [[0.25, 0.115, 0.028, 0.1], [0.6, 0.15, 0.036, 0.15], [1, 0.1, 0.046, 0.21]].forEach(([layer, tall, wide, gap], li) => {
    for (let u = -CITY_W / 2; u < CITY_W / 2;) {
      const w = wide * (0.55 + r() * 0.9), mid = Math.abs(u + w / 2);
      const open = Math.min(Math.max((mid - gap) / 0.13, 0), 1);
      let h = tall * (0.32 + r() * 0.5 + (r() > 0.84 ? 0.55 : 0)) * open;
      if (mid > gap && h > 0.012) {
        const px = (u + CITY_W / 2) * k, pw = w * k, ph = h * k, top = H - ph, body = col(0, layer);
        x.fillStyle = body;
        x.fillRect(px, top, pw, ph);
        const style = r();
        if (style > 0.6) { const s = pw * (0.18 + r() * 0.14), e = ph * (0.1 + r() * 0.12); x.fillRect(px + s, top - e, pw - 2 * s, e + 1); if (r() > 0.4) x.fillRect(px + pw / 2 - 1.5, top - e - ph * 0.2, 3, ph * 0.2); }
        else if (style > 0.46) { x.beginPath(); x.moveTo(px, top + 1); x.lineTo(px + pw * (r() > 0.5 ? 0.12 : 0.88), top - pw * 0.4); x.lineTo(px + pw, top + 1); x.fill(); }
        if (h > tall * 0.85 && layer > 0.5) { x.fillStyle = col(0, layer, 1); x.fillRect(px + pw / 2 - 2.5, top - 5, 5, 5); }
        const step = 7 + li * 1.6, lit = 0.2 + r() * 0.42, band = r() > 0.8;
        for (let wy = top + 6; wy < H - 7; wy += step + 1.5) {
          const floor = band && r() > 0.55;
          for (let wx = px + 4; wx < px + pw - 5; wx += step) if (floor || r() < lit) { x.fillStyle = col(0.3 + r() * 0.7, layer); x.fillRect(wx, wy, step * 0.52, step * 0.46); }
        }
      }
      u += w * (0.86 + r() * 0.3);
    }
  });
  // 江口的斜拉桥
  const X = (u) => (u + CITY_W / 2) * k, deck = H - 0.017 * k;
  x.fillStyle = col(0, 1); x.fillRect(X(-0.42), deck, 0.84 * k, 5);
  for (const s of [-1, 1]) {
    const px = X(s * 0.155), top = H - 0.088 * k;
    x.fillStyle = col(0, 1);
    x.beginPath(); x.moveTo(px - 7, H); x.lineTo(px - 2, top); x.lineTo(px + 2, top); x.lineTo(px + 7, H); x.fill();
    x.strokeStyle = col(0.42, 1); x.lineWidth = 1.1;
    for (let i = 1; i <= 9; i++) for (const e of [-1, 1]) { x.beginPath(); x.moveTo(px, top + i * 4); x.lineTo(px + e * i * 0.0163 * k, deck); x.stroke(); }
    x.fillStyle = col(0, 1, 1); x.fillRect(px - 3, top - 6, 6, 6);
  }
  x.fillStyle = col(0, 1); x.fillRect(0, H - 5, W, 5);
  for (let i = 0; i < W; i += 15) { x.fillStyle = col(Math.abs(i / k - CITY_W / 2) < 0.42 ? 1 : 0.55 + r() * 0.4, 1); x.fillRect(i, Math.abs(i / k - CITY_W / 2) < 0.42 ? deck - 2 : H - 7, 4, 4); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  return t;
}

export function buildCity(U) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uMap: { value: drawCity() } }, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `uniform float uH, uAspect; varying vec2 vUv; varying vec2 vP;
      void main(){ vUv = uv; vP = vec2((uv.x - .5) * ` + CITY_W.toFixed(2) + `, uv.y * ` + CITY_H.toFixed(2) + `) * (uAspect < 1. ? .7 : 1.);
        gl_Position = vec4(vP.x * 2. / uAspect, (uH + vP.y) * 2. - 1., 0., 1.); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uTime, uDawn; uniform vec3 uFlash; varying vec2 vUv, vP;
      ` + NOISE + /* glsl */ `
      void main() {
        vec4 t = texture2D(uMap, vUv);
        if (t.a < .02) discard;
        vec3 body = mix(vec3(.022, .036, .066), vec3(.0035, .006, .014), t.g);
        body += vec3(.07, .03, .012) * exp(-vP.y * 26.) * (1. - t.g * .6);
        body += uFlash * .05 * (1.1 - t.g) + uFlash * .012;
        vec3 dawn = mix(vec3(.62, .28, .20), vec3(.085, .055, .085), t.g);
        dawn += vec3(1., .42, .14) * exp(-length(vP) * 5.) * .35 * smoothstep(.4, 1., uDawn);
        body = mix(body, dawn, smoothstep(.05, .9, uDawn));
        vec2 cell = floor(vP * 150.);
        float tw = .7 + .3 * sin(uTime * (.3 + hash(cell) * 1.4) + hash(cell + 5.) * 50.);
        vec3 lamp = mix(vec3(1., .56, .22), vec3(.62, .8, 1.), step(.8, hash(floor(vP * 34.) + 2.)));
        body += lamp * t.r * tw * mix(.35, .95, t.g) * (1. - smoothstep(.2, .95, uDawn) * .93);
        body += vec3(1.6, .08, .05) * t.b * (.35 + .65 * step(.5, fract(uTime * .5 + hash(cell)))) * (1. - uDawn * .8);
        gl_FragColor = vec4(body, t.a);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  mesh.frustumCulled = false; mesh.renderOrder = 3;
  return mesh;
}

// 江面：把地平线以上的画面倒过来，用波纹扰动，再沿竖直方向拉长
// 直接传材质而不是着色器对象，否则 ShaderPass 会复制一份 uniforms，时间和地平线就不再更新
export const waterMaterial = (U) => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { tDiffuse: { value: null }, uTime: U.uTime, uH: U.uH, uAspect: U.uAspect, uDawn: U.uDawn },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime, uH, uAspect, uDawn; varying vec2 vUv;
    ` + NOISE + /* glsl */ `
    float swell(vec2 p) { return noise(p + vec2(uTime * .22, uTime * .5)) + .55 * noise(p * vec2(2.1, 2.3) - vec2(uTime * .4, -uTime * .75)); }
    void main() {
      if (vUv.y >= uH) { gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb, 1.); return; }
      float d = (uH - vUv.y) / uH, far = 1. / (d + .045);
      vec2 w = vec2((vUv.x - .5) * uAspect * far * 5., far * 4.2);
      float a = swell(w), e = .35;
      vec2 n = vec2(swell(w + vec2(e, 0.)) - a, swell(w + vec2(0., e)) - a);
      vec3 c = vec3(0.); float sum = 0.;
      float jitter = hash(gl_FragCoord.xy + fract(uTime)) - .5;
      for (int i = 0; i < 9; i++) {
        float t = (float(i) + jitter - 4.) / 4.;
        float y = uH + (uH - vUv.y) * 1.62 + (n.y * .13 + t * .055) * (d * .9 + .06);
        float x = vUv.x + (n.x * .05 + t * n.y * .03) * (d + .08) / uAspect;
        float g = 1. - abs(t) * .6;
        c += min(texture2D(tDiffuse, vec2(x, clamp(y, uH + .001, .998))).rgb, vec3(6.)) * g; sum += g;
      }
      c /= sum;
      float facing = mix(.92, .5, pow(d, .7)) * (.8 + .5 * (a - .75));
      vec3 deep = mix(vec3(.0016, .0045, .010), vec3(.075, .06, .085), uDawn);
      gl_FragColor = vec4(c * facing * mix(vec3(.84, .94, 1.), vec3(1., .93, .88), uDawn) + deep, 1.);
    }`,
});

// 光点拼成的数字
export const DIGIT_Z = 30;
export class Digits {
  constructor(U, count) {
    this.U = U; this.n = count; this.glyphs = new Map(); this.text = null; this.k = 1; this.duration = 1;
    const g = new THREE.BufferGeometry(), seed = [];
    for (let i = 0; i < count; i++) seed.push(rand(), rand(), rand(), rand());
    this.to = attr(new Float32Array(count * 3), 3); this.from = attr(new Float32Array(count * 3), 3);
    for (let i = 0; i < count; i++) this.to.setXYZ(i, (rand() - 0.5) * 60, rand() * 16, -DIGIT_Z - rand() * 10);
    g.setAttribute('position', this.to); g.setAttribute('aFrom', this.from); g.setAttribute('aSeed', attr(seed, 4));
    this.u = { uK: { value: 1 }, uBurst: { value: 0 }, uDot: { value: 4 }, uGlow: { value: 1 } };
    const m = new THREE.ShaderMaterial({
      uniforms: { ...U, ...this.u }, ...ADD,
      vertexShader: /* glsl */ `
        uniform float uK, uBurst, uDot, uPR, uTime; attribute vec3 aFrom; attribute vec4 aSeed; varying float vI, vS, vHot;
        void main() {
          float k = clamp(uK * 1.4 - aSeed.x * .4, 0., 1.); k = k * k * (3. - 2. * k);
          float moved = step(.002, distance(aFrom, position)), arc = sin(k * 3.14159);
          float th = aSeed.y * 6.28318, cz = aSeed.z * 2. - 1.;
          vec3 dir = vec3(cos(th) * sqrt(1. - cz * cz), sin(th) * sqrt(1. - cz * cz), cz);
          vec3 p = mix(aFrom, position, k) + dir * arc * (moved * .5 * aSeed.w + uBurst * (.45 + .55 * aSeed.w));
          p.xy += sin(uTime * vec2(1.3, 1.7) + aSeed.xy * 40.) * .012;
          vHot = arc * clamp(uBurst, 0., 1.);
          vI = .72 + .28 * sin(uTime * (1. + aSeed.z * 3.) + aSeed.w * 50.) + arc * moved * .3 + vHot * 2.;
          vS = aSeed.w;
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = max(uDot * (.7 + .6 * aSeed.z), 1.6 * uPR);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uGlow; varying float vI, vS, vHot;
        void main() {
          float d = length(gl_PointCoord - .5) * 2.;
          vec3 c = mix(vec3(1., .60, .27), vec3(1., .84, .62), vS);
          c = mix(c, vec3(1., .34, .12), step(.86, vS) * .85);
          gl_FragColor = vec4(c * pow(max(1. - d, 0.), 1.4) * vI * uGlow * .36, 1.);
        }`,
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false; this.points.renderOrder = 4;
  }

  // 每个字取 3000 个落在笔画里的点，大写高度归一
  glyph(ch) {
    if (this.glyphs.has(ch)) return this.glyphs.get(ch);
    const c = document.createElement('canvas'); c.width = 300; c.height = 340;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.font = '700 300px "Bodoni Moda", "Bodoni 72", Didot, Georgia, serif'; x.textAlign = 'center'; x.fillStyle = '#fff';
    x.fillText(ch, 150, 270);
    const cap = x.measureText('2').actualBoundingBoxAscent || 210;
    const data = x.getImageData(0, 0, 300, 340).data, hits = [];
    for (let i = 3; i < data.length; i += 4) if (data[i] > 128) hits.push((i - 3) / 4);
    const pts = new Float32Array(6000);
    for (let i = 0; i < 3000 && hits.length; i++) {
      const h = hits[Math.floor(rand() * hits.length)];
      pts[i * 2] = ((h % 300) + rand() - 150) / cap; pts[i * 2 + 1] = (270 - Math.floor(h / 300) - rand()) / cap;
    }
    this.glyphs.set(ch, pts);
    return pts;
  }

  // rows: [{ text, cap, y }]，cap 与 y 以屏幕高度为单位，y 是基线离地平线的高度
  show(text, rows, viewHeight, pixels, { duration = 0.55, burst = 0 } = {}) {
    const width = (ch) => (ch === ':' ? 0.4 : 0.76), ink = (ch) => (ch === ':' ? 0.14 : 1);
    let total = 0;
    for (const r of rows) for (const ch of r.text) total += ink(ch) * r.cap * r.cap;
    // 从当前画面出发，没飞完的也接得上
    this.from.array.set(this.to.array); this.from.needsUpdate = true;
    let i = 0, used = 0;
    for (const r of rows) {
      let x = -[...r.text].reduce((s, ch) => s + width(ch), 0) / 2;
      for (const ch of r.text) {
        const pts = this.glyph(ch), size = r.cap * viewHeight;
        used += (ink(ch) * r.cap * r.cap) / total;
        const end = Math.min(Math.round(used * this.n), this.n), begin = i;
        for (; i < end; i++) {
          const j = ((i - begin) % 3000) * 2;
          this.to.setXYZ(i, (x + width(ch) / 2 + pts[j]) * size, (r.y * viewHeight) + pts[j + 1] * size, -DIGIT_Z);
        }
        x += width(ch);
      }
    }
    this.to.needsUpdate = true;
    this.u.uDot.value = pixels * 2.7 * Math.sqrt((0.3 * total) / this.n);
    this.u.uBurst.value = burst;
    this.text = text; this.k = 0; this.duration = duration;
  }

  update(dt) {
    this.k = Math.min(this.k + dt / this.duration, 1);
    this.u.uK.value = this.k;
  }
}

// 零点之后成群升起的天灯
export function buildFlock(U, count) {
  const pos = [], seed = [];
  for (let i = 0; i < count; i++) { const z = -(20 + rand() * 50); pos.push((rand() - 0.5) * 1.5, rand(), z); seed.push(rand(), rand()); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', attr(pos, 3)); g.setAttribute('aSeed', attr(seed, 2));
  const uShow = { value: 0 };
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uShow }, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: /* glsl */ `
      uniform float uTime, uPR, uShow, uAspect; attribute vec2 aSeed; varying float vA, vS;
      void main() {
        float d = -position.z, view = d * .728;
        float k = fract(position.y + uTime * (.010 + .008 * aSeed.x));
        vec3 p = vec3(position.x * max(uAspect, .75) * view + sin(uTime * .3 + aSeed.y * 30.) * .8 + k * 3., k * view * .78, position.z);
        vA = smoothstep(0., .06, k) * smoothstep(1., .75, k) * smoothstep(aSeed.y * .7, aSeed.y * .7 + .3, uShow);
        vS = .8 + .2 * sin(uTime * (3. + aSeed.x * 3.) + aSeed.y * 60.);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        gl_PointSize = uPR * 900. / d;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA, vS;
      void main() {
        vec2 q = (gl_PointCoord - .5) * 2.; q.y = -q.y;
        float w = mix(.24, .38, smoothstep(-.5, .25, q.y)) * sqrt(max(1. - pow(max(q.y - .15, 0.) / .42, 2.), 0.));
        float body = smoothstep(.05, -.02, abs(q.x) - w) * step(-.5, q.y) * step(q.y, .55);
        float glow = pow(max(1. - length(q * vec2(1., .9)), 0.), 2.6) * .35;
        vec3 c = mix(vec3(1., .22, .05), vec3(1.7, .82, .28), smoothstep(.5, -.5, q.y)) * vS;
        gl_FragColor = vec4(c * (body + glow * (1. - body)), max(body * .95, glow) ) * vA;
      }`,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false; p.renderOrder = 5;
  return { points: p, uShow };
}

// 写着愿望的天灯，从眼前的江面升起，越飞越远
function lanternTexture(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 700;
  const x = c.getContext('2d');
  const body = new Path2D('M96 200 C96 70 180 34 256 34 C332 34 416 70 416 200 C416 340 384 470 362 600 L150 600 C128 470 96 340 96 200 Z');
  const g = x.createRadialGradient(256, 590, 20, 256, 420, 430);
  g.addColorStop(0, '#ffe09a'); g.addColorStop(0.3, '#ffb658'); g.addColorStop(0.68, '#f0702c'); g.addColorStop(1, '#b23316');
  x.fillStyle = g; x.fill(body);
  x.save(); x.clip(body); x.strokeStyle = 'rgba(120,34,8,.28)'; x.lineWidth = 3;
  for (const o of [-1, 1]) { x.beginPath(); x.moveTo(256 + o * 30, 30); x.bezierCurveTo(256 + o * 104, 200, 256 + o * 84, 430, 256 + o * 62, 604); x.stroke(); }
  x.restore();
  x.strokeStyle = '#7c2a0c'; x.lineWidth = 7; x.beginPath(); x.ellipse(256, 600, 106, 13, 0, 0, 7); x.stroke();
  x.fillStyle = '#fffbe6'; x.beginPath(); x.ellipse(256, 600, 34, 11, 0, 0, 7); x.fill();
  const chars = [...text], per = chars.length > 5 ? Math.ceil(chars.length / 2) : chars.length, cols = Math.ceil(chars.length / per);
  const size = Math.min(88, 380 / per);
  x.font = '600 ' + size + 'px "Kaiti SC", STKaiti, KaiTi, "Songti SC", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#4a0f05';
  chars.forEach((ch, i) => x.fillText(ch, 256 + ((cols - 1) / 2 - Math.floor(i / per)) * size * 1.25, 292 + ((i % per) - (per - 1) / 2) * size * 1.06));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export class Wishes {
  constructor(U) { this.U = U; this.group = new THREE.Group(); this.live = []; this.geo = new THREE.PlaneGeometry(2.05, 2.8); }
  release(text) {
    const m = new THREE.MeshBasicMaterial({ map: lanternTexture(text), transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    const mesh = new THREE.Mesh(this.geo, m);
    this.group.add(mesh);
    this.live.push({ mesh, t: 0, phase: rand() * 6, side: this.live.length % 2 ? -1 : 1 });
  }
  update(dt) {
    for (const w of this.live) {
      w.t += dt;
      const k = Math.min(w.t / 34, 1), e = k * (0.55 + 0.45 * k), z = 9 + e * 46, view = z * 0.728, aspect = this.U.uAspect.value;
      // 起点在屏幕下沿之下，终点在高空一侧
      const y = -this.U.uH.value - 0.2 + (0.95 + this.U.uH.value) * Math.pow(k, 0.62);
      w.mesh.position.set((Math.sin(w.t * 0.42 + w.phase) * 0.03 + w.side * e * 0.3 * Math.min(aspect, 1.4)) * view, y * view, -z);
      w.mesh.rotation.z = Math.sin(w.t * 0.9 + w.phase) * 0.06;
      const f = (0.93 + 0.07 * Math.sin(w.t * 11 + w.phase)) * 1.02;
      w.mesh.material.color.setRGB(f, f, f);
      w.mesh.material.opacity = Math.min(w.t * 2, 1) * Math.min((1 - k) * 8, 1);
      if (k >= 1) { this.group.remove(w.mesh); w.mesh.material.map.dispose(); w.mesh.material.dispose(); w.dead = true; }
    }
    this.live = this.live.filter((w) => !w.dead);
  }
}
