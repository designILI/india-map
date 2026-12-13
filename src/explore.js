/* ---------- Explore: charts, slicers and a table over the same data (inlined into app.html by bake.py) ---------- */
const IND = JSON.parse($('#ind').textContent);
const IX = Object.fromEntries(IND.keys.map((k, i) => [k, i]));
const X = Object.assign({level: 's', area: 'india', m: 'pop', c: 'lit', comp: 'work', top: 20, asc: false, sel: null, sort: ['m', -1]}, S.x || {});
S.x = X;
const R2 = 6371.0088 ** 2;
const areaKm = new Map();
function areaOf(key) {
  if (!areaKm.has(key)) {
    const [t, v] = key.split(':'), f = t === 's' ? sFeat.get(+v) : dFeat.get(+v);
    let a = f ? d3.geoArea(f) : null; if (a != null && a > 2 * Math.PI) a = 4 * Math.PI - a; // ring direction
    areaKm.set(key, a == null ? null : a * R2);
  }
  return areaKm.get(key);
}
const townsIn = id => (PL_BY_D.get(id) || []).filter(t => t.pop).length;
function unitD(d) {
  const c = d.c11;
  return {key: 'd:' + d.id, id: d.id, kind: 'd', name: d.name, sub: d.state, st: d.st, p11: d.p11 ?? null, p26: d.p11 != null ? dEst(d) : null,
    ind: c ? IND.d[c] : null, a11: c ? AGES.d[c] : null, a26: c ? AGES.p26.d[c] : null,
    area: c && !d.moved ? areaOf('d:' + d.id) : null, ext: !!d.moved, towns: townsIn(d.id)};
}
function unitS(s) {
  return {key: 's:' + s.id, id: s.id, kind: 's', name: s.name, sub: UT.has(s.id) ? 'Union territory' : 'State', st: s.id, p11: s.p11, p26: s.p26,
    ind: IND.s[s.id], a11: AGES.s[s.id], a26: AGES.p26.s[s.id], area: areaOf('s:' + s.id),
    towns: (distsOf.get(s.id) || []).reduce((a, id) => a + townsIn(id), 0)};
}
const addA = (a, b) => a ? a.map((x, i) => x + b[i]) : [...b];
function agg(units, name) {
  const o = {key: 'agg', kind: 'agg', name, p11: 0, p26: 0, ind: null, a11: null, a26: null, area: 0, towns: 0, n: units.length, miss: 0};
  for (const u of units) {
    if (u.p11 == null || !u.ind) { o.miss++; continue; }
    o.p11 += u.p11; o.p26 += u.p26; o.ind = addA(o.ind, u.ind); o.towns += u.towns;
    if (u.a11) { o.a11 = addA(o.a11, u.a11); o.a26 = addA(o.a26, u.a26); }
    if (u.area == null) o.area = null; else if (o.area != null) o.area += u.area;
  }
  return o;
}

/* measures: every rate is worked out from counts, so a sum of places (a group, a state) gets the right rate */
const I = (u, k) => u.ind ? u.ind[IX[k]] : null;
const rt = (a, b, m = 100) => a == null || b == null || !b ? null : m * a / b;
const ageV = u => Y26() ? u.a26 : u.a11;
const band = (u, i, sex) => { const v = ageV(u); if (!v) return null; return sex === 'b' ? v[i] : sex === 'g' ? v[NB + i] : v[i] + v[NB + i]; };
const u18 = (u, sex) => { const v = ageV(u); if (!v) return null; let s = 0; for (let i = 0; i < NB; i++) s += sex === 'g' ? v[NB + i] : sex === 'b' ? v[i] : v[i] + v[NB + i]; return s; };
const popM = u => Y26() ? u.p26 : u.p11;
const yr = () => Y26() ? '2026' : '2011';
const MS = [
  ['Population', [
    {k: 'pop', l: () => `Population, ${Y26() ? '2026 (projected)' : '2011'}`, f: popM, t: 'n', est: () => Y26()},
    {k: 'p11', l: 'Population, Census 2011', f: u => u.p11, t: 'n'},
    {k: 'p26', l: 'Population, 2026 (projected)', f: u => u.p26, t: 'n', est: () => true},
    {k: 'chg', l: 'Change 2011 to 2026 (%)', f: u => u.p11 && u.p26 ? 100 * (u.p26 / u.p11 - 1) : null, t: 'p1', only: 's'},
    {k: 'dens', l: () => `People per km², ${yr()}`, f: u => u.area ? popM(u) / u.area : null, t: 'n0'},
    {k: 'hh', l: 'Households, 2011', f: u => I(u, 'hh'), t: 'n'},
    {k: 'hhs', l: 'People per household, 2011', f: u => rt(I(u, 'p'), I(u, 'hh'), 1), t: 'd2'},
    {k: 'sexr', l: 'Women per 1,000 men, 2011', f: u => rt(I(u, 'f'), I(u, 'm'), 1000), t: 'n0'},
    {k: 'urb', l: 'Living in towns (%), 2011', f: u => rt(I(u, 'urb'), I(u, 'p')), t: 'p1'},
    {k: 'towns', l: 'Towns of 10,000 or more, 2011', f: u => u.towns, t: 'n'},
  ]],
  ['Children', [
    {k: 'u18', l: () => `Children under 18, ${yr()}`, f: u => u18(u), t: 'n', est: () => Y26()},
    {k: 'u18p', l: () => `Children under 18 (% of people), ${yr()}`, f: u => rt(u18(u), u18(u) == null ? null : popM(u)), t: 'p1', est: () => Y26()},
    {k: 'g18', l: () => `Girls per 1,000 boys under 18, ${yr()}`, f: u => rt(u18(u, 'g'), u18(u, 'b'), 1000), t: 'n0', est: () => Y26()},
    {k: 'c06', l: 'Children aged 0 to 6 (% of people), 2011', f: u => rt(I(u, 'p06'), I(u, 'p')), t: 'p1'},
    {k: 'csr', l: 'Girls per 1,000 boys aged 0 to 6, 2011', f: u => rt(I(u, 'f06'), I(u, 'm06'), 1000), t: 'n0'},
    ...AGES.bands.map((b, i) => ({k: 'b' + i, l: () => `Children aged ${b.toLowerCase()}, ${yr()}`, f: u => band(u, i), t: 'n', est: () => Y26()})),
  ]],
  ['Literacy', [
    {k: 'lit', l: 'Literacy rate (%), 2011', f: u => rt(I(u, 'lit'), I(u, 'p') - I(u, 'p06')), t: 'p1'},
    {k: 'mlit', l: 'Male literacy (%), 2011', f: u => rt(I(u, 'mlit'), I(u, 'm') - I(u, 'm06')), t: 'p1'},
    {k: 'flit', l: 'Female literacy (%), 2011', f: u => rt(I(u, 'flit'), I(u, 'f') - I(u, 'f06')), t: 'p1'},
    {k: 'gap', l: 'Gap, male minus female literacy (points), 2011', f: u => { const a = rt(I(u, 'mlit'), I(u, 'm') - I(u, 'm06')), b = rt(I(u, 'flit'), I(u, 'f') - I(u, 'f06')); return a == null || b == null ? null : a - b; }, t: 'p1'},
  ]],
  ['Social groups', [
    {k: 'sc', l: 'Scheduled Castes (% of people), 2011', f: u => rt(I(u, 'sc'), I(u, 'p')), t: 'p1'},
    {k: 'stp', l: 'Scheduled Tribes (% of people), 2011', f: u => rt(I(u, 'st'), I(u, 'p')), t: 'p1'},
  ]],
  ['Work', [
    {k: 'wpr', l: 'Working (% of people), 2011', f: u => rt(I(u, 'work'), I(u, 'p')), t: 'p1'},
    {k: 'fwpr', l: 'Women working (% of women), 2011', f: u => rt(I(u, 'fwork'), I(u, 'f')), t: 'p1'},
    {k: 'cl', l: 'Cultivators (% of workers), 2011', f: u => rt(I(u, 'cl'), I(u, 'work')), t: 'p1'},
    {k: 'al', l: 'Agricultural labourers (% of workers), 2011', f: u => rt(I(u, 'al'), I(u, 'work')), t: 'p1'},
    {k: 'hhi', l: 'Household industry (% of workers), 2011', f: u => rt(I(u, 'hhi'), I(u, 'work')), t: 'p1'},
    {k: 'ot', l: 'Other work (% of workers), 2011', f: u => rt(I(u, 'ot'), I(u, 'work')), t: 'p1'},
  ]],
];
const MM = new Map(MS.flatMap(([, ms]) => ms).map(m => [m.k, m]));
const lab = m => typeof m.l === 'function' ? m.l() : m.l;
const isEst = (m, lvl) => (m.est && m.est()) && (lvl === 'd' || m.k !== 'pop' && m.k !== 'p26');
function fmtV(v, t) {
  if (v == null || !isFinite(v)) return '–';
  return t === 'p1' ? v.toFixed(1) + '%' : t === 'd2' ? v.toFixed(2) : fmtN(Math.round(v));
}
const COMPS = {
  work: {l: 'Workers by type, 2011', parts: [['Cultivators', u => I(u, 'cl')], ['Agricultural labourers', u => I(u, 'al')], ['Household industry', u => I(u, 'hhi')], ['Other work', u => I(u, 'ot')]], col: ['#257de0', '#f47230', '#00b894', '#f2a600']},
  social: {l: 'Scheduled Castes and Tribes, 2011', parts: [['Scheduled Castes', u => I(u, 'sc')], ['Scheduled Tribes', u => I(u, 'st')], ['Others', u => I(u, 'p') - I(u, 'sc') - I(u, 'st')]], col: ['#257de0', '#f47230', '#00b894']},
  urban: {l: 'Towns and villages, 2011', parts: [['In towns', u => I(u, 'urb')], ['In villages', u => I(u, 'p') - I(u, 'urb')]], col: ['#257de0', '#f47230']},
  age: {l: () => `Children by age, ${yr()}`, parts: [['Under 5', u => band(u, 0)], ['5 to 9', u => band(u, 1) + band(u, 2)], ['10 to 13', u => band(u, 3) + band(u, 4)], ['14 to 17', u => band(u, 5) + band(u, 6)]], col: ['#84b9f3', '#338ced', '#1b64be', '#0e3d7e']},
  sex: {l: () => `Children under 18 by sex, ${yr()}`, parts: [['Boys', u => u18(u, 'b')], ['Girls', u => u18(u, 'g')]], col: ['var(--boy)', 'var(--girl)']},
};

/* the places in view, from the slicers */
function scope() {
  const lvl = X.level, a = X.area;
  let units, name = 'All India';
  if (a.startsWith('st:')) {
    const st = +a.slice(3); name = ST.get(st).name;
    units = (distsOf.get(st) || []).map(id => unitD(D.get(id)));
  } else if (a.startsWith('g:') || a === 'groups') {
    const gs = a === 'groups' ? S.groups : S.groups.filter(g => g.id === a.slice(2));
    name = a === 'groups' ? 'My groups' : gs[0] ? gs[0].name : 'Group';
    const keys = new Set();
    for (const g of gs) for (const k of g.items) {
      const [t, v] = k.split(':');
      if (lvl === 's') keys.add(t === 's' ? k : null);
      else if (t === 'd') keys.add(k); else for (const id of distsOf.get(+v) || []) keys.add('d:' + id);
    }
    keys.delete(null);
    units = [...keys].map(k => k[0] === 's' ? unitS(ST.get(+k.slice(2))) : unitD(D.get(+k.slice(2))));
  } else {
    units = lvl === 's' ? POP.states.map(unitS) : POP.districts.map(d => unitD(d));
  }
  const all = a.startsWith('st:') ? unitS(ST.get(+a.slice(3))) : a === 'india' ? indiaUnit() : agg(units, name);
  return {units, all, name, lvl: a.startsWith('st:') ? 'd' : lvl};
}
function indiaUnit() {
  return {key: 'agg', kind: 'agg', name: 'All India', p11: META.india_2011, p26: META.india_2026, ind: IND.india, a11: AGES.india, a26: AGES.p26.india,
    area: POP.states.reduce((a, s) => a + areaOf('s:' + s.id), 0), towns: PL.filter(t => t.pop).length, n: 0, miss: 0};
}
const colOf = u => { const g = u.kind === 's' ? groupOf('s:' + u.id) : groupOf('d:' + u.id) || groupOf('s:' + u.st); return g ? g.color : null; };
const anyGroups = () => S.groups.some(g => g.items.length);
const BAR = '#2370cd';

/* ---------- layout ---------- */
function exploreHTML() {
  const mOpts = sel => MS.map(([cat, ms]) => `<optgroup label="${esc(cat)}">${ms.map(m => `<option value="${m.k}"${m.k === sel ? ' selected' : ''}>${esc(lab(m))}</option>`).join('')}</optgroup>`).join('');
  const gs = S.groups.filter(g => g.items.length);
  $('#xArea').innerHTML = `<option value="india">All India</option>${gs.length ? `<optgroup label="My groups"><option value="groups">All my groups</option>${gs.map(g => `<option value="g:${g.id}">${esc(g.name)}</option>`).join('')}</optgroup>` : ''}<optgroup label="One state (its districts)">${ORDER.map(st => `<option value="st:${st}">${esc(ST.get(st).name)}</option>`).join('')}</optgroup>`;
  if (![...$('#xArea').options].some(o => o.value === X.area)) X.area = 'india';
  $('#xArea').value = X.area;
  $('#xM').innerHTML = mOpts(X.m); $('#xC').innerHTML = mOpts(X.c);
  $('#xComp').innerHTML = Object.entries(COMPS).map(([k, c]) => `<option value="${k}"${k === X.comp ? ' selected' : ''}>${esc(typeof c.l === 'function' ? c.l() : c.l)}</option>`).join('');
  $('#xTop').value = String(X.top);
  for (const [id, v] of [['#xLs', 's'], ['#xLd', 'd']]) { $(id).classList.toggle('on', X.level === v || (v === 'd' && X.area.startsWith('st:'))); }
  $('#xLs').disabled = X.area.startsWith('st:');
}

let xTipEl = null;
function xTip(e, html) { const t = $('#tip'); if (!html) { t.style.display = 'none'; return; } t.innerHTML = html; t.style.display = 'block'; t.style.left = Math.min(innerWidth - 290, e.clientX + 14) + 'px'; t.style.top = (e.clientY + 14) + 'px'; }
function tipFor(u, sc) {
  const m = MM.get(X.m), c = MM.get(X.c);
  return `<b>${esc(u.name)}</b>${u.kind === 'd' ? ` <i>${esc(u.sub)}</i>` : ''}<br>${esc(lab(m))}: ${fmtV(m.f(u), m.t)}${isEst(m, u.kind) ? ' <i>(estimate)</i>' : ''}<br>${esc(lab(c))}: ${fmtV(c.f(u), c.t)}${isEst(c, u.kind) ? ' <i>(estimate)</i>' : ''}${u.ext ? '<br><i>2011 figures for the district as it was then</i>' : ''}<br><i>Click to select</i>`;
}
function setSel(k) { X.sel = X.sel === k ? null : k; renderExplore(); persist(); }

function renderExplore() {
  if (S.view !== 'explore') return;
  exploreHTML();
  const sc = scope(), m = MM.get(X.m), c = MM.get(X.c);
  if (m.only && sc.lvl !== m.only) { $('#xNote').innerHTML = `<b>${esc(lab(m))}</b> is a state figure: there is no official projection for districts. Showing states.`; }
  const lvl = m.only || sc.lvl;
  const units = (m.only && sc.lvl !== m.only ? POP.states.map(unitS) : sc.units);
  const val = u => m.f(u), withV = units.filter(u => val(u) != null && isFinite(val(u)));
  const noData = units.length - withV.length;
  const sel = X.sel ? units.find(u => u.key === X.sel) || null : null;
  if (X.sel && !sel) X.sel = null;
  const allV = m.f(sc.all);
  // KPIs
  const sorted = [...withV].sort((a, b) => val(b) - val(a));
  const hi = sorted[0], lo = sorted[sorted.length - 1];
  const med = sorted.length ? val(sorted[Math.floor(sorted.length / 2)]) : null;
  const unitWord = lvl === 's' ? 'states and UTs' : 'districts';
  const estTag = isEst(m, lvl) ? ' <span class="est">estimate, not official</span>' : '';
  $('#xKpi').innerHTML = [
    [`${esc(sc.name)}: people`, fmtN(popM(sc.all)), `${short(popM(sc.all))} · ${Y26() ? 'projected 2026' : 'Census 2011'}`],
    [`${esc(sc.name)}: ${esc(lab(m))}`, fmtV(allV, m.t) + estTag, `${withV.length} ${unitWord}; middle value ${fmtV(med, m.t)}`],
    ['Highest', hi ? esc(hi.name) : '–', hi ? fmtV(val(hi), m.t) + (hi.kind === 'd' ? ' · ' + esc(hi.sub) : '') : ''],
    ['Lowest', lo ? esc(lo.name) : '–', lo ? fmtV(val(lo), m.t) + (lo.kind === 'd' ? ' · ' + esc(lo.sub) : '') : ''],
  ].map(([a, b, cc]) => `<div class="kpi"><p class="kl">${a}</p><p class="kv1">${b}</p><p class="kn">${cc}</p></div>`).join('');
  const notes = [];
  if (!(m.only && sc.lvl !== m.only)) $('#xNote').textContent = '';
  if (noData) notes.push(`${noData} ${lvl === 's' ? 'states' : 'districts'} have no figure for this (most were created after 2011, so Census 2011 has no separate count for them).`);
  if (isEst(m, lvl) || isEst(c, lvl)) notes.push('Figures marked as estimates are not official: districts scale their 2011 count by their state\'s projected change, and children by age are scaled by each state\'s projected change for that age and sex.');
  if (lvl === 'd' && units.some(u => u.ext)) notes.push('A district that has lost area since 2011 shows its 2011 figures for its 2011 extent (and no people per km²).');
  $('#xNote').innerHTML += (notes.length ? ' ' : '') + notes.map(esc).join(' ');
  $('#xSel').innerHTML = sel ? `Selected: <b>${esc(sel.name)}</b>${sel.kind === 'd' ? ' (' + esc(sel.sub) + ')' : ''} <button class="sm" id="xOpen">Open on the map</button> <button class="sm" id="xClear">Clear</button>` : '<span class="note">Click a bar, dot or row to select a place; it is highlighted in every chart.</span>';
  rankChart($('#xRank'), withV, val, m, allV, sc, lvl);
  scatter($('#xScat'), units, m, c, sc, lvl);
  pyramid($('#xPyr'), sel, sc);
  compChart($('#xCompC'), sorted, sel, sc);
  table($('#xTab'), units, m, c, lvl);
  $('#xRankH').textContent = lab(m); $('#xScatH').textContent = `${lab(m)} against ${lab(c)}`;
  $('#xPyrH').textContent = `Children by age and sex, ${yr()}: ${sel ? sel.name : sc.name}`;
}

const fitTxt = (t, w, size = 12, weight = 400) => { if (tw(t, size, weight) <= w) return t; while (t.length > 3 && tw(t + '…', size, weight) > w) t = t.slice(0, -1); return t.trimEnd() + '…'; };
const inkOn = c => c.startsWith('#') && lum(c) > 0.3 ? '#16233B' : '#FFFFFF';
/* ranked bars */
function rankChart(el, us, val, m, allV, sc, lvl) {
  const o = [...us].sort((a, b) => (val(a) - val(b)) * (X.asc ? 1 : -1));
  const n = X.top === 0 ? o.length : Math.min(X.top, o.length), rows = o.slice(0, n);
  if (X.sel && !rows.some(u => u.key === X.sel)) { const s = o.find(u => u.key === X.sel); if (s) rows.push(s); }
  const W = el.clientWidth || 500, rh = 22, top = 16, H = rows.length * rh + 30 + top, lw = Math.min(170, W * 0.34), vw2 = 78;
  const vmax = d3.max(rows, val) || 1, vmin = Math.min(0, d3.min(rows, val) || 0);
  const x = d3.scaleLinear().domain([vmin, Math.max(vmax, allV || 0)]).range([lw, W - vw2]).nice();
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', `Ranking by ${lab(m)}`);
  svg.append('g').attr('transform', `translate(0,${H - 22})`).attr('class', 'ax').call(d3.axisBottom(x).ticks(Math.max(2, Math.floor((W - lw - vw2) / 90))).tickFormat(v => m.t === 'p1' ? v + '%' : compactN(v)).tickSizeOuter(0));
  svg.append('g').attr('class', 'grid').selectAll('line').data(x.ticks(Math.max(2, Math.floor((W - lw - vw2) / 90)))).join('line').attr('x1', d => x(d)).attr('x2', d => x(d)).attr('y1', top).attr('y2', H - 22);
  const g = svg.append('g').selectAll('g').data(rows).join('g').attr('transform', (d, i) => `translate(0,${i * rh + 4 + top})`).attr('class', d => 'row' + (d.key === X.sel ? ' on' : '')).style('cursor', 'pointer')
    .on('click', (e, d) => setSel(d.key)).on('mousemove', (e, d) => xTip(e, tipFor(d))).on('mouseleave', e => xTip(e, null));
  g.append('rect').attr('x', 0).attr('width', W).attr('height', rh).attr('fill', 'transparent');
  g.append('text').attr('x', lw - 8).attr('y', rh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'lbl').text(d => fitTxt((d === rows[n] ? '' : (o.indexOf(d) + 1) + '. ') + d.name, lw - 12));
  const bc = d => (d.key === X.sel ? C.navy : anyGroups() ? colOf(d) || '#9DB3CF' : BAR);
  g.append('path').attr('d', d => { const x0 = x(Math.min(0, val(d))), x1 = x(Math.max(0, val(d))), w = Math.max(1, x1 - x0), h = rh - 8, r = Math.min(4, w / 2); return `M${x0},4h${w - r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - r)}z`; }).attr('fill', bc);
  g.append('text').attr('x', d => x(Math.max(0, val(d))) + 5).attr('y', rh / 2).attr('dy', '0.35em').attr('class', 'val').text(d => fmtV(val(d), m.t));
  if (allV != null) {
    const ax = x(allV);
    svg.append('line').attr('x1', ax).attr('x2', ax).attr('y1', top - 2).attr('y2', H - 22).attr('class', 'ref');
    const right = ax > W - 160;
    svg.append('text').attr('x', right ? ax - 4 : ax + 4).attr('y', 10).attr('text-anchor', right ? 'end' : 'start').attr('class', 'reft').text(`${sc.name}: ${fmtV(allV, m.t)}`);
  }
  el.replaceChildren(svg.node());
  $('#xRankN').textContent = `${X.asc ? 'Lowest' : 'Highest'} ${n} of ${o.length}`;
}

/* scatter: measure (up) against the comparison (across); dot area = people */
function scatter(el, units, m, c, sc, lvl) {
  const us = units.filter(u => [m.f(u), c.f(u)].every(v => v != null && isFinite(v)));
  const W = el.clientWidth || 500, H = Math.max(260, Math.min(420, W * 0.7)), ml = 56, mb = 40, mt = 12, mr = 16;
  const x = d3.scaleLinear().domain(d3.extent(us, c.f)).nice().range([ml, W - mr]);
  const y = d3.scaleLinear().domain(d3.extent(us, m.f)).nice().range([H - mb, mt]);
  const r = d3.scaleSqrt().domain([0, d3.max(us, popM) || 1]).range([2.5, lvl === 's' ? 18 : 11]);
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', `${lab(m)} against ${lab(c)}`);
  const tf = t => v => t === 'p1' ? v + '%' : compactN(v);
  svg.append('g').attr('class', 'grid').selectAll('line').data(y.ticks(5)).join('line').attr('x1', ml).attr('x2', W - mr).attr('y1', d => y(d)).attr('y2', d => y(d));
  svg.append('g').attr('class', 'ax').attr('transform', `translate(0,${H - mb})`).call(d3.axisBottom(x).ticks(Math.max(2, Math.floor(W / 110))).tickFormat(tf(c.t)).tickSizeOuter(0));
  svg.append('g').attr('class', 'ax').attr('transform', `translate(${ml},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(tf(m.t)).tickSizeOuter(0));
  svg.append('text').attr('class', 'axt').attr('x', W - mr).attr('y', H - 6).attr('text-anchor', 'end').text(lab(c) + ' →');
  svg.append('text').attr('class', 'axt').attr('x', ml + 4).attr('y', mt + 2).attr('dy', '0.7em').text('↑ ' + lab(m));
  const mx = c.f(sc.all), my = m.f(sc.all);
  if (mx != null) svg.append('line').attr('class', 'ref').attr('x1', x(mx)).attr('x2', x(mx)).attr('y1', mt).attr('y2', H - mb);
  if (my != null) svg.append('line').attr('class', 'ref').attr('x1', ml).attr('x2', W - mr).attr('y1', y(my)).attr('y2', y(my));
  const ord = [...us].sort((a, b) => popM(b) - popM(a));
  svg.append('g').selectAll('circle').data(ord).join('circle').attr('cx', d => x(c.f(d))).attr('cy', d => y(m.f(d))).attr('r', d => r(popM(d) || 0))
    .attr('fill', d => d.key === X.sel ? C.navy : anyGroups() ? colOf(d) || '#9DB3CF' : BAR).attr('fill-opacity', d => d.key === X.sel ? 1 : 0.72).attr('stroke', '#fff').attr('stroke-width', d => d.key === X.sel ? 2 : 1)
    .style('cursor', 'pointer').on('click', (e, d) => setSel(d.key)).on('mousemove', (e, d) => xTip(e, tipFor(d))).on('mouseleave', e => xTip(e, null));
  // name the selected place and the extremes
  const named = new Set([X.sel, ...[d3.greatest(us, m.f), d3.least(us, m.f), d3.greatest(us, c.f), d3.least(us, c.f)].map(u => u && u.key)]);
  svg.append('g').selectAll('text').data(us.filter(u => named.has(u.key))).join('text').attr('class', d => 'dl' + (d.key === X.sel ? ' on' : ''))
    .attr('x', d => x(c.f(d)) + (x(c.f(d)) > W - 120 ? -r(popM(d) || 0) - 3 : r(popM(d) || 0) + 3)).attr('text-anchor', d => x(c.f(d)) > W - 120 ? 'end' : 'start')
    .attr('y', d => y(m.f(d))).attr('dy', '0.35em').text(d => d.name);
  el.replaceChildren(svg.node());
  $('#xScatN').textContent = `${us.length} ${lvl === 's' ? 'states and UTs' : 'districts'}; dot size = people. Dashed lines: ${sc.name}.`;
}

/* children by age: % of under-18s in each band, boys left, girls right; area as outline when a place is selected */
function pyramid(el, sel, sc) {
  const u = sel || sc.all, v = ageV(u), base = sel ? ageV(sc.all) : null;
  if (!v) { el.innerHTML = '<p class="note">No figures for this place by age (it was created after 2011).</p>'; return; }
  const tot = v.reduce((a, b) => a + b, 0), bt = base ? base.reduce((a, b) => a + b, 0) : 1;
  const W = el.clientWidth || 420, rh = 26, H = NB * rh + 26, mid = W / 2, lw = 74;
  const mx = d3.max([...v.map(x => x / tot), ...(base ? base.map(x => x / bt) : [])]);
  const s = d3.scaleLinear().domain([0, mx]).range([0, mid - lw / 2 - 52]);
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Children by age and sex');
  svg.append('text').attr('x', mid - lw / 2 - 4).attr('y', 12).attr('text-anchor', 'end').attr('class', 'hd').text('Boys');
  svg.append('text').attr('x', mid + lw / 2 + 4).attr('y', 12).attr('class', 'hd').text('Girls');
  const g = svg.append('g').attr('transform', 'translate(0,22)');
  AGES.bands.forEach((b, i) => {
    const yy = (NB - 1 - i) * rh, bv = v[i], gv = v[NB + i], bw = s(bv / tot), gw = s(gv / tot);
    const t = `<b>${esc(u.name)}</b>, ${esc(b.toLowerCase())}<br>Boys ${fmtN(bv)} (${(100 * bv / tot).toFixed(1)}%), girls ${fmtN(gv)} (${(100 * gv / tot).toFixed(1)}%)${Y26() ? '<br><i>estimate, not official</i>' : ''}`;
    const row = g.append('g').on('mousemove', e => xTip(e, t)).on('mouseleave', e => xTip(e, null));
    row.append('rect').attr('x', mid - lw / 2 - bw).attr('y', yy + 3).attr('width', bw).attr('height', rh - 6).attr('rx', 3).attr('fill', 'var(--boy)');
    row.append('rect').attr('x', mid + lw / 2).attr('y', yy + 3).attr('width', gw).attr('height', rh - 6).attr('rx', 3).attr('fill', 'var(--girl)');
    row.append('text').attr('x', mid).attr('y', yy + rh / 2).attr('dy', '0.35em').attr('text-anchor', 'middle').attr('class', 'lbl').text(b);
    row.append('text').attr('x', mid - lw / 2 - bw - 4).attr('y', yy + rh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'val').text((100 * bv / tot).toFixed(1) + '%');
    row.append('text').attr('x', mid + lw / 2 + gw + 4).attr('y', yy + rh / 2).attr('dy', '0.35em').attr('class', 'val').text((100 * gv / tot).toFixed(1) + '%');
    if (base) {
      const bb = s(base[i] / bt), gg = s(base[NB + i] / bt);
      g.append('path').attr('class', 'cmp').attr('d', `M${mid - lw / 2 - bb},${yy + 1}v${rh - 2}M${mid + lw / 2 + gg},${yy + 1}v${rh - 2}`);
    }
  });
  const ft = document.createElement('p'); ft.className = 'note';
  ft.textContent = `Share of all ${fmtN(tot)} children under 18 in ${u.name}${base ? `. Dark ticks: ${sc.name}.` : '.'}${Y26() ? ' Estimate, not official.' : ''}`;
  el.replaceChildren(svg.node(), ft);
}

/* make-up: 100% stacked bars for the whole area, the selected place and the top of the ranking */
function compChart(el, sorted, sel, sc) {
  const cp = COMPS[X.comp], parts = cp.parts;
  const rows = [sc.all, ...(sel ? [sel] : []), ...sorted.filter(u => u !== sel).slice(0, 10)].filter(u => parts.every(([, f]) => f(u) != null && isFinite(f(u))));
  const W = el.clientWidth || 420, rh = 24, lw = Math.min(150, W * 0.32), H = rows.length * rh + 34;
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', typeof cp.l === 'function' ? cp.l() : cp.l);
  let lx = 0; const lg = svg.append('g');
  parts.forEach(([n], i) => { const gg = lg.append('g').attr('transform', `translate(${lx},4)`); gg.append('rect').attr('width', 11).attr('height', 11).attr('rx', 2).attr('fill', cp.col[i]); const t = gg.append('text').attr('x', 15).attr('y', 6).attr('dy', '0.35em').attr('class', 'lgd').text(n); lx += 15 + tw(n, 12, 400) + 14; });
  const x = d3.scaleLinear().domain([0, 1]).range([lw, W - 6]);
  rows.forEach((u, ri) => {
    const vals = parts.map(([, f]) => Math.max(0, f(u))), tot = vals.reduce((a, b) => a + b, 0) || 1;
    const g = svg.append('g').attr('transform', `translate(0,${ri * rh + 26})`).style('cursor', u.kind === 'agg' ? 'default' : 'pointer').on('click', () => u.kind !== 'agg' && setSel(u.key));
    g.append('text').attr('x', lw - 8).attr('y', rh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'lbl' + (u.key === X.sel || u.kind === 'agg' ? ' b' : '')).text(fitTxt(u.kind === 'agg' ? sc.name : u.name, lw - 12));
    let acc = 0;
    vals.forEach((v, i) => {
      const f0 = acc / tot, f1 = (acc + v) / tot; acc += v;
      const w = Math.max(0, x(f1) - x(f0) - 2);
      g.append('rect').attr('x', x(f0)).attr('y', 3).attr('width', w).attr('height', rh - 6).attr('fill', cp.col[i]).attr('rx', 2)
        .on('mousemove', e => xTip(e, `<b>${esc(u.kind === 'agg' ? sc.name : u.name)}</b><br>${esc(parts[i][0])}: ${fmtN(Math.round(v))} (${(100 * v / tot).toFixed(1)}%)`)).on('mouseleave', e => xTip(e, null));
      if (w > 34) g.append('text').attr('x', x(f0) + 4).attr('y', rh / 2).attr('dy', '0.35em').attr('class', 'seg').style('fill', inkOn(cp.col[i])).text(Math.round(100 * v / tot) + '%');
    });
  });
  el.replaceChildren(svg.node());
}

/* table + CSV */
let tabRows = [];
function table(el, units, m, c, lvl) {
  const cols = [['name', lvl === 's' ? 'State / UT' : 'District', u => u.name, 0], ...(lvl === 'd' ? [['sub', 'State', u => u.sub, 0]] : []),
    ['pop', Y26() ? 'People, 2026' : 'People, 2011', popM, 'n'], ['m', lab(m), m.f, m.t], ['c', lab(c), c.f, c.t]];
  const [sk, sd] = X.sort, sc = cols.find(x => x[0] === sk) || cols[3];
  const rows = [...units].sort((a, b) => { const x = sc[2](a), y = sc[2](b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sd; });
  tabRows = rows;
  el.innerHTML = `<thead><tr>${cols.map(([k, l, , t]) => `<th data-xs="${k}" class="${t ? 'n' : ''}" aria-sort="${k === sk ? (sd > 0 ? 'ascending' : 'descending') : 'none'}">${esc(l)}${k === sk ? (sd > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead><tbody>${rows.map(u => `<tr data-xk="${u.key}" class="${u.key === X.sel ? 'sel' : ''}">${cols.map(([k, , f, t]) => `<td class="${t ? 'n' : ''}">${t ? fmtV(f(u), t) + ((k === 'm' && isEst(m, u.kind)) || (k === 'c' && isEst(c, u.kind)) ? '*' : '') : esc(f(u))}</td>`).join('')}</tr>`).join('')}</tbody>`;
  $('#xTabN').textContent = `${rows.length} rows.${isEst(m, lvl) || isEst(c, lvl) || (lvl === 'd' && Y26()) ? ' * estimate, not official.' : ''} The CSV has every measure.`;
}
function csv() {
  const sc = scope(), lvl = sc.lvl, ms = [...MM.values()].filter(m => (!m.only || m.only === lvl) && m.k !== 'pop');
  const q = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  const head = ['name', ...(lvl === 'd' ? ['state', 'lgd_code'] : ['state_lgd']), ...ms.map(m => lab(m) + (isEst(m, lvl) ? ' [estimate, not official]' : ''))];
  const lines = [head.map(q).join(','), ...tabRows.map(u => [u.name, ...(lvl === 'd' ? [u.sub, D.get(u.id).lgd ?? ''] : [u.id]), ...ms.map(m => { const v = m.f(u); return v == null || !isFinite(v) ? '' : m.t === 'p1' || m.t === 'd2' ? v.toFixed(2) : Math.round(v); })].map(q).join(','))];
  lines.push('', q(`Sources: ${META.credit}. ${META.pop_credit}. Census 2011 Primary Census Abstract and table C-13. Estimates are not official.`));
  const b = new Blob(['﻿' + lines.join('\n')], {type: 'text/csv'}), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = `india-${slug(sc.name)}-${lvl === 's' ? 'states' : 'districts'}-${yr()}.csv`; document.body.append(a); a.click(); a.remove();
}

/* ---------- colour the map by a measure ---------- */
const CM_COL = ['#cce3fd', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e'];
let CM = null;
function buildCM() {
  CM = null; if (!S.cmap) return;
  const m = MM.get(S.cmap.m); if (!m) { S.cmap = null; return; }
  const lvl = m.only || S.cmap.lvl;
  const us = lvl === 's' ? POP.states.map(unitS) : POP.districts.map(d => unitD(d));
  const vals = us.map(u => [u, m.f(u)]).filter(([, v]) => v != null && isFinite(v));
  const q = d3.scaleQuantile().domain(vals.map(([, v]) => v)).range(CM_COL);
  const by = new Map(vals.map(([u, v]) => [u.key, v]));
  CM = {m, lvl, q, by, s: new Map(), d: new Map()};
  if (lvl === 's') for (const s of POP.states) { const v = by.get('s:' + s.id); CM.s.set(s.id, v == null ? C.mute : q(v)); }
  else for (const d of POP.districts) { const v = by.get('d:' + d.id); CM.d.set(d.id, v == null ? C.mute : q(v)); }
  const th = q.quantiles(), ext = d3.extent(vals, ([, v]) => v);
  const edges = [ext[0], ...th, ext[1]];
  $('#cmleg').hidden = false;
  $('#cmleg').innerHTML = `<b>${esc(lab(m))}</b>${isEst(m, lvl) ? ' <span class="est">estimate</span>' : ''}<br><small>${lvl === 's' ? 'States' : 'Districts'}, in five equal-sized sets</small>
    ${CM_COL.map((c, i) => `<div class="cmr"><i style="background:${c}"></i>${fmtV(edges[i], m.t)} to ${fmtV(edges[i + 1], m.t)}</div>`).join('')}
    <div class="cmr"><i style="background:${C.mute}"></i>No figure</div><button class="sm" id="cmOff">Back to group colours</button>`;
}
function cmValue(key) { if (!CM) return ''; const [t, v] = key.split(':'); const k = CM.lvl === 's' ? 's:' + (t === 's' ? v : D.get(+v).st) : key; const x = CM.by.get(k); return `<br>${esc(lab(CM.m))}: ${fmtV(x, CM.m.t)}`; }

/* ---------- switching views ---------- */
function setView(v) {
  S.view = v; document.body.classList.toggle('xview', v === 'explore');
  $('#vMap').classList.toggle('on', v !== 'explore'); $('#vExp').classList.toggle('on', v === 'explore');
  $('#vMap').setAttribute('aria-pressed', v !== 'explore'); $('#vExp').setAttribute('aria-pressed', v === 'explore');
  if (v === 'explore') { if (X.area === 'india' && S.focus != null && !X.touched) { X.area = 'st:' + S.focus; X.level = 'd'; } renderExplore(); }
  persist(); update();
}
$('#vMap').onclick = () => setView('map');
$('#vExp').onclick = () => setView('explore');
const xset = (k, v) => { X[k] = v; X.touched = true; renderExplore(); persist(); };
$('#xLs').onclick = () => xset('level', 's');
$('#xLd').onclick = () => xset('level', 'd');
$('#xArea').onchange = e => { const v = e.target.value; X.sel = null; if (v.startsWith('st:')) X.level = 'd'; xset('area', v); };
$('#xM').onchange = e => xset('m', e.target.value);
$('#xC').onchange = e => xset('c', e.target.value);
$('#xComp').onchange = e => xset('comp', e.target.value);
$('#xTop').onchange = e => xset('top', +e.target.value);
$('#xAsc').onclick = () => { xset('asc', !X.asc); $('#xAsc').textContent = X.asc ? 'Lowest first' : 'Highest first'; };
$('#xSwap').onclick = () => { const a = X.m; X.m = X.c; X.c = a; xset('m', X.m); };
$('#xCsv').onclick = csv;
$('#xMap').onclick = () => { const sc = scope(); S.cmap = {m: X.m, lvl: sc.lvl}; if (X.area.startsWith('st:')) { setView('map'); openState(+X.area.slice(3)); } else setView('map'); };
$('#explore').addEventListener('click', e => {
  const th = e.target.closest('th[data-xs]'); if (th) { const k = th.dataset.xs; X.sort = X.sort[0] === k ? [k, -X.sort[1]] : [k, k === 'name' || k === 'sub' ? 1 : -1]; renderExplore(); return; }
  const tr = e.target.closest('tr[data-xk]'); if (tr) { setSel(tr.dataset.xk); return; }
  if (e.target.id === 'xClear') { X.sel = null; renderExplore(); }
  if (e.target.id === 'xOpen' && X.sel) { const [t, v] = X.sel.split(':'); setView('map'); if (t === 's') openState(+v); else selectDistrict(+v, true); }
});
$('#mapwrap').addEventListener('click', e => { if (e.target.id === 'cmOff') { S.cmap = null; $('#cmleg').hidden = true; update(); } });
let xrT = 0;
new ResizeObserver(() => { if (S.view === 'explore') { clearTimeout(xrT); xrT = setTimeout(renderExplore, 120); } }).observe($('#explore'));

if (S.view === 'explore') setTimeout(() => setView('explore'));
