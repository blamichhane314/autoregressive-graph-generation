
const TINT = {
  group: ['#d9b985', '#6fb3ad', '#a9b08f', '#c98f6b', '#b9a7c9'],
  el: { C: '#efe8da', N: '#6fb3ad', O: '#d0876a', F: '#a9b08f', S: '#d9b985', Cl: '#a9b08f' },
};

export class BuildStage {
  constructor(canvas, opts = {}) {
    this.c = canvas;
    this.g = canvas.getContext('2d');
    this.night = opts.night !== false;
    this.ghost = opts.ghost ?? 0.07;
    this.spin = opts.spin ?? 0.05;
    this.yaw = opts.yaw ?? 0.6;
    this.yaw0 = this.yaw;
    this.rock = opts.rock ?? 0;
    this.pitch = opts.pitch ?? 0.28;
    this.t = 0;
    this.playing = false;
    this.duration = opts.duration ?? 14;
    this.padTop = opts.padTop ?? 0;
    this.padBottom = opts.padBottom ?? 0;
    this.listeners = [];
    this._last = 0;
    this._loop = this._loop.bind(this);
    new ResizeObserver(() => this._resize()).observe(canvas);
    this._resize();
    requestAnimationFrame(this._loop);
  }

  load(graph, run) {
    this.graph = graph;
    if (graph.kind === 'molecule' && !this.rock) { this.rock = 0.45; this.yaw0 = 0; this.yaw = 0; this.pitch = 0.18; }
    if (graph.kind === 'grid' && !graph.turn && !this.rock) { this.rock = 0.3; this.yaw0 = 0; this.yaw = 0; this.pitch = 0.2; }
    if (run.seconds) this.duration = run.seconds;
    this.zoom = graph.kind === 'sbm' || graph.kind === 'grid' ? 1.3 : 1;
    if (graph.kind === 'sbm' && this.ghost > 0.045) this.ghost = 0.045;
    this.run = run;
    const K = run.steps.length;
    this.K = K;
    this.nodeAt = new Array(graph.n).fill(K);
    this.edgeAt = new Map();
    run.steps.forEach((s, k) => {
      for (const v of s.nodes) this.nodeAt[v] = Math.min(this.nodeAt[v], k);
      for (const [u, v] of s.edges) {
        const key = u + '-' + v;
        if (!this.edgeAt.has(key)) this.edgeAt.set(key, k);
        this.nodeAt[u] = Math.min(this.nodeAt[u], k);
        this.nodeAt[v] = Math.min(this.nodeAt[v], k);
      }
    });
    this.color = run.plain && graph.kind === 'molecule' ? graph.el.map(() => TINT.el.C)
      : graph.kind === 'molecule'
      ? graph.el.map(e => TINT.el[e] || TINT.el.C)
      : graph.group.map(g => TINT.group[g % TINT.group.length]);
    this.draw();
    this._emit();
  }

  done() { return Math.min(this.K, Math.floor(this.t * this.K + 1e-9)); }

  setT(t) {
    this.t = Math.max(0, Math.min(1, t));
    this.draw();
    this._emit();
  }

  play() { if (this.t >= 1) this.t = 0; this.playing = true; this._emit(); }
  pause() { this.playing = false; this._emit(); }
  on(fn) { this.listeners.push(fn); }
  _emit() { for (const fn of this.listeners) fn(this); }

  _resize() {
    const r = this.c.getBoundingClientRect();
    const d = Math.min(2, window.devicePixelRatio || 1);
    this.W = Math.max(1, r.width); this.H = Math.max(1, r.height);
    this.c.width = Math.round(this.W * d); this.c.height = Math.round(this.H * d);
    this.g.setTransform(d, 0, 0, d, 0, 0);
    this.draw();
  }

  _loop(now) {
    if (this.c.isConnected) this._seen = true;
    else if (this._seen) return;
    const dt = this._last ? Math.min(0.1, (now - this._last) / 1000) : 0;
    this._last = now;
    this.clock = (this.clock || 0) + dt;
    if (this.rock) this.yaw = this.yaw0 + this.rock * Math.sin(this.clock * 0.35);
    else this.yaw += this.spin * dt;
    if (this.playing) {
      const before = this.done();
      this.t = Math.min(1, this.t + dt / this.duration);
      if (this.t >= 1) this.playing = false;
      if (this.done() !== before || !this.playing) this._emit();
    }
    if (this.graph) this.draw();
    requestAnimationFrame(this._loop);
  }

  project(p) {
    const [x0, y0, z0] = p;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const x1 = x0 * cy - z0 * sy, z1 = x0 * sy + z0 * cy;
    const y1 = y0 * cp - z1 * sp, z2 = y0 * sp + z1 * cp;
    const f = 3.2 / (3.2 + z2);
    const top = this.padTop, bot = this.padBottom;
    const h = this.H - top - bot;
    const s = Math.min(this.W * 0.9, h) * 0.5 * (this.zoom || 1);
    return [this.W / 2 + x1 * s * f, top + h / 2 + y1 * s * f, z2, f];
  }

  draw() {
    const g = this.g, G = this.graph;
    if (!G) return;
    g.clearRect(0, 0, this.W, this.H);
    const k = this.done();
    const P = G.pos.map(p => this.project(p));
    const ink = this.night ? '246,243,236' : '42,33,16';
    const lw = G.kind === 'molecule' ? 1.6 : 0.9;

    const edges = G.edges.map(([u, v]) => {
      const at = this.edgeAt.get(u + '-' + v);
      return { u, v, at, z: (P[u][2] + P[v][2]) / 2 };
    }).sort((a, b) => b.z - a.z);
    for (const e of edges) {
      const a = P[e.u], b = P[e.v];
      const shown = e.at < k;
      const fresh = e.at === k - 1;
      const depth = 0.55 + 0.45 * (a[3] + b[3]) / 2;
      if (!shown) {
        if (!this.ghost) continue;
        g.strokeStyle = `rgba(${ink},${this.ghost * depth})`;
        g.lineWidth = 0.6;
      } else {
        const same = G.kind !== 'molecule' && G.group[e.u] === G.group[e.v];
        const col = fresh ? (this.night ? '227,194,122' : '154,116,40')
          : same ? hex(this.color[e.u]) : ink;
        const alpha = fresh ? 0.95 : (same ? 0.42 : 0.22) * depth + (this.night ? 0.06 : 0.1);
        g.strokeStyle = `rgba(${col},${alpha})`;
        g.lineWidth = fresh ? lw + 0.8 : lw;
      }
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      if (shown && G.kind === 'molecule' && !this.run.plain && G.bond[`${e.u}-${e.v}`] === 2) {
        const dx = b[1] - a[1], dy = a[0] - b[0], L = Math.hypot(dx, dy) || 1, o = 2.6;
        g.beginPath(); g.moveTo(a[0] + dx / L * o, a[1] + dy / L * o); g.lineTo(b[0] + dx / L * o, b[1] + dy / L * o); g.stroke();
      }
    }

    const order = [...P.keys()].sort((a, b) => P[b][2] - P[a][2]);
    const focus = k > 0 ? [].concat(this.run.steps[k - 1].focus ?? []) : [];
    const span = k > 0 && this.run.steps[k - 1].span, asked = v => span && v >= span[0] && v < span[1];
    const R = G.kind === 'molecule' ? 5.2 : G.kind === 'grid' ? 3.6 : 3.0;
    for (const v of order) {
      const [x, y, , f] = P[v];
      const at = this.nodeAt[v];
      const shown = at < k, fresh = at === k - 1;
      const r = R * (0.6 + 0.6 * f);
      if (!shown) {
        if (!this.ghost) continue;
        g.fillStyle = `rgba(${ink},${this.ghost * 1.4})`;
        g.beginPath(); g.arc(x, y, r * 0.55, 0, 7); g.fill();
        continue;
      }
      if (this.night) {
        const glow = g.createRadialGradient(x, y, 0, x, y, r * (fresh ? 5 : 3.2));
        glow.addColorStop(0, `rgba(${hex(this.color[v])},${fresh ? 0.55 : 0.22})`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = glow; g.beginPath(); g.arc(x, y, r * (fresh ? 5 : 3.2), 0, 7); g.fill();
      }
      g.fillStyle = fresh ? (this.night ? '#f6efd9' : '#9a7428') : this.color[v];
      if (!this.night && !fresh) g.fillStyle = shade(this.color[v]);
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      if (asked(v)) {
        const yes = this.run.steps[k - 1].yes;
        g.strokeStyle = this.night ? `rgba(227,194,122,${yes ? 0.95 : 0.5})` : `rgba(154,116,40,${yes ? 0.95 : 0.5})`;
        g.lineWidth = 1.2;
        if (!yes) g.setLineDash([2, 2]);
        g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.stroke(); g.setLineDash([]);
      }
      if (focus.includes(v)) {
        g.strokeStyle = this.night ? 'rgba(227,194,122,0.95)' : 'rgba(154,116,40,0.95)';
        g.lineWidth = 1.4;
        g.beginPath(); g.arc(x, y, r + 4.5, 0, 7); g.stroke();
      }
      if (G.kind === 'molecule' && !this.run.plain && G.el[v] !== 'C') {
        g.fillStyle = this.night ? 'rgba(27,32,22,.9)' : 'rgba(248,246,241,.95)';
        g.font = `500 ${Math.round(r * 1.25)}px "Geist Mono", ui-monospace, monospace`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(G.el[v], x, y + 0.5);
      }
    }
  }
}

function hex(h) {
  const n = parseInt(h.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}
function shade(h) {
  const n = parseInt(h.slice(1), 16);
  const f = 0.62;
  const r = Math.round(((n >> 16) & 255) * f), gg = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return `rgb(${r},${gg},${b})`;
}

export function stepWords(graph, run, k) {
  if (k === 0) return 'empty graph';
  const s = run.steps[k - 1];
  return s.say || '';
}
