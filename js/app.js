import { BuildStage, stepWords } from './stage.js?v=3';

const [REG, DEEP, BUILDS, MATH] = await Promise.all(
  ['data/papers.json', 'data/deep.json', 'data/builds.json', 'data/math.json'].map(u => fetch(u, { cache: 'no-store' })
    .then(r => r.ok ? r.json() : {}).catch(() => ({}))));
const PAPERS = REG.papers;
const BY = Object.fromEntries(PAPERS.map(p => [p.id, p]));
const GROUPS = REG.groups;
const FAMILY = Object.fromEntries(GROUPS.family);
const ORDER_SHORT = { bfs: 'breadth-first', dfs: 'depth-first', bandwidth: 'bandwidth', random: 'random order',
  learned: 'learned order', structure: 'by structure', several: 'several orders', none: 'no node order' };
const GRAPH_WORD = { generic: 'graphs without attributes', both: 'graphs with and without attributes', molecules: 'molecules',
  labeled: 'graphs with attributes', dags: 'attributed DAGs', kg: 'knowledge graphs' };
const UNIT = { node: 'node', token: 'token', block: 'block', 'decoder step': 'decoder step', decision: 'decision' };
const DOMAIN = { sbm: 'SBM graph', molecule: 'Molecule', grid: 'Grid', lobster: 'Lobster', protein: 'Protein' };
const SEEN_ON = { sbm: 'the SBM graph', molecule: 'the molecule', grid: 'a grid', lobster: 'a lobster tree', protein: 'a protein' };
const ARCH = Object.fromEntries(['graphrnn', 'autograph', 'flagg', 'bigg'].map(id => [id, () => import(`./arch-${id}.js?v=5`)]));
const buildsOf = id => Object.keys(BUILDS).filter(d => BUILDS[d].runs[id]);
const stepUnit = run => run.unit === 'decoder step' ? 'one decoder action a step' : `one ${UNIT[run.unit]} a step`;
const WITH_BUILD = PAPERS.filter(p => buildsOf(p.id).length);
const WITH_ARCH = PAPERS.filter(p => ARCH[p.id]);

const app = document.getElementById('app');
const qs = () => new URLSearchParams(location.hash.split('?')[1] || '');
if (new URLSearchParams(location.search).has('still')) document.documentElement.classList.add('still');

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.setAttribute('style', v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
};

function scene(low) {
  return h('div', { class: 'scene' + (low ? ' low' : ''), 'aria-hidden': 'true' },
    h('div', { class: 'drift' }, h('div', { class: 'plate' })));
}

function topbar(here) {
  const appear = h('button', { class: 'nav', onclick: switchTheme }, 'Appearance');
  return h('header', { class: 'topbar' },
    h('a', { class: 'wordmark', href: '#/' }, 'graph generators'),
    here ? h('a', { class: 'crumb', href: '#/' }, '← All 34') : null,
    h('span', { class: 'fill' }),
    h('a', { class: 'nav', href: '#/visualization', 'aria-current': here === 'visualization' ? 'page' : null }, 'Graph visualization'),
    h('a', { class: 'nav', href: '#/architecture', 'aria-current': here === 'architecture' ? 'page' : null }, 'Architecture'),
    h('a', { class: 'nav', href: '#/compare', 'aria-current': here === 'compare' ? 'page' : null }, 'Compare'),
    appear);
}

function switchTheme() {
  const r = document.documentElement, next = r.dataset.theme === 'light' ? 'dark' : 'light';
  r.dataset.theme = next;
  try { localStorage.setItem('gg-mode', next); } catch {}
}

function home() {
  const by = qs().get('by') || 'family';
  const groups = {
    family: GROUPS.family.map(([k, name]) => [name, byYear(PAPERS.filter(p => p.family === k))]),
    order: GROUPS.order.map(([k, name]) => [name, byYear(PAPERS.filter(p => p.orderGroup === k))]),
    graphs: GROUPS.graphs.map(([k, name]) => [name, byYear(PAPERS.filter(p => p.graphs === k))]),
    year: [['2018–2019', [2018, 2019]], ['2020–2021', [2020, 2021]], ['2022–2023', [2022, 2023]], ['2024', [2024]], ['2025–2026', [2025, 2026]]]
      .map(([name, ys]) => [name, PAPERS.filter(p => ys.includes(p.year)).sort((a, b) => a.year - b.year)]),
  }[by].filter(([, list]) => list.length);

  const seg = h('div', { class: 'segmented glass', role: 'group', 'aria-label': 'Group by' },
    [['family', 'Step'], ['order', 'Order'], ['graphs', 'Graphs'], ['year', 'Year']].map(([k, label]) =>
      h('button', { 'aria-pressed': String(k === by), onclick: () => { location.hash = '#/?by=' + k; } }, label)));

  let i = 0;
  const bands = groups.map(([name, list]) => h('section', { class: 'band' },
    h('div', { class: 'head' }, h('h2', { class: 'glass' }, name), h('span', { class: 'count' }, String(list.length))),
    h('div', { class: 'row' }, list.map(p => card(p, i++, by)))));

  return h('main', { class: 'view home' }, scene(false), topbar(null),
    h('div', { class: 'home-first' },
      h('section', { class: 'hero arrive' },
        h('h1', {}, 'Autoregressive graph generation'),
        h('div', { class: 'acts' },
          h('a', { class: 'pill', href: '#/visualization' }, 'Graph visualization', arrow()),
          h('a', { class: 'pill line', href: '#/architecture' }, 'Architecture', arrow()))),
      h('div', { class: 'shelf-tools' }, h('span', { class: 'label' }, 'Group by'), seg),
      bands[0]),
    bands.slice(1),
    h('div', { style: 'height:96px' }),
    h('div', { class: 'totals glass', style: 'position:fixed' },
      h('span', {}, `${PAPERS.length} models`), h('span', {}, `${WITH_BUILD.length} animations`), h('span', {}, `${WITH_ARCH.length} architectures`)));
}

const byYear = list => [...list].sort((a, b) => a.year - b.year);

function card(p, i, by) {
  return h('a', { class: 'card glass arrive', style: `--i:${Math.min(i, 12)}`, href: '#/p/' + p.id },
    h('span', { class: 'when' }, `${p.year} · ${p.venue}`),
    h('span', { class: 'name' }, p.short),
    h('span', { class: 'step' }, p.step),
    h('span', { class: 'order' }, by === 'order' ? FAMILY[p.family].toLowerCase() : ORDER_SHORT[p.orderGroup]),
    buildsOf(p.id).length ? h('span', { class: 'full' }, 'animation') : null);
}

function arrow() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('width', '14'); s.setAttribute('height', '14'); s.setAttribute('viewBox', '0 0 14 14');
  s.innerHTML = '<path d="M2 7h9.5M8 3.5 11.5 7 8 10.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>';
  return s;
}

function stageWindow(id, domain, opts = {}) {
  const run = BUILDS[domain].runs[id];
  const graph = BUILDS[domain];
  const canvas = h('canvas');
  const wrap = h('div', { class: 'window stage' }, canvas);
  const st = new BuildStage(canvas, { night: true, padTop: 52, padBottom: 104 });
  st.load(graph, run);
  if (opts.t != null) st.setT(opts.t);
  return { wrap, st, run, graph };
}

function seqStrip(run, k) {
  const strip = h('div', { class: 'seq' });
  const steps = run.steps;
  if (run.unit === 'decision') {
    const s = steps[Math.max(0, k - 1)], n = Math.max(1, s.row), at = x => `${(100 * x / n).toFixed(2)}%`;
    const bar = h('div', { class: 'bar' });
    if (k && s.row) bar.append(h('i', { class: s.yes ? 'yes' : 'no', style: `left:${at(s.span[0])};width:${at(s.span[1] - s.span[0])}` }));
    for (let j = k - 1; j >= 0 && steps[j].row === s.row; j--)
      for (const [v] of steps[j].edges) bar.append(h('b', { style: `left:${at(v + 0.5)}` }));
    strip.classList.add('halve');
    strip.append(h('span', {}, '1'), bar, h('span', {}, String(n)));
  } else if (run.unit === 'token') {
    const lo = Math.max(0, k - 22), hi = Math.min(steps.length, k + 18);
    for (let j = lo; j < hi; j++)
      strip.append(h('span', { class: j === k - 1 ? 'now' : j < k - 1 ? 'past' : '' }, steps[j].tok));
  } else if (run.unit === 'node') {
    const s = steps[Math.max(0, k - 1)];
    const bits = (s.seq || '').slice(-44);
    strip.append(h('span', { class: 'past' }, `S${k}`), h('span', {}, '='));
    for (const b of bits) strip.append(h('span', { class: b === '1' ? 'now' : '' }, b));
    if (!bits.length) strip.append(h('span', {}, '( )'));
  } else if (run.unit === 'block') {
    run.blocks.forEach((b, j) => strip.append(h('span', { class: j === k - 1 ? 'now' : j < k - 1 ? 'past' : '' }, String(b))));
  } else {
    const word = s => ({ PickAtomOrMotif: s.say === 'END_GEN' ? 'stop' : 'piece', PickAttachment: 'attach', PickBond: s.say === 'END_BONDS' ? 'end' : 'bond' }[s.act]);
    const lo = Math.max(0, k - 8), hi = Math.min(steps.length, k + 6);
    for (let j = lo; j < hi; j++)
      strip.append(h('span', { class: j === k - 1 ? 'now' : j < k - 1 ? 'past' : '' }, word(steps[j])));
  }
  return strip;
}

function stageBlock(p, deep) {
  const domains = deep.builds;
  let domain = qs().get('d') || domains[0];
  if (!domains.includes(domain)) domain = domains[0];
  const t0 = qs().has('t') ? Number(qs().get('t')) : null;
  const holder = h('div', {});
  const mount = () => {
    holder.replaceChildren();
    const { wrap, st, run, graph } = stageWindow(p.id, domain, { t: t0 });
    const seg = domains.length > 1 ? h('div', { class: 'seg' }, domains.map(d =>
      h('button', { 'aria-pressed': String(d === domain), onclick: () => { domain = d; mount(); } }, DOMAIN[d]))) : null;
    const about = h('span', { class: 'about' },
      graph.kind === 'sbm' ? `${graph.n} nodes · ${graph.m} edges · 3 communities`
        : graph.label ? `${graph.label} · ${graph.n} nodes · ${graph.m} edges`
        : `celecoxib · ${graph.n} atoms · ${graph.m} bonds`);
    const say = h('div', { class: 'stage-say' });
    const seqHold = h('div');
    const kOut = h('span', { class: 'k' });
    const range = h('input', { type: 'range', min: '0', max: '1000', value: '0', 'aria-label': 'Clock' });
    const play = h('button', { class: 'play', 'aria-label': 'Play' });
    range.addEventListener('input', () => { const t = range.value / 1000; st.pause(); st.setT(t); });
    play.addEventListener('click', () => st.playing ? st.pause() : st.play());
    const sync = () => {
      const k = st.done();
      range.value = String(Math.round(st.t * 1000));
      kOut.textContent = `${UNIT[run.unit]} ${k} of ${st.K}`;
      say.textContent = stepWords(graph, run, k);
      seqHold.replaceChildren(seqStrip(run, k));
      play.innerHTML = st.playing
        ? '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M2.5 1.5v7M7.5 1.5v7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
        : '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M3 1.6 8.4 5 3 8.4z" fill="currentColor"/></svg>';
    };
    st.on(sync); sync();
    wrap.append(h('div', { class: 'stage-bar' }, seg, h('span', { class: 'fill' }), about),
      h('div', { class: 'stage-foot' }, say, seqHold, h('div', { class: 'clock' }, play, range, kOut)));
    holder.append(wrap, h('p', { class: 'stage-note' },
      'Replay of the training order on one graph, not a sample from a trained model.'
      + (run.plain && graph.kind === 'molecule' ? ` ${p.short} generates structure only, so atom and bond types are left out.` : '')));
    if (run.note) holder.append(h('p', { class: 'stage-note' }, run.note));
    if (t0 == null) st.play();
  };
  mount();
  return holder;
}

const PLAY = on => on
  ? '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M2.5 1.5v7M7.5 1.5v7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
  : '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M3 1.6 8.4 5 3 8.4z" fill="currentColor"/></svg>';

function architecture(p) {
  const holder = h('div', { class: 'arch-wide arrive', style: '--i:1' });
  archBlock(p, holder, qs().has('t') ? Number(qs().get('t')) : null);
  return h('main', { class: 'view paper' }, scene(true), topbar('paper'),
    h('div', { class: 'arch-top arrive' },
      h('h1', {}, p.short, h('span', {}, 'Architecture')),
      h('a', { class: 'quiet', href: '#/p/' + p.id }, '← Back to the graph')),
    holder);
}

async function archParts(id) {
  const parts = await Promise.all([import('./arch-kit.js?v=5'), ARCH[id](), fetch(`data/arch/${id}.json`, { cache: 'no-store' }).then(r => r.json())]);
  await Promise.all(['400 12px "Geist Mono"', '500 13px "Geist Mono"', '400 13px "Geist"', '500 13px "Geist"'].map(f => document.fonts.load(f)));
  return parts;
}

function drawnLine(st) {
  const el = h('div', { class: 'arch-line', 'aria-hidden': 'true' }); let key = '', view = null;
  const groups = items => {
    const some = items.some(x => x.first), out = [];
    for (const x of items) { if (!some || x.first || !out.length) out.push(h('div')); out.at(-1).append(h('span', { class: 'is-' + x.kind }, x.t, x.under ? h('small', {}, x.under) : null)); }
    if (some) el.classList.add('grouped'); else el.classList.remove('grouped');
    return out;
  };
  st.on(() => {
    const l = st.view && st.view.line;
    if (st.view !== view) { view = st.view; key = ''; el.style.transform = ''; el.replaceChildren(...(l ? groups(l.items) : [])); }
    if (!l) return;
    if (l.over) el.style.transform = `translateX(${Math.round(l.over.getWorldPosition(l.over.position.clone()).project(st.cam).x * st.W / 2)}px)`;
    const { n, now } = l.at(), [a, b] = now || [-1, -1]; if (key === (key = [n, a, b].join())) return;
    el.querySelectorAll('span').forEach((s, i) => { s.classList.toggle('in', i < n); s.classList.toggle('now', i >= a && i <= b); });
  });

  el.room = (none, gap) => { st.padTop = el.childElementCount ? el.offsetTop + el.offsetHeight + gap : none; st._resize(); };
  return el;
}

const SHOWN = { graphrnn: 'whole', autograph: 'sample', flagg: 'whole', bigg: 'row' };
function architectures() {
  const still = document.documentElement.classList.contains('still');
  const tiles = byYear(WITH_ARCH).map(p => {
    const canvas = h('canvas'), size = h('span', { class: 'unit' }), say = h('span', { class: 'say' }, 'Loading'), count = h('span', { class: 'n' }), on = h('span', { class: 'on' }, '\u00a0');
    const tile = h('a', { class: 'tile', href: `#/p/${p.id}?v=arch&a=${SHOWN[p.id]}` },
      h('div', { class: 'window' }, canvas, h('span', { class: 'name' }, p.short), size, h('div', { class: 'k' }, say, count)), on);
    archParts(p.id).then(([kit, mod, spec]) => {
      on.textContent = mod.VIEWS.map(([, name]) => name).join(' · ');
      if (!tile.isConnected) return;
      const st = new kit.ArchStage(canvas, { padTop: 44, padBottom: 40, still });
      const line = drawnLine(st); canvas.after(line);
      st.load(mod.build(spec, SHOWN[p.id], true)); line.room(44, 7);
      size.textContent = `${spec.total.toLocaleString('en-US')} weights`;
      st.on(() => {
        const k = st.done(); say.textContent = st.steps[k - 1].say; count.textContent = `${k} / ${st.K}`;
        if (!st.playing && st.t >= 1 && !still) setTimeout(() => canvas.isConnected && st.play(), 2500);
      });
      if (still) st.setT(0.62); else st.play();
    }).catch(e => { console.error(e); say.textContent = 'This view could not be loaded.'; });
    return tile;
  });
  return h('main', { class: 'view compare' }, scene(true), topbar('architecture'),
    h('div', { class: 'cmp-top arrive' }, h('div', {}, h('h1', {}, 'Architecture'))),
    h('div', { class: 'tiles arch-tiles' }, tiles));
}

async function archBlock(p, holder, t0) {
  const canvas = h('canvas'), wrap = h('div', { class: 'window stage arch' }, canvas);
  const views = h('div', { class: 'seg views' });
  const say = h('div', { class: 'stage-say' }), sub = h('div', { class: 'arch-sub' }), kOut = h('span', { class: 'k' });
  const range = h('input', { type: 'range', min: '0', max: '1000', value: '0', 'aria-label': 'Clock' });
  const play = h('button', { class: 'play', 'aria-label': 'Play' }), info = h('div', { class: 'arch-info', hidden: true });
  const grow = h('button', { class: 'grow', onclick: () => size(!wrap.classList.contains('full')) }, 'Full screen');
  wrap.append(h('div', { class: 'stage-bar' }, views, h('span', { class: 'fill' }), grow), info,
    h('div', { class: 'stage-foot' }, say, sub, h('div', { class: 'clock' }, play, range, kOut)));
  holder.append(wrap);
  say.textContent = 'Loading';
  let kit, mod, spec;
  try {
    [kit, mod, spec] = await archParts(p.id);
  } catch (e) { console.error(e); say.textContent = 'The architecture view could not be loaded.'; return; }
  if (!wrap.isConnected) return;
  let st;
  try { st = new kit.ArchStage(canvas, { padTop: 56, padBottom: 104, still: t0 != null || qs().has('k') }); }
  catch (e) { console.error(e); say.textContent = 'This view needs WebGL, which this browser has turned off.'; return; }
  const line = drawnLine(st); canvas.after(line);
  let view = mod.VIEWS.some(([k]) => k === qs().get('a')) ? qs().get('a') : mod.VIEWS[0][0];
  const sync = () => {
    const k = st.done(), s = st.steps[k - 1];
    range.value = String(Math.round(st.t * 1000)); kOut.textContent = `${k} / ${st.K}`;
    say.textContent = s.say; sub.textContent = s.sub; play.innerHTML = PLAY(st.playing); play.setAttribute('aria-label', st.playing ? 'Pause' : 'Play');
  };
  const open = (v, at) => {
    view = v; info.hidden = true; st.load(mod.build(spec, v, st.W / st.H > 1.6)); line.room(56, 12);
    views.replaceChildren(...mod.VIEWS.map(([k, name]) => h('button', { 'aria-pressed': String(k === v), onclick: () => open(k) }, name)));
    if (at != null) { st.pause(); st.setT(at); } else st.play();
  };
  const size = full => {
    wrap.classList.toggle('full', full); st.wheelZoom = full; grow.textContent = full ? 'Close' : 'Full screen';
    document.documentElement.style.overflow = full ? 'hidden' : '';
  };
  const keys = e => {
    if (!wrap.isConnected) { removeEventListener('keydown', keys); document.documentElement.style.overflow = ''; return; }
    if (e.key === 'Escape' && wrap.classList.contains('full')) size(false);
    if (wrap.classList.contains('full') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target !== range) { st.pause(); st.goto(st.index() + (e.key === 'ArrowRight' ? 1 : -1)); }
  };
  addEventListener('keydown', keys);
  st.on(() => st.steps && sync());
  st.onpick = q => {
    info.hidden = !q; if (!q) return;
    info.replaceChildren(...[h('b', {}, q.title), h('p', {}, q.text), q.shape && h('p', { class: 'mono' }, q.shape), q.src && h('p', { class: 'src' }, q.src)].filter(Boolean));
  };
  range.addEventListener('input', () => { const t = range.value / 1000; st.pause(); st.setT(t); });
  play.addEventListener('click', () => st.playing ? st.pause() : st.play());
  open(view, t0);
  if (qs().has('k')) { const k = Math.max(0, Math.min(st.K - 1, qs().get('k') - 1)); st.pause(); st.setT((st.starts[k] + st.steps[k].dur * Number(qs().get('u') ?? 0.6)) / st.duration); }
  if (qs().has('full')) size(true);
}

function paper(id) {
  const p = BY[id];
  if (!p) return h('main', { class: 'view' }, topbar('paper'), h('p', { class: 'hero' }, 'No such paper.'));
  const d = DEEP[id];
  if (ARCH[id] && qs().get('v') === 'arch') return architecture(p);
  const eyebrow = `${FAMILY[p.family]} · ${p.venue} ${p.year}`;
  const top = h('div', { class: 'paper-top' },
    h('section', { class: 'arrive' },
      h('p', { class: 'eyebrow' }, eyebrow),
      h('h1', {}, p.short),
      h('p', { class: 'full-title' }, p.title),
      h('p', { class: 'authors' }, d ? d.authors : p.authors || `${p.first} et al.`),
      p.venueFull ? h('p', { class: 'published' }, p.venueFull) : null,
      d ? h('p', { class: 'lead' }, d.lede) : null,
      h('div', { class: 'acts' },
        p.url ? h('a', { class: 'pill', href: p.url, target: '_blank', rel: 'noopener' }, p.kind === 'workshop' ? 'Workshop page' : 'Published paper', arrow()) : null,
        p.arxiv ? h('a', { class: p.url ? 'quiet' : 'pill', href: p.arxiv, target: '_blank', rel: 'noopener' }, 'arXiv', p.url ? null : arrow()) : null,
        ARCH[id] ? h('a', { class: 'pill line', href: `#/p/${id}?v=arch` }, 'Architecture', arrow()) : null,
        h('a', { class: 'quiet', href: '#/compare?ids=' + defaultCompare(id).join(',') }, 'Compare with others'))),
    d || buildsOf(id).length ? h('section', { class: 'arrive', style: '--i:2' },
      stageBlock(p, d || { builds: buildsOf(id) })) : null);

  const body = h('div', { class: 'facts' });
  if (d) {
    for (const s of d.sections) {
      body.append(section(s, id));
    }
  } else {
    body.append(h('div', { class: 'sec' },
      h('div', {}, h('h2', {}, 'Overview')),
      h('div', {}, [
        ['One step adds', p.step], ['Order', p.order], ['Objective', p.objective],
        ['Likelihood reported', p.likelihood || 'not reported'], ['Graphs', GRAPH_WORD[p.graphs]], ['Code', p.code],
      ].filter(([, value]) => value).map(([label, value]) => fact({ label, value }, id)))));
  }
  const version = MATH[id] && MATH[id].version;
  if (version) body.append(h('p', { class: 'stage-note' }, `Equations, quotes and page numbers are from ${version}.`));
  return h('main', { class: 'view paper' }, scene(true), topbar('paper'), top, body);
}

function section(s, id) {
  const left = h('div', {}, h('h2', {}, s.title));
  const right = h('div', {});
  if (s.datasets) {
    const t = h('table', { class: 'dtab' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Dataset'), h('th', {}, 'Graphs'), h('th', {}, 'Nodes'), h('th', {}, ''))),
      h('tbody', {}, s.datasets.map(x => datasetRow(x, id))));
    right.append(t);
    if (s.split) {
      const p = h('p', { class: 'split' }, `Split: ${s.split}. `,
        h('span', { class: 'pg mono', style: 'color:var(--light0);font-size:11px' }, 'p.' + s.splitQuote.page));
      right.append(opener(p, id, 'Split', el => p.after(el)));
    }
  }
  for (const f of s.facts || []) right.append(fact(f, id));
  return h('div', { class: 'sec' }, left, right);
}

function fact(f, id) {
  const row = h('div', { class: 'fact' },
    h('div', { class: 'lab' }, f.label),
    h('div', { class: 'val' }, f.value),
    f.quote ? h('div', { class: 'src' }, h('q', {}, f.quote), h('span', { class: 'pg' }, 'p.' + f.page)) : null);
  return opener(row, id, f.label, el => row.append(el));
}

function datasetRow(x, id) {
  const tr = h('tr', {},
    h('td', {}, x.name), h('td', { class: 'num' }, x.graphs || '—'), h('td', { class: 'num' }, x.nodes || '—'),
    h('td', { class: 'pg' }, 'p.' + x.page));
  return opener(tr, id, 'Dataset: ' + x.name, el => tr.after(h('tr', { class: 'why-row' }, h('td', { colspan: '4' }, el))));
}

function opener(el, id, label, place) {
  const m = MATH[id] && MATH[id].rows[label];
  if (!m) return el;
  el.classList.add('opens');
  el.setAttribute('tabindex', '0');
  el.setAttribute('role', 'button');
  el.setAttribute('aria-expanded', 'false');
  let panel = null;
  const toggle = () => {
    const open = el.getAttribute('aria-expanded') !== 'true';
    el.setAttribute('aria-expanded', String(open));
    if (open) { panel = whyPanel(m, MATH[id].macros); place(panel); requestAnimationFrame(() => fitMath(panel)); }
    else if (panel) { (panel.closest('tr.why-row') || panel).remove(); panel = null; }
  };
  el.addEventListener('click', e => { if (!e.target.closest('.why')) toggle(); });
  el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); toggle(); } });
  const want = qs().get('open');
  if (want === 'all' || (want && want.split('|').includes(label))) {
    queueMicrotask(toggle);
    if (want !== 'all' && want.split('|')[0] === label) setTimeout(() => {
      el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -28);
    }, 60);
  }
  return el;
}

function whyPanel(m, macros) {
  const box = h('div', { class: 'why' });
  if (m.items.length) box.append(h('span', { class: 'tag' }, 'From the paper'));
  for (const x of m.items) {
    const at = [x.eqno, x.section, 'p.' + x.page].filter(Boolean).join(' · ');
    if (x.kind === 'math') {
      const tex = h('div', { class: 'tex' });
      try { katex.render(x.tex, tex, { displayMode: x.env !== 'inline', throwOnError: true, macros: { ...macros }, strict: 'ignore' }); }
      catch { tex.textContent = x.src; }
      box.append(h('div', { class: 'eq' }, tex, h('span', { class: 'at' }, at)));
    } else {
      box.append(h('p', { class: 'said' }, h('q', {}, x.quote), h('span', { class: 'at' }, at)));
    }
  }
  if (!m.items.length && m.none) box.append(h('p', { class: 'none' }, m.none));
  box.append(h('span', { class: 'tag' }, 'Explanation'), h('p', { class: 'plain' }, withMath(m.explain, macros)));
  return box;
}

function fitMath(panel) {
  for (const t of panel.querySelectorAll('.eq .tex')) {
    const k = t.querySelector('.katex-display > .katex');
    if (!k) continue;
    const r = t.clientWidth / k.scrollWidth;
    if (r < 1) k.style.fontSize = Math.max(0.75, r * 0.98) * 1.21 + 'em';
  }
}

function withMath(text, macros) {
  const out = [];
  text.split(/(?<!\\)\$(.+?)(?<!\\)\$/).forEach((part, i) => {
    if (i % 2 === 0) { if (part) out.push(part); return; }
    const s = h('span', {});
    try { katex.render(part, s, { throwOnError: true, macros: { ...macros }, strict: 'ignore' }); } catch { s.textContent = part; }
    out.push(s);
  });
  return out;
}

function defaultCompare(id) {
  const base = ['graphrnn', 'autograph', 'flagg', 'moler'];
  return base.includes(id) ? base : [id, ...base.slice(0, 3)];
}

function visualization() {
  const still = document.documentElement.classList.contains('still');
  const tiles = byYear(WITH_BUILD).map(p => {
    const domains = buildsOf(p.id), graph = BUILDS[domains[0]], run = graph.runs[p.id];
    const canvas = h('canvas');
    const st = new BuildStage(canvas, { night: true, spin: 0.04, padTop: 40, padBottom: 34 });
    st.load(graph, run);
    st.duration = Math.min(st.duration, 20);
    const count = h('span', { class: 'n' }), say = h('span', { class: 'say' });
    st.on(() => {
      const k = st.done();
      count.textContent = `${k} / ${st.K}`; say.textContent = stepWords(graph, run, k);
      if (!st.playing && st.t >= 1 && !still) setTimeout(() => st.c.isConnected && st.play(), 2500);
    });
    if (still) st.setT(0.6); else st.play();
    return h('a', { class: 'tile', href: '#/p/' + p.id },
      h('div', { class: 'window' }, canvas, h('span', { class: 'name' }, p.short),
        h('span', { class: 'unit' }, stepUnit(run)), h('div', { class: 'k' }, say, count)),
      h('span', { class: 'on' }, domains.map(x => DOMAIN[x]).join(' · ')));
  });
  return h('main', { class: 'view compare' }, scene(true), topbar('visualization'),
    h('div', { class: 'cmp-top arrive' }, h('div', {}, h('h1', {}, 'Graph visualization'))),
    h('div', { class: 'tiles' }, tiles),
    h('p', { class: 'cmp-note' }, 'Each one replays a training order on one graph. Open a model for its other graphs and its details.'));
}

const AXES = [
  ['step', 'One step adds'], ['order', 'Order'], ['steps', 'Steps here'], ['objective', 'Objective'],
  ['data', 'Datasets'], ['judged', 'Judged by'], ['hardware', 'Hardware'], ['training', 'Training'],
  ['sampling', 'Sampling'], ['scaling', 'Scaling'], ['code', 'Code'],
];

function pick(d, sec, labels) {
  const s = d.sections.find(x => x.key === sec);
  if (!s) return null;
  for (const l of labels) { const f = (s.facts || []).find(x => x.label === l); if (f) return f; }
  return (s.facts || [])[0] || null;
}

function cell(id, axis, domain) {
  const d = DEEP[id];
  if (!d) return h('span', { class: 'none' }, '—');
  const show = f => f ? [f.value, h('span', { class: 'pg' }, 'p.' + f.page)] : h('span', { class: 'none' }, 'not reported');
  switch (axis) {
    case 'step': return show(pick(d, 'build', ['One step adds']));
    case 'order': return show(pick(d, 'build', ['Order']));
    case 'objective': return show(pick(d, 'build', ['Objective']));
    case 'steps': {
      const r = BUILDS[domain].runs[id];
      return r ? h('span', { class: 'num' }, `${r.steps.length} ${UNIT[r.unit]}${r.steps.length === 1 ? '' : 's'}`)
        : h('span', { class: 'none' }, 'builds molecules only');
    }
    case 'data': return d.sections.find(s => s.key === 'data').datasets.map(x => x.name).join(', ');
    case 'judged': return show(pick(d, 'judge', ['Distance', 'Distribution', 'Molecules']));
    case 'hardware': return show(pick(d, 'cost', ['Hardware']));
    case 'training': {
      const f = (d.sections.find(s => s.key === 'cost').facts || []).find(x => x.label === 'Training');
      return show(f);
    }
    case 'sampling': {
      const f = (d.sections.find(s => s.key === 'cost').facts || []).find(x => x.label === 'Sampling' || x.label === 'Speed');
      return show(f);
    }
    case 'scaling': return show(pick(d, 'scale', ['Steps for one graph', 'Steps for one molecule']));
    case 'code': return show(pick(d, 'code', ['Repository']));
  }
}

function compare() {
  const q = qs();
  let ids = (q.get('ids') || 'graphrnn,autograph,flagg,moler').split(',').filter(x => BY[x]);
  let domain = q.get('d') || 'molecule';
  const t0 = q.has('t') ? Number(q.get('t')) : null;
  const on = new Set((q.get('ax') || 'step,order,steps,objective,data,hardware,training,sampling').split(','));
  const shown = ids.filter(id => BUILDS[domain].runs[id]);
  const left = ids.filter(id => !BUILDS[domain].runs[id]);
  const graph = BUILDS[domain];
  const what = domain === 'molecule' ? 'one molecule' : 'one SBM graph';
  const number = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][shown.length] || String(shown.length);

  const stages = shown.map(id => {
    const canvas = h('canvas');
    const st = new BuildStage(canvas, { night: true, spin: 0.04, padTop: 40, padBottom: 34 });
    st.load(graph, graph.runs[id]);
    const kk = h('span', { class: 'n' }), say = h('span', { class: 'say' });
    const w = h('div', { class: 'window' }, canvas,
      h('span', { class: 'name' }, BY[id].short),
      h('span', { class: 'unit' }, stepUnit(graph.runs[id])),
      h('div', { class: 'k' }, say, kk));
    st.on(() => { const k = st.done(); kk.textContent = `${k} / ${st.K}`; say.textContent = stepWords(graph, graph.runs[id], k); });
    return { id, st, w };
  });

  const range = h('input', { type: 'range', min: '0', max: '1000', value: '0', 'aria-label': 'Shared clock' });
  const tOut = h('span', { class: 't' });
  const play = h('button', { class: 'play', 'aria-label': 'Play' });
  let playing = false, last = 0, T = 0;
  const setT = t => { T = Math.max(0, Math.min(1, t)); stages.forEach(s => s.st.setT(T)); range.value = String(Math.round(T * 1000));
    tOut.textContent = `t = ${T.toFixed(2)} · every build ends at 1`; };
  const icon = () => play.innerHTML = playing
    ? '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M2.5 1.5v7M7.5 1.5v7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
    : '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M3 1.6 8.4 5 3 8.4z" fill="currentColor"/></svg>';
  const tick = now => { if (!playing) return; const dt = last ? (now - last) / 1000 : 0; last = now; setT(T + dt / 16); if (T >= 1) { playing = false; icon(); return; } requestAnimationFrame(tick); };
  play.addEventListener('click', () => { playing = !playing; if (playing && T >= 1) setT(0); last = 0; icon(); if (playing) requestAnimationFrame(tick); });
  range.addEventListener('input', () => { playing = false; icon(); setT(range.value / 1000); });
  icon(); setT(t0 ?? 0);
  if (t0 == null) { playing = true; icon(); requestAnimationFrame(tick); }

  const go = (nextIds, nextDomain, nextAx) => {
    const p = new URLSearchParams();
    p.set('ids', nextIds.join(',')); p.set('d', nextDomain); p.set('ax', [...nextAx].join(','));
    location.hash = '#/compare?' + p.toString();
  };
  const chips = h('div', { class: 'chips' },
    ids.map(id => h('button', { class: 'chip glass', onclick: () => ids.length > 1 && go(ids.filter(x => x !== id), domain, on) },
      BY[id].short, h('span', { class: 'x', 'aria-label': 'Remove' }, '×'))),
    h('button', { class: 'chip glass add', onclick: () => {
      const next = PAPERS.find(p => p.deep && !ids.includes(p.id));
      if (next) go([...ids, next.id], domain, on);
    } }, 'Add a paper'));

  const domainSeg = h('div', { class: 'segmented glass', role: 'group', 'aria-label': 'Graph' },
    ['molecule', 'sbm'].map(d => h('button', { 'aria-pressed': String(d === domain), onclick: () => go(ids, d, on) }, DOMAIN[d])));

  const axisPick = h('div', { class: 'axis-pick' }, AXES.map(([k, label]) =>
    h('button', { 'aria-pressed': String(on.has(k)), onclick: () => { const n = new Set(on); n.has(k) ? n.delete(k) : n.add(k); go(ids, domain, n); } }, label)));

  const table = h('table', { class: 'grid-cmp' },
    h('thead', {}, h('tr', {}, h('th', { class: 'ax' }, ''), ids.map(id => h('th', {}, BY[id].short)))),
    h('tbody', {}, AXES.filter(([k]) => on.has(k)).map(([k, label]) =>
      h('tr', {}, h('td', { class: 'ax' }, label === 'Steps here' ? `Steps, this ${domain === 'molecule' ? 'molecule' : 'graph'}` : label),
        ids.map(id => h('td', {}, cell(id, k, domain)))))));

  return h('main', { class: 'view compare' }, scene(true), topbar('compare'),
    h('div', { class: 'cmp-top arrive' },
      h('div', {},
        h('p', { class: 'eyebrow' }, 'Compare'),
        h('h1', {}, `${number} ways to build ${what}`),
        chips),
      h('span', { class: 'fill' }),
      domainSeg),
    h('div', { class: 'quad', style: `--cols:${Math.max(1, shown.length)}` }, stages.map(s => s.w)),
    h('div', { class: 'shared-clock glass' }, play, range, tOut),
    h('p', { class: 'cmp-note' },
      `${graph.about}. Each panel replays its paper’s training order on this same graph; none is a trained model’s sample.`
      + (domain === 'molecule' ? shown.filter(id => graph.runs[id].plain).map(id => ` ${BY[id].short} generates structure only, so its atom and bond types are left out.`).join('') : '')
      + left.map(id => DEEP[id] ? ` ${BY[id].short} builds molecules only.`
        : buildsOf(id).length ? ` ${BY[id].short} is shown on ${buildsOf(id).map(d => SEEN_ON[d]).join(', ').replace(/, ([^,]*)$/, ' and $1')}, on its own page.` : ` ${BY[id].short} has no replay yet.`).join('')),
    h('section', { class: 'axes' },
      h('div', { class: 'axes-tools' }, h('h2', {}, 'Side by side'), axisPick),
      table),
    commonData(ids));
}

function commonData(ids) {
  const deep = ids.filter(id => DEEP[id]);
  const rows = new Map();
  for (const id of deep) {
    for (const x of DEEP[id].sections.find(s => s.key === 'data').datasets) {
      if (!rows.has(x.key)) rows.set(x.key, {});
      rows.get(x.key)[id] = x;
    }
  }
  const shared = [...rows.entries()].filter(([, r]) => Object.keys(r).length > 1);
  const CAVEAT = {
    qm9: 'Not the same task: AutoGraph keeps the hydrogens (p.25), FLAGG removes them (p.17).',
    proteins: 'The same 918 protein graphs; GraphRNN splits 80/20 (p.6), AutoGraph uses GRAN’s split (p.25).',
  };
  return h('section', { class: 'common' },
    h('h2', {}, 'Datasets they share'),
    h('p', { class: 'sub' }, shared.length
      ? 'A number from one paper can be set beside another’s only on a dataset both used, in the same setting.'
      : 'These papers share no dataset.'),
    shared.length ? h('table', {},
      h('thead', {}, h('tr', {}, h('th', { class: 'ds' }, ''), deep.map(id => h('th', {}, BY[id].short)))),
      h('tbody', {}, shared.map(([key, r]) => h('tr', {},
        h('td', { class: 'ds' }, (Object.values(r)[0].name).replace(/,.*$/, ''), CAVEAT[key] ? h('span', { class: 'caveat' }, CAVEAT[key]) : null),
        deep.map(id => r[id]
          ? h('td', {}, h('span', { class: 'use' }, r[id].graphs || 'used', h('span', { class: 'pg' }, 'p.' + r[id].page)))
          : h('td', { class: 'empty' }, '—')))))) : null);
}

function route() {
  const path = location.hash.split('?')[0] || '#/';
  let view;
  if (path.startsWith('#/p/')) view = paper(path.slice(4));
  else if (path.startsWith('#/compare')) view = compare();
  else if (path.startsWith('#/visualization')) view = visualization();
  else if (path.startsWith('#/architecture')) view = architectures();
  else view = home();
  app.replaceChildren(view);
  window.scrollTo(0, Number(qs().get('y') || 0));
}
window.addEventListener('hashchange', route);
route();
