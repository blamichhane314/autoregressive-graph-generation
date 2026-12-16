import { INK, ease, part, Sheet, Fan, Cells, Chip, Bead, Path, Rays, Studio, look } from './arch-kit.js?v=4';

const N = v => v.toLocaleString('en-US');
const TOP = 0x6fb3ad, MIX = 0xb9a7e0, BOT = 0xd9b985, ROW = 0x86b3e0, YES = INK.flow, NO = INK.act;
const CODE = 'tree_model.py', id = ([a, b]) => a + '-' + b;
const ask = ([a, b]) => a === b ? `v${a}` : b === a + 1 ? `v${a} or v${b}` : `any of v${a} to v${b}`;
const name = ([a, b]) => a === b ? `v${a}` : b === a + 1 ? `v${a} and v${b}` : `v${a} to v${b}`;

function row(S, wide) {
  const st = new Studio(), dim = 1.5 / S.d, o = { dim, row: 0.24 }, P = (p, c) => st.add(new Path(p, c)), dx = 1.95, yl = [3.6, 1.2, -1.2, -3.1], nodes = {}, turn = s => { s.rotation.y = Math.PI / 2; return s; };
  const make = (a, b, d) => {
    const n = { a, b, d, x: ((a + b) / 2 - (S.cols + 1) / 2) * dx, y: yl[d], leaf: a === b }; nodes[id([a, b])] = n;
    if (n.leaf) return n;
    n.top = turn(st.add(new Sheet(1, S.d, TOP, o), n.x, n.y + 0.5)); n.mix = turn(st.add(new Sheet(1, S.d, MIX, o), n.x, n.y + 0.14)); n.bot = turn(st.add(new Sheet(1, S.d, BOT, o), n.x, n.y - 0.22));
    const m = a + (b - a + 1) / 2 - 1; n.l = make(a, m, d + 1); n.r = make(m + 1, b, d + 1);
    const q = 1.15, enter = c => [c.x, c.y + (c.leaf ? 0.2 : 0.66), 0];
    n.al = P([[n.x - 0.77, n.y + 0.5, 0], [n.x - q, n.y + 0.5, 0], [n.x - q, n.y + 0.05, 0]], TOP); n.cl = st.add(new Chip('LSTM', TOP, { w: 0.56, h: 0.24, px: 10 }), n.x - q, n.y - 0.08); n.pl = P([[n.x - q, n.y - 0.21, 0], enter(n.l)], TOP);
    n.lm = P([[n.x - q + 0.28, n.y - 0.04, 0], [n.x - 0.77, n.y + 0.12, 0]], TOP); n.sm = P(n.l.leaf ? [[n.l.x + 0.3, n.l.y + 0.2, 0], [n.x - 0.3, n.y + 0.02, 0.2]] : [[n.l.x + 0.77, n.l.y - 0.22, 0], [n.x - 0.3, n.y + 0.02, 0.2]], BOT);
    n.ar = P([[n.x + 0.77, n.y + 0.14, 0], [n.x + q, n.y + 0.14, 0], [n.x + q, n.y + 0.05, 0]], MIX); n.cr = st.add(new Chip('LSTM', MIX, { w: 0.56, h: 0.24, px: 10 }), n.x + q, n.y - 0.08); n.pr = P([[n.x + q, n.y - 0.21, 0], enter(n.r)], MIX);
    for (const c of [n.cl, n.cr]) st.pick(c, 'LSTM cell', `It writes the answer into the state: its input is a learned vector for yes or for no. There is one cell for left answers and one for right answers.`, `${N(S.lstm)} weights`, 'Eq. 7, p.4; ' + CODE + ':470, 499');
    st.tag(name([a, b]), [n.x, n.y + 0.72, 0], { color: 'rgba(246,243,236,.82)' });
    st.pick(n.top, `State before ${name([a, b])} is split`, 'It sums up everything decided so far: the rows before, and in this row every part to the left. The question about the left half is asked from it.', `${S.d} numbers, and ${S.d} of cell memory`, 'h^top, section 2.2, p.3, and Eq. 7, p.4; ' + CODE + ':458-470');
    st.pick(n.mix, 'State after the left half', 'An LSTM cell has written the left answer into the state; a tree cell then joins it with the summary of the left half. The question about the right half is asked from it.', `${S.d} numbers · ${N(S.treeCell)} weights in the cell`, 'TreeCell^top, Eq. 7, p.4; ' + CODE + ':482-499');
    st.pick(n.bot, `Summary of ${name([a, b])}`, `The paper joins the summaries of the two halves with a second tree cell. For parts of up to ${S.bits} columns it uses the entries themselves instead, so this part takes ${b - a + 1} of the ${S.bits} places. In the code 1 is an edge, −1 is none and 0 fills up; the paper fills with −1 and writes none as 0.`, `${S.d} numbers`, 'h^bot, Eq. 7, p.4; bits compression, section 3.3, p.6; ' + CODE + ':271-284, 507-510');
    return n;
  };
  const root = make(1, S.cols, 0), cells = [];
  for (let c = 1; c <= S.cols; c++) { const x = (c - (S.cols + 1) / 2) * dx, e = S.ones.includes(c), k = { x, e, chip: st.add(new Chip(e ? '1' : '·', e ? BOT : NO, { w: 0.9, h: 0.36 }), x, yl[3]) }; cells.push(k); st.tag(`v${c}`, [x, yl[3] - 0.3, 0], { y: 1, color: 'rgba(246,243,236,.82)' }); st.pick(k.chip, `Entry v${c}`, e ? `Node u is joined to v${c}.` : `Node u is not joined to v${c}. No question is asked about it alone if a larger part is already known to be empty.`, null, 'Figure 2, p.4'); }
  st.tag('node u', [cells[0].x - 0.85, yl[3], 0], { x: 1, y: 0.5 });
  const hist = turn(st.add(new Sheet(1, S.d, ROW, o), root.x - 7.2, root.y + 0.5)), ph = P([[root.x - 6.4, root.y + 0.5, 0], [root.x - 0.8, root.y + 0.5, 0]], ROW); st.tag('rows before u', [root.x - 7.2, root.y + 0.72, 0]);
  st.pick(hist, 'The rows before u', 'One state for all earlier rows. Open “Across rows” for how it is made.', `${S.d} numbers`, 'h^row, Eq. 12, p.4; ' + CODE + ':520-560');
  const ans = st.add(new Chip('yes', YES, { w: 0.8, h: 0.34 }), 0, 0), no = st.add(new Chip('no', NO, { w: 0.8, h: 0.34 }), 0, 0);
  const at = [], acts = S.steps;
  const know = (k, u) => {
    for (const n of Object.values(nodes)) if (!n.leaf) { n.v = { top: 0, mix: 0, bot: 0, pl: 0, pr: 0, al: 0, cl: 0, lm: 0, sm: 0, ar: 0, cr: 0 }; } for (const c of cells) c.v = 0; let hot = null;
    const put = (n, f, i, w = 1) => { const v = i < k ? 1 : i === k ? w : 0; if (v > n.v[f]) n.v[f] = v; };
    acts.forEach((s, i) => {
      if (i > k) return; const n = nodes[id(s.at)], w = ease(part(u, 0.5, 0.95));
      if (s.kind === 'any') put(root, 'top', i, 1);
      if (s.kind === 'left') { for (const f of ['al', 'cl']) put(n, f, i, ease(part(u, 0.4, 0.6))); if (s.yes) { put(n, 'pl', i, w); if (!n.l.leaf) put(n.l, 'top', i, w); } else if (n.l.leaf) cells[n.l.a - 1].v = i < k ? 1 : w; }
      if (s.kind === 'right' || s.kind === 'forced') { for (const f of ['lm', 'sm', 'mix']) put(n, f, i, ease(part(u, 0, 0.3))); for (const f of ['ar', 'cr']) put(n, f, i, ease(part(u, 0.5, 0.65))); if (s.yes) { put(n, 'pr', i, w); if (!n.r.leaf) put(n.r, 'top', i, w); } else for (let c = s.span[0]; c <= s.span[1]; c++) cells[c - 1].v = i < k ? 1 : w; }
      if (s.kind === 'leaf') cells[n.a - 1].v = i < k ? 1 : ease(part(u, 0, 0.5));
      if (s.kind === 'up') put(n, 'bot', i, ease(part(u, 0.2, 0.8))); if (i === k) hot = { s, n };
    });
    return hot;
  };
  const draw = (k, u, s) => {
    const hot = know(Math.min(k, acts.length - 1), k >= acts.length ? 1 : u), on = k < acts.length ? hot : null;
    for (const n of Object.values(nodes)) if (!n.leaf) for (const f of ['top', 'mix', 'bot', 'pl', 'pr', 'al', 'cl', 'lm', 'sm', 'ar', 'cr']) n[f].set(f === 'cl' || f === 'cr' ? Math.max(0.25, n.v[f]) : n.v[f], !!on && on.n === n && ((f === 'top' && (on.s.kind === 'left' || on.s.kind === 'any')) || (f === 'mix' && on.s.kind === 'right') || (f === 'bot' && on.s.kind === 'up')));
    for (const c of cells) c.chip.set(c.v); ans.set(0); no.set(0); hist.set(1); ph.set(1, !!on && on.s.kind === 'any');
    if (!on) return; const { s: a, n } = on, y = n.y;
    if (a.kind === 'any') { s.pulse(ph.at(part(u, 0, 0.45)), 1.2, ROW); ans.position.set(n.x - 1.5, y + 0.95, 0); ans.set(part(u, 0.5, 0.65), true); }
    if (a.kind === 'left' || a.kind === 'right') { const c = a.yes ? ans : no, left = a.kind === 'left'; c.position.set(n.x + (left ? -1.95 : 1.95), y - 0.08, 0); c.set(part(u, 0.35, 0.5), true); if (left) { if (u < 0.5) s.pulse(n.al.at(u * 2), 0.9, TOP); } else if (u < 0.3) { s.pulse(n.lm.at(u / 0.3), 0.8, TOP); s.pulse(n.sm.at(u / 0.3), 0.9, BOT); } else if (u < 0.55) s.pulse(n.ar.at(part(u, 0.3, 0.55)), 0.9, MIX); if (a.yes && u > 0.55) s.pulse((left ? n.pl : n.pr).at(part(u, 0.55, 0.95)), 1, left ? TOP : MIX); }
    if (a.kind === 'forced') { if (u < 0.35) s.pulse(n.lm.at(u / 0.35), 0.8, TOP); else if (u < 0.55) s.pulse(n.ar.at(part(u, 0.35, 0.55)), 0.9, MIX); else s.pulse(n.pr.at(part(u, 0.55, 0.95)), 1, MIX); }
    if (a.kind === 'up') { for (let c = a.span[0]; c <= a.span[1]; c++) { const p = [cells[c - 1].x, yl[3] + 0.2, 0], q = [n.x - 0.7, y - 0.22, 0]; s.pulse(p.map((v, i) => v + (q[i] - v) * part(u, 0, 0.7)), 0.45, BOT); } }
  };
  const net = `in the code ${S.d} → ${2 * S.d} → 1, sigmoid · ${N(S.pred)} weights`, full = look(-0.9, 0.1, 19.5, 9.4, -0.16, 0.06);
  const cam = n => wide ? full : look(n.x * 0.9, n.y * 0.55, 8.5, 7.6, -0.16, 0.06);
  for (const s of acts) {
    const n = nodes[id(s.at)], yn = s.yes ? 'yes' : 'no';
    const T = s.kind === 'any' ? [3.4, `Is node u joined to any earlier node? ${yn}`, `the code asks this first, the paper’s Algorithm 1 does not · ${net}`]
      : s.kind === 'left' ? [2.5, `Left half of ${name(s.at)}: is there an edge to ${ask(s.span)}? ${yn}`, `asked from the state · ${net} · then an LSTM cell writes the answer into it`]
      : s.kind === 'right' ? [2.5, `Right half of ${name(s.at)}: is there an edge to ${ask(s.span)}? ${yn}`, 'asked from the state after the left half · then an LSTM cell writes the answer into it']
      : s.kind === 'forced' ? [2.2, `None to the left, so there must be one at ${name(s.span)}`, 'the code takes it without a question; the paper’s Algorithm 1 asks (line 11)']
      : s.kind === 'leaf' ? [1.3, `One column left: an edge to ${name(s.span)}`, 'a leaf of the tree'] : [1.7, `${name(s.span)} ${s.span[1] - s.span[0] === 7 ? 'are summarized: the row is written' : 'are summarized, and the tree goes back up'}`, `up to ${S.bits} columns: the entries themselves, in the code as 1, −1 and 0 · no network`];
    st.on(T[0] + (s.kind === 'left' || s.kind === 'right' ? 0.7 : 0), T[1], T[2], cam(n));
  }
  const asked = acts.filter(s => ['any', 'left', 'right'].includes(s.kind)).length;
  st.on(5, `The row of node u: ${S.ones.length} edges in ${asked} answers`, `${N(S.total)} weights in the released model, the same for every row and every part`, full);
  const v = st.view(); v.draw = (k, u, s) => draw(k, u, s); return v;
}

function rows(S, wide) {
  const st = new Studio(), dim = 2.4 / S.d, o = { dim, row: 0.34 }, P = (p, c) => st.add(new Path(p, c)), n = 6, dy = 0.95, y = i => 2.6 - (i - 1) * dy, strip = [], g = [], pg = [];
  for (let i = 1; i <= 7; i++) { const s = i > 1 ? st.add(new Cells(1, i - 1, i === 7 ? ROW : BOT, { cell: 0.36, thick: 0.08 }), 0, y(i)) : null; strip.push(s); st.tag(`row ${i}`, [-0.55, y(i), (i - 1) * 0.18 + 0.3], { x: 1, y: 0.5 }); if (i < 7) { g.push(st.add(new Sheet(1, S.d, BOT, o), 3.2, y(i))); pg.push(P([[0.15, y(i), 0], [3.1, y(i), 0]], BOT)); } }
  const M = [[[1, 2], 6.2], [[3, 4], 6.2], [[5, 6], 6.2], [[1, 4], 9.2]].map(([r, x]) => ({ r, x, y: (y(r[0]) + y(r[1])) / 2 })), find = r => M.find(m => id(m.r) === id(r));
  for (const m of M) { m.s = st.add(new Sheet(1, S.d, TOP, o), m.x, m.y); const kids = m.r[1] - m.r[0] === 1 ? m.r.map(i => g[i - 1].position) : [find([1, 2]).s.position, find([3, 4]).s.position]; m.p = kids.map(q => P([[q.x + 0.05, q.y, 0], [m.x - 0.05, m.y, 0]], TOP)); st.tag(`rows ${m.r[0]} to ${m.r[1]}`, [m.x, m.y + 0.24, 0]); st.pick(m.s, `Rows ${m.r[0]} to ${m.r[1]}`, 'Two blocks of the same length are merged by a tree cell as soon as the second is there. Each merge happens once.', `${S.d} numbers · ${N(S.treeCell)} weights in the cell`, 'Eq. 11, p.4; Algorithm 2, p.5; ' + CODE + ':173-186'); }
  const sum = st.add(new Sheet(1, S.d, MIX, o), 13, 0.2), a = find([5, 6]), b = find([1, 4]), ps = [P([[a.x + 0.05, a.y, 0], [12.95, 0.1, 0]], MIX), P([[b.x + 0.05, b.y, 0], [12.95, 0.3, 0]], MIX)], plus = st.add(new Bead('+', ROW), 15.2, 0.2), pe = st.add(new Sheet(1, S.d, ROW, o), 15.2, 2.0), pp = [P([[13.05, 0.2, 0], [15, 0.2, 0]], MIX), P([[15.2, 1.8, 0], [15.2, 0.4, 0]], ROW)], h = st.add(new Sheet(1, S.d, TOP, o), 17.4, 0.2), ph = P([[15.4, 0.2, 0], [17.3, 0.2, 0]], TOP), to = P([[17.4, 0, 0], [17.4, y(7) - 0.75, 0], [0, y(7) - 0.75, 0], [0, y(7) - 0.25, 0]], TOP);
  st.tag('all six rows', [13, 0.45, 0]); st.tag('position', [15.2, 2.24, 0]); st.tag('state for row 7', [17.4, 0.45, 0]);
  strip.forEach((s, i) => s && st.pick(s, `Row ${i + 1}`, i === 6 ? 'The next row to write.' : `Node ${i + 1} and its ${i === 1 ? 'one possible edge' : `${i} possible edges`} to earlier nodes. The entries are not filled in: this view holds for any graph.`, null, 'Figure 3, p.4; model/util.py, AdjRow')); g.forEach((q, i) => st.pick(q, `Summary of row ${i + 1}`, 'The state at the root of the row’s tree, once the row is written.', `${S.d} numbers`, 'g, section 2.3, p.4'));
  st.pick(sum, 'Summary of all rows before', 'Only the largest blocks are read, at most one of each length. The paper runs an LSTM over them; the code uses a tree cell, smallest block first.', `${S.d} numbers`, 'Eq. 12, p.4; ' + CODE + ':187-196'); st.pick(pe, 'Position', 'Sines and cosines of the number of nodes still to come, added to the state. The paper takes the transformer’s; in the code the frequencies go up from 1 instead of down.', `${S.d} numbers, no weights`, 'section 3.4, p.6; torch_ops/tensor_ops.py, PosEncoding; ' + CODE + ':542-543'); st.pick(h, 'State for row 7', 'It is the state at the root of the next row’s tree. For the first row the paper starts from zeros, the code from a learned state.', `${S.d} numbers`, 'section 2.3, p.4; ' + CODE + ':146-147, 174-176');
  const on = st.on.bind(st), cam = (x, yy, w, q) => look(x, yy, wide ? w * 1.25 : w, q, -0.42, 0.16), go = (ps_, u, s, c) => ps_.forEach(p => s.pulse(p.at(u), 1, c)), cell = `tree cell · ${N(S.treeCell)} weights`;
  const done = i => [strip[i - 1], pg[i - 1], g[i - 1]].filter(Boolean);
  on(2.6, 'Row 1 has no earlier nodes: the code gives it a fixed summary', `${S.d} numbers stand for a whole row`, cam(2.2, 1, 8, 7.4), done(1), (u, s) => go([pg[0]], u, s, BOT));
  const mergeStep = (m, t) => on(2, t, cell, cam(m.x - 2.2, 0.4, 9, 7.4), [...m.p, m.s], (u, s) => go(m.p, u, s, TOP));
  for (let i = 2; i <= n; i++) { on(1.5, `Row ${i} is written`, i % 2 ? 'nothing to merge yet' : `row ${i - 1} has been waiting for it`, cam(2.4, 0.4, 8, 7.4), done(i), (u, s) => go([pg[i - 1]], u, s, BOT)); if (i % 2 === 0) mergeStep(find([i - 1, i]), `Rows ${i - 1} and ${i} are merged into one summary`); if (i === 4) mergeStep(b, 'Two blocks of two rows make one of four'); }
  on(3, 'Before row 7, only the largest blocks are read: rows 5 to 6, then rows 1 to 4', `at most one block of each length, so at most about log₂ of the number of rows · in the code a second ${cell}; in the paper an LSTM`, cam(10.6, 0.2, 10, 7.4), [...ps, sum], (u, s) => { s.pulse(ps[0].at(Math.min(1, u * 1.6)), 1.1, MIX); s.pulse(ps[1].at(part(u, 0.35, 1)), 1.1, MIX); });
  on(2.2, 'The position is added', 'sines and cosines of the number of nodes still to come · no weights', cam(15.2, 0.6, 8, 6), [pe, ...pp, plus, ph, h], (u, s) => { if (u < 0.6) go(pp, u / 0.6, s, ROW); else s.pulse(ph.at(part(u, 0.6, 1)), 1.1, TOP); });
  on(3, 'This state starts the tree of row 7', 'open “One row” for what happens there', cam(8.4, -0.6, 19, 9), [to, strip[6]], (u, s) => s.pulse(to.at(u), 1.5, TOP));
  on(5, 'The memory across rows', 'a new row changes few blocks, and few blocks are read: both at most about log₂ of the number of rows', cam(8.4, -0.6, 21, 9), []);
  return st.view();
}

function cell(S, wide) {
  const st = new Studio(), dim = 1.5 / S.d, o = { dim, row: 0.34 }, K = (n, c, x, y) => st.add(new Sheet(1, n, c, o), x, y), P = (p, c) => st.add(new Path(p, c));
  const hl = K(S.d, TOP, 0, 2.2), hr = K(S.d, BOT, 0, 1.2), cl = K(S.d, TOP, 0, -2.0), cr = K(S.d, BOT, 0, -3.0), cat = K(2 * S.d, INK.out, 3, 1.7), pc = [P([[0.05, 2.2, 0], [2.95, 1.8, 0]], TOP), P([[0.05, 1.2, 0], [2.95, 1.6, 0]], BOT)];
  const G = [['i', 'input gate', 'σ', INK.norm, 3.6], ['f1', 'forget gate, left', 'tanh', TOP, 1.9], ['f2', 'forget gate, right', 'tanh', BOT, 0.2], ['o', 'output gate', 'σ', ROW, -1.5], ['u', 'update', 'tanh', INK.k, -3.2]].map(([k, t, f, c, y]) => { const hid = K(4 * S.d, c, 6.8, y), out = K(S.d, c, 10, y); return { k, t, f, c, y, hid, out, a: st.add(new Fan(cat, hid, c, 46)), b: st.add(new Fan(hid, out, c, 46)) }; });
  const by = Object.fromEntries(G.map(g => [g.k, g])), B = (s, c, x, y) => st.add(new Bead(s, c), x, y), m1 = B('×', INK.norm, 12.6, 2.6), m2 = B('×', TOP, 12.6, 1.3), m3 = B('×', BOT, 12.6, 0.1), add = B('+', 0xf6f3ec, 14.4, 1.3), c1 = K(S.d, INK.out, 16, 1.3), m4 = B('×', ROW, 17.8, 0), h1 = K(S.d, TOP, 19.6, 0);
  const w = { i: P([[10.1, 3.6, 0], [12.6, 3.6, 0], [12.6, 2.8, 0]], INK.norm), u: P([[10.1, -3.2, 0], [11.5, -3.2, 0.4], [11.5, 2.6, 0.4], [12.4, 2.6, 0]], INK.k), f1: P([[10.1, 1.9, 0], [12.4, 1.35, 0]], TOP), f2: P([[10.1, 0.2, 0], [12.4, 0.1, 0]], BOT), cl: P([[0.05, -2, 0.9], [2, -4.1, 0.9], [13.3, -4.1, 0.9], [13.3, 1.1, 0.3], [12.75, 1.2, 0]], TOP), cr: P([[0.05, -3, 0.9], [1.6, -4.5, 0.9], [13.8, -4.5, 0.9], [13.8, -0.1, 0.3], [12.75, 0.05, 0]], BOT), s: [P([[12.8, 2.6, 0], [14.4, 2.6, 0], [14.4, 1.5, 0]], INK.norm), P([[12.8, 1.3, 0], [14.2, 1.3, 0]], TOP), P([[12.8, 0.1, 0], [14.4, 0.1, 0], [14.4, 1.1, 0]], BOT)], c: P([[14.6, 1.3, 0], [15.9, 1.3, 0]], INK.out), t: P([[16.05, 1.3, 0], [17.8, 1.3, 0], [17.8, 0.2, 0]], INK.out), o: P([[10.1, -1.5, 0], [17.8, -1.5, 0], [17.8, -0.2, 0]], ROW), h: P([[18, 0, 0], [19.5, 0, 0]], TOP) };
  const L = (t, q, y = 0.24) => st.tag(t, [q.position.x, q.position.y + y, 0]); L('state, left', hl); L('state, right', hr); L('memory, left', cl); L('memory, right', cr); L('both states', cat); G.forEach(g => L(g.t, g.out)); L('new memory', c1); L('new state', h1);
  const PU = 'common/pytorch_util.py:', both = `${2 * S.d} → ${4 * S.d} → ${S.d} · ${N(S.gate)} weights`;
  for (const [m, t] of [[hl, 'Left state'], [hr, 'Right state'], [cl, 'Left memory'], [cr, 'Right memory']]) st.pick(m, t, 'A tree cell has two inputs, each a state and a memory, like the two parts of an LSTM. They can be two blocks of rows, or the state in a row and the summary of its left half.', `${S.d} numbers`, 'section 2.2, p.4; ' + PU + '192-198');
  for (const g of G) for (const m of [g.hid, g.out, g.a, g.b]) st.pick(m, g.t[0].toUpperCase() + g.t.slice(1), `Computed from both states by two linear layers with ELU between them and ${g.f === 'σ' ? 'a sigmoid' : 'tanh'} at the end.${g.k[0] === 'f' ? ' It decides how much of this side’s memory is kept. The code ends it with tanh where LSTMs use a sigmoid, so it can also turn the sign around.' : ''}`, both, PU + '151-187');
  st.pick(c1, 'New memory', 'i × u + f left × memory left + f right × memory right, number by number.', `${S.d} numbers`, PU + '174-185'); st.pick(h1, 'New state', 'o × tanh(new memory).', `${S.d} numbers`, PU + '187');
  const cam = (x, y, a, b, az = -0.4) => look(x, y, wide ? a * 1.25 : a, b, az, 0.16), on = st.on.bind(st), fly = (f, u, s) => { for (let i = 0; i < 4; i++) s.pulse(f.at(u, i, 4), 0.45); };
  on(2.6, 'A tree cell joins two sides, each with a state and a memory', `${S.d} numbers each`, cam(1.2, -0.2, 7, 8.2), [hl, hr, cl, cr]);
  on(1.6, 'The two states are put side by side', `${2 * S.d} numbers`, cam(1.8, 0, 8, 8.2), [...pc, cat], (u, s) => { s.pulse(pc[0].at(u), 1, TOP); s.pulse(pc[1].at(u), 1, BOT); });
  for (const g of G) on(1.8, `${g.t[0].toUpperCase() + g.t.slice(1)}`, `${both} · ${g.f === 'σ' ? 'sigmoid' : 'tanh'} at the end`, cam(6.4, 0.1, 10, 9), [g.a, g.hid, g.b, g.out], (u, s) => fly(u < 0.5 ? g.a : g.b, u < 0.5 ? u * 2 : u * 2 - 1, s));
  on(3.6, 'The new memory: the update where the input gate lets it in, and what is kept of both old memories', 'c = i × u + f left × c left + f right × c right', cam(10.6, 0, 14, 9.6), [w.i, w.u, w.f1, w.f2, w.cl, w.cr, m1, m2, m3, ...w.s, add, w.c, c1], (u, s) => { if (u < 0.55) for (const [k, c] of [['i', INK.norm], ['u', INK.k], ['f1', TOP], ['f2', BOT], ['cl', TOP], ['cr', BOT]]) s.pulse(w[k].at(u / 0.55), 0.9, c); else if (u < 0.8) w.s.forEach(p => s.pulse(p.at(part(u, 0.55, 0.8)), 0.9)); else s.pulse(w.c.at(part(u, 0.8, 1)), 1.2, INK.out); c1.set(ease(part(u, 0.85, 1)), u > 0.85); });
  on(2.6, 'The new state: the memory, through the output gate', 'h = o × tanh(c)', cam(15.6, 0, 10, 8), [w.t, w.o, m4, w.h, h1], (u, s) => { if (u < 0.6) { s.pulse(w.t.at(u / 0.6), 1, INK.out); s.pulse(w.o.at(u / 0.6), 1, ROW); } else s.pulse(w.h.at(part(u, 0.6, 1)), 1.2, TOP); h1.set(ease(part(u, 0.75, 1)), u > 0.75); });
  on(5, 'One tree cell', `${N(S.treeCell)} weights · the released code has four: two for the parts of a row, two across rows · the paper has three and an LSTM`, cam(9.8, 0, 22, 10, -0.32), []);
  return st.view();
}

export const VIEWS = [['row', 'One row'], ['rows', 'Across rows'], ['cell', 'Tree cell']];
export const build = (S, view, wide) => ({ row, rows, cell })[view](S, wide);
export const NOTE = {
  row: 'The row is the one in the paper’s Figure 2: node u with eight columns and edges to v1, v2, v5 and v8, shown as if the model had drawn the answers; no trained model is run here. In each block the upper bar is the state before the left question, the middle one the state before the right question, the lower one the summary. The paper also adds a position inside the row (Eq. 14); the released script for grids turns it off.',
  rows: 'Six rows are written and the seventh is next, as in the paper’s Figure 3. The memory is read before every row; it is drawn here for row 7. Depth is to scale: every state has 256 numbers. The number of nodes is drawn beforehand from the sizes of the training graphs (p.2).',
  cell: 'The paper takes its tree cells from Tai et al. (2015) and does not write them out (p.4); this is the cell in the released code, where every gate is a small network with one hidden layer. Values are not shown, because no trained weights are used here.',
};
