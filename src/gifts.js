import * as THREE from 'three';
import { caneGeometry } from './tree.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => Math.min(Math.max(k, 0), 1);
const ease = (k) => k * k * (3 - 2 * k);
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

export class Gifts {
  constructor(U) {
    this.group = new THREE.Group();
    this.onOpen = () => {};
    this.nextHop = 4;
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
      const it = { root, box, lid, prize, beam, beamU, glow, sparks, sparkU, hit, w, h, lh, blessing, side: i % 2 ? 1 : -1, open: false, u: 0, hop: -1 };
      hit.userData.gift = it;
      this.pose(it, 0);
      return it;
    });
    this.hits = this.items.map((it) => it.hit);
  }

  // 朝向镜头这一侧、最靠近正面的程度，1 为正前方
  facing(it, camera) {
    const p = it.root.position, c = camera.position;
    return (p.x * c.x + p.z * c.z) / (Math.hypot(p.x, p.z) * Math.hypot(c.x, c.z) || 1);
  }

  pick(ray, camera) {
    const found = ray.intersectObjects(this.hits, false).map((x) => x.object.userData.gift);
    return found.find((it) => this.facing(it, camera) > -0.2) ?? null;
  }

  toggle(it) {
    it.open = !it.open;
    it.hop = -1;
    if (it.open) { it.sparkU.uT.value = -0.28; this.touched = true; this.onOpen(it); }
  }

  // 给按钮用：拆开镜头前最近的一个；全拆完了就都收回去
  openNext(camera) {
    const rest = this.items.filter((it) => !it.open).sort((a, b) => this.facing(b, camera) - this.facing(a, camera));
    if (rest.length) this.toggle(rest[0]);
    else for (const it of this.items) this.toggle(it);
  }

  labelPoint(it, v) {
    return it.root.localToWorld(v.set(0, it.h + 2.05, 0));
  }

  pose(it, time, camera) {
    const { u, h, w, lh, side } = it;
    const hop = it.hop >= 0 ? Math.sin(clamp01(it.hop / 0.5) * Math.PI) : 0;
    const wind = u < 0.2 ? Math.sin((u / 0.2) * Math.PI) : 0;
    const fly = ease(clamp01((u - 0.16) / 0.5)), rise = clamp01((u - 0.3) / 0.62), lit = ease(clamp01((u - 0.16) / 0.25));
    it.box.scale.set(1 + wind * 0.06, 1 - wind * 0.14, 1 + wind * 0.06);
    it.box.rotation.z = wind * Math.sin(u * 160) * 0.05 + hop * 0.04 * side;
    it.box.position.y = hop * 0.1;

    // 盒盖翻一圈后斜靠在盒子旁边
    const closedY = h - 0.02 + lh / 2, rest = w / 2 + 0.36;
    it.lid.position.set(side * rest * fly, closedY * (1 - fly) + (w / 2) * 0.92 * fly + Math.sin(fly * Math.PI) * 1.5 - wind * 0.14 * h + hop * 0.24, 0);
    it.lid.rotation.z = -side * (Math.PI * 2 + 1.25) * fly + hop * 0.1 * side;

    it.prize.visible = rise > 0;
    if (rise > 0) {
      const k = backOut(rise);
      it.prize.position.y = h * 0.4 + (h * 0.6 + 0.95) * k + Math.sin(time * 1.7) * 0.05 * rise;
      it.prize.scale.setScalar(Math.max(1.22 * k, 0.001));
      // 礼物始终正对镜头，只轻轻左右摆
      const toward = camera ? Math.atan2(camera.position.x - it.root.position.x, camera.position.z - it.root.position.z) - it.root.rotation.y : 0;
      it.prize.rotation.y = toward + (1 - rise) * 7 + Math.sin(time * 0.8) * 0.4;
    }
    it.beam.visible = lit > 0;
    it.beamU.uK.value = lit * (1 + 0.8 * Math.sin(clamp01((u - 0.16) / 0.6) * Math.PI));
    it.glow.color.setRGB(0.95, 0.42, 0.1).multiplyScalar(Math.max(lit, hop * 0.6));
    const top = h + 0.7 + u * 1.4, below = 0.7;
    it.hit.scale.set(w + 0.8, top + below, w + 0.8);
    it.hit.position.y = (top - below) / 2;
  }

  update(dt, time, camera, active) {
    if (active && !this.touched && time > this.nextHop) {
      // 还没人拆过时，正面的盒子偶尔自己跳一下
      const front = this.items.filter((it) => this.facing(it, camera) > 0.55 && !it.open);
      if (front.length) front[Math.floor(Math.random() * front.length)].hop = 0;
      this.nextHop = time + 2.6 + Math.random() * 1.6;
    }
    for (const it of this.items) {
      const goal = it.open ? 1 : 0;
      const moving = it.u !== goal || it.hop >= 0 || it.u > 0;
      if (it.hop >= 0 && (it.hop += dt) > 0.5) it.hop = -1;
      it.u = goal ? Math.min(it.u + dt / 1.5, 1) : Math.max(it.u - dt / 0.9, 0);
      const t = it.sparkU.uT;
      if (it.open || t.value > 0) t.value += dt;
      it.sparks.visible = t.value > 0 && t.value < 3;
      if (moving) this.pose(it, time, camera);
    }
  }
}
