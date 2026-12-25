import * as THREE from 'three';
import { caneGeometry } from './tree.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => Math.min(Math.max(k, 0), 1);
const ease = (k) => k * k * (3 - 2 * k);
const lerp = (a, b, k) => a + (b - a) * k;
const backOut = (k) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;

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

const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.5, ...o });

function part(group, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}
const extrude = (shape, depth, bevel) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20 }).center();

// 盒子里的小礼物，高度都在 0.9 左右
const TREATS = {
  heart(g) {
    const s = new THREE.Shape();
    s.moveTo(0, -0.42);
    s.bezierCurveTo(-0.62, 0.02, -0.4, 0.5, 0, 0.2);
    s.bezierCurveTo(0.4, 0.5, 0.62, 0.02, 0, -0.42);
    part(g, extrude(s, 0.12, 0.08), mat('#d3122c', { metalness: 0.45, roughness: 0.2, clearcoat: 1, emissive: '#7a0010', emissiveIntensity: 0.6 }));
  },
  bell(g) {
    const gold = mat('#f0b040', { metalness: 1, roughness: 0.2, side: THREE.DoubleSide });
    const p = [[0.02, 0.4], [0.14, 0.37], [0.22, 0.24], [0.26, 0], [0.33, -0.18], [0.43, -0.27], [0.41, -0.31], [0.3, -0.27]].map(([x, y]) => new THREE.Vector2(x, y));
    part(g, new THREE.LatheGeometry(p, 36), gold);
    part(g, new THREE.SphereGeometry(0.09, 16, 12), gold, 0, -0.34);
    part(g, new THREE.TorusGeometry(0.07, 0.022, 8, 20), gold, 0, 0.45);
    const red = mat('#c3122a');
    for (const s of [-1, 1]) { const b = part(g, new THREE.TorusGeometry(0.12, 0.035, 8, 20), red, s * 0.13, 0.4, 0.06); b.scale.y = 0.65; b.rotation.z = s * 0.4; }
  },
  snowman(g) {
    const snow = mat('#dfe9f8', { roughness: 0.75, clearcoat: 0 }), coal = mat('#14161c'), red = mat('#c3122a');
    part(g, new THREE.SphereGeometry(0.29, 24, 18), snow, 0, -0.22);
    part(g, new THREE.SphereGeometry(0.2, 24, 18), snow, 0, 0.17);
    part(g, new THREE.TorusGeometry(0.17, 0.045, 10, 28), red, 0, 0.03).rotation.x = Math.PI / 2;
    part(g, new THREE.BoxGeometry(0.08, 0.2, 0.03), red, 0.1, -0.08, 0.27).rotation.z = 0.15;
    part(g, new THREE.ConeGeometry(0.032, 0.17, 10), mat('#f07a1c'), 0, 0.17, 0.26).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) part(g, new THREE.SphereGeometry(0.026, 10, 8), coal, s * 0.075, 0.23, 0.175);
    for (const y of [-0.13, -0.25]) part(g, new THREE.SphereGeometry(0.028, 10, 8), coal, 0, y, 0.285);
    part(g, new THREE.CylinderGeometry(0.2, 0.2, 0.025, 24), coal, 0, 0.34);
    part(g, new THREE.CylinderGeometry(0.125, 0.135, 0.2, 24), coal, 0, 0.44);
  },
  gingerbread(g) {
    const dough = mat('#a55a22', { roughness: 0.8, clearcoat: 0 }), icing = mat('#fff4e2', { roughness: 0.5 }), red = mat('#d3122c');
    const pill = (r, l) => { const c = new THREE.CapsuleGeometry(r, l, 6, 16); c.scale(1, 1, 0.55); return c; };
    const head = new THREE.SphereGeometry(0.2, 24, 16);
    head.scale(1, 1, 0.42);
    part(g, head, dough, 0, 0.27);
    part(g, pill(0.16, 0.2), dough, 0, -0.04);
    for (const s of [-1, 1]) {
      part(g, pill(0.082, 0.2), dough, s * 0.22, 0.03).rotation.z = s * 1.15;
      part(g, pill(0.095, 0.2), dough, s * 0.13, -0.3).rotation.z = s * 0.32;
      part(g, new THREE.SphereGeometry(0.024, 8, 8), icing, s * 0.07, 0.31, 0.083);
    }
    part(g, new THREE.TorusGeometry(0.085, 0.014, 6, 18, Math.PI), icing, 0, 0.25, 0.085).rotation.z = Math.PI;
    for (const y of [0.05, -0.07]) part(g, new THREE.SphereGeometry(0.032, 10, 8), red, 0, y, 0.1);
  },
  snowflake(g) {
    const ice = mat('#bfe0ff', { metalness: 0.5, roughness: 0.12, clearcoat: 1, emissive: '#3f86d8', emissiveIntensity: 0.55 });
    for (let i = 0; i < 6; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 3;
      part(arm, new THREE.BoxGeometry(0.05, 0.46, 0.05), ice, 0, 0.23);
      for (const [y, l] of [[0.2, 0.17], [0.33, 0.13]]) for (const s of [-1, 1]) part(arm, new THREE.BoxGeometry(0.038, l, 0.038), ice, s * l * 0.36, y + l * 0.34).rotation.z = -s * 0.95;
      g.add(arm);
    }
    part(g, new THREE.OctahedronGeometry(0.09), ice);
  },
  star(g) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.2 : 0.42; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    part(g, extrude(s, 0.06, 0.06), mat('#ffc24a', { metalness: 0.9, roughness: 0.2, emissive: '#ff9a1f', emissiveIntensity: 0.55 }));
  },
  cocoa(g) {
    const cup = mat('#c3122a', { roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide }), white = mat('#fff6ea', { roughness: 0.7 });
    const p = [[0, -0.3], [0.22, -0.3], [0.26, -0.26], [0.29, 0.22], [0.25, 0.22], [0.23, -0.2]].map(([x, y]) => new THREE.Vector2(x, y));
    part(g, new THREE.LatheGeometry(p, 36), cup);
    part(g, new THREE.TorusGeometry(0.14, 0.04, 10, 24), cup, 0.33, -0.03).scale.y = 1.15;
    part(g, new THREE.CylinderGeometry(0.255, 0.255, 0.02, 32), mat('#4a2413', { roughness: 0.3 }), 0, 0.16);
    for (const [x, z, r] of [[-0.09, 0.06, 0.3], [0.08, 0.09, 1.1], [0.02, -0.09, 0.7]]) part(g, new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16), white, x, 0.21, z).rotation.set(r * 0.5, 0, r * 0.4);
    part(g, new THREE.TorusGeometry(0.283, 0.018, 8, 40), white, 0, 0.05).rotation.x = Math.PI / 2;
    const c = part(g, caneGeometry(), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 1 }), -0.12, 0.27, -0.06);
    c.scale.setScalar(0.62);
    c.rotation.z = 0.25;
  },
  canes(g) {
    const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 1, side: THREE.DoubleSide }), geo = caneGeometry();
    const a = part(g, geo, m, -0.12, -0.02, 0.05), b = part(g, geo, m, 0.12, -0.02, -0.05);
    a.scale.setScalar(1.12); b.scale.set(-1.12, 1.12, 1.12);
    a.rotation.z = -0.42; b.rotation.z = 0.42;
    const gold = mat('#e8b04a', { metalness: 0.9, roughness: 0.3 });
    for (const s of [-1, 1]) { const t = part(g, new THREE.TorusGeometry(0.11, 0.032, 8, 22), gold, s * 0.12, -0.1, 0.12); t.scale.y = 0.62; t.rotation.z = s * 0.35; }
    part(g, new THREE.SphereGeometry(0.05, 12, 10), gold, 0, -0.1, 0.13);
  },
  hat(g) {
    const red = mat('#c3122a', { roughness: 0.75, clearcoat: 0 }), fur = mat('#f4f1ea', { roughness: 0.95, clearcoat: 0 });
    const cone = new THREE.ConeGeometry(0.32, 0.72, 32, 14), p = cone.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = clamp01((p.getY(i) + 0.36) / 0.72); p.setX(i, p.getX(i) + k ** 2.4 * 0.3); p.setY(i, p.getY(i) - k ** 4 * 0.2); }
    cone.computeVertexNormals();
    part(g, cone, red, 0, 0.1);
    part(g, new THREE.TorusGeometry(0.31, 0.085, 14, 36), fur, 0, -0.27).rotation.x = Math.PI / 2;
    part(g, new THREE.SphereGeometry(0.1, 18, 14), fur, 0.33, 0.24);
  },
};

// 宽, 高, 深, 花纹, 底色, 花色, 丝带, 礼物, 祝福
const BOXES = [
  [1.3, 0.95, 1.2, 2, '#7d0c1f', '#e9c27a', 'gold', 'snowman', '愿你一直有玩雪的心情'],
  [1.05, 0.8, 1.0, 0, '#cdbf9f', '#b3162b', 'red', 'heart', '愿你爱的人都在身边'],
  [1.05, 1.15, 1.0, 1, '#0d4537', '#e9c27a', 'gold', 'bell', '愿好消息一个接一个'],
  [1.2, 1.0, 1.1, 2, '#142a55', '#dfe8f7', 'gold', 'snowflake', '愿寒冷的日子也有温暖'],
  [1.25, 0.8, 1.1, 0, '#8f1024', '#c42b3f', 'gold', 'cocoa', '愿有人陪你喝热可可'],
  [1.1, 1.05, 1.1, 1, '#cdbf9f', '#a87a24', 'red', 'canes', '愿日子又甜又长'],
  [1.3, 0.9, 1.1, 2, '#0d4537', '#cfe5dc', 'gold', 'gingerbread', '愿每一天都有一点甜'],
  [1.0, 1.15, 1.0, 1, '#7d0c1f', '#f3dcae', 'gold', 'hat', '愿圣诞老人记得你的名字'],
  [1.2, 0.85, 1.15, 0, '#142a55', '#2d4d8d', 'gold', 'star', '愿你抬头就能看见光'],
];

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

function confettiGeometry(n) {
  const pos = [], seed = [];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, s = Math.random() ** 0.7 * 0.95;
    pos.push(Math.cos(a) * s, 2.4 + Math.random() * 2.5, Math.sin(a) * s);
    seed.push(Math.random(), Math.random());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 2));
  return g;
}

const DIST = 5; // 全屏展示时礼物离镜头的距离

// 全屏开盒的舞台：压暗背景、放射光芒、洒满屏幕的彩纸，全部挂在相机上
class Stage {
  constructor(U, camera) {
    this.camera = camera;
    this.group = new THREE.Group();
    this.group.visible = false;
    camera.add(this.group);
    const plane = new THREE.PlaneGeometry(1, 1);

    this.dim = part(this.group, plane, new THREE.MeshBasicMaterial({ color: '#02040d', transparent: true, opacity: 0, depthWrite: false }), 0, 0, -DIST - 1.3);
    this.dim.renderOrder = 50;

    this.u = { uTime: U.uTime, uK: { value: 0 }, uT: { value: -1 }, uCenter: { value: new THREE.Vector2() }, uHalf: { value: new THREE.Vector2(1, 1) }, uMouth: { value: 0 }, uFlashK: { value: 1 } };
    this.rays = part(this.group, plane, new THREE.ShaderMaterial({
      uniforms: this.u, ...ADD,
      vertexShader: 'varying vec2 vP; uniform vec2 uHalf; void main(){ vP = position.xy * 2. * uHalf; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */ `
        uniform float uTime, uK, uT, uFlashK; uniform vec2 uCenter, uHalf; varying vec2 vP;
        void main() {
          vec2 p = vP - uCenter; float r = length(p) / uHalf.y, a = atan(p.y, p.x);
          float wide = pow(.5 + .5 * sin(a * 9. + uTime * .35), 3.), thin = pow(.5 + .5 * sin(a * 17. - uTime * .27 + 1.3), 6.);
          float ray = (wide * .55 + thin * .5) * smoothstep(.05, .5, r) * exp(-r * .85);
          vec3 c = vec3(1., .6, .2) * ray * .5 + vec3(1., .55, .18) * .075 / (r * r + .22);
          float t = max(uT, 0.), on = step(0., uT);
          float ring = exp(-pow((r - t * 2.6) * 7., 2.)) * exp(-t * 2.2) * on;
          float flash = exp(-t * 3.6) * smoothstep(0., .07, t) * on * uFlashK;
          c = c * uK * (1. + 1.4 * exp(-t * 1.6) * on) + vec3(1., .62, .22) * (ring * .3 + flash * (.14 + .6 * exp(-r * 1.8)));
          gl_FragColor = vec4(c, 1.);
        }`,
    }), 0, 0, -DIST - 1.1);
    this.rays.renderOrder = 55;

    const n = 460, geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', plane.attributes.position);
    geo.setAttribute('normal', plane.attributes.normal);
    geo.setIndex(plane.index);
    const to = [], seed = [], color = [];
    const colors = ['#ffc24a', '#ffc24a', '#e8b04a', '#d3122c', '#e6cfa0', '#1c9a6c', '#7fb8ff'].map((c) => new THREE.Color(c));
    for (let i = 0; i < n; i++) {
      to.push((Math.random() * 2 - 1) * 1.15, 0.15 + Math.random() ** 0.7 * 1.9, Math.random() * 2.3);
      seed.push(Math.random(), Math.random(), Math.random(), Math.random());
      const c = colors[i % colors.length];
      color.push(c.r, c.g, c.b);
    }
    geo.setAttribute('aTo', new THREE.InstancedBufferAttribute(new Float32Array(to), 3));
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 4));
    geo.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(color), 3));
    this.paper = part(this.group, geo, new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        uniform float uT, uMouth; uniform vec2 uHalf; attribute vec3 aTo, aColor; attribute vec4 aSeed; varying vec3 vC;
        mat3 turn(vec3 a, float g) { a = normalize(a); float s = sin(g), c = cos(g), o = 1. - c;
          return mat3(o*a.x*a.x+c, o*a.x*a.y-a.z*s, o*a.z*a.x+a.y*s, o*a.x*a.y+a.z*s, o*a.y*a.y+c, o*a.y*a.z-a.x*s, o*a.z*a.x-a.y*s, o*a.y*a.z+a.x*s, o*a.z*a.z+c); }
        void main() {
          float t = max(uT - aSeed.x * .3, 0.), out1 = 1. - exp(-2.3 * t);
          vec3 p = vec3(aTo.x * uHalf.x, uMouth + aTo.y * uHalf.y, 0.) * vec3(out1, 1., 1.);
          p.y = uMouth + aTo.y * uHalf.y * out1 - (.5 + aSeed.y * .4) * max(t - .55, 0.) * uHalf.y * .55;
          p.x += sin(t * (1.6 + aSeed.z * 2.) + aSeed.w * 6.3) * .13 * out1;
          p.z = -${DIST.toFixed(1)} + aTo.z * out1;
          mat3 R = turn(aSeed.yzw - .5, t * (3. + aSeed.z * 6.) + aSeed.x * 6.3);
          vec3 q = R * (position * vec3(.05 + aSeed.y * .035, .085 + aSeed.w * .05, 1.) * clamp(uHalf.x / 1.9, .58, 1.));
          float shine = abs((R * normal).z);
          vC = aColor * (.2 + .6 * pow(shine, 1.5));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p + q * step(.001, t), 1.);
        }`,
      fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.); }',
    }));
    this.paper.frustumCulled = false;

    this.light = new THREE.PointLight('#ffd9a0', 0, 9, 1.4);
    this.light.position.set(1.6, 1.7, -2.2);
    camera.add(this.light); // 常驻，亮度为 0 时不影响画面，避免首次开盒重编译着色器
  }

  // 按屏幕比例摆放：竖屏时盒子整体居中一些，两侧不出界
  layout() {
    const halfH = DIST * Math.tan((this.camera.fov * Math.PI) / 360), halfW = halfH * this.camera.aspect;
    const tall = halfW < halfH;
    const scale = Math.min(1.05, (halfW * 2) / 1.9);
    return { halfW, halfH, scale, rootY: halfH * (tall ? -0.68 : -0.93), prizeY: halfH * (tall ? 0.16 : 0.06) };
  }

  update(s, u, t, L) {
    this.group.visible = s > 0;
    this.light.intensity = s * 9;
    if (s <= 0) return;
    const k = ease(s), far = (DIST + 1.3) / DIST;
    this.dim.material.opacity = 0.84 * k;
    this.dim.scale.set(L.halfW * 2.1 * far, L.halfH * 2.1 * far, 1);
    this.rays.scale.copy(this.dim.scale);
    this.u.uHalf.value.set(L.halfW, L.halfH);
    this.u.uCenter.value.set(0, L.prizeY);
    this.u.uMouth.value = L.rootY + L.scale;
    this.u.uK.value = ease(clamp01((u - 0.2) / 0.4)) * k;
    this.u.uT.value = t;
    this.paper.visible = t > 0 && t < 9 && s > 0.35;
  }
}

export class Gifts {
  constructor(U, camera, calm) {
    this.camera = camera;
    this.stage = new Stage(U, camera);
    this.stage.u.uFlashK.value = calm ? 0 : 1;
    this.active = null;
    this.onPresent = () => {};
    this.onDismiss = () => {};
    this.group = new THREE.Group();
    this.onOpen = () => {};
    this.nextHop = 4;
    this.spot = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0);
    this.face = new THREE.Quaternion();
    this.spin = new THREE.Quaternion();
    this.lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.2);
    const ribbons = {
      gold: new THREE.MeshPhysicalMaterial({ color: '#e8b04a', metalness: 0.9, roughness: 0.3 }),
      red: new THREE.MeshPhysicalMaterial({ color: '#b30d22', metalness: 0.3, roughness: 0.35 }),
    };
    const none = new THREE.MeshBasicMaterial({ visible: false });
    const confetti = confettiGeometry(170);

    this.items = BOXES.map(([w, h, d, kind, base, ink, ribbonName, treat, blessing], i) => {
      const angle = 1.32 - (i * TAU) / BOXES.length, radius = i % 2 ? 5.75 : 5.35;
      const root = new THREE.Group();
      root.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      root.rotation.y = Math.PI / 2 - angle + Math.sin(i * 5.1) * 0.38;
      const ribbon = ribbons[ribbonName];
      const paper = new THREE.MeshPhysicalMaterial({ map: wrapTexture(kind, base, ink), roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 });

      // 盒身：没有顶面，里面是发光的内壁
      const box = new THREE.Group();
      part(box, new THREE.BoxGeometry(w, h, d), [paper, paper, none, paper, paper, paper], 0, h / 2);
      const glow = new THREE.MeshBasicMaterial({ color: '#000', side: THREE.BackSide });
      part(box, new THREE.BoxGeometry(w - 0.06, h - 0.02, d - 0.06), glow, 0, h / 2 + 0.01);
      for (const s of [-1, 1]) {
        part(box, new THREE.BoxGeometry(w * 0.13, h, 0.02), ribbon, 0, h / 2, (s * d) / 2);
        part(box, new THREE.BoxGeometry(0.02, h, d * 0.13), ribbon, (s * w) / 2, h / 2, 0);
      }

      const lid = new THREE.Group();
      const lh = 0.24, lw = w + 0.1, ld = d + 0.1;
      const cap = new THREE.BoxGeometry(lw, lh, ld), uv = cap.attributes.uv;
      for (let k = 0; k < uv.count; k++) if (k < 8 || k > 15) uv.setY(k, uv.getY(k) * (lh / h));
      part(lid, cap, paper);
      part(lid, new THREE.BoxGeometry(w * 0.13, lh + 0.02, ld + 0.02), ribbon);
      part(lid, new THREE.BoxGeometry(lw + 0.02, lh + 0.02, d * 0.13), ribbon);
      for (const s of [-1, 1]) {
        const loop = part(lid, new THREE.TorusGeometry(0.18, 0.045, 8, 24), ribbon, s * 0.18, lh / 2 + 0.11);
        loop.scale.set(1.15, 0.72, 1.6);
        loop.rotation.z = s * 0.45;
      }
      part(lid, new THREE.SphereGeometry(0.08, 12, 10), ribbon, 0, lh / 2 + 0.07);

      const prize = new THREE.Group();
      TREATS[treat](prize);
      prize.visible = false;

      const beamU = { uK: { value: 0 }, uTime: U.uTime };
      const beam = part(root, new THREE.CylinderGeometry(1, 0.42, 1, 32, 1, true), new THREE.ShaderMaterial({
        uniforms: beamU, ...ADD, side: THREE.DoubleSide,
        vertexShader: 'varying float vY; varying float vF; void main(){ vY = uv.y; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform float uK, uTime; varying float vY, vF; void main(){ float a = pow(clamp(1. - vY, 0., 1.), 1.7) * pow(clamp(vF, 0., 1.), 1.6) * uK * (.9 + .1 * sin(uTime * 3.)); gl_FragColor = vec4(vec3(1., .62, .22) * a * .36, 1.); }',
      }), 0, h + 1.2, 0);
      beam.scale.set(w * 0.92, 2.4, d * 0.92);
      beam.renderOrder = 5;

      const sparkU = { uT: { value: -1 }, uPR: U.uPR };
      const sparks = new THREE.Points(confetti, new THREE.ShaderMaterial({
        uniforms: sparkU, ...ADD,
        vertexShader: /* glsl */ `
          uniform float uT, uPR; attribute vec2 aSeed; varying vec3 vC;
          void main() {
            float t = max(uT - aSeed.x * .22, 0.);
            vec3 p = position * vec3(1.25, 1., 1.25) * (1. - exp(-1.7 * t)) / 1.7;
            p.y -= .95 * t * t;
            p.xz += sin(t * 5. + aSeed.yx * 40.) * .07 * t;
            float life = 1.3 + aSeed.y * 1.3;
            float a = step(.001, t) * smoothstep(life, life * .45, t) * (.55 + .45 * sin(t * 16. + aSeed.x * 90.));
            float h = fract(aSeed.x * 7.3);
            vC = (h < .6 ? vec3(1., .62, .2) : h < .8 ? vec3(1., .2, .16) : vec3(.55, .85, 1.)) * a * .8;
            vec4 mv = modelViewMatrix * vec4(p, 1.);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = uPR * (110. + 120. * aSeed.y) / -mv.z;
          }`,
        fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * pow(max(1. - d, 0.), 1.3) * 1.6, 1.); }',
      }));
      sparks.position.y = h;
      sparks.frustumCulled = false; sparks.visible = false; sparks.renderOrder = 6;

      // 比盒子大一圈的点击区域；打开后把升起的礼物也算进去
      const hit = part(root, new THREE.BoxGeometry(1, 1, 1), none);
      hit.visible = false;

      root.add(box, lid, prize, sparks);
      this.group.add(root);
      const it = { root, box, lid, prize, beam, beamU, glow, sparks, sparkU, hit, w, h, lh, blessing, side: i % 2 ? 1 : -1, open: false, u: 0, hop: -1, s: 0, home: root.position.clone(), turn: root.quaternion.clone(), yaw: root.rotation.y };
      hit.userData.gift = it;
      this.pose(it, 0);
      return it;
    });
    this.hits = this.items.map((it) => it.hit);
  }

  // 朝向镜头这一侧、最靠近正面的程度，1 为正前方
  facing(it, camera) {
    const p = it.home, c = camera.position;
    return (p.x * c.x + p.z * c.z) / (Math.hypot(p.x, p.z) * Math.hypot(c.x, c.z) || 1);
  }

  pick(ray, camera) {
    const found = ray.intersectObjects(this.hits, false).map((x) => x.object.userData.gift);
    return found.find((it) => this.facing(it, camera) > -0.2) ?? null;
  }

  toggle(it) {
    if (this.active) return;
    it.hop = -1;
    if (it.open) { it.open = false; return; }
    this.touched = true;
    this.active = it;
    this.leaving = false;
    it.beam.renderOrder = 60;
    it.sparks.renderOrder = 61;
    this.onPresent(it);
  }

  // 礼物已经亮相才能收下，避免连点时一闪而过
  dismiss() {
    if (!this.active || this.leaving || this.active.u < 0.75) return false;
    this.leaving = true;
    this.onDismiss(this.active);
    return true;
  }

  // 给按钮用：拆开镜头前最近的一个；全拆完了就都收回去
  openNext(camera) {
    const rest = this.items.filter((it) => !it.open).sort((a, b) => this.facing(b, camera) - this.facing(a, camera));
    if (rest.length) this.toggle(rest[0]);
    else for (const it of this.items) it.open = false;
  }

  pose(it, time, camera) {
    const { u, h, w, lh, side } = it, s = ease(it.s), L = this.L;
    const hop = it.hop >= 0 ? Math.sin(clamp01(it.hop / 0.5) * Math.PI) : 0;
    const wind = u < 0.2 ? Math.sin((u / 0.2) * Math.PI) : 0;
    const fly = ease(clamp01((u - 0.16) / 0.5)), rise = clamp01((u - 0.3) / 0.62), lit = ease(clamp01((u - 0.16) / 0.25));
    it.box.scale.set(1 + wind * 0.06, 1 - wind * 0.14, 1 + wind * 0.06);
    it.box.rotation.z = wind * Math.sin(u * 160) * (0.05 + 0.05 * s) + hop * 0.04 * side;
    it.box.position.y = hop * 0.1;

    // 盒盖翻一圈后斜靠在盒子旁边
    const closedY = h - 0.02 + lh / 2, rest = w / 2 + 0.36;
    it.lid.position.set(side * rest * fly, closedY * (1 - fly) + (w / 2) * 0.92 * fly + Math.sin(fly * Math.PI) * 1.5 - wind * 0.14 * h + hop * 0.24, 0);
    it.lid.rotation.set(0, 0, -side * (Math.PI * 2 + 1.25) * fly + hop * 0.1 * side);
    if (s > 0) {
      // 全屏时盒盖直接朝镜头上方飞出画面
      it.lid.position.x += (side * 0.9 * fly - it.lid.position.x) * s;
      it.lid.position.y += (closedY + fly * 4 - wind * 0.14 * h - it.lid.position.y) * s;
      it.lid.position.z = 2.4 * fly * s;
      it.lid.rotation.x = -fly * 3 * s;
    }

    it.prize.visible = rise > 0;
    if (rise > 0) {
      const k = backOut(rise);
      const top = lerp(h + 0.95, L ? (L.prizeY - L.rootY) / L.scale : 0, s);
      it.prize.position.y = h * 0.4 + (top - h * 0.4) * k + Math.sin(time * 1.7) * 0.05 * rise;
      it.prize.scale.setScalar(Math.max(lerp(1.22, 1.62, s) * k, 0.001));
      // 礼物始终正对镜头，只轻轻左右摆
      let toward = camera ? Math.atan2(camera.position.x - it.home.x, camera.position.z - it.home.z) - it.yaw : 0;
      toward = Math.atan2(Math.sin(toward), Math.cos(toward));
      it.prize.rotation.y = toward * (1 - s) + (1 - rise) * 7 + Math.sin(time * 0.8) * 0.4;
    }
    it.beam.visible = lit > 0;
    it.beamU.uK.value = lit * (1 + 0.8 * Math.sin(clamp01((u - 0.16) / 0.6) * Math.PI));
    it.glow.color.setRGB(0.95, 0.42, 0.1).multiplyScalar(Math.max(lit, hop * 0.6));
    const top = h + 0.7 + u * 1.4, below = 0.7;
    it.hit.scale.set(w + 0.8, top + below, w + 0.8);
    it.hit.position.y = (top - below) / 2;
  }

  // 在树下的位置和镜头前的展示位之间搬运礼物，途中转一圈
  carry(it) {
    const { camera, L } = this, k = ease(it.s);
    camera.updateMatrixWorld();
    camera.localToWorld(this.spot.set(0, L.rootY, -DIST));
    it.root.position.lerpVectors(it.home, this.spot, k);
    it.root.position.y += Math.sin(k * Math.PI) * 0.7;
    this.face.copy(camera.quaternion).multiply(this.lean);
    it.root.quaternion.slerpQuaternions(it.turn, this.face, k).multiply(this.spin.setFromAxisAngle(this.up, k * TAU));
    it.root.scale.setScalar(lerp(1, L.scale, k));
  }

  update(dt, time, camera, active) {
    if (active && !this.touched && time > this.nextHop) {
      // 还没人拆过时，正面的盒子偶尔自己跳一下
      const front = this.items.filter((it) => this.facing(it, camera) > 0.55 && !it.open);
      if (front.length) front[Math.floor(Math.random() * front.length)].hop = 0;
      this.nextHop = time + 2.6 + Math.random() * 1.6;
    }
    const now = this.active;
    this.L = this.stage.layout();
    if (now) {
      now.s = this.leaving ? Math.max(now.s - dt / 0.8, 0) : Math.min(now.s + dt / 0.95, 1);
      if (!this.leaving && now.s === 1 && !now.open) {
        now.open = true;
        now.sparkU.uT.value = -0.36;
        this.onOpen(now);
      }
      this.carry(now);
      if (this.leaving && now.s === 0) {
        now.beam.renderOrder = 5;
        now.sparks.renderOrder = 6;
        this.active = null;
      }
    }
    for (const it of this.items) {
      const goal = it.open ? 1 : 0;
      const moving = it.u !== goal || it.hop >= 0 || it.u > 0 || it === now;
      if (it.hop >= 0 && (it.hop += dt) > 0.5) it.hop = -1;
      it.u = goal ? Math.min(it.u + dt / 1.9, 1) : Math.max(it.u - dt / 0.9, 0);
      const t = it.sparkU.uT;
      if (it.open || t.value > 0) t.value += dt;
      it.sparks.visible = t.value > 0 && t.value < 3;
      if (moving) this.pose(it, time, camera);
    }
    this.stage.update(now ? now.s : 0, now ? now.u : 0, now ? now.sparkU.uT.value : -1, this.L);
  }
}
