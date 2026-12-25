import * as THREE from 'three';

export const Y0 = 1.0;
export const Y1 = 10.6;
export const STAR_Y = 11.05;
const TIERS = 9;
const TAU = Math.PI * 2;
const GOLDEN = 2.399963;

const rand = Math.random;
const gauss = () => (rand() + rand() + rand() + rand() - 2) * 1.0;
const lerp = (a, b, k) => a + (b - a) * k;

export const treeR = (y) => {
  const t = Math.min(Math.max((y - Y0) / (Y1 - Y0), 0), 1);
  return 4.15 * (1 - t) ** 0.92 + 0.08;
};
// 枝层起伏：每层底部外扩，顶部收进去
const tier = (y) => {
  const t = Math.min(Math.max((y - Y0) / (Y1 - Y0), 0), 1) * TIERS;
  return lerp(1.07, 0.76, t - Math.floor(t));
};

export function galaxyPoint() {
  const r = 2 + rand() ** 0.75 * 13;
  const a = Math.floor(rand() * 3) * (TAU / 3) + r * 0.36 + gauss() * 0.42;
  const y = gauss() * (1.7 * Math.exp(-r / 6) + 0.25);
  const v = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  v.applyAxisAngle(new THREE.Vector3(1, 0, 0.25).normalize(), 0.42);
  v.y += 6;
  return v;
}

export const COMMON = /* glsl */ `
uniform float uTime, uMorph, uLit, uPR;
uniform vec4 uWave[6];
float morphK(float seed, float y) {
  return smoothstep(0., 1., clamp(uMorph * 1.8 - seed * .45 - y * .03, 0., 1.));
}
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
vec3 place(vec3 home, vec3 far, float m) {
  far.xz = rot(far.xz, -uTime * .1);
  vec3 p = mix(far, home, m);
  p.xz = rot(p.xz, sin(m * 3.14159) * 1.5);
  return p;
}
float litK(float y) { return smoothstep(0., 1., (uLit * 13. - y) / 1.4); }
// 旋律音高对应树上的高度：音符响起时，那一圈灯会亮起来
float waveK(float y) {
  float w = 0.;
  for (int i = 0; i < 6; i++) {
    float dt = max(uTime - uWave[i].y, 0.);
    float d = y - uWave[i].x;
    w += uWave[i].z * exp(-d * d * 1.5) * exp(-dt * 3.);
  }
  return w;
}
`;

const PALETTE = [
  [new THREE.Color('#ffb545'), 0.56],
  [new THREE.Color('#ff3b2f'), 0.16],
  [new THREE.Color('#fff0cf'), 0.14],
  [new THREE.Color('#3fe0a0'), 0.07],
  [new THREE.Color('#58a8ff'), 0.07],
];
const pick = () => { let k = rand(); for (const [c, w] of PALETTE) if ((k -= w) < 0) return c; return PALETTE[0][0]; };

function pointsMaterial(U, vertex, fragment, extra = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...extra },
    vertexShader: COMMON + vertex,
    fragmentShader: fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

const attr = (arr, n) => new THREE.BufferAttribute(new Float32Array(arr), n);

function sprigGeometry(needles) {
  const pos = [], tip = [];
  const v = new THREE.Vector3(), s = new THREE.Vector3(), out = new THREE.Vector3(), dir = new THREE.Vector3();
  const tri = (a, b, c, ta, tb, tc) => { pos.push(...a, ...b, ...c); tip.push(ta, tb, tc); };
  tri([-0.022, 0, 0], [0.022, 0, 0], [0, 0, 1.02], 0, 0, 0.3);
  for (let i = 0; i < needles; i++) {
    const z = i / needles;
    const a = i * GOLDEN;
    out.set(Math.cos(a), Math.sin(a) * 0.62, 0);
    dir.copy(out).multiplyScalar(0.85).add(v.set(0, 0, 0.72)).normalize();
    const len = (0.4 * (1 - 0.6 * z) + 0.05) * (0.8 + rand() * 0.4);
    s.crossVectors(dir, out).normalize().multiplyScalar(0.02);
    const base = [0, 0, z];
    tri([base[0] - s.x, base[1] - s.y, z - s.z], [base[0] + s.x, base[1] + s.y, z + s.z],
      [dir.x * len, dir.y * len, z + dir.z * len], 0.1, 0.1, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', attr(pos, 3));
  g.setAttribute('aTip', attr(tip, 1));
  return g;
}

function buildBulbs(U, count) {
  const home = [], far = [], color = [], seed = [];
  const list = [];
  for (let i = 0; i < count; i++) {
    const garland = i < count * 0.74;
    const k = garland ? i / (count * 0.74) : rand();
    const t = garland ? 1 - Math.sqrt(1 - k * 0.985) : 1 - Math.sqrt(1 - k * 0.97);
    const y = lerp(Y0 + 0.15, Y1, t);
    const a = garland ? t * TAU * 8.5 : rand() * TAU;
    const r = treeR(y) * tier(y) * (garland ? 1.03 : 0.98) + 0.14;
    const p = new THREE.Vector3(Math.cos(a) * r, y + (garland ? Math.sin(i * 0.8) * 0.07 : 0), Math.sin(a) * r);
    const c = garland ? PALETTE[i % 5 === 0 ? 2 : 0][0] : pick();
    const g = galaxyPoint();
    home.push(p.x, p.y, p.z); far.push(g.x, g.y, g.z); color.push(c.r, c.g, c.b);
    seed.push(rand(), rand(), garland ? 0.85 : 1.35);
    list.push({ p, c });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', attr(home, 3));
  g.setAttribute('aFar', attr(far, 3));
  g.setAttribute('aColor', attr(color, 3));
  g.setAttribute('aSeed', attr(seed, 3));
  const m = pointsMaterial(U, /* glsl */ `
    attribute vec3 aFar, aColor, aSeed;
    varying vec3 vC; varying float vI;
    void main() {
      float m = morphK(aSeed.x, position.y);
      vec3 p = place(position, aFar, m);
      vec4 mv = modelViewMatrix * vec4(p, 1.);
      float tw = .62 + .38 * sin(uTime * (1.2 + aSeed.y * 2.2) + aSeed.x * 40.);
      float w = waveK(position.y);
      vI = litK(position.y) * (tw + w * 1.7);
      vC = aColor;
      gl_Position = projectionMatrix * mv;
      gl_PointSize = aSeed.z * uPR * (360. + 190. * min(w, 1.5)) / -mv.z * step(.01, vI);
    }`, /* glsl */ `
    varying vec3 vC; varying float vI;
    void main() {
      float d = length(gl_PointCoord - .5) * 2.;
      if (d > 1.) discard;
      float core = smoothstep(.26, .1, d);
      float halo = pow(1. - d, 3.2);
      gl_FragColor = vec4((mix(vC, vec3(1.), .42) * core * 3.4 + vC * halo * .8) * vI, 1.);
    }`);
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  points.renderOrder = 3;
  return { points, list };
}

function buildSprigs(U, count, needles, bulbs) {
  const geo = sprigGeometry(needles);
  const mesh = new THREE.InstancedMesh(geo, null, count);
  const far = new Float32Array(count * 3), glow = new Float32Array(count * 3), seed = new Float32Array(count);
  const o = new THREE.Object3D();
  const dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), mat = new THREE.Matrix4(), tip = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const u = (i + rand()) / count;
    const t = 1 - Math.sqrt(1 - u * 0.998);
    const y = lerp(Y0 - 0.1, Y1 - 0.12, t);
    const a = i * GOLDEN + gauss() * 0.15;
    const inner = i % 5 === 0 ? 0.74 : 1;
    const len = lerp(1.7, 0.55, t) * (0.8 + rand() * 0.4);
    const r = Math.max(treeR(y) * tier(y) * inner - len * 0.72, 0);
    const pitch = lerp(-0.4, 0.75, t ** 1.4) + gauss() * 0.16;
    dir.set(Math.cos(a) * Math.cos(pitch), Math.sin(pitch), Math.sin(a) * Math.cos(pitch));
    o.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    mat.lookAt(dir, new THREE.Vector3(), up);
    o.quaternion.setFromRotationMatrix(mat);
    o.scale.set(len * 0.95, len * 0.95, len);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    const g = galaxyPoint();
    far.set([g.x, g.y, g.z], i * 3);
    seed[i] = rand();
    // 附近灯泡的颜色烘进枝条，让松针真的被灯照亮
    tip.copy(o.position).addScaledVector(dir, len * 0.75);
    for (const b of bulbs) {
      const d2 = b.p.distanceToSquared(tip);
      if (d2 < 1.6) {
        const k = 0.085 / (1 + d2 * 16);
        glow[i * 3] += b.c.r * k; glow[i * 3 + 1] += b.c.g * k; glow[i * 3 + 2] += b.c.b * k;
      }
    }
  }
  geo.setAttribute('aFar', new THREE.InstancedBufferAttribute(far, 3));
  geo.setAttribute('aGlow', new THREE.InstancedBufferAttribute(glow, 3));
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
  mesh.material = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide,
    vertexShader: COMMON + /* glsl */ `
      attribute vec3 aFar, aGlow; attribute float aSeed, aTip;
      varying vec3 vGlow; varying float vTip, vDepth, vSnow, vWave, vM;
      void main() {
        vec3 home = instanceMatrix[3].xyz;
        vec3 local = mat3(instanceMatrix) * position;
        float m = morphK(aSeed, home.y);
        float sway = sin(uTime * .9 + home.y * .8 + aSeed * 6.) * .035 * aTip;
        vec3 p = place(home, aFar, m) + local * mix(.22, 1., m) + vec3(sway, sway * .5, 0.);
        vec3 w = home + local;
        float R = 4.15 * pow(clamp(1. - (w.y - 1.) / 9.6, 0., 1.), .92) + .08;
        vDepth = smoothstep(.45, 1.08, length(w.xz) / R);
        vTip = aTip;
        vSnow = smoothstep(.02, .22, local.y / length(local + 1e-4) + aSeed * .25) * smoothstep(.35, 1., position.z) ;
        vGlow = aGlow * litK(home.y) * (.85 + .15 * sin(uTime * 2. + aSeed * 30.));
        vWave = waveK(home.y) * litK(home.y);
        vM = m;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uFlash;
      varying vec3 vGlow; varying float vTip, vDepth, vSnow, vWave, vM;
      void main() {
        vec3 needle = mix(vec3(.004, .022, .016), vec3(.02, .13, .07), vTip * .6 + vDepth * .4);
        vec3 col = needle * mix(.35, 1., vDepth);
        vec3 snow = vec3(.34, .46, .66) * vSnow * (.3 + .7 * vTip);
        col *= .55;
        col += snow * .15 * vDepth;
        vec3 body = needle * 6.5 + vec3(.018, .026, .01) + snow * .26;
        col += body * vGlow * (1. + vWave * 1.4) * mix(.3, 1., vDepth);
        col += body * uFlash * .5;
        col = mix(vec3(.05, .16, .12) + vGlow * .4, col, vM);
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  mesh.frustumCulled = false;
  return mesh;
}

function buildDust(U, count) {
  const home = [], far = [], seed = [];
  for (let i = 0; i < count; i++) {
    home.push(0, 0, 0);
    const g = galaxyPoint();
    far.push(g.x, g.y, g.z);
    seed.push(rand(), rand(), gauss(), gauss());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', attr(home, 3));
  g.setAttribute('aFar', attr(far, 3));
  g.setAttribute('aSeed', attr(seed, 4));
  // 环绕树身缓缓上升的金色光带
  const m = pointsMaterial(U, /* glsl */ `
    attribute vec3 aFar; attribute vec4 aSeed;
    varying vec3 vC; varying float vI;
    void main() {
      float s = fract(aSeed.x + uTime * .012);
      float y = 1. + s * 9.9;
      float R = 4.15 * pow(max(1. - (y - 1.) / 9.6, 0.), .92) + .08;
      float a = -s * 6.28318 * 4.5 + uTime * .12;
      float r = R * 1.1 + .42 + aSeed.z * .13;
      vec3 home = vec3(cos(a) * r, y + aSeed.w * .13, sin(a) * r);
      float m = morphK(aSeed.y, y);
      vec3 p = place(home, aFar, m);
      vec4 mv = modelViewMatrix * vec4(p, 1.);
      float tw = pow(.5 + .5 * sin(uTime * (2. + aSeed.y * 5.) + aSeed.x * 400.), 3.);
      vI = mix(.75, litK(y), m) * (.1 + tw * .62 + waveK(y) * .35) * smoothstep(0., .05, s) * smoothstep(1., .94, s);
      vC = mix(vec3(1., .46, .1), vec3(1., .78, .42), aSeed.y);
      vC = mix(mix(vec3(.5, .55, 1.), vC, smoothstep(12., 3., length(aFar.xz)) * .8 + .2), vC, m);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = uPR * (34. + 56. * aSeed.y * aSeed.y) / -mv.z;
    }`, /* glsl */ `
    varying vec3 vC; varying float vI;
    void main() {
      float d = length(gl_PointCoord - .5) * 2.;
      gl_FragColor = vec4(vC * vI * pow(max(1. - d, 0.), 1.6) * 1.9, 1.);
    }`);
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  points.renderOrder = 4;
  return points;
}

// 彩球、拐杖糖等实体挂件：聚散时在 CPU 上更新矩阵
class Swarm {
  constructor(mesh, items) {
    this.mesh = mesh; this.items = items; this.last = -1;
    this.o = new THREE.Object3D();
    mesh.frustumCulled = false;
  }
  update(time, morph) {
    if (morph === 1 && this.last === 1) return;
    this.last = morph;
    const { o } = this;
    this.items.forEach((it, i) => {
      const k = Math.min(Math.max(morph * 1.8 - it.seed * 0.45 - it.home.y * 0.03, 0), 1);
      const m = k * k * (3 - 2 * k);
      const c = Math.cos(-time * 0.1), s = Math.sin(-time * 0.1);
      const fx = c * it.far.x - s * it.far.z, fz = s * it.far.x + c * it.far.z;
      const x = lerp(fx, it.home.x, m), z = lerp(fz, it.home.z, m);
      const a = Math.sin(m * Math.PI) * 1.5, ca = Math.cos(a), sa = Math.sin(a);
      o.position.set(ca * x - sa * z, lerp(it.far.y, it.home.y, m), sa * x + ca * z);
      o.rotation.set(it.rx * m, it.ry + (1 - m) * time * 0.4, it.rz * m);
      o.scale.setScalar(it.scale * lerp(0.55, 1, m));
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

function hangers(count, minGap, placed, sizeAt, push) {
  const items = [];
  for (let tries = 0; items.length < count && tries < 6000; tries++) {
    const t = (1 - Math.sqrt(1 - rand() * 0.93));
    const y = lerp(Y0 + 0.25, Y1 - 0.4, t);
    const a = rand() * TAU;
    const scale = sizeAt(t);
    const r = treeR(y) * tier(y) * 1.0 + push * scale;
    const home = new THREE.Vector3(Math.cos(a) * r, y - scale * 0.5, Math.sin(a) * r);
    if (placed.some((p) => p.distanceTo(home) < minGap * lerp(1.1, 0.6, t))) continue;
    placed.push(home);
    items.push({ home, far: galaxyPoint(), seed: rand(), scale, rx: 0, ry: -a + Math.PI / 2, rz: 0 });
  }
  return items;
}

function buildOrnaments() {
  const placed = [];
  const balls = hangers(118, 0.86, placed, (t) => lerp(0.3, 0.15, t) * (0.8 + rand() * 0.45), 0.55);
  const colors = ['#c3122a', '#c3122a', '#e0a63a', '#e0a63a', '#f3dcae', '#0f6b52', '#7a1030', '#c9d6ea'];
  const ball = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 20),
    new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }), balls.length);
  balls.forEach((_, i) => ball.setColorAt(i, new THREE.Color(colors[i % colors.length])));

  const canes = hangers(22, 0.95, placed, (t) => lerp(1, 0.6, t), 0.12);
  canes.forEach((c) => { c.rz = gauss() * 0.3; });
  class Hook extends THREE.Curve {
    getPoint(k, v = new THREE.Vector3()) {
      const L = 0.62, r = 0.15, arc = Math.PI * r, d = k * (L + arc);
      if (d < L) return v.set(0, d - L * 0.6, 0);
      const a = (d - L) / r;
      return v.set(r - Math.cos(a) * r, L * 0.4 + Math.sin(a) * r, 0);
    }
  }
  const tube = new THREE.TubeGeometry(new Hook(), 72, 0.052, 10);
  const uv = tube.attributes.uv, col = [];
  for (let i = 0; i < uv.count; i++) {
    const red = (uv.getX(i) * 8 + uv.getY(i)) % 1 < 0.45;
    col.push(...(red ? [0.72, 0.01, 0.03] : [0.95, 0.93, 0.88]));
  }
  tube.setAttribute('color', attr(col, 3));
  const cane = new THREE.InstancedMesh(tube, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 1 }), canes.length);
  return [new Swarm(ball, balls), new Swarm(cane, canes)];
}

function buildStar(U) {
  const group = new THREE.Group();
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.3 : 0.74;
    pts.push([Math.cos(a) * r, Math.sin(a) * r, 0]);
  }
  const pos = [];
  for (let i = 0; i < 10; i++) {
    const a = pts[i], b = pts[(i + 1) % 10];
    pos.push(...a, ...b, 0, 0, 0.2, ...b, ...a, 0, 0, -0.2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', attr(pos, 3));
  g.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ color: '#ffc14d', metalness: 1, roughness: 0.25, emissive: '#ff9a1f', emissiveIntensity: 0 });
  const body = new THREE.Mesh(g, material);
  const rays = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; vec4 c = modelViewMatrix * vec4(0.,0.,0.,1.); c.xy += position.xy; gl_Position = projectionMatrix * c; }',
    fragmentShader: /* glsl */ `
      uniform float uStar, uTime; varying vec2 vUv;
      float spike(vec2 p, float w) { return exp(-abs(p.y) * w) * exp(-abs(p.x) * 4.2); }
      void main() {
        float r = length(vUv), k = .9 + .1 * sin(uTime * 2.3);
        vec2 d = mat2(.7071, -.7071, .7071, .7071) * vUv;
        float s = (spike(vUv, 95.) + spike(vUv.yx, 95.)) * .95 + (spike(d, 130.) + spike(d.yx, 130.)) * .3;
        float halo = .012 / (r * r + .02) * smoothstep(1., .15, r);
        gl_FragColor = vec4((vec3(1., .82, .5) * s + vec3(1., .55, .18) * halo) * smoothstep(1., .5, r) * uStar * k, 1.);
      }`,
  }));
  rays.renderOrder = 6;
  group.add(body, rays);
  return { group, body, material };
}

function wrapTexture(kind, base, ink) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  x.fillStyle = x.strokeStyle = ink;
  if (kind === 0) for (let i = -256; i < 512; i += 42) { x.beginPath(); x.lineWidth = 9; x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke(); }
  else if (kind === 1) for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.beginPath(); x.arc(i * 43 + (j % 2 ? 32 : 11), j * 43 + 21, 6.5, 0, TAU); x.fill(); }
  else for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    x.save(); x.translate(i * 52 + 24, j * 52 + 24); x.lineWidth = 2.5;
    for (let k = 0; k < 3; k++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(-14, 0); x.lineTo(14, 0); x.stroke(); }
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildGifts() {
  const group = new THREE.Group();
  const gold = new THREE.MeshPhysicalMaterial({ color: '#e8b04a', metalness: 0.9, roughness: 0.3 });
  const red = new THREE.MeshPhysicalMaterial({ color: '#b30d22', metalness: 0.3, roughness: 0.35 });
  const specs = [
    // 角度, 半径, 宽, 高, 深, 花纹, 底色, 花色, 丝带
    [1.2, 3.5, 1.35, 1.0, 1.2, 2, '#7d0c1f', '#e9c27a', gold], [1.75, 4.3, 1.0, 0.72, 0.95, 0, '#cdbf9f', '#b3162b', red],
    [0.62, 4.1, 1.05, 1.35, 1.0, 1, '#0d4537', '#e9c27a', gold], [2.35, 3.7, 1.2, 1.2, 1.1, 2, '#142a55', '#dfe8f7', gold],
    [0.1, 3.8, 1.3, 0.8, 1.1, 0, '#8f1024', '#c42b3f', gold], [3.2, 3.9, 1.1, 1.1, 1.2, 1, '#cdbf9f', '#a87a24', red],
    [4.0, 3.7, 1.4, 0.9, 1.1, 2, '#0d4537', '#cfe5dc', gold], [4.9, 3.9, 1.0, 1.3, 1.0, 1, '#7d0c1f', '#f3dcae', gold], [5.6, 4.0, 1.25, 0.8, 1.2, 0, '#142a55', '#2d4d8d', gold],
  ];
  for (const [a, r, w, h, d, kind, base, ink, ribbon] of specs) {
    const gift = new THREE.Group();
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); gift.add(m); return m; };
    const paper = new THREE.MeshPhysicalMaterial({ map: wrapTexture(kind, base, ink), roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 });
    add(new THREE.BoxGeometry(w, h, d), paper, 0, h / 2, 0);
    add(new THREE.BoxGeometry(w * 0.13, h + 0.025, d + 0.025), ribbon, 0, h / 2, 0);
    add(new THREE.BoxGeometry(w + 0.025, h + 0.025, d * 0.13), ribbon, 0, h / 2, 0);
    for (const side of [-1, 1]) {
      const loop = add(new THREE.TorusGeometry(0.17, 0.042, 8, 24), ribbon, side * 0.17, h + 0.11, 0);
      loop.scale.set(1.15, 0.72, 1.6);
      loop.rotation.z = side * 0.45;
    }
    add(new THREE.SphereGeometry(0.075, 12, 10), ribbon, 0, h + 0.07, 0);
    gift.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    gift.rotation.y = -a + rand() * 0.9;
    group.add(gift);
  }
  return group;
}

export function buildTree(U, q) {
  const group = new THREE.Group();
  const bulbs = buildBulbs(U, q.bulbs);
  const sprigs = buildSprigs(U, q.sprigs, q.needles, bulbs.list);
  const dust = buildDust(U, q.dust);
  const swarms = buildOrnaments();
  const star = buildStar(U);
  star.group.position.y = STAR_Y;

  // 内芯挡住背面的灯，树才有体积感
  const profile = [];
  for (let i = 0; i <= 24; i++) { const y = lerp(Y0, Y1 - 0.5, i / 24); profile.push(new THREE.Vector2(Math.max(treeR(y) * 0.5, 0.01), y)); }
  profile.unshift(new THREE.Vector2(0.01, Y0));
  const core = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), new THREE.MeshBasicMaterial({ color: '#02100b', side: THREE.DoubleSide }));
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.48, 1.6, 14), new THREE.MeshStandardMaterial({ color: '#4a2a17', roughness: 0.9 }));
  trunk.position.y = 0.7;
  const gifts = buildGifts();
  group.add(sprigs, bulbs.points, dust, ...swarms.map((s) => s.mesh), star.group, core, trunk, gifts);

  return {
    group,
    update(time, morph, starK) {
      for (const s of swarms) s.update(time, morph);
      core.scale.setScalar(Math.max(morph ** 2.2, 0.001));
      core.visible = morph > 0.3;
      trunk.scale.set(morph, 1, morph).max(new THREE.Vector3(0.001, 0.001, 0.001));
      const m = morph * morph * (3 - 2 * morph);
      star.group.position.y = lerp(6, STAR_Y, m);
      star.body.rotation.y = time * 0.5;
      star.material.emissiveIntensity = 0.05 + starK * 1.5;
    },
  };
}
