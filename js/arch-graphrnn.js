import { INK, ease, part, Sheet, Fan, Chip, Graph, Bead, Path, Rays, Studio, look } from './arch-kit.js?v=4';

const N = v => v.toLocaleString('en-US'), sum = a => a.reduce((x, y) => x + y, 0);
const BIT = { 0: INK.act, 1: INK.node }, IN = 0xd9b985, G = 0x6fb3ad, E = 0xb9a7e0;
const vec = v => `(${v.join(', ')})`;
const joined = (i, v) => { const a = v.map((b, j) => b ? j + 1 : 0).filter(Boolean); return `node ${i} is joined to node${a.length > 1 ? 's' : ''} ${a.join(' and ')}`; };
const CODE = 'model.py:270-321; main.py:125-131';

function whole(S, wide) {
  const st = new Studio(), P = 5.4, gd = 1.7 / S.h, V = { ...S.example.S, 6: [0, 0, 0, 0, 0] }, cols = [], rays = st.add(new Rays(40, INK.flow, 0.9));
  const ly = l => 1.0 + l * 0.48, ey = l => -1.75 + l * 0.2, seen = i => Object.fromEntries(Object.keys(S.example.nodes).map(v => [v, +v < i ? 1 : 0]));
  const edgesOf = i => Object.fromEntries(S.example.edges.map(([a, b]) => [a + '-' + b, Math.max(+a, +b) < i ? 1 : 0]));
  for (let i = 2; i <= 6; i++) {
    const x = (i - 2) * P, c = { x, i, bits: V[i] }; cols.push(c);
    c.graph = st.add(new Graph(S.example.nodes, S.example.edges, { r: 0.2 }), x - 0.75, 3.75); c.graph.scale.setScalar(0.85);
    c.inp = (i === 2 ? ['SOS'] : V[i - 1]).map((b, j, a) => st.add(new Chip(String(b), BIT[b] ?? INK.special, { w: i === 2 ? 0.5 : 0.3 }), x - 1.75, 1.0 + ((a.length - 1) / 2 - j) * 0.3));
    c.gru = [0, 1, 2, 3].map(l => st.add(new Sheet(1, S.h, G, { dim: gd, row: 0.34 }), x, ly(l)));
    c.start = st.add(new Path([[x + 0.1, ly(3), 0.9], [x + 0.55, ly(3), 0.9], [x + 0.55, -0.45, 0.9], [x - 0.4, -0.45, 0.2], [x - 0.4, ey(0), 0.2]], E));
    c.edge = c.bits.map((_, j) => [0, 1, 2, 3].map(l => st.add(new Sheet(1, S.eh, E, { dim: gd, row: 0.15 }), x - 0.4 + j * 0.86, ey(l))));
    c.out = c.bits.map((b, j) => st.add(new Chip(String(b), BIT[b], { w: 0.34 }), x - 0.4 + j * 0.86, -2.5));
    c.back = c.bits.slice(1).map((_, j) => { const a = x - 0.4 + j * 0.86; return st.add(new Path([[a + 0.17, -2.5, 0], [a + 0.5, -2.5, 0], [a + 0.5, ey(0), 0], [a + 0.83, ey(0), 0]], E)); });
    c.drop = c.bits.map((_, j) => { const a = x - 0.4 + j * 0.86; return st.add(new Path([[a + 0.04, ey(3), 0.1], [a + 0.12, ey(3), 0.22], [a + 0.12, -2.2, 0.22], [a, -2.35, 0.05]], E)); });
    c.carry = c.bits.slice(1).map((_, j) => [0, 1, 2, 3].map(l => st.add(new Path([[x - 0.35 + j * 0.86, ey(l), -0.1], [x + 0.41 + j * 0.86, ey(l), -0.1]], 0x8a7cb5))));
    c.hid = i === 2 ? [] : [0, 1, 2, 3].map(l => st.add(new Path([[x - P + 0.05, ly(l), 0], [x - 0.05, ly(l), 0]], G)));
    c.next = i === 6 ? null : st.add(new Path([[x - 0.4, -2.75, 0], [x - 0.4, -3.1, 0], [x + P - 1.75, -3.1, 0], [x + P - 1.75, 1.0 - i * 0.15 - 0.05, 0]], IN));
    st.tag(i === 6 ? 'end' : `node ${i}`, [x, ly(3) + 0.28, 0], { color: 'rgba(246,243,236,.82)' });
    st.tag(`S${i}`, [x - 0.85, -2.5, 0], { y: 0.5, x: 1 });
    st.pick(c.graph, 'The graph so far', `What has been written so far. The network does not read the graph itself, only the vectors.`, null, 'Figure 1, p.3');
    for (const g of c.gru) st.pick(g, 'Graph-level RNN', `Four GRU layers of ${S.h} numbers each, with linear layers before and after. The state goes to the next node; before the first it is zeros. The same weights are used for every node.`, `${N(S.graphTotal)} weights`, 'section 2.3.2, p.4; appendix A.1, p.10; ' + CODE);
    for (const m of c.edge) for (const g of m) st.pick(g, 'Edge-level RNN', `Four GRU layers of ${S.eh} numbers each, with linear layers before and after. It starts again for every node, from the graph-level RNN.`, `${N(S.edgeTotal)} weights`, 'section 2.3.3, p.4; appendix A.1, p.10; ' + CODE);
    c.out.forEach((o, j) => st.pick(o, i === 6 ? 'End of sequence' : `Entry ${j + 1} of S${i}`, i === 6 ? 'The paper stops at an EOS token. The code is trained to write a vector of zeros there; when sampling it runs for a fixed number of nodes and then removes the nodes without edges.' : `1 if node ${i} is joined to node ${j + 1}. Each entry is drawn with the probability the edge-level RNN gives.`, null, i === 6 ? 'Algorithm 1, p.4; data.py:414-432; train.py:532; utils.py:423-434' : 'Eq. 2, p.3; Eq. 7, p.4; train.py:540-545'));
  }
  const at = i => cols[i - 2], cam = c => look(c.x + 0.7, 0.75, wide ? 13 : 6.8, 9.2, -0.4, 0.12);
  const base = (i, stage) => {
    for (const c of cols) {
      const past = c.i < i, now = c.i === i;
      c.graph.show(past || now ? seen(c.i) : {}, past || now ? edgesOf(c.i) : {});
      const v = past || (now && stage > 0) ? 1 : 0;
      for (const o of c.inp) o.set(past || now ? 1 : 0); for (const g of c.gru) g.set(v); for (const h of c.hid) h.set(v); c.start.set(past || (now && stage > 1) ? 1 : 0);
      for (const m of c.edge) for (const g of m) g.set(past || (now && stage > 1) ? 1 : 0); for (const o of c.out) o.set(past || (now && stage > 1) ? 1 : 0);
      for (const b of [...c.back, ...c.drop, ...c.carry.flat()]) b.set(past || (now && stage > 1) ? 1 : 0); if (c.next) c.next.set(past ? 1 : 0);
    }
    rays.clear();
  };
  for (let i = 2; i <= 6; i++) {
    const c = at(i), who = i === 6 ? 'After node 5' : `Node ${i}`, prev = i === 2 ? 'the start vector' : `S${i - 1}`, n = c.bits.length;
    st.on(i === 2 ? 3.2 : 2.1, `${who}: the graph-level RNN reads ${prev} and updates its state`, `4 GRU layers of ${S.h} · ${N(S.graphTotal)} weights with the linear layers before and after${i === 2 ? ' · in the code the start vector is all ones' : ''}`, cam(c), [], (u, s) => {
      base(i, 0); c.gru.forEach((g, l) => g.set(part(u, 0.25 + l * 0.16, 0.45 + l * 0.16), u > 0.25 + l * 0.16 && u < 0.5 + l * 0.16));
      c.hid.forEach((h, l) => { h.set(1, true); s.pulse(h.at(part(u, 0, 0.3 + l * 0.16)), 0.8, G); });
      for (const o of c.inp) { const p = o.position; rays.ray([p.x + 0.2, p.y, 0], [c.x - 0.05, 1.0, 0]); if (u < 0.35) s.pulse([p.x + (c.x - p.x) * u / 0.35, p.y + (1.0 - p.y) * u / 0.35, 0], 0.6); }
      if (u > 0.35) s.pulse([c.x, ly(0) + (ly(3) - ly(0)) * part(u, 0.35, 0.95), 0], 1.1);
    });
    const k = u => Math.min(n - 1, Math.floor(part(u, 0.18, 1) * n));
    st.on(1 + n * 0.95, u => i === 6 ? 'The edge-level RNN writes S6, one entry at a time' : `The edge-level RNN writes S${i}, one entry at a time: is node ${i} joined to node ${k(u) + 1}?`, `4 GRU layers of ${S.eh} · its lowest layer starts from the graph-level RNN · each drawn entry is the next input`, cam(c), [], (u, s) => {
      base(i, 1); c.start.set(1, u < 0.2); if (u < 0.18) { s.pulse(c.start.at(u / 0.18), 1.2, E); return; }
      const j = k(u), f = part(u, 0.18, 1) * n - j;
      c.edge.forEach((m, q) => m.forEach((g, l) => g.set(q < j ? 1 : q === j ? part(f, 0.1 + l * 0.1, 0.25 + l * 0.1) : 0, q === j && f < 0.6)));
      c.drop.forEach((d, q) => d.set(q < j ? 1 : q === j && f > 0.5 ? 1 : 0, q === j && f > 0.5 && f < 0.75)); c.out.forEach((o, q) => o.set(q < j ? 1 : q === j ? part(f, 0.65, 0.78) : 0, q === j)); c.back.forEach((b, q) => { b.set(q < j ? 1 : 0, q === j - 1 && f < 0.15); if (q === j && f > 0.8) s.pulse(b.at(part(f, 0.8, 1)), 0.7, E); });
      c.carry.forEach((a, q) => a.forEach(b => b.set(q < j ? 1 : 0, q === j - 1 && f < 0.3)));
      const X = c.out[j].position.x; if (f < 0.5) s.pulse([X, ey(0) + (ey(3) - ey(0)) * part(f, 0.1, 0.5), 0], 0.6, E); else if (f < 0.72) s.pulse(c.drop[j].at(part(f, 0.5, 0.72)), 0.6, E);
    });
    st.on(i === 6 ? 3.2 : 1.7, i === 6 ? 'S6 is all zeros: there is no sixth node, and the graph is complete' : `S${i} = ${vec(c.bits)}: ${joined(i, c.bits)}`, i === 6 ? 'the paper stops at an EOS token (Algorithm 1, p.4) · the code runs on and removes nodes without edges' : `S${i} is also the next input`, cam(c), [], (u, s) => {
      base(i, 2); const t = cols[i - 1]; if (!t) return;
      const g = seen(i + 1), e = edgesOf(i + 1), f = { [i]: INK.flow }, v = ease(part(u, 0.1, 0.5)); g[i] = v; for (const [a, b] of S.example.edges) if (Math.max(+a, +b) === i) { e[a + '-' + b] = v; f[a + '-' + b] = INK.flow; }
      t.graph.show(g, e, f); c.next.set(1, true); s.pulse(c.next.at(u), 1.2, IN); for (const o of t.inp) o.set(part(u, 0.8, 1));
    });
  }
  st.on(5, 'The whole model: for every node, the edge-level RNN runs once over the earlier nodes', `${N(S.total)} weights · ${N(S.graphTotal)} for nodes, ${N(S.edgeTotal)} for edges`, look(2 * P - 0.2, 0.6, 4 * P + 6.5, 9.2, -0.34, 0.14), [], () => base(7, 2));
  return st.view();
}

function oneStep(S, wide) {
  const st = new Studio(), dim = 2.4 / S.h, row = 0.4, s4 = S.example.S[4], s5 = S.example.S[5], o = { dim, row }, sm = { dim, row: 0.26 };
  const y0 = -0.4, ly = l => y0 + l * 0.75, top = ly(3), X = 12.4, ex = j => X + j * 3.4, ey = l => -1.6 + l * 0.42;
  const inp = st.add(new Sheet(1, S.M, IN, o), 0, y0), emb = st.add(new Sheet(1, S.emb, IN, o), 2.6, y0), f1 = st.add(new Fan(inp, emb, IN));
  const stack = (z, c) => [0, 1, 2, 3].map(l => st.add(new Sheet(1, S.h, c, o), 5.6, ly(l), z)), old = stack(-3.4, 0x4f7f7b), gru = stack(0, G), later = stack(3.4, 0x4f7f7b);
  const f2 = st.add(new Fan(emb, gru[0], G)), past = old.map((_, l) => st.add(new Path([[5.6, ly(l), -2.1], [5.6, ly(l), -1.3]], G))), go = old.map((_, l) => st.add(new Path([[5.6, ly(l), 1.3], [5.6, ly(l), 2.1]], G)));
  const h64 = st.add(new Sheet(1, S.emb, E, o), 8.2, top), h16 = st.add(new Sheet(1, S.init, E, o), 10.2, top), f3 = st.add(new Fan(gru[3], h64, E)), f4 = st.add(new Fan(h64, h16, E, 40));
  const start = st.add(new Path([[10.25, top, 0], [X, top, 0], [X, top, 0.5], [X, ey(0), 0.5], [X, ey(0), 0.2]], E)), run = [];
  for (let j = 0; j < 4; j++) {
    const x = ex(j), r = { x, a: st.add(new Chip(j ? String(s5[j - 1]) : 'SOS', j ? BIT[s5[j - 1]] : INK.special, { w: j ? 0.34 : 0.5 }), x - 1.7, ey(0)) };
    r.e8 = st.add(new Sheet(1, S.eemb, E, sm), x - 0.8, ey(0)); r.g = [0, 1, 2, 3].map(l => st.add(new Sheet(1, S.eh, E, sm), x, ey(l))); r.o8 = st.add(new Sheet(1, S.eemb, E, sm), x + 0.85, ey(3));
    r.b = st.add(new Chip(String(s5[j]), BIT[s5[j]], { w: 0.34 }), x + 1.7, ey(3)); r.l = [st.add(new Path([[x - 1.45, ey(0), 0], [x - 0.05, ey(0), 0]], E)), st.add(new Path([[x + 0.05, ey(3), 0], [x + 1.5, ey(3), 0]], E))];
    r.h = j < 3 ? [0, 1, 2, 3].map(l => st.add(new Path([[x + 0.05, ey(l), -0.1], [x + 3.35, ey(l), -0.1]], 0x7d70a0))) : []; r.back = j < 3 ? st.add(new Path([[x + 1.7, ey(3) - 0.15, 0], [x + 1.7, ey(0) + 0.15, 0]], E)) : null;
    st.tag(`entry ${j + 1}`, [x, ey(3) + 0.25, 0], { color: 'rgba(246,243,236,.82)' }); run.push(r);
    st.pick(r.b, `Entry ${j + 1} of S5: ${s5[j]}`, `Node 5 ${s5[j] ? 'is' : 'is not'} joined to node ${j + 1}. The last layer gives one number; a sigmoid makes it a probability, and the entry is drawn with it.`, null, 'Eq. 2, p.3; Eq. 7, p.4; appendix A.1, p.10; train.py:540-545');
    st.pick(r.a, j ? `Input: entry ${j}` : 'Start', j ? 'The entry that was just drawn.' : 'For the first entry the code feeds a 1.', '1 number', j ? 'section 2.3.3, p.4; train.py:542' : 'train.py:539');
    for (const g of r.g) st.pick(g, 'Edge-level RNN', 'One GRU layer. Its state goes to the next entry.', `${S.eh} numbers`, 'appendix A.1, p.10; main.py:129-131');
  }
  const L = (t, x, y, z = 0, q) => st.tag(t, [x, y, z], q); L('S4', 0, y0 + 0.3); L(`${S.emb}`, 2.6, y0 + 0.3); L('graph-level RNN', 5.6, top + 0.4); L('state after node 4', 5.6, top + 0.4, -3.4, { color: 'rgba(246,243,236,.82)' }); L('to the next node', 5.6, top + 0.4, 3.4, { color: 'rgba(246,243,236,.82)' }); L(`${S.emb}`, 8.2, top + 0.3); L(`${S.init}`, 10.2, top + 0.3); L('edge-level RNN', ex(1.5), ey(3) + 0.75);
  st.pick(inp, 'The last vector', `S4 = ${vec(s4)} from the step before, filled up with zeros to M = ${S.M} entries, the number used for grids. With breadth-first order, M covers almost all the entries a node needs. The code lists the latest node first.`, `${S.M} numbers`, 'Eq. 9, p.5; appendix A.1, p.10; data.py:185-211');
  st.pick(emb, 'Input layer', 'A linear layer and ReLU.', `${N(S.graph.input)} weights`, 'model.py:279, 309-310');
  for (const [a, t] of [[old, 'State after node 4'], [gru, 'State for node 5'], [later, 'The same state, kept for the next node']]) a.forEach((g, l) => st.pick(g, `${t}, layer ${l + 1}`, 'Each GRU layer reads the layer below it and its own state from the node before.', `${S.h} numbers · ${N(S.graph.gru[l])} weights`, 'Eq. 5, p.4; appendix A.1, p.10'));
  for (const f of [h64, h16]) st.pick(f, 'From the graph-level to the edge-level RNN', 'The paper describes one linear layer that matches the sizes. The code has two with a ReLU between them.', `${N(sum(S.graph.out))} weights`, 'appendix A.1, p.10; model.py:285-289');
  const cg = look(5.4, 0.7, wide ? 12 : 7.5, 6.4, -0.5, 0.24), on = st.on.bind(st);
  on(2.2, `To add node 5, the model reads S4 = ${vec(s4)}`, `filled up with zeros to ${S.M} entries`, look(1.6, 0.2, 6, 5, -0.5, 0.22), [inp]);
  on(1.6, 'A linear layer and ReLU', `${S.M} → ${S.emb} · ${N(S.graph.input)} weights`, look(2.4, 0.3, 6.5, 5.4, -0.5, 0.22), [f1, emb], (u, s) => { for (let i = 0; i < 5; i++) s.pulse(f1.at(u, i), 0.5); });
  on(4.4, 'Four GRU layers, each with its own state from node 4', u => `layer ${Math.min(4, 1 + Math.floor(u * 4))} of 4 · ${S.h} numbers each · ${N(sum(S.graph.gru))} weights`, cg, [], (u, s) => {
    const l = Math.min(3, Math.floor(u * 4)), f = u * 4 - l; gru.forEach((g, q) => g.set(q < l ? 1 : q === l ? part(f, 0.45, 1) : 0, q === l)); past.forEach((p, q) => p.set(q <= l ? 1 : 0, q === l)); f2.set(1, l === 0 && f < 0.5);
    s.pulse([5.6, ly(l), -3.2 + 3.2 * part(f, 0, 0.55)], 1.1, G); if (l) s.pulse([5.6, ly(l - 1) + 0.75 * part(f, 0, 0.55), 0], 0.9); else for (let i = 0; i < 5; i++) s.pulse(f2.at(part(f, 0, 0.55), i), 0.5);
  });
  on(2.2, 'The top layer is brought to the size of the edge-level RNN', `${S.h} → ${S.emb} → ${S.init} · ReLU between · ${N(sum(S.graph.out))} weights`, look(8.2, 1.2, 8, 5.6, -0.5, 0.2), [f3, h64, f4, h16], (u, s) => { for (let i = 0; i < 5; i++) s.pulse(u < 0.5 ? f3.at(u * 2, i) : f4.at(u * 2 - 1, i), 0.5); });
  on(2, 'It becomes the first state of the edge-level RNN’s lowest layer', 'the other three layers start from zeros · train.py:535-537', look(11.2, 0.4, 8, 5.8, -0.4, 0.16), [start], (u, s) => s.pulse(start.at(u), 1.2, E));
  for (let j = 0; j < 4; j++) on(j ? 2.6 : 3.6, u => u < 0.75 ? `Entry ${j + 1}: is node 5 joined to node ${j + 1}?` : `Entry ${j + 1}: ${s5[j]} is drawn, ${s5[j] ? 'an edge' : 'no edge'}`, j ? `input: entry ${j}, ${s5[j - 1]} · the same network, with its state` : `1 → ${S.eemb} → 4 × ${S.eh} → ${S.eemb} → 1 · sigmoid, then a draw · ${N(S.edgeTotal)} weights`, look(ex(j) + 0.1, -0.7, wide ? 9.5 : 6, 4.6, -0.3, 0.12), [], (u, s) => {
    run.forEach((r, q) => { const v = (a, b) => q < j ? 1 : q === j ? part(u, a, b) : 0, w = (a, b) => q === j && u > a && u < b; r.a.set(q ? v(0, 0.08) : v(0, 0.08), w(0, 0.2)); r.l[0].set(v(0.05, 0.2), w(0.05, 0.25)); r.e8.set(v(0.12, 0.25), w(0.1, 0.3)); r.g.forEach((g, l) => g.set(v(0.25 + l * 0.08, 0.35 + l * 0.08), w(0.25 + l * 0.08, 0.4 + l * 0.08))); r.l[1].set(v(0.58, 0.72), w(0.55, 0.75)); r.o8.set(v(0.6, 0.68), w(0.58, 0.75)); r.b.set(v(0.72, 0.8), w(0.72, 1)); if (r.back) r.back.set(v(0.85, 1), w(0.85, 1)); r.h.forEach(h => h.set(v(0.85, 1), w(0.85, 1))); });
    const r = run[j], x = r.x; if (u < 0.25) s.pulse(r.l[0].at(u * 4), 0.7, E); else if (u < 0.57) s.pulse([x, ey(0) + (ey(3) - ey(0)) * part(u, 0.25, 0.57), 0], 0.8, E); else if (u < 0.75) s.pulse(r.l[1].at(part(u, 0.57, 0.75)), 0.7, E); else if (r.back && u > 0.85) { s.pulse(r.back.at(part(u, 0.85, 1)), 0.7, E); r.h.forEach(h => s.pulse(h.at(part(u, 0.85, 1)), 0.4, E)); }
  });
  on(2.8, `S5 = ${vec(s5)}. For the next node the model reads it, with the new state`, 'the edge-level RNN starts again for the next node', look(8.6, 0.4, wide ? 22 : 12, 7, -0.42, 0.24), go, (u, s) => go.forEach((p, l) => s.pulse([5.6, ly(l), 3.4 * u], 1, G)));
  on(5, 'One step of GraphRNN', `${N(S.graphTotal)} weights used for every node, ${N(S.edgeTotal)} for every entry`, look(11, 0.4, wide ? 27 : 24, 7.4, -0.34, 0.24), []);
  st.before.push((k, u) => { old.forEach(g => g.set(0.8)); const L5 = k > 2 ? 1 : 0; if (k !== 2) { gru.forEach(g => g.set(L5)); past.forEach(p => p.set(L5)); f2.set(L5); } const e = st.steps.length - 2; later.forEach(g => g.set(k === e ? ease(part(u, 0.5, 1)) : k > e ? 1 : 0)); if (k < 5 || k > 8) run.forEach(r => { const v = k > 8 ? 1 : 0; [r.a, ...r.l, r.e8, ...r.g, r.o8, r.b, ...r.h, r.back].forEach(m => m && m.set(v)); }); });
  return st.view();
}

function cell(S, wide) {
  const st = new Studio(), dim = 2.4 / S.h, o = { dim, row: 0.42 }, sh = (n, c, x, y) => st.add(new Sheet(1, n, c, o), x, y), Z = 0xa9c07a, R = 0xe39aa8, B = (t, c, x, y) => st.add(new Bead(t, c), x, y);
  const x = sh(S.emb, IN, 0, -2.2), h = sh(S.h, G, 0, 1.4), uh = sh(S.h, G, 4.2, 4.1), r = sh(S.h, R, 4.2, 2.2), z = sh(S.h, Z, 4.2, 0.3), m = B('×', R, 6.8, 3.1), n = sh(S.h, IN, 9.4, -1.7), m1 = B('×', IN, 12.4, -1.7), m2 = B('×', G, 12.4, 2.4), p = B('+', 0xf6f3ec, 14.4, 0.3), h2 = sh(S.h, G, 16.4, 0.3);
  const F = (a, b, c) => st.add(new Fan(a, b, c, 48)), fr = [F(x, r, R), F(h, r, R)], fz = [F(x, z, Z), F(h, z, Z)], fu = F(h, uh, G), fn = F(x, n, IN), P = (a, c) => st.add(new Path(a, c));
  const p1 = P([[4.25, 2.2, 0], [6.8, 2.2, 0], [6.8, 2.9, 0]], R), p2 = P([[4.25, 4.1, 0], [6.8, 4.1, 0], [6.8, 3.3, 0]], G), p3 = P([[7, 3.1, 0], [8, 3.1, 0], [8, -1.6, 0], [9.35, -1.7, 0]], R), p4 = P([[9.45, -1.7, 0], [12.2, -1.7, 0]], IN), pz = P([[4.25, 0.3, 0], [12.4, 0.3, 0]], Z), pa = P([[12.4, 0.3, 0], [12.4, -1.5, 0]], Z), pb = P([[12.4, 0.3, 0], [12.4, 2.2, 0]], Z), p6 = P([[0.05, 1.5, 0.9], [1.2, 5.0, 0.9], [11.4, 5.0, 0.9], [11.4, 2.4, 0], [12.2, 2.4, 0]], G), q1 = P([[12.6, -1.7, 0], [14.4, -1.7, 0], [14.4, 0.1, 0]], IN), q2 = P([[12.6, 2.4, 0], [14.4, 2.4, 0], [14.4, 0.5, 0]], G), p7 = P([[14.6, 0.3, 0], [16.35, 0.3, 0]], G);
  const L = (t, a, dy = 0.3) => st.tag(t, [a.position.x, a.position.y + dy, 0]); L('input x', x); L('old state h', h); L('U h', uh); L('reset gate r', r); L('update gate z', z); L('candidate n', n); L('new state h′', h2); st.tag('1 − z', [12.6, -0.6, 0], { x: 0, y: 0.5 }); st.tag('z', [12.6, 1.3, 0], { x: 0, y: 0.5 });
  const src = 'GRU, p.4; torch.nn.GRU, as called in model.py:280-281', w = N(S.emb * S.h + S.h * S.h + 2 * S.h);
  st.pick(x, 'Input', 'For the lowest layer the 64 numbers of the input layer; for the others the state of the layer below.', `${S.emb} or ${S.h} numbers`, src); st.pick(h, 'Old state', 'This layer’s state from the node before.', `${S.h} numbers`, src);
  st.pick(r, 'Reset gate', 'It scales the old state, after its matrix U, number by number, before the candidate uses it.', `${S.h} numbers between 0 and 1 · ${w} weights`, src); st.pick(z, 'Update gate', 'How much of the old state is kept, number by number. The rest comes from the candidate.', `${S.h} numbers between 0 and 1 · ${w} weights`, src); st.pick(uh, 'Old state, through its matrix', 'U h with its bias.', `${S.h} numbers`, src); st.pick(n, 'Candidate', 'A new state proposed from the input and the scaled old state.', `${S.h} numbers between −1 and 1 · ${w} weights with U`, src); st.pick(h2, 'New state', 'It goes to the layer above and to the next node.', `${S.h} numbers`, src);
  const cam = (a, b, q, e) => look(a, b, wide ? q * 1.25 : q, e, -0.42, 0.14), fly = (fs, s, u) => { for (const f of fs) for (let i = 0; i < 4; i++) s.pulse(f.at(u, i, 4), 0.5); }, bias = 'each gate and the candidate have their own W, U and biases b, c';
  st.on(2.4, 'A GRU layer has an input and its old state', `lowest graph-level layer: ${S.emb} and ${S.h} numbers`, cam(1.4, 0.2, 7, 7.4), [x, h]);
  st.on(2.4, 'The reset gate', `r = σ(W x + b + U h + c) · ${w} weights`, cam(2.6, 0.9, 8, 8.4), [...fr, r], (u, s) => fly(fr, s, u));
  st.on(2.4, 'The update gate', `z = σ(W x + b + U h + c) · ${w} weights · ${bias}`, cam(2.6, 0.9, 8, 8.4), [...fz, z], (u, s) => fly(fz, s, u));
  st.on(4, 'The candidate: the old state goes through a matrix, and the reset gate scales the result', `n = tanh(W x + b + r × (U h + c)) · ${w} weights`, cam(5.2, 1.2, 11, 9), [fu, uh, p1, p2, m, p3, fn, n], (u, s) => { fu.set(1, u < 0.35); uh.set(ease(part(u, 0.2, 0.4)), u < 0.5); if (u < 0.35) fly([fu], s, u / 0.35); else if (u < 0.6) { s.pulse(p1.at(part(u, 0.35, 0.6)), 1, R); s.pulse(p2.at(part(u, 0.35, 0.6)), 1, G); } else { s.pulse(p3.at(part(u, 0.6, 1)), 1.1, R); fly([fn], s, part(u, 0.6, 1)); } n.set(ease(part(u, 0.85, 1)), u > 0.8); });
  st.on(3.8, 'The new state mixes the candidate and the old state', 'h′ = (1 − z) × n + z × h', cam(9.2, 1.4, 14, 9.4), [p4, pz, pa, pb, p6, m1, m2, q1, q2, p, p7, h2], (u, s) => { if (u < 0.3) s.pulse(pz.at(u / 0.3), 1, Z); if (u < 0.5) { s.pulse(p4.at(u * 2), 1, IN); s.pulse(p6.at(u * 2), 1, G); if (u > 0.3) { s.pulse(pa.at(part(u, 0.3, 0.5)), 0.9, Z); s.pulse(pb.at(part(u, 0.3, 0.5)), 0.9, Z); } } else if (u < 0.8) { s.pulse(q1.at(part(u, 0.5, 0.8)), 1, IN); s.pulse(q2.at(part(u, 0.5, 0.8)), 1, G); } else s.pulse(p7.at(part(u, 0.8, 1)), 1.3, G); h2.set(ease(part(u, 0.85, 1)), u > 0.85); });
  st.on(5, 'One GRU layer', `${N(S.graph.gru[0])} weights in the lowest graph-level layer, ${N(S.graph.gru[1])} in the others; ${N(S.edge.gru[0])} and ${N(S.edge.gru[1])} in the edge-level RNN`, cam(8.2, 1.1, 19, 9.8), []);
  return st.view();
}

export const VIEWS = [['whole', 'Whole model'], ['step', 'One step'], ['cell', 'GRU cell']];
export const build = (S, view, wide) => ({ whole, step: oneStep, cell })[view](S, wide);
export const NOTE = {
  whole: 'The graph and the vectors S2 to S5 are those of the paper’s Figure 1, shown as if the model had drawn them; no trained model is run here. Sizes are those of the model for grids. In training the true vectors are the inputs of both networks (p.10). Entries are listed first node first, as in the figure; the code lists the latest node first.',
  step: 'Sizes are those of the model for grids, the code’s default. Depth is to scale: 128 numbers are eight times as deep as 16. Entries are listed first node first, as in the paper’s Figure 1; the code lists the latest node first. The simpler version, GraphRNN-S, has no edge-level RNN: a small network gives all entries at once (p.4).',
  cell: 'The paper names the GRU (p.4) and does not write out its equations; these are the ones PyTorch computes. Values are not shown, because no trained weights are used here.',
};
