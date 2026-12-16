import * as THREE from '../vendor/three/three.module.js';
export { THREE };

export const ROW = 0.3, DIM = 2.4 / 768, TH = 0.06;
export const INK = {
  h: 0xd9b985, node: 0xd9b985, special: 0x6fb3ad, q: 0x6fb3ad, k: 0xa9c07a, v: 0xb9a7e0, norm: 0xe39aa8, ff: 0x86b3e0,
  act: 0x9fb1cc, out: 0xa98ef5, flow: 0xff7b5c, line: 0xb9b4a2,
};
const FOV = 30, TAN = Math.tan(FOV * Math.PI / 360);
const css = c => '#' + new THREE.Color(c).getHexString();
export const ease = u => { u = Math.max(0, Math.min(1, u)); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };
export const part = (u, a, b) => Math.max(0, Math.min(1, (u - a) / (b - a)));

export const face = (color, opacity = 1, side = THREE.DoubleSide) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side, depthWrite: false });

const RES = { value: new THREE.Vector2(1, 1) }, DPR = { value: 1 }, HAZE = { value: 0.007 };
class Ink extends THREE.ShaderMaterial {
  constructor(color, opacity, width, blending) {
    super({ transparent: true, depthWrite: false, blending, side: THREE.DoubleSide,
      uniforms: { color: { value: new THREE.Color(color) }, alpha: { value: opacity }, width: { value: width }, res: RES, dpr: DPR, haze: HAZE },
      vertexShader: `attribute vec3 p0, p1; uniform vec2 res; uniform float width, dpr; varying float side, far;
        void main() {
          vec4 a = modelViewMatrix * vec4(p0, 1.), b = modelViewMatrix * vec4(p1, 1.); float near = -.1;
          if (a.z > near && b.z > near) { gl_Position = vec4(2., 2., 2., 1.); return; }
          if (a.z > near) a = mix(a, b, (near - a.z) / (b.z - a.z)); else if (b.z > near) b = mix(b, a, (near - b.z) / (a.z - b.z));
          vec4 ca = projectionMatrix * a, cb = projectionMatrix * b, c = position.y < .5 ? ca : cb;
          vec2 d = (cb.xy / cb.w - ca.xy / ca.w) * res; float l = length(d); d = l > 1e-3 ? d / l : vec2(1., 0.);
          float w = width * dpr * .5 + 1.; side = position.x * w; far = -(position.y < .5 ? a.z : b.z);
          c.xy += vec2(-d.y, d.x) * position.x * w * 2. / res * c.w; gl_Position = c;
        }`,
      fragmentShader: `uniform vec3 color; uniform float alpha, width, dpr, haze; varying float side, far;
        void main() {
          float w = width * dpr * .5, f = haze * far;
          gl_FragColor = vec4(color, alpha * exp(-f * f) * (1. - smoothstep(w - .5, w + .5, abs(side))));
          #include <colorspace_fragment>
        }` });
    Object.defineProperty(this, 'opacity', { get: () => this.uniforms.alpha.value, set: v => { this.uniforms.alpha.value = v; } });
    this.color = this.uniforms.color.value;
  }
}
export const wire = (color, opacity = 1, width = 1.8) => new Ink(color, opacity, width, THREE.NormalBlending);
export const stroke = (color, opacity, width = 1.25) => new Ink(color, opacity, width, THREE.AdditiveBlending);
const STRIP = new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), strips = new WeakMap();
function strip(array) {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.InstancedInterleavedBuffer(array, 6, 1);
  g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('position', new THREE.BufferAttribute(STRIP, 3));
  g.setAttribute('p0', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('p1', new THREE.InterleavedBufferAttribute(b, 3, 3));
  g.instanceCount = array.length / 6; return g;
}

export class Lines extends THREE.Mesh {
  constructor(geo, mat) {
    if (!strips.has(geo)) strips.set(geo, strip(geo.attributes.position.array));
    super(strips.get(geo), mat); this.frustumCulled = false;
    this.onBeforeRender = () => { mat.uniformsNeedUpdate = true; };
  }
  raycast() {}
}
export function segs(points) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return g;
}
const UNIT = new THREE.BoxGeometry(1, 1, 1), UNIT_E = new THREE.EdgesGeometry(UNIT);

let glowTex;
function glow(color, size) {
  if (!glowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'), r = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 96, 96); glowTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1);
  return s;
}

function textCanvas(text, font, color, chip) {
  const S = 3, c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = font.replace(/(\d+)px/, (_, n) => n * S + 'px');
  const size = +font.match(/(\d+)px/)[1], w = g.measureText(text).width / S, padX = chip ? 7 : 3, h = Math.round(size * 1.5);
  c.width = Math.ceil((w + 2 * padX) * S); c.height = h * S;
  g.font = font.replace(/(\d+)px/, (_, n) => n * S + 'px');
  g.textBaseline = 'middle';
  if (chip) { g.fillStyle = chip; g.beginPath(); g.roundRect(0, 0, c.width, c.height, 4 * S); g.fill(); }
  g.fillStyle = color; g.fillText(text, padX * S, c.height / 2 + S * 0.5);
  return { c, w: c.width / S, h };
}

export function label(text, pos, o = {}) {
  const font = `${o.weight || 400} ${o.px || 13}px ${o.serif ? '"Newsreader", Georgia, serif' : o.sans ? '"Geist", system-ui, sans-serif' : '"Geist Mono", ui-monospace, monospace'}`;
  const t = textCanvas(text, font, o.color || 'rgba(246,243,236,.86)', o.chip);
  const tex = new THREE.CanvasTexture(t.c); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
  s.position.set(...pos); s.center.set(o.x ?? 0.5, o.y ?? 0); s.renderOrder = 20;
  s.layers.set(1); s.userData = { label: true, w: t.w, h: t.h, base: o.opacity ?? 1 };
  return s;
}

export class Sheet extends THREE.Group {
  constructor(T, n, color, o = {}) {
    super();
    this.row = o.row || ROW; this.T = T; this.n = n; this.color = color; this.H = T * this.row; this.D = n * (o.dim || DIM); this.heads = o.heads || 0;
    const size = [TH, this.H, this.D]; this.thin = Math.min(this.H, this.D) < 0.12 ? 0.6 : 1;
    this.body = new THREE.Mesh(UNIT, face(color, 0.08)); this.body.scale.set(...size);
    this.edge = new Lines(UNIT_E, stroke(color, 0.3, Math.min(this.H, this.D) < 0.35 ? 0.8 : 1.25)); this.edge.scale.set(...size);
    const a = [];
    for (let i = 1; i < T; i++) for (const x of [-TH / 2, TH / 2]) a.push(x, this.H / 2 - i * this.row, -this.D / 2, x, this.H / 2 - i * this.row, this.D / 2);
    for (let h = 1; h < this.heads; h++) for (const x of [-TH / 2, TH / 2]) a.push(x, -this.H / 2, -this.D / 2 + h * this.D / this.heads, x, this.H / 2, -this.D / 2 + h * this.D / this.heads);
    this.rule = new Lines(segs(a), stroke(color, 0.12, 0.8));
    this.fill = new THREE.Mesh(UNIT, face(color, 0)); this.hi = new THREE.Mesh(UNIT, face(INK.flow, 0));
    this.add(this.body, this.edge, this.rule, this.fill, this.hi);
    this.place(this.fill, 0, T - 1, 1.02); this.hi.visible = false;
  }
  place(m, a, b, grow) { m.scale.set(TH * grow, (b - a + 1) * this.row, this.D); m.position.y = this.H / 2 - (a + b + 1) * this.row / 2; }
  y(i) { return this.position.y + this.H / 2 - (i + 0.5) * this.row; }

  set(v, active, rows = this.T) {
    const f = active ? 1 : this.faint ?? 1;
    this.body.material.opacity = (0.075 + 0.045 * v) * f;
    this.edge.material.opacity = (0.4 + 0.4 * v + (active ? 0.2 : 0)) * f * this.thin;
    this.rule.material.opacity = (0.14 + 0.2 * v) * f;
    this.fill.visible = v > 0 && rows > 0;
    if (this.fill.visible) { this.place(this.fill, 0, rows - 1, 1.02); this.fill.material.opacity = v * (active ? 0.38 : 0.23 * f); }
    this.hi.visible = false;
  }
  light(a, b, opacity = 0.6, color) {
    if (b < a) return;
    this.hi.visible = true; this.place(this.hi, a, b, 1.5); this.hi.material.opacity = opacity;
    this.hi.material.color.set(color ?? INK.flow);
  }
}

export class RowLink extends THREE.Group {
  constructor(a, b, color) {
    super();
    const xa = a.position.x + TH / 2, xb = b.position.x - TH / 2, tri = [], ln = [];
    for (let i = 0; i < a.T; i++) {
      const p = [[xa, a.y(i), -a.D / 2], [xa, a.y(i), a.D / 2], [xb, b.y(i), b.D / 2], [xb, b.y(i), -b.D / 2]];
      tri.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
      ln.push(...p[0], ...p[3], ...p[1], ...p[2]);
    }
    this.a = a; this.b = b; this.xa = xa; this.xb = xb;
    this.web = new THREE.Mesh(segs(tri), face(color, 0)); this.ln = new Lines(segs(ln), stroke(color, 0.12, 0.9));
    this.add(this.web, this.ln);
  }
  set(v, active) { this.web.material.opacity = active ? 0.16 : 0.03 * v; this.ln.material.opacity = active ? 0.65 : 0.13 + 0.12 * v; }
  at(u, i) { const a = this.a, b = this.b; return [this.xa + (this.xb - this.xa) * u, a.y(i) + (b.y(i) - a.y(i)) * u, a.position.z + (b.position.z - a.position.z) * u]; }
}

export class Plate extends THREE.Group {
  constructor(T, n, color, draw, o = {}) {
    super();
    const H = T * (o.row || ROW) * 0.94, D = n * (o.dim || DIM) * 0.94;
    this.body = new THREE.Mesh(UNIT, face(color, 0.1)); this.body.scale.set(0.03, H, D);
    this.edge = new Lines(UNIT_E, stroke(color, 0.5)); this.edge.scale.set(0.03, H, D);
    this.add(this.body, this.edge); this.T = T;
    if (draw) {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d'); g.strokeStyle = g.fillStyle = css(color); g.lineWidth = 7; g.lineCap = g.lineJoin = 'round';
      g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const s = Math.min(H, D) * 0.62;
      for (const side of [-1, 1]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
        m.rotation.y = side * Math.PI / 2; m.position.x = side * 0.022; this.add(m); (this.icon ||= []).push(m.material);
      }
    }
  }
  set(v, active) {
    const f = active ? 1 : this.faint ?? 1;
    this.body.material.opacity = (0.08 + 0.09 * v + (active ? 0.2 : 0)) * f; this.edge.material.opacity = (0.5 + 0.3 * v + (active ? 0.2 : 0)) * f;
    for (const m of this.icon || []) m.opacity = f;
  }
}
export const ICON = {
  text: s => g => { g.font = `500 ${s.length > 3 ? 62 : 84}px "Geist", sans-serif`; g.fillText(s, 128, 132); },
  silu: g => { g.beginPath(); for (let i = 0; i <= 60; i++) { const x = -6 + 10 * i / 60, y = x / (1 + Math.exp(-x)); g[i ? 'lineTo' : 'moveTo'](28 + i * 3.3, 176 - y * 30); } g.stroke(); },
  mask: g => { const n = 10, s = 18, o = 38; for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) g.fillRect(o + j * s + 1.5, o + i * s + 1.5, s - 3, s - 3); },
};

export class AttentionMap extends THREE.Group {
  constructor(T, heads, depth, color) {
    super();
    this.T = T; this.S = T * ROW; this.D = depth;
    const sh = new THREE.Shape(), S = this.S;
    sh.moveTo(-S / 2, S / 2);
    for (let i = 0; i < T; i++) { sh.lineTo(-S / 2 + (i + 1) * ROW, S / 2 - i * ROW); sh.lineTo(-S / 2 + (i + 1) * ROW, S / 2 - (i + 1) * ROW); }
    sh.lineTo(-S / 2, -S / 2); sh.closePath();
    const geo = new THREE.ShapeGeometry(sh), out = sh.getPoints(), ring = [], cells = [];
    out.forEach((p, i) => { const q = out[(i + 1) % out.length]; ring.push(p.x, p.y, 0, q.x, q.y, 0); });
    for (let i = 1; i < T; i++) { cells.push(-S / 2, S / 2 - i * ROW, 0, -S / 2 + (i + 1) * ROW, S / 2 - i * ROW, 0); cells.push(-S / 2 + i * ROW, S / 2 - (i - 1) * ROW, 0, -S / 2 + i * ROW, -S / 2, 0); }
    this.slab = face(color, 0.02); this.line = stroke(color, 0.2, 1); this.grid = stroke(color, 0.2, 0.9);
    for (let h = 0; h < heads; h++) {
      const g = new THREE.Group(); g.position.z = -depth / 2 + (h + 0.5) * depth / heads;
      g.add(new THREE.Mesh(geo, this.slab), new Lines(segs(ring), this.line));
      if (h === heads - 1) g.add(new Lines(segs(cells), this.grid));
      this.add(g);
    }
    this.hi = new THREE.Mesh(UNIT, face(INK.flow, 0.5)); this.hi.visible = false; this.add(this.hi);
  }
  y(i) { return this.position.y + this.S / 2 - (i + 0.5) * ROW; }
  x(j) { return this.position.x - this.S / 2 + (j + 0.5) * ROW; }
  set(v, active) { this.slab.opacity = 0.026 + 0.05 * v; this.line.opacity = 0.2 + 0.25 * v + (active ? 0.1 : 0); this.grid.opacity = 0.24 + 0.35 * v; this.hi.visible = false; }
  light(i, opacity = 0.5) {
    this.hi.visible = true; this.hi.material.opacity = opacity;
    this.hi.scale.set((i + 1) * ROW, ROW, this.D); this.hi.position.set(-this.S / 2 + (i + 1) * ROW / 2, this.S / 2 - (i + 0.5) * ROW, 0);
  }
}

export class Bead extends THREE.Group {
  constructor(sign, color) {
    super();
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }));
    this.halo = glow(color, 1.5); this.add(this.ball, this.halo, label(sign, [0, 0, 0], { px: 16, weight: 500, sans: true, color: '#1b2016', y: 0.5 }));
  }
  set(v, active) { this.ball.material.opacity = 0.6 + 0.35 * v; this.halo.material.opacity = active ? 0.55 : 0.06 + 0.16 * v; }
}

export class Path extends THREE.Group {
  constructor(points, color) {
    super();
    this.p = points.map(p => new THREE.Vector3(...p));
    this.len = this.p.slice(1).map((q, i) => q.distanceTo(this.p[i])); this.total = this.len.reduce((a, b) => a + b, 0);
    const a = []; this.p.slice(1).forEach((q, i) => a.push(...this.p[i].toArray(), ...q.toArray()));
    this.ln = new Lines(segs(a), stroke(color, 0.3, 1.5)); this.add(this.ln);
  }
  set(v, active) { this.ln.material.opacity = active ? 1 : 0.42 + 0.3 * v; }
  at(u) {
    let s = u * this.total;
    for (let i = 0; i < this.len.length; i++) { if (s <= this.len[i]) return this.p[i].clone().lerp(this.p[i + 1], s / this.len[i]).toArray(); s -= this.len[i]; }
    return this.p[this.p.length - 1].toArray();
  }
}

export class Rays extends Lines {
  constructor(max, color, opacity = 0.85) {
    super(segs(new Array(max * 6).fill(0)), stroke(color, opacity, 1.4));
    this.data = this.geometry.attributes.p0.data; this.buf = this.data.array; this.clear();
  }
  clear() { this.n = 0; this.geometry.instanceCount = 0; this.visible = false; }
  ray(a, b) { if (this.n * 6 >= this.buf.length) return; this.buf.set([...a, ...b], this.n * 6); this.n++; this.geometry.instanceCount = this.n; this.visible = true; this.data.needsUpdate = true; }
}

export class Fan extends THREE.Group {
  constructor(a, b, color, count = 64) {
    super();
    const rnd = random(7), p = [], pa = a.position, pb = b.position;
    this.a = a; this.b = b;
    for (let i = 0; i < count; i++) p.push(pa.x + TH / 2, pa.y + (rnd() - 0.5) * a.H, pa.z + (rnd() - 0.5) * a.D, pb.x - TH / 2, pb.y + (rnd() - 0.5) * b.H, pb.z + (rnd() - 0.5) * b.D);
    this.ln = new Lines(segs(p), stroke(color, 0.1, 0.9)); this.add(this.ln);
  }
  set(v, active) { this.ln.material.opacity = active ? 0.5 : 0.1 + 0.12 * v; }
  at(u, i, n = 5) { const a = this.a, b = this.b, k = n < 2 ? 0 : i / (n - 1) - 0.5; return [a.position.x + (b.position.x - a.position.x) * u, a.position.y + (b.position.y - a.position.y) * u, a.position.z + (b.position.z - a.position.z) * u + k * (a.D + (b.D - a.D) * u) * 0.8]; }
}
export function random(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Cells extends THREE.Group {
  constructor(rows, cols, color, o = {}) {
    super();
    this.rows = rows; this.cols = cols; this.c = o.cell || ROW; this.t = o.thick || 0.1; this.H = rows * this.c; this.D = cols * this.c; this.color = color;
    const geo = new THREE.BoxGeometry(this.t, this.c * 0.9, this.c * 0.9), eg = new THREE.EdgesGeometry(geo); this.cell = {};
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      if (o.has && !o.has(i, j)) continue;
      const g = new THREE.Group(); g.position.set(0, this.H / 2 - (i + 0.5) * this.c, this.zAt(j));
      g.add(new THREE.Mesh(geo, face(color, 0.06)), new Lines(eg, stroke(color, 0.4))); this.add(g); this.cell[i + '-' + j] = g;
    }
  }
  zAt(j) { return this.D / 2 - (j + 0.5) * this.c; }
  at(i, j) { return [this.position.x, this.position.y + this.H / 2 - (i + 0.5) * this.c, this.position.z + this.zAt(j)]; }
  set(v, active) { for (const k in this.cell) { const [m, e] = this.cell[k].children; m.material.color.set(this.color); m.material.opacity = 0.055 + (active ? 0.24 : 0.13) * v; e.material.opacity = 0.34 + 0.26 * v + (active ? 0.2 : 0); } }
  light(i, j, opacity = 0.7, color = INK.flow) { const g = this.cell[i + '-' + j]; if (g) { g.children[0].material.color.set(color); g.children[0].material.opacity = opacity; } }
}

export class Chip extends THREE.Group {
  constructor(text, color, o = {}) {
    super();
    const geo = new THREE.BoxGeometry(o.w || 0.42, o.h || 0.26, 0.06);
    this.add(new THREE.Mesh(geo, face(color, 1, THREE.FrontSide)), new Lines(new THREE.EdgesGeometry(geo), wire(color, 1, 1.4)));
    this.name_ = label(text, [0, 0, 0.04], { px: o.px || 13, weight: 500, y: 0.5, color: o.ink || '#f6efd9' }); this.name_.userData.fit = o.w || 0.42; this.add(this.name_);
  }
  set(v, active) { this.visible = v > 0.01; this.children[0].material.opacity = (active ? 0.6 : 0.3) * v; this.children[1].material.opacity = 0.9 * v; this.name_.userData.show = v > 0.4; }
}

export class Graph extends THREE.Group {
  constructor(nodes, edges, o = {}) {
    super();
    this.n = {}; this.e = {}; this.r = o.r || 0.17;
    const z = 0;
    for (const [a, b] of edges) { const m = new Lines(segs([...nodes[a], z, ...nodes[b], z]), wire(INK.node, 1, 2.4)); this.add(m); this.e[a + '-' + b] = m; }
    for (const v in nodes) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(this.r, 24, 16), new THREE.MeshBasicMaterial({ color: INK.node, transparent: true }));
      const num = label(v, [nodes[v][0], nodes[v][1], 0], { px: 12, weight: 500, color: '#1b2016', y: 0.5 });
      num.userData.fit = 2 * this.r; ball.position.set(...nodes[v], z); this.add(ball, num); this.n[v] = { ball, num };
    }
  }
  show(nodes, edges, fresh = {}) {
    for (const v in this.n) { const s = nodes[v] || 0, o = this.n[v]; o.ball.visible = s > 0.01; o.ball.material.opacity = s; o.ball.material.color.set(fresh[v] || INK.node); o.num.userData.show = s > 0.5; }
    for (const k in this.e) { const s = edges[k] || 0, m = this.e[k]; m.visible = s > 0.01; m.material.opacity = s; m.material.color.set(fresh[k] || INK.node); }
  }
}

export class Studio {
  constructor() { this.group = new THREE.Group(); this.picks = []; this.steps = []; this.parts = []; this.before = []; }
  add(o, x, y = 0, z = 0) { if (x !== undefined) o.position.set(x, y, z); this.group.add(o); return o; }
  tag(text, pos, o) { return this.add(label(text, pos, { sans: true, ...o })); }
  pick(obj, title, text, shape, src) { this.picks.push({ obj, title, text, shape, src }); }
  on(dur, say, sub, cam, made = [], draw) { for (const m of made) this.parts.push([m, this.steps.length]); this.steps.push({ dur, say: typeof say === 'string' ? say : '', sub: typeof sub === 'string' ? sub : '', cam, draw, words: [say, sub] }); }
  view() {
    return { group: this.group, picks: this.picks, steps: this.steps, draw: (k, u, st) => {
      const s = this.steps[k]; if (typeof s.words[0] === 'function') s.say = s.words[0](u); if (typeof s.words[1] === 'function') s.sub = s.words[1](u);
      for (const f of this.before) f(k, u, st);
      for (const [m, i] of this.parts) m.set(k > i ? 1 : k === i ? ease(u) : 0, k === i);
      if (s.draw) s.draw(u, st);
    } };
  }
}

export const look = (x, y, w, h, az = -0.6, el = 0.26, z = 0) => ({ x, y, z, w, h, az, el });

class Bloom {
  constructor() {
    const quad = new THREE.BufferGeometry(); quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const pass = (uniforms, frag, o = {}) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, ...o,
      vertexShader: 'varying vec2 uv_; void main() { uv_ = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 uv_;' + frag });
    this.blur = pass({ src: { value: null }, step_: { value: new THREE.Vector2() } }, `uniform sampler2D src; uniform vec2 step_;
      void main() { vec3 c = texture2D(src, uv_).rgb * .196; c += (texture2D(src, uv_ + step_ * 1.41).rgb + texture2D(src, uv_ - step_ * 1.41).rgb) * .297;
        c += (texture2D(src, uv_ + step_ * 3.29).rgb + texture2D(src, uv_ - step_ * 3.29).rgb) * .0945; c += (texture2D(src, uv_ + step_ * 5.18).rgb + texture2D(src, uv_ - step_ * 5.18).rgb) * .0104; gl_FragColor = vec4(c, 1.); }`);
    this.mix = pass({ a: { value: null }, b: { value: null }, c: { value: null }, gain: { value: new THREE.Vector3(0.5, 0.36, 0.3) } }, `uniform sampler2D a, b, c; uniform vec3 gain;
      void main() { vec3 g = texture2D(a, uv_).rgb * gain.x + texture2D(b, uv_).rgb * gain.y + texture2D(c, uv_).rgb * gain.z;
        g = 1. - exp(-max(mix(vec3(dot(g, vec3(.3, .6, .1))), g, 1.5), 0.)); g += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; g = max(g, 0.); gl_FragColor = vec4(g, max(g.r, max(g.g, g.b))); }`,
      { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
    this.mesh = new THREE.Mesh(quad, this.blur); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh); this.cam = new THREE.Camera(); this.t = [];
  }
  size(w, h) {
    this.free(); this.w = w; this.h = h;
    this.copy = new THREE.FramebufferTexture(w, h); this.copy.minFilter = this.copy.magFilter = THREE.LinearFilter;
    this.t = [2, 4, 8].map(d => [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w / d)), Math.max(1, Math.round(h / d)), { type: THREE.HalfFloatType, depthBuffer: false })));
  }
  free() { if (this.copy) this.copy.dispose(); for (const p of this.t) for (const x of p) x.dispose(); this.t = []; }
  run(r) {
    const auto = r.autoClear; r.autoClear = false; r.copyFramebufferToTexture(this.copy);
    let src = this.copy; this.mesh.material = this.blur; const u = this.blur.uniforms;
    for (const [x, y] of this.t) {
      u.src.value = src; u.step_.value.set(1 / x.width, 0); r.setRenderTarget(x); r.render(this.scene, this.cam);
      u.src.value = x.texture; u.step_.value.set(0, 1 / x.height); r.setRenderTarget(y); r.render(this.scene, this.cam); src = y.texture;
    }
    r.setRenderTarget(null); this.mesh.material = this.mix; ['a', 'b', 'c'].forEach((n, i) => { this.mix.uniforms[n].value = this.t[i][1].texture; });
    r.render(this.scene, this.cam); r.autoClear = auto;
  }
}

export class ArchStage {
  constructor(canvas, o = {}) {
    this.c = canvas; this.padTop = o.padTop || 0; this.padBottom = o.padBottom || 0;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!o.still });
    this.still = !!o.still;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400); this.bloom = new Bloom();
    const floor = new THREE.GridHelper(160, 80, 0x8f9a7c, 0x8f9a7c);
    floor.material.transparent = true; floor.material.opacity = 0.06; floor.material.depthWrite = false; floor.position.set(20, -5.2, 0);
    this.scene.add(floor); this.scene.fog = new THREE.FogExp2(0x1b2016, HAZE.value);
    this.pool = Array.from({ length: 24 }, () => { const s = glow(INK.flow, 0.75); s.visible = false; this.scene.add(s); return s; });
    this.user = { az: 0, el: 0, zoom: 1, x: 0, y: 0 }; this.now = null;
    this.t = 0; this.playing = false; this.listeners = []; this.picks = [];
    this._loop = this._loop.bind(this);
    this.ro = new ResizeObserver(() => this._resize()); this.ro.observe(canvas);
    this._pointer(); this._resize(); requestAnimationFrame(this._loop);
  }
  load(view) {
    if (this.view) { this.scene.remove(this.view.group); this.view.group.traverse(m => { m.geometry && m.geometry !== UNIT && m.geometry !== UNIT_E && m.geometry.dispose(); }); }
    this.view = view; this.scene.add(view.group); this.steps = view.steps; this.K = view.steps.length;
    let s = 0; this.starts = view.steps.map(x => { const a = s; s += x.dur; return a; }); this.duration = s;
    this.user = { az: 0, el: 0, zoom: 1, x: 0, y: 0 }; this.now = null; this.setT(0);
  }
  index() { const s = this.t * this.duration; let k = this.K - 1; while (k > 0 && s < this.starts[k] - 1e-9) k--; return k; }
  done() { return this.index() + 1; }
  goto(k) { this.setT((this.starts[Math.max(0, Math.min(this.K - 1, k))] + 1e-6) / this.duration); }
  setT(t) { this.t = Math.max(0, Math.min(1, t)); this.draw(true); this._emit(); }
  play() { if (this.t >= 1) this.t = 0; this.playing = true; this._emit(); }
  pause() { this.playing = false; this._emit(); }
  on(f) { this.listeners.push(f); }
  _emit() { for (const f of this.listeners) f(this); }
  pulse(p, size = 0.75, color = INK.flow) {
    const s = this.pool.find(x => !x.visible); if (!s) return;
    s.visible = true; s.position.set(...p); s.scale.set(size, size, 1); s.material.color.set(color);
  }
  _resize() {
    const b = this.c.parentElement ? this.c.parentElement.getBoundingClientRect() : this.c.getBoundingClientRect();
    this.W = Math.max(1, b.width); this.H = Math.max(1, b.height);
    this.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); this.r.setSize(this.W, this.H, false);
    this.bloom.size(this.c.width, this.c.height);
    this.cam.aspect = this.W / this.H;
    this.cam.setViewOffset(this.W, this.H, 0, (this.padBottom - this.padTop) / 2, this.W, this.H);
    this.draw(true);
  }
  _pointer() {
    const c = this.c; let d = null;
    c.style.touchAction = 'pan-y'; c.style.cursor = 'grab';
    c.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey, moved: 0 }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => {
      if (!d) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.moved += Math.abs(dx) + Math.abs(dy);
      if (d.moved < 4) return;
      if (d.pan) { const k = (this.now ? this.now.dist : 20) * TAN * 2 / this.H; this.user.x -= dx * k; this.user.y += dy * k; }
      else { this.user.az -= dx * 0.005; this.user.el = Math.max(-0.5, Math.min(1.1, this.user.el + dy * 0.004)); }
      this.draw();
    });
    c.addEventListener('pointerup', e => { if (d && d.moved < 4) this._pick(e); d = null; });
    c.addEventListener('pointercancel', () => { d = null; });
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('dblclick', () => { this.user = { az: 0, el: 0, zoom: 1, x: 0, y: 0 }; });
    c.addEventListener('wheel', e => {
      if (!e.ctrlKey && !this.wheelZoom) return;
      e.preventDefault(); this.user.zoom = Math.max(0.25, Math.min(3, this.user.zoom * Math.exp(e.deltaY * (e.ctrlKey ? 0.008 : 0.0012)))); this.draw();
    }, { passive: false });
  }
  _pick(e) {
    const b = this.c.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam);
    let best = null;
    for (const p of this.view.picks) for (const hit of ray.intersectObject(p.obj, true))
      if (hit.object.isMesh && hit.object.visible && (!best || hit.distance < best.d)) best = { d: hit.distance, p };
    if (this.onpick) this.onpick(best ? best.p : null);
  }
  _loop(now) {
    if (this.c.isConnected) this._seen = true;
    else if (this._seen) { this.ro.disconnect(); this.bloom.free(); this.r.dispose(); this.r.forceContextLoss(); return; }
    const dt = this._last ? Math.min(0.1, (now - this._last) / 1000) : 0; this._last = now;
    if (this.playing) {
      this.t = Math.min(1, this.t + dt / this.duration);
      if (this.t >= 1) this.playing = false;
      this._emit();
    }
    if (this._seen && this.view) this.draw(false, dt);
    requestAnimationFrame(this._loop);
  }
  draw(snap, dt = 0.016) {
    if (!this.view) return;
    for (const s of this.pool) s.visible = false;
    const k = this.index(), step = this.steps[k], u = Math.min(1, (this.t * this.duration - this.starts[k]) / step.dur);
    this.view.draw(k, u, this);
    const w = step.cam, aspect = this.W / this.H, free = this.H / Math.max(80, this.H - this.padTop - this.padBottom);
    const dist = Math.max(w.w / (2 * TAN * aspect) * 1.06, w.h * free / (2 * TAN));
    const want = { x: w.x, y: w.y, z: w.z, az: w.az, el: w.el, dist }, f = snap === true || this.still || !this.now ? 1 : 1 - Math.exp(-dt * 3.6);
    if (!this.now) this.now = { ...want }; else for (const i in want) this.now[i] += (want[i] - this.now[i]) * f;
    const n = this.now, U = this.user, az = n.az + U.az, el = Math.max(-0.2, Math.min(1.45, n.el + U.el)), D = n.dist * U.zoom;
    const tx = n.x + U.x * Math.cos(az), ty = n.y + U.y, tz = n.z - U.x * Math.sin(az);
    this.cam.position.set(tx + D * Math.cos(el) * Math.sin(az), ty + D * Math.sin(el), tz + D * Math.cos(el) * Math.cos(az));
    this.cam.lookAt(tx, ty, tz); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    const v = new THREE.Vector3(), unit = 2 * TAN / this.H;
    this.view.group.updateMatrixWorld(true);
    this.view.group.traverse(s => {
      if (!s.userData.label) return;
      const z = -s.getWorldPosition(v).applyMatrix4(this.cam.matrixWorldInverse).z, p = s.parent.getWorldScale(new THREE.Vector3());
      s.visible = s.userData.show !== false && !(s.userData.row && ROW / (unit * z) < 8) && !(s.userData.room && s.userData.room / (unit * z) < 22) && !(s.userData.fit && s.userData.fit * p.x / (unit * z) < s.userData.w * 0.8);
      s.scale.set(s.userData.w * unit * z / p.x, s.userData.h * unit * z / p.y, 1);
    });
    RES.value.set(this.c.width, this.c.height); DPR.value = this.r.getPixelRatio();
    this.cam.layers.set(0); this.r.render(this.scene, this.cam); this.bloom.run(this.r);
    this.r.autoClear = false; this.cam.layers.set(1); this.r.render(this.scene, this.cam); this.r.autoClear = true;
  }
}
