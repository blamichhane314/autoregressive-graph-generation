import { THREE, ROW, DIM, TH, INK, ease, part, face, wire, stroke, Lines, label, segs, Sheet, RowLink, Plate, ICON, AttentionMap, Bead, Path, Rays, look } from './arch-kit.js?v=4';

const N = v => v.toLocaleString('en-US');
const POS = { v1: [-1.35, 0.85], v2: [0, 0.85], v3: [1.35, 0.85], v4: [-1.35, -0.6], v5: [0, -0.6] };

const READ = [null, { node: 'v1' }, { node: 'v2', edge: ['v1', 'v2'] }, { node: 'v3', edge: ['v2', 'v3'] }, { lift: 1 }, { node: 'v5' },
  { open: 1 }, { edge: ['v5', 'v2'] }, { open: 0 }, { node: 'v4', edge: ['v5', 'v4'] }, { end: 1 }];
const MEANS = [null, 'node 1', 'node 2, joined to node 1', 'node 3, joined to node 2', 'the trail breaks', 'node 4, not joined to node 3',
  'earlier neighbors of node 4 follow', 'node 4 is joined to node 2', 'the neighbor list ends', 'node 5, joined to node 4', 'the graph is complete'];

const line = (a, b, color, opacity) => new Lines(segs([...a, ...b]), stroke(color, opacity, 2.4));
const at = (obj, x, y = 0, z = 0) => { obj.position.set(x, y, z); return obj; };
const isNode = t => /^\d+$/.test(t);

function tokenCell(color) {
  const g = new THREE.Group(), geo = new THREE.BoxGeometry(0.42, ROW * 0.84, 0.06);
  g.add(new THREE.Mesh(geo, face(color, 1, THREE.FrontSide)), new Lines(new THREE.EdgesGeometry(geo), wire(color, 1, 1.4)));
  g.set = v => { g.visible = v > 0; g.children[0].material.opacity = 0.3 * v; g.children[1].material.opacity = 0.9 * v; };
  return g;
}

function wholeScene(S, sampling, wide) {
  const E = S.example, T = S.T, g = new THREE.Group(), picks = [], tok = E.tokens;
  const add = (...o) => { g.add(...o); return o[0]; };
  const tag = (text, pos, o) => add(label(text, pos, o));
  const pick = (obj, title, text, shape, src) => picks.push({ obj, title, text, shape, src });
  const rowY = i => T * ROW / 2 - (i + 0.5) * ROW;
  const X = sampling ? (wide ? { tok: 0, table: 2.9, emb: 5.4 } : { tok: 0, table: 2.1, emb: 3.9 }) : { graph: 0, tok: 3.7, table: 6.5, emb: 8.8 };
  const gap = sampling && !wide ? 1.05 : 1.7, lx = l => X.emb + l * gap;
  X.norm = lx(12) + gap * 0.47; X.out = X.norm + (sampling ? 1.7 : 2.4); X.next = X.out + (sampling ? 1.7 : 2.0);
  const far = [];

  const graph = add(sampling ? at(new THREE.Group(), (X.tok + X.next) / 2, 4.75) : at(new THREE.Group(), X.graph, 0.35)), nodes = {}, edges = {};
  for (const [a, b] of E.edges) { const p = [...POS[a], 0], q = [...POS[b], 0]; edges[a + b] = edges[b + a] = line(p, q, INK.line, 0.5); graph.add(edges[a + b]); }
  for (const v of E.nodes) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshBasicMaterial({ color: INK.node, transparent: true }));
    const off = v === 'v5' ? [0.3, 0.2] : [0, 0.26];
    const old = label('v' + v[1], [POS[v][0] + off[0], POS[v][1] + off[1], 0], { px: 12, color: 'rgba(246,243,236,.82)' });
    const num = label(String(E.number[v]), [POS[v][0] + off[0], POS[v][1] + off[1], 0], { px: 14, weight: 500, color: '#f6efd9' });
    at(ball, ...POS[v]); graph.add(ball, old, num); nodes[v] = { ball, old, num };
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.02, 10, 40), new THREE.MeshBasicMaterial({ color: INK.flow })); graph.add(ring); if (sampling) graph.scale.setScalar(1.35);
  pick(graph, 'The graph', sampling ? 'What the tokens drawn so far describe. The code builds the graph once, from the finished sequence. It is the graph of the paper’s Figure 1.'
    : 'The example of the paper’s Figure 1: five nodes, four edges. The numbers are the order in which the trail reaches the nodes. In training, a new random trail is drawn each time a graph is loaded.', null, sampling ? 'Figure 1, p.3; tokenizer.py:126-164' : 'Figure 1, p.3; Algorithm 1, p.5; graph_dataset.py:166-171');

  const cell = (i, x, t) => {
    const color = isNode(t) ? INK.node : INK.special, c = at(tokenCell(color), x, rowY(i));
    const name = label(t, [x, rowY(i), 0], { px: sampling ? 10 : 13, weight: 500, y: 0.5, color: isNode(t) ? '#f6e3bd' : '#bfe6e2' });
    name.userData.row = true; add(c, name); return { c, name };
  };
  const input = tok.slice(0, T).map((t, i) => cell(i, X.tok, t)), output = tok.slice(1).map((t, i) => cell(i, X.next, t));
  const ids = E.ids.slice(0, T).map((id, i) => { const l = tag(String(id), [X.tok + 0.5, rowY(i), 0], { px: 11, x: 0, y: 0.5, color: 'rgba(246,243,236,.82)' }); l.userData.row = true; return l; });
  input.forEach((o, i) => pick(o.c, `Token ${i + 1} of the input`, i ? `“${tok[i]}”: ${MEANS[i]}.` : '“SOS” starts every sequence.', `integer ${E.ids[i]}`, 'Figure 1, p.3; tokenizer.py:13-19, 42'));
  output.forEach((o, i) => pick(o.c, sampling ? `Drawn from row ${i + 1}: “${tok[i + 1]}”` : `Target of row ${i + 1}: “${tok[i + 1]}”`, !sampling ? 'The target of a row is the token that follows it in the sequence.' : i === T - 1 ? 'EOS ends the sequence. No further pass is made.' : 'A random draw, weighted by the probabilities from this row’s scores. It is added to the input.', null, sampling ? 'seq_models.py:286-293' : 'seq_models.py:54, 71-75'));
  tag('tokens', [X.tok, T * ROW / 2 + 0.18, 0], { sans: true });
  tag(sampling ? 'drawn token' : 'next token', [X.next, T * ROW / 2 + 0.18, 0], { sans: true });

  const tH = 4.6, tTop = T * ROW / 2 + 0.3, table = add(at(new THREE.Group(), X.table, tTop - tH / 2)), D = S.d * DIM, rows = [];
  for (let r = 0; r <= S.vocab; r++) { const y = tH / 2 - r * tH / S.vocab; rows.push(0, y, -D / 2, 0, y, D / 2); }
  const ruled = new Lines(segs(rows), stroke(INK.h, 0.3, 0.8));
  const slab = new THREE.Mesh(new THREE.BoxGeometry(0.03, tH, D), face(INK.h, 0.08, THREE.FrontSide));
  table.add(slab, ruled);
  if (sampling) tag('embedding', [X.table, tTop + 0.12, 0], { sans: true }).userData.room = 0.66;
  const tableY = id => tTop - (id + 0.5) * tH / S.vocab;
  far.push(tag(`table ${S.vocab} × ${S.d}`, [X.table, tTop + 0.12, 0]));
  pick(table, 'Embedding table', `One row of ${S.d} numbers for each of the ${S.vocab} tokens: ${S.special.length} special tokens and ${S.maxNodes} node numbers, the most nodes in an SBM graph. A token is replaced by its row.`,
    `${N(S.vocab * S.d)} weights`, 'Table 8, p.26; tokenizer.py:58-62; graph_dataset.py:152-155');
  const rays = add(new Rays(120, INK.flow, 0.8));

  const emb = add(at(new Sheet(T, S.d, INK.h), X.emb));
  pick(emb, 'Token vectors', 'One row per token. No position is added here: position enters inside each attention.', `${T} × ${S.d}`, 'modeling_llama.py; appendix A, p.22');
  const layers = [], per = S.perLayer, frame = [];
  for (let l = 1; l <= S.layers; l++) {
    const x = lx(l), att = add(at(new Plate(T, S.d, INK.flow, ICON.mask), x - gap * 0.69)), ff = add(at(new Plate(T, S.d, INK.ff, ICON.text('FF')), x - gap * 0.36));
    const h = add(at(new Sheet(T, S.d, INK.h), x)); att.faint = ff.faint = h.faint = 0.5; const num = tag(String(l), [x - gap * 0.53, T * ROW / 2 + 0.18, 0], { color: 'rgba(246,243,236,.82)' });
    if (l > 1 && l < S.layers) num.userData.room = gap;
    layers.push({ att, ff, h, num });
    pick(att, `Layer ${l}: attention`, `${S.heads} heads. A row takes in the rows above it and itself, never the rows below.`, `${N(4 * S.d * S.d)} weights`, 'appendix E.4, p.27; seq_models.py:181-189; modeling_llama.py, _update_causal_mask');
    pick(ff, `Layer ${l}: feed-forward network`, `Applied to each row alone: ${S.d} numbers to ${N(S.ff)} and back.`, `${N(3 * S.d * S.ff)} weights`, 'seq_models.py:185; modeling_llama.py, LlamaMLP');
    pick(h, `Output of layer ${l}`, 'The same shape as its input. Open “One layer” for the steps inside.', `${T} × ${S.d}`, 'modeling_llama.py, LlamaDecoderLayer');
  }
  const yb = T * ROW / 2 + 0.95;
  for (const [a, b] of [[lx(0) + 0.3, lx(12) + 0.1]]) frame.push(a, yb - 0.12, 0, a, yb, 0, a, yb, 0, b, yb, 0, b, yb, 0, b, yb - 0.12, 0);
  add(new Lines(segs(frame), wire(0xf6f3ec, 0.6, 1.2)));
  tag(`${S.layers} decoder layers`, [(lx(0) + lx(12)) / 2, yb + 0.08, 0], { sans: true, px: 13 });

  const norm = add(at(new Plate(T, S.d, INK.norm, ICON.text('RMS')), X.norm)), normed = at(new Sheet(T, S.d, INK.h), X.norm + 0.35); add(normed);
  pick(norm, 'Last normalization', 'RMSNorm: each row is divided by its root mean square, then scaled by learned weights.', `${S.d} weights`, 'appendix A, p.22; modeling_llama.py, LlamaModel.norm');
  const scores = add(at(new Sheet(T, S.vocab, INK.out), X.out)), head = add(new RowLink(normed, scores, INK.out));
  far.push(tag(`${T} × ${S.vocab}`, [X.out, T * ROW / 2 + 0.18, 0]), tag(`${T} × ${S.d}`, [X.emb, T * ROW / 2 + 0.18, 0]));
  pick(scores, 'Scores', `For each row, one score for each of the ${S.vocab} possible tokens. A softmax turns them into probabilities for the next token.`, `${T} × ${S.vocab}`, 'seq_models.py:266-267');
  pick(head, 'Output layer', 'One linear map, the same for every row. Its weights are separate from the embedding table.', `${N(S.vocab * S.d)} weights, no bias`, 'modeling_llama.py, lm_head');
  const back = new Path([[X.next, -T * ROW / 2 - 0.2, 0], [X.next, -3.35, 0], [X.tok, -3.35, 0], [X.tok, -T * ROW / 2 - 0.2, 0]], INK.flow);
  const backTag = sampling && tag('added to the input', [(X.tok + X.next) / 2, -3.25, 0], { sans: true, color: 'rgba(246,243,236,.82)' });
  if (sampling) add(back);

  const showGraph = (m, f, ghost) => {
    const seen = {}, joined = {}; let here = null, open = false;
    for (let i = 1; i <= m; i++) {
      const r = READ[i], now = i === m ? f : 1;
      if (r.node) { seen[r.node] = now; here = r.node; }
      if (r.edge) joined[r.edge.join('')] = joined[[...r.edge].reverse().join('')] = { now, fresh: i === m };
      if (r.lift || r.end) here = null;
      if ('open' in r) open = !!r.open;
    }
    for (const v of E.nodes) {
      const s = seen[v] || 0, o = nodes[v];
      o.ball.visible = ghost || s > 0; o.ball.material.opacity = ghost ? 0.32 + 0.68 * s : s;
      o.old.userData.show = ghost && s < 0.5; o.num.userData.show = s >= 0.5;
    }
    for (const [a, b] of E.edges) {
      const j = joined[a + b], e = edges[a + b]; e.visible = ghost || !!j;
      e.material.opacity = j ? 0.95 * (ghost ? Math.max(0.3, j.now) : j.now) : 0.28; e.material.color.set(j ? (j.fresh && f < 1 ? INK.flow : INK.node) : INK.line);
    }
    ring.visible = !!here && !(m >= tok.length - 1 && f >= 1); if (here) ring.position.set(...POS[here], 0);
    ring.material.color.set(open ? INK.special : INK.flow);
  };

  const reach = (x, n, live) => {
    const v = a => part(x, a - 0.5, a + 0.1);
    emb.set(v(X.emb), live && Math.abs(x - X.emb) < 0.6, n);
    layers.forEach((o, i) => {
      const a = lx(i + 1), on = live && x > a - gap * 0.88 && x < a + 0.2;
      o.att.set(v(a - gap * 0.69), on && x < a - gap * 0.45); o.ff.set(v(a - gap * 0.36), on && x >= a - gap * 0.45); o.h.set(v(a), on && x > a - 0.3, n);
    });
    norm.set(v(X.norm), live && Math.abs(x - X.norm) < 0.4); normed.set(v(X.norm + 0.35), false, n);
    head.set(v(X.out), live && x > X.norm + 0.4 && x < X.out); scores.set(v(X.out), live && Math.abs(x - X.out) < 0.5, n);
  };
  const readRows = (l, i, strength) => { if (strength > 0.02) for (let j = 0; j <= i; j++) rays.ray([lx(l - 1) + 0.03, rowY(j), 0], [lx(l) - gap * 0.69, rowY(i), 0]); };
  const lookup = (n0, n1, u, st) => {
    for (let i = n0; i < n1; i++) {
      const a = [X.tok + 0.2, rowY(i), 0], b = [X.table, tableY(E.ids[i]), 0], c = [X.emb, rowY(i), 0];
      if (u < 0.5) rays.ray(a, b.map((q, j) => a[j] + (q - a[j]) * part(u, 0, 0.45))); else { rays.ray(a, b); rays.ray(b, c.map((q, j) => b[j] + (q - b[j]) * part(u, 0.5, 0.95))); }
      st.pulse(u < 0.5 ? b.map((q, j) => a[j] + (q - a[j]) * part(u, 0, 0.45)) : c.map((q, j) => b[j] + (q - b[j]) * part(u, 0.5, 0.95)), 0.3);
    }
  };

  const steps = [], on = (dur, say, sub, cam, draw) => steps.push({ dur, say, sub, cam, draw });
  const whole = look(X.next / 2 - 1.6, -0.4, 39, 6.5, -0.36, 0.24);
  if (!sampling) {
    on(6.5, 'The graph is read along a random trail that breaks where no unvisited neighbor is left', 'Algorithm 1, p.5 · a node’s other earlier neighbors are listed between < and >',
      look(1.7, -0.05, 7.4, 4.4, -0.22, 0.12), (u, st) => {
        const q = 0.25 + u * 9.6, m = Math.min(9, Math.floor(q)), f = m >= 9 ? 1 : ease(part(q - m, 0, 0.6));
        showGraph(m, f, true); input.forEach((o, i) => { const v = i === 0 ? 1 : i < m ? 1 : i === m ? f : 0; o.c.set(v); o.name.userData.show = v > 0.4; });
        ids.forEach(l => { l.userData.show = false; }); reach(-9, T, false); output.forEach(o => { o.c.set(0); o.name.userData.show = false; });
      });
    const ready = out => { showGraph(9, 1, true); input.forEach(o => { o.c.set(1); o.name.userData.show = true; }); ids.forEach(l => { l.userData.show = true; }); output.forEach(o => { o.c.set(out); o.name.userData.show = out > 0.4; }); };
    on(2.6, 'Each token is an integer', 'SOS 0 · / 1 · < 2 · > 3 · EOS 4 · padding 5 · node i is 5 + i', look(3.6, 0, 4.6, 4.2, -0.3, 0.14), () => { ready(0); reach(-9, T, false); });
    on(3.6, `Each integer picks a row of the embedding table`, `${S.vocab} × ${S.d} table · ${N(S.vocab * S.d)} weights · ${T} tokens give a ${T} × ${S.d} matrix`,
      look(6.4, -0.6, 7.0, 6.0, -0.62, 0.2), (u, st) => { ready(0); lookup(0, T, u, st); reach(u > 0.9 ? X.emb : -9, T, true); emb.set(part(u, 0.8, 1), true); });
    for (let l = 1; l <= S.layers; l++) on(l === 1 ? 3.6 : 0.62, l === 1 ? 'Layer 1: attention across the rows, then a feed-forward network on each row' : `Layer ${l}: the same structure, its own weights`,
      `${T} × ${S.d} · ${N(per)} weights · RMSNorm before and residual sum after each part`, look(lx(l) - 0.6, 0, l === 1 ? 5.4 : 7.6, 4.6, -0.72, 0.24), (u, st) => {
        ready(0); const x = lx(l - 1) + (lx(l) - lx(l - 1)) * u; reach(x, T, true); if (u < 0.5) for (let i = 0; i < T; i++) readRows(l, i, 1); for (let i = 0; i < T; i++) st.pulse([x, rowY(i), 0], 0.5);
      });
    on(1.1, 'A last normalization', `RMSNorm · ${S.d} weights`, look(X.norm + 0.6, 0, 6.5, 4.6, -0.68, 0.24), (u, st) => { ready(0); const x = lx(12) + (X.norm + 0.35 - lx(12)) * u; reach(x, T, true); for (let i = 0; i < T; i++) st.pulse([x, rowY(i), 0], 0.5); });
    on(2.6, `The output layer gives each row ${S.vocab} scores, one for each possible token`, `${T} × ${S.d} → ${T} × ${S.vocab} · ${N(S.vocab * S.d)} weights, separate from the embedding table`,
      look(X.norm + 1.7, 0, 6.4, 4.6, -0.66, 0.24), (u, st) => { ready(0); reach(X.norm + 0.45 + (X.out - X.norm - 0.4) * u, T, true); for (let i = 0; i < T; i++) st.pulse(head.at(u, i), 0.5); });
    on(4.2, 'Training: every row is scored on the token that comes next', 'softmax, then cross-entropy, averaged over the batch · row 4 has read SOS 1 2 3, its target is /',
      look(X.out + 1.0, 0, 5.2, 4.4, -0.4, 0.16), (u, st) => {
        ready(ease(part(u, 0.1, 0.4))); reach(99, T, false); const i = Math.min(T - 1, Math.floor(part(u, 0.35, 0.98) * T));
        if (u > 0.35) { scores.light(i, i, 0.75); st.pulse([X.next, rowY(i), 0], 0.9); rays.ray([X.out, rowY(i), 0], [X.next - 0.2, rowY(i), 0]); }
      });
    on(5, `The whole network: LLaMA with ${S.layers} layers`, `${N(S.total)} weights · row i depends on tokens 1 to i only`, whole, () => { ready(1); reach(99, T, false); });
  } else {
    for (let n = 1; n <= T; n++) {
      const last = n === T;
      on(n === 1 ? 5.2 : n < 4 ? 3.8 : 2.9, `Pass ${n}: after ${tok.slice(0, n).join(' ')} the token ${tok[n]} is drawn: ${MEANS[n]}`,
        `drawn from the ${S.sample.topK} highest-scoring tokens · temperature ${S.sample.temperature.toFixed(1)} (SBM, Table 10, p.28)`,
        look((X.tok + X.next) / 2 - (wide ? 0.9 : 0), 1.25, X.next + (wide ? 4.6 : 2.2), 11.4, -0.24, 0.16), (u, st) => {
          const arrive = last ? 0 : ease(part(u, 0.94, 1));
          input.forEach((o, i) => { const v = i < n ? 1 : i === n ? arrive : 0; o.c.set(v); o.name.userData.show = v > 0.5; }); ids.forEach((l, i) => { l.userData.show = i < n; });
          output.forEach((o, i) => { const v = i < n - 1 ? 1 : i === n - 1 ? part(u, 0.64, 0.7) : 0; o.c.set(v); o.name.userData.show = v > 0.5; });
          showGraph(last ? n : u > 0.94 ? n : n - 1, last ? ease(part(u, 0.72, 0.9)) : u > 0.94 ? arrive : 1, false);
          const x = X.emb - 0.6 + (X.out + 0.2 - X.emb + 0.6) * part(u, 0.12, 0.6), i = n - 1, stack = [emb, ...layers.map(o => o.h), normed, scores];
          if (n > 1) reach(99, T, false); else reach(u < 0.12 ? -9 : x, T, false);
          for (const s of stack) { const here = u >= 0.12 && s.position.x <= x; s.set(here || n > 1 ? 1 : 0, false, here ? n : i); }
          if (u < 0.12) lookup(i, n, u / 0.12, st);
          else if (u < 0.6) {
            st.pulse([x, rowY(i), 0], 1.3);
            const l = Math.floor((x - X.emb) / gap) + 1;
            if (l >= 1 && l <= S.layers) readRows(l, i, 1 - part((x - lx(l - 1)) / gap, 0.45, 0.6));
            for (const s of stack) if (s.position.x <= x) s.light(i, i, Math.max(0.25, 1 - (x - s.position.x) / 5));
          } else { scores.light(i, i, 0.8); if (u < 0.7) st.pulse([X.out + (X.next - X.out) * part(u, 0.6, 0.68), rowY(i), 0], 1.1); }
          const b = part(u, 0.7, 0.94); back.visible = backTag.userData.show = !last; back.set(1, b > 0 && b < 1); if (!last && b > 0 && b < 1) st.pulse(back.at(b), 1.5);
        });
    }
  }
  return { group: g, picks, steps, draw: (k, u, st) => { rays.clear(); for (const l of far) l.userData.show = !sampling && k < steps.length - 1; steps[k].draw(u, st); } };
}

function layerScene(S) {
  const T = S.T, d = S.d, g = new THREE.Group(), picks = [], W = Object.fromEntries(S.layer.map(o => [o.id, o]));
  const add = o => { g.add(o); return o; }, rowY = i => T * ROW / 2 - (i + 0.5) * ROW, top = T * ROW / 2;
  const tag = (t, p, o) => add(label(t, p, o));
  const pick = (obj, title, text, shape, src) => picks.push({ obj, title, text, shape, src });
  const HF = 'modeling_llama.py, ', YQ = 3.9;
  const sheet = (n, color, x, y, o) => add(at(new Sheet(T, n, color, o), x, y));

  const h = sheet(d, INK.h, 0, 0), n1 = add(at(new Plate(T, d, INK.norm, ICON.text('RMS')), 0.95)), hn = sheet(d, INK.h, 1.3, 0);
  const heads = { heads: S.heads };
  const q = sheet(d, INK.q, 4.6, YQ, heads), k = sheet(d, INK.k, 4.6, 0, heads), v = sheet(d, INK.v, 4.6, -YQ, heads);
  const lq = add(new RowLink(hn, q, INK.q)), lk = add(new RowLink(hn, k, INK.k)), lv = add(new RowLink(hn, v, INK.v));
  const ropeQ = add(at(new Plate(T, d, INK.act), 5.25, YQ)), ropeK = add(at(new Plate(T, d, INK.act), 5.25, 0));

  const dials = [];
  for (const y0 of [YQ, 0]) for (let i = 0; i < T; i++) {
    const c = new THREE.Group(), r = 0.115, ring = [];
    for (let a = 0; a < 28; a++) { const p = a / 28 * 2 * Math.PI, s = (a + 1) / 28 * 2 * Math.PI; ring.push(0, r * Math.sin(p), r * Math.cos(p), 0, r * Math.sin(s), r * Math.cos(s)); }
    const m = wire(0xf6f3ec, 0.7, 1.2), hand = new Lines(segs([0, 0, 0, 0, 0, r]), wire(INK.flow, 1, 2));
    c.add(new Lines(segs(ring), m), hand); at(c, 5.21, y0 + rowY(i), 0.95); g.add(c); dials.push({ hand, m, i });
  }
  const map = add(at(new AttentionMap(T, S.heads, d * DIM, INK.flow), 8.9, YQ)), mix = sheet(d, INK.v, 12.4, 0, heads), o = sheet(d, INK.h, 15.0, 0), lo = add(new RowLink(mix, o, INK.h));
  const p1 = add(at(new Bead('+', 0xf6f3ec), 16.5)), h1 = sheet(d, INK.h, 17.5, 0);
  const r1 = add(new Path([[0.45, top - 0.2, 0], [0.45, YQ + top + 0.9, 0], [16.5, YQ + top + 0.9, 0], [16.5, 0.25, 0]], INK.h));
  const n2 = add(at(new Plate(T, d, INK.norm, ICON.text('RMS')), 18.45)), hn2 = sheet(d, INK.h, 18.8, 0);
  const YF = 1.95, gate = sheet(S.ff, INK.ff, 22.6, YF), up = sheet(S.ff, INK.ff, 22.6, -YF), lg = add(new RowLink(hn2, gate, INK.ff)), lu = add(new RowLink(hn2, up, INK.ff));
  const silu = add(at(new Plate(T, S.ff, INK.act, ICON.silu), 23.2, YF)), times = add(at(new Bead('×', INK.ff), 24.7)), prod = sheet(S.ff, INK.ff, 25.7, 0);
  const down = sheet(d, INK.h, 29.4, 0), ld = add(new RowLink(prod, down, INK.ff)), p2 = add(at(new Bead('+', 0xf6f3ec), 30.9)), h2 = sheet(d, INK.h, 31.9, 0);
  const r2 = add(new Path([[17.95, top - 0.2, 0], [17.95, YF + top + 0.9, 0], [30.9, YF + top + 0.9, 0], [30.9, 0.25, 0]], INK.h));
  const rays = add(new Rays(60, INK.flow, 0.75)), rays2 = add(new Rays(60, INK.v, 0.85));

  const L = (t, x, y, o) => tag(t, [x, y + 0.14, 0], { sans: true, ...o });
  L('input', 0, top); L('queries', 4.6, YQ + top); L('keys', 4.6, top); L('values', 4.6, -YQ + top);
  L('attention weights', 8.9, YQ + top); L('weighted sum', 12.4, top); L('output', 31.9, top); L('gate', 22.6, YF + top); L('up', 22.6, -YF + top);
  L('residual connection', 11.2, YQ + top + 0.85, { color: 'rgba(246,243,236,.82)' }); L('residual connection', 25.2, YF + top + 0.85, { color: 'rgba(246,243,236,.82)' });
  tag('keys 1 … ' + T, [8.9, YQ - top - 0.12, 0], { y: 1, px: 11, color: 'rgba(246,243,236,.82)' });
  const toks = S.example.tokens.slice(0, T).map((t, i) => { const l = tag(t, [-0.2, rowY(i), d * DIM / 2], { x: 1, y: 0.5, px: 12, weight: 500, chip: 'rgba(20,24,17,.78)', color: isNode(t) ? '#f6e3bd' : '#bfe6e2' }); l.userData.row = true; return l; });

  const proj = (o, l, title, text) => { pick(l, title, text, `${N(o.params)} weights, no bias`, HF + o.module); };
  pick(h, 'Input of the layer', 'One row per token, from the embedding table or from the layer before.', `${T} × ${d}`, HF + 'LlamaDecoderLayer');
  for (const [p, m] of [[n1, 'input_layernorm'], [n2, 'post_attention_layernorm']]) pick(p, 'RMSNorm', 'Each row is divided by the root of its mean square, then multiplied by learned weights, one per column.', `${d} weights`, 'appendix A, p.22; ' + HF + m);
  proj(W.q, lq, 'Query projection', 'One linear map, the same for every row.'); proj(W.k, lk, 'Key projection', 'One linear map, the same for every row.'); proj(W.v, lv, 'Value projection', 'One linear map, the same for every row.');
  for (const [s, t] of [[q, 'Queries'], [k, 'Keys'], [v, 'Values']]) pick(s, t, `Cut along the depth into ${S.heads} heads of ${S.headDim} numbers each.`, `${S.heads} × ${T} × ${S.headDim}`, HF + 'LlamaAttention');
  for (const p of [ropeQ, ropeK]) pick(p, 'Rotary position embedding', `The ${S.headDim} numbers of a head are turned in ${S.headDim / 2} pairs by an angle that grows with the position. The dials show the first pair, one radian per position; the other pairs turn more slowly. Values are not turned.`, 'no weights', 'appendix A, p.22; ' + HF + 'apply_rotary_pos_emb');
  pick(map, 'Attention weights', `In each head: the dot product of the query with each key, divided by √${S.headDim}; keys of later rows are masked; a softmax then makes the row sum to 1. In training each weight is set to 0 with probability 0.5 and the others are doubled (attention dropout, SBM).`, `${S.heads} × ${T} × ${T}`, HF + 'eager_attention_forward (run as sdpa, the same computation); configs/experiment/sbm.yaml');
  pick(mix, 'Weighted sum of the values', 'Row i is the sum of the value rows 1 to i with the attention weights of row i, head by head. The heads are then put side by side.', `${T} × ${d}`, HF + 'eager_attention_forward');
  proj(W.o, lo, 'Output projection', 'Mixes the heads.');
  for (const b of [p1, p2]) pick(b, 'Residual sum', 'The input of the part is added to its output.', `${T} × ${d}`, HF + 'LlamaDecoderLayer');
  proj(W.gate, lg, 'Gate projection', `${d} numbers to ${N(S.ff)}, for each row alone.`); proj(W.up, lu, 'Up projection', `${d} numbers to ${N(S.ff)}, for each row alone.`); proj(W.down, ld, 'Down projection', `${N(S.ff)} numbers back to ${d}.`);
  pick(silu, 'SiLU', 'x times the sigmoid of x, on every number of the gate.', 'no weights', 'SwiGLU, appendix A, p.22; ' + HF + 'LlamaMLP');
  pick(times, 'Product', 'The gate after SiLU times the up projection, number by number.', 'no weights', HF + 'LlamaMLP');
  pick(h2, 'Output of the layer', 'The same shape as the input. The next layer reads it.', `${T} × ${d}`, HF + 'LlamaDecoderLayer');

  const steps = [], parts = [], on = (dur, say, sub, cam, made, draw) => { const i = steps.length; for (const m of made) parts.push([m, i]); steps.push({ dur, say, sub, cam, draw }); };
  const run = (link, u, st) => { for (let i = 0; i < T; i++) st.pulse(link.at(u, i), 0.5); };
  const w = o => `${T} × ${N(o.inp[1])} → ${T} × ${N(o.out[1])} · ${N(o.params)} weights · ${o.module.split('.').pop()}`;
  const az = -0.66, el = 0.24;
  on(2, 'A layer receives one row per token', `${T} × ${d}`, look(0.4, 0, 5, 4.4, -0.6, 0.2), [h]);
  on(1.6, 'RMSNorm rescales each row', `${d} weights`, look(0.8, 0, 5, 4.4, -0.6, 0.2), [n1, hn], (u, st) => { for (let i = 0; i < T; i++) st.pulse([u * 1.3, rowY(i), 0], 0.5); });
  on(1.7, 'Queries', w(W.q), look(3.0, 1.9, 7, 9.2, az, el), [lq, q], (u, st) => run(lq, u, st));
  on(1.4, 'Keys', w(W.k), look(3.0, 1.7, 7, 9.6, az, el), [lk, k], (u, st) => run(lk, u, st));
  on(1.4, 'Values', w(W.v), look(3.0, 0.1, 7, 12.4, az, el), [lv, v], (u, st) => run(lv, u, st));
  on(3.4, 'Queries and keys are turned by an angle that depends on the position', `rotary embedding · ${S.heads} heads of ${S.headDim} numbers, turned in ${S.headDim / 2} pairs · no weights`, look(5.1, 3.75, 3.2, 3.9, -0.95, 0.1), [ropeQ, ropeK], u => { turn = u; });
  on(7.5, '', '', look(7.0, 1.9, 8, 9.8, -0.42, 0.16), [map], (u, st) => {
    const i = Math.min(T - 1, Math.floor(u * T)), f = u * T - i; map.set(0.25 + 0.75 * u, true);
    q.light(i, i, 0.7); k.light(0, i, 0.4); if (f > 0.3 || u >= 1) map.light(i, 0.55);
    rays.ray([5.3, q.y(i), 0], [map.x(0) - ROW / 2, map.y(i), 0]); st.pulse([5.3 + (map.x(0) - 5.45) * part(f, 0, 0.5), q.y(i), 0], 0.8);
    for (let j = 0; j <= i; j++) rays.ray([5.3, k.y(j), 0], [map.x(j), YQ - top, 0]);
  });
  on(6, '', '', look(8.8, 0.1, 10, 12.6, -0.4, 0.16), [mix], (u, st) => {
    const i = Math.min(T - 1, Math.floor(u * T)), f = u * T - i; mix.set(1, true, u >= 1 ? T : i); map.light(i, 0.5); v.light(0, i, 0.4, INK.v); if (f > 0.4 || u >= 1) mix.light(i, i, 0.7);
    for (let j = 0; j <= i; j++) { const a = [4.65, v.y(j), 0], b = [12.36, mix.y(i), 0]; rays2.ray(a, b); st.pulse(a.map((p, c) => p + (b[c] - p) * part(f, 0, 0.6)), 0.45, INK.v); }
    rays.ray([map.x(i) + ROW / 2, map.y(i), 0], [12.36, mix.y(i), 0]);
  });
  on(1.6, 'The heads are put side by side and mixed', w(W.o), look(13.8, 0.3, 6, 4.8, az, el), [lo, o], (u, st) => run(lo, u, st));
  on(2.6, 'The input of the layer is added back', 'residual connection · no weights', look(8.6, 0.9, 20, 12.6, -0.36, 0.16), [r1, p1, h1], (u, st) => { if (u < 0.8) st.pulse(r1.at(u / 0.8), 1.5); if (u < 0.8) st.pulse([15 + 1.5 * u / 0.8, 0, 0], 1.1); h1.set(ease(part(u, 0.75, 1)), u > 0.75); });
  on(1.4, 'A second RMSNorm', `${d} weights`, look(18.2, 0, 5, 4.6, az, el), [n2, hn2], (u, st) => { for (let i = 0; i < T; i++) st.pulse([17.5 + u * 1.3, rowY(i), 0], 0.5); });
  on(2, 'The feed-forward network takes each row to four times its width: the gate', w(W.gate), look(21.0, 0.6, 7.4, 8.6, az, 0.3), [lg, gate], (u, st) => run(lg, u, st));
  on(1.1, 'SiLU on the gate', 'x times sigmoid(x) · no weights', look(22.2, 0.8, 7.4, 8.6, az, 0.3), [silu]);
  on(1.8, 'A second projection of the same size', w(W.up), look(21.4, 0, 8, 9, az, 0.3), [lu, up], (u, st) => run(lu, u, st));
  on(1.8, 'The two are multiplied, number by number', `${T} × ${N(S.ff)} · no weights`, look(24.3, 0, 8.6, 9, az, 0.3), [times, prod], (u, st) => { for (const s of [YF, -YF]) if (u < 0.6) st.pulse([22.7 + 2 * u / 0.6, s * (1 - u / 0.6), 0], 1.3); prod.set(ease(part(u, 0.6, 1)), true); });
  on(1.8, `And brought back to ${d}`, w(W.down), look(27.6, 0, 8, 7.6, az, 0.28), [ld, down], (u, st) => run(ld, u, st));
  on(2.4, 'The input of this part is added back', 'residual connection · no weights', look(25.2, 0.8, 18, 8.6, -0.4, 0.22), [r2, p2, h2], (u, st) => { if (u < 0.8) { st.pulse(r2.at(u / 0.8), 1.5); st.pulse([29.4 + 1.5 * u / 0.8, 0, 0], 1.1); } h2.set(ease(part(u, 0.75, 1)), u > 0.75); });
  on(5, 'One decoder layer', `${N(S.perLayer)} weights · the model has ${S.layers} of them, one after another`, look(16, 0.4, 37, 12, -0.3, 0.24), []);

  const A = steps.findIndex(s => s.say === '');
  Object.defineProperty(steps[A], 'say', { get: () => `Row ${cur + 1}, “${S.example.tokens[cur]}”, is compared with ${cur ? `rows 1 to ${cur + 1}` : 'itself'}; later rows are masked` });
  Object.defineProperty(steps[A], 'sub', { get: () => `${S.heads} heads · softmax of q·k / √${S.headDim} · rows are computed together` });
  Object.defineProperty(steps[A + 1], 'say', { get: () => `Row ${cur + 1} takes the sum of ${cur ? `value rows 1 to ${cur + 1}` : 'value row 1'}, with its attention weights` });
  Object.defineProperty(steps[A + 1], 'sub', { get: () => `${S.heads} × ${T} × ${T} weights and ${S.heads} × ${T} × ${S.headDim} values → ${T} × ${d}` });
  let turn = 0, cur = 0;
  const draw = (step, u, st) => {
    rays.clear(); rays2.clear(); turn = step > 5 ? 1 : 0; cur = step === A || step === A + 1 ? Math.min(T - 1, Math.floor(u * T)) : 0;
    for (const [m, i] of parts) m.set(step > i ? 1 : step === i ? ease(u) : 0, step === i);
    if (steps[step].draw) steps[step].draw(u, st);
    for (const x of dials) { x.hand.rotation.x = -x.i * ease(turn); x.m.opacity = step >= 5 ? 0.75 : 0.2; x.hand.visible = step >= 5; }
  };
  return { group: g, picks, steps, draw };
}

export const VIEWS = [['train', 'Training'], ['sample', 'Sampling'], ['layer', 'One layer']];

export const build = (S, view, wide) => view === 'layer' ? layerScene(S) : wholeScene(S, view === 'sample', wide);
export const NOTE = {
  train: 'The graph and its tokens are the example of the paper’s Figure 1. Sizes are those of the model trained on the SBM graphs. One row is one token.',
  sample: 'The tokens are those of Figure 1, shown as if the model had drawn them; no trained model is run here. Each layer keeps the keys and values of earlier rows, so a pass computes one new row, which still reads the earlier ones.',
  layer: 'The network is LLaMA (paper, p.7). The paper names its parts (p.22); the steps inside a layer follow the Hugging Face code it uses, read in transformers 4.51.3. Depth is to scale: 3,072 numbers are four times as deep as 768. Attention values are not shown, because no trained weights are used here.',
};
