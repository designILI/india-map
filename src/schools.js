/* ---------- Explore data: Schools. Compare the schools in groups, networks and states ---------- */
const XS_DEF = {mode: 'places', ss: null, sst: [1, 1, 1, 1], smin: '', smax: '', sdim: 'set', sm: 'gpb', ssort: ['c', -1], bsort: ['v', -1], sf: null, swho: 'all'};
Object.assign(X_DEF, XS_DEF);
for (const [k, v] of Object.entries(XS_DEF)) if (X[k] === undefined) X[k] = JSON.parse(JSON.stringify(v));
const ST_COL = ['#2E6F95', '#5B8C3A', '#B5467B', '#C9A227', '#6C5BA8', '#2A9D8F', '#8C5A3C', '#D1495B'];
const NE_COL = '#7A7F8A';
const pctS = (a, b) => b ? Math.round(100 * a / b) + '%' : '–';
const plural = (n, w, ws) => `${fmtN(n)} ${n === 1 ? w : ws || w + 's'}`;
const med = a => { if (!a.length) return null; const s = Float64Array.from(a).sort(); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const kids = p => p.b == null || p.g == null ? null : p.b + p.g;
const gDists = g => [...new Set(g.items.flatMap(k => { const [t, v] = k.split(':'); return t === 's' ? distsOf.get(+v) || [] : [+v]; }))];
const SCH_BY_D = d3.group(SCHP, p => p.d);
const schOfDs = ds => ds.flatMap(d => SCH_BY_D.get(d) || []);

/* nearest other government school, in a straight line (from the road file once loaded, else a grid search) and by road */
const NEAR_L = new Float32Array(SCH_IX.length).fill(NaN);
function nearL(p) { if (RD.st === 'ready' && RD.sn[p.i] >= 0) return RD.sd[p.i] / 1000; let v = NEAR_L[p.i]; if (Number.isNaN(v)) { const L = nearestLine(p); v = NEAR_L[p.i] = L ? L[1] : Infinity; } return v; }
const nearR = p => RD.st === 'ready' && RD.ni[p.i] >= 0 && isFinite(RD.nd[p.i]) ? RD.nd[p.i] / 1000 : null;
const roadOn = () => isRoad() && RD.st === 'ready';
const nearK = p => { if (roadOn()) return nearR(p); const v = nearL(p); return isFinite(v) ? v : null; };
const DWORD = () => roadOn() ? 'by road' : 'in a straight line';

/* the sets that can be compared */
function xsAvail() {
  const a = [];
  for (const g of S.groups) {
    const ds = gDists(g), nets = S.nets.filter(n => n.parent === 'g:' + g.id);
    if (ds.length) a.push({k: 'g:' + g.id, kind: 'g', name: g.name, sub: 'all government schools in its places', col: g.color, depth: 0});
    if (nets.length) a.push({k: 'gn:' + g.id, kind: 'gn', name: g.name + ': its networks', sub: `the schools in its ${nets.length === 1 ? 'network' : nets.length + ' networks'}`, col: g.color, depth: 1});
  }
  for (const [n, d] of netTree()) a.push({k: 'n:' + n.id, kind: 'n', name: n.name, sub: netPathName(n), col: n.color, depth: d});
  a.push({k: 'ne', kind: 'ne', name: 'Northeast, all 8 states', sub: 'every government school in the data', col: NE_COL, depth: 0});
  SCHD.states.forEach((st, i) => a.push({k: 's:' + st, kind: 's', name: ST.get(st).name, sub: 'whole state', col: ST_COL[i % ST_COL.length], depth: 0}));
  return a;
}
function xsChosen() {
  const av = xsAvail(), ok = new Set(av.map(s => s.k));
  let ks = (X.ss || []).filter(k => ok.has(k));
  if (!X.ss || !ks.length) { // a sensible start: your networks, else your groups, else the eight states
    const nets = av.filter(s => s.kind === 'n' && s.depth === 0), grs = av.filter(s => s.kind === 'g');
    ks = (nets.length ? nets : grs.length ? grs : av.filter(s => s.kind === 's')).slice(0, 8).map(s => s.k);
  }
  return ks.map(k => av.find(s => s.k === k));
}
/* every school in a set, before the filters */
function xsRaw(s) {
  if (s.kind === 'ne') return SCHP;
  if (s.kind === 's') return schOfDs(schDsOf(+s.k.slice(2)));
  if (s.kind === 'g') return schOfDs(gDists(S.groups.find(g => g.id === s.k.slice(2))));
  if (s.kind === 'gn') { const m = new Map(); for (const n of S.nets.filter(n => n.parent === 'g:' + s.k.slice(3))) for (const p of netAllSchools(n)) m.set(p.code, p); return [...m.values()]; }
  return netAllSchools(netById(s.k.slice(2)));
}
const xsLim = () => { const a = X.smin === '' ? null : +X.smin, b = X.smax === '' ? null : +X.smax; return [a != null && isFinite(a) ? a : null, b != null && isFinite(b) ? b : null]; };
function xsKeep(p) {
  if (!X.sst[p.lv]) return false;
  const [a, b] = xsLim(); if (a == null && b == null) return true;
  const k = kids(p); if (k == null) return false; return (a == null || k >= a) && (b == null || k <= b);
}
const xsFiltered = () => !X.sst.every(Boolean) || xsLim().some(v => v != null);

/* the figures for a list of schools */
function xsStats(ps) {
  const o = {n: ps.length, lv: [0, 0, 0, 0], lb: [0, 0, 0, 0], lg: [0, 0, 0, 0], b: 0, g: 0, t: 0, kt: 0, enr: 0, noenr: 0, nodraw: 0, t1: 0, t0: 0, over30: 0, small: 0, zero: 0, sizes: [], near: [], nearL: [], nearRd: [], ds: new Set(), sts: new Set()};
  for (const p of ps) {
    o.lv[p.lv]++; o.ds.add(p.d); o.sts.add(D.get(p.d).st); if (!p.ok) o.nodraw++;
    const k = kids(p);
    if (k == null) o.noenr++; else { o.enr++; o.b += p.b; o.g += p.g; o.lb[p.lv] += p.b; o.lg[p.lv] += p.g; o.sizes.push(k); if (k < 20) o.small++; if (k === 0) o.zero++;
      if (p.t != null) { o.t += p.t; o.kt += k; if (p.t === 1) o.t1++; if (p.t === 0) o.t0++; if (p.t > 0 && k / p.t > 30) o.over30++; } }
    const l = nearL(p); if (isFinite(l)) o.nearL.push(l); const r = nearR(p); if (r != null) o.nearRd.push(r);
  }
  o.near = roadOn() ? o.nearRd : o.nearL;
  o.c = o.b + o.g; o.gpb = o.b ? 100 * o.g / o.b : null; o.ppt = o.t ? o.kt / o.t : null; o.medSize = med(o.sizes);
  o.medNear = med(o.near); o.far3 = o.near.filter(v => v > 3).length;
  if (ps.length > 1) { const h = d3.polygonHull(ps.map(p => [p.lon, p.lat, p])) || ps.slice(0, 3).map(p => [p.lon, p.lat, p]); let m = 0; for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) m = Math.max(m, hav(h[i][2], h[j][2])); o.span = m; }
  if (ps.length > 1 && ps.length <= 400) { let s = 0, c = 0; for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { s += hav(ps[i], ps[j]); c++; } o.avgPair = s / c; }
  return o;
}
let xsNeMemo = null;
const xsNE = () => { const k = X.sst.join('') + xsLim().join('|') + roadOn(); if (!xsNeMemo || xsNeMemo.k !== k) xsNeMemo = {k, o: xsStats(SCHP.filter(xsKeep))}; return xsNeMemo.o; };

/* lines of a network and its sub-groups */
function xsLines(s) {
  if (s.kind !== 'n' && s.kind !== 'gn') return null;
  const nets = s.kind === 'n' ? (n => [n, ...netDesc(n)])(netById(s.k.slice(2))) : S.nets.filter(n => n.parent === 'g:' + s.k.slice(3)).flatMap(n => [n, ...netDesc(n)]);
  let len = 0, cnt = 0, longest = null, cl = 0, pend = 0;
  for (const n of nets) { const ps = netSchools(n), L = netLinks(n, ps); cnt += L.length;
    for (const [a, b, d] of L) { if (!isFinite(d)) { pend++; continue; } len += d; if (!longest || d > longest[2]) longest = [ps[a], ps[b], d]; }
    if (ps.length) cl += netClusters(ps, L).length; }
  return {nets, cnt, len, longest, cl, pend};
}

function xsBuild() {
  const sets = xsChosen();
  for (const s of sets) { s.raw = xsRaw(s); s.ps = s.raw.filter(xsKeep); s.st = xsStats(s.ps); s.lines = xsLines(s); }
  return sets;
}

/* ---------- render ---------- */
function renderSchools() {
  const sets = xsBuild(), ne = xsNE();
  if (isRoad() && RD.st !== 'ready' && RD.st !== 'error') loadRoads();
  for (const s of sets) if (s.lines && isRoad() && RD.st === 'ready') rdPrefetch(s.lines.nets.flatMap(netSchools).slice(0, 60));
  xsBarHTML(sets);
  $('#xsTrail').innerHTML = xsTrailHTML(sets);
  $('#xsFind').innerHTML = xsFindHTML(sets, ne);
  $('#xsCmp').innerHTML = xsCmpHTML(sets, ne);
  xsGender($('#xsGen'), sets, ne);
  xsStage($('#xsStage'), sets);
  xsHist($('#xsSize'), sets, ne, 'size');
  xsHist($('#xsDist'), sets, ne, 'near');
  $('#xsDistH').textContent = `How far to the nearest other government school, ${DWORD()}`;
  xsBreak(sets);
  xsTable(sets);
}

function xsBarHTML(sets) {
  const av = xsAvail(), on = new Set(sets.map(s => s.k)), lab2 = {g: 'Your groups (all government schools in their places)', n: 'Your school networks', r: 'Region and states'};
  const sec = (title, list) => list.length ? `<p class="note" style="margin:6px 0 2px"><b>${esc(title)}</b></p>${list.map(s => `<label class="ck" style="padding-left:${s.depth * 14}px"><input type="checkbox" data-xs="${esc(s.k)}"${on.has(s.k) ? ' checked' : ''}><span class="sw" style="background:${esc(s.col)}"></span>${esc(s.name)}</label>`).join('')}` : '';
  $('#xsSetsP').innerHTML = `<span class="note" style="margin:0">Tick up to 8 to compare</span>${sec(lab2.g, av.filter(s => s.kind === 'g' || s.kind === 'gn'))}${sec(lab2.n, av.filter(s => s.kind === 'n'))}${sec(lab2.r, av.filter(s => s.kind === 'ne' || s.kind === 's'))}
    ${!S.nets.length && !S.groups.some(g => g.items.length) ? '<p class="note">Make groups of states or districts, or school networks, on the map to compare them here.</p>' : ''}`;
  $('#xsSetsS').textContent = sets.length === 1 ? sets[0].name : `${sets.length} sets: ${sets.map(s => s.name).join(', ')}`.slice(0, 80);
  $('#xsStgP').innerHTML = SCH_LV.map((l, i) => `<label class="ck"><input type="checkbox" data-xst="${i}"${X.sst[i] ? ' checked' : ''}>${schGlyph(i, l.c)} ${esc(l.n)} <small class="note">${esc(l.d)}</small></label>`).join('') + '<p class="note">A school counts by the highest class it teaches.</p>';
  $('#xsStgS').textContent = X.sst.every(Boolean) ? 'All stages' : SCH_LV.filter((_, i) => X.sst[i]).map(l => l.n).join(', ') || 'None';
  $('#xsMin').value = X.smin; $('#xsMax').value = X.smax;
  $('#xsLine').classList.toggle('on', !isRoad()); $('#xsRoad').classList.toggle('on', isRoad());
  $('#xsRdN').textContent = isRoad() ? (RD.st === 'loading' ? 'Loading the road network…' : RD.st === 'error' ? 'Road network failed to load: straight lines shown.' : '') : '';
}

/* how each set was put together, step by step */
function xsTrailHTML(sets) {
  const lvTxt = lv => andList(SCH_LV.map((l, i) => lv[i] ? `${fmtN(lv[i])} ${l.n.toLowerCase()}` : '').filter(Boolean));
  const filt = s => { const out = []; if (!X.sst.every(Boolean)) out.push(`only ${andList(SCH_LV.filter((_, i) => X.sst[i]).map(l => l.n.toLowerCase()))} schools`);
    const [a, b] = xsLim(); if (a != null || b != null) out.push(`only schools with ${a != null && b != null ? `${fmtN(a)} to ${fmtN(b)}` : a != null ? `at least ${fmtN(a)}` : `at most ${fmtN(b)}`} children${s.raw.some(p => kids(p) == null) ? ' (schools with no figure for children drop out)' : ''}`);
    return out.length ? `<li>Filters on this page: ${out.join('; ')}. <b>${plural(s.ps.length, 'school')}</b> left of ${fmtN(s.raw.length)}.</li>` : ''; };
  const common = (s, r) => { const nd = r.filter(p => !p.ok).length, ne = r.filter(p => kids(p) == null).length;
    return `${nd ? `<li>${plural(nd, 'school')} ${nd === 1 ? 'is' : 'are'} not drawn on the map: ${nd === 1 ? 'its' : 'their'} mapped location is outside ${nd === 1 ? 'its' : 'their'} own district. ${nd === 1 ? 'It is' : 'They are'} still counted here.</li>` : ''}${ne ? `<li>${plural(ne, 'school')} ${ne === 1 ? 'has' : 'have'} no figures for children or teachers (Tripura's schools come from NIC School GIS, which has none), so ${ne === 1 ? 'it is' : 'they are'} left out of those figures.</li>` : ''}${filt(s)}`; };
  const one = s => {
    const r = s.raw, st = xsStats(r); let h = '';
    if (s.kind === 'g' || s.kind === 'gn') {
      const g = S.groups.find(x => x.id === s.k.split(':')[1]);
      const bySt = new Map(); for (const k of g.items) { const [t, v] = k.split(':'); const stt = t === 's' ? +v : D.get(+v).st; const o = bySt.get(stt) || {whole: false, ds: []}; if (t === 's') o.whole = true; else o.ds.push(D.get(+v).name); bySt.set(stt, o); }
      const places = [...bySt].map(([stt, o]) => o.whole ? `${esc(ST.get(stt).name)} (whole state)` : `${o.ds.length} district${o.ds.length === 1 ? '' : 's'} of ${esc(ST.get(stt).name)} (${esc(andList(o.ds.slice(0, 6)))}${o.ds.length > 6 ? '…' : ''})`);
      const noData = [...bySt.keys()].filter(x => !SCH_ST.has(x)).map(x => ST.get(x).name);
      if (s.kind === 'g') h += `<li>On the map you put ${places.length ? andList(places) : 'no places'} in group <b>${esc(g.name)}</b>.</li>${noData.length ? `<li>No school data for ${esc(andList(noData))}: the school map covers the Northeast only.</li>` : ''}<li>UDISE+ lists <b>${plural(r.length, 'government school')}</b> in its ${plural(st.ds.size, 'district')}: ${lvTxt(st.lv)}.</li>`;
      else { const nets = S.nets.filter(n => n.parent === 'g:' + g.id); h += `<li>The school networks you put in group <b>${esc(g.name)}</b>: ${andList(nets.map(n => `${esc(n.name)} (${plural(netAllSchools(n).length, 'school')})`))}.</li><li>Together, counting each school once: <b>${plural(r.length, 'school')}</b> in ${plural(st.ds.size, 'district')}: ${lvTxt(st.lv)}.</li>`; }
    } else if (s.kind === 'n') {
      const n = netById(s.k.slice(2)), own = netSchools(n), kids2 = netDesc(n), L = s.lines;
      h += `<li><b>${esc(netPathName(n))}</b>: you picked ${plural(own.length, 'school')} on the map or by name${own.length ? ` (${esc(andList(own.slice(0, 4).map(p => p.name)))}${own.length > 4 ? ' and more' : ''})` : ''}.</li>`;
      if (kids2.length) { const ownC = new Set(own.map(p => p.code)); h += `<li>Its sub-group${kids2.length === 1 ? '' : 's'} add${kids2.length === 1 ? 's' : ''}: ${andList(kids2.map(k => { const a = netSchools(k), nw = a.filter(p => !ownC.has(p.code)).length; return `${esc(k.name)} (${plural(a.length, 'school')}${nw ? `, ${fmtN(nw)} not in ${esc(n.name)} itself` : ''})`; }))}.</li><li>Together, counting each school once: <b>${plural(r.length, 'school')}</b>.</li>`; }
      h += `<li>${plural(r.length, 'school')} in ${plural(st.ds.size, 'district')} of ${andList([...st.sts].map(x => esc(ST.get(x).name)))}: ${lvTxt(st.lv) || 'none yet'}.</li>`;
      if (L) h += `<li>Lines: ${esc((NET_SHAPES.find(x => x[0] === netShape(n)) || [, ''])[1])}${kids2.length ? ' (and each sub-group\'s own)' : ''}. ${L.cnt ? `${plural(L.cnt, 'line')}, ${fmtDist(L.len)} in all ${DWORD()}${L.pend ? ' (some still being worked out)' : ''}; ${plural(L.cl, 'separate cluster')}.` : 'No lines drawn.'}</li>`;
    } else if (s.kind === 's') h += `<li>Every government school UDISE+ lists in <b>${esc(s.name)}</b>: <b>${fmtN(r.length)}</b> in ${plural(st.ds.size, 'district')}: ${lvTxt(st.lv)}.</li>`;
    else h += `<li>Every government school in the data, in the eight states of the Northeast: <b>${fmtN(r.length)}</b>: ${lvTxt(st.lv)}.</li>`;
    return `<details class="trail"${sets.length <= 3 ? ' open' : ''}><summary><span class="sw" style="background:${esc(s.col)}"></span><b>${esc(s.name)}</b> <span class="note">${plural(s.ps.length, 'school')}${s.ps.length !== r.length ? ` of ${fmtN(r.length)}` : ''}</span></summary><ol>${h}${common(s, r)}</ol></details>`;
  };
  const all = new Map(), times = new Map(); for (const s of sets) for (const p of s.ps) { all.set(p.code, p); times.set(p.code, (times.get(p.code) || 0) + 1); }
  const multi = [...times.values()].filter(v => v > 1).length;
  return sets.map(one).join('') + `<p class="note">Across the ${sets.length === 1 ? 'set' : sets.length + ' sets'}: ${plural(all.size, 'different school')}${multi ? `; ${plural(multi, 'school')} ${multi === 1 ? 'is' : 'are'} in more than one set, so ${multi === 1 ? 'it is' : 'they are'} counted in each` : ''}. Children, boys, girls and teachers are as each school reported them to UDISE+. A school's stage is the highest class it teaches, so "secondary" counts every child in a school that goes up to class X, including its younger classes. Distances to the nearest school are to any other government school, of any stage, whether or not it is in the set.</p>`;
}

/* ---------- side by side ---------- */
const XS_ROWS = [
  ['Schools', o => o.n, fmtN],
  ...SCH_LV.map((l, i) => [' ' + l.n, o => o.lv[i], fmtN]),
  ['Children', o => o.enr ? o.c : null, fmtN],
  [' Boys', o => o.enr ? o.b : null, fmtN],
  [' Girls', o => o.enr ? o.g : null, fmtN],
  ['Girls per 100 boys', o => o.gpb, v => Math.round(v)],
  ['Teachers', o => o.enr ? o.t : null, fmtN],
  ['Children per teacher', o => o.ppt, v => v.toFixed(1)],
  ['Children in the middle-sized school', o => o.medSize, v => fmtN(Math.round(v))],
  ['Schools with fewer than 20 children', o => o.enr ? o.small / o.enr : null, v => Math.round(100 * v) + '%'],
  ['Schools with one teacher', o => o.enr ? o.t1 / o.enr : null, v => Math.round(100 * v) + '%'],
  ['Schools with more than 30 children per teacher', o => o.enr ? o.over30 / o.enr : null, v => Math.round(100 * v) + '%'],
  ['Nearest other school: typical distance', o => o.medNear, v => fmtDist(v), true],
  ['Schools more than 3 km from the next', o => o.near.length ? o.far3 / o.near.length : null, v => Math.round(100 * v) + '%', true],
  ['Farthest two schools apart (straight line)', o => o.span, v => fmtDist(v)],
  ['Two schools in it are on average (straight line)', o => o.avgPair, v => fmtDist(v)],
];
function xsCmpHTML(sets, ne) {
  const L = sets.some(s => s.lines);
  const head = `<thead><tr><th style="cursor:default">Measure</th>${sets.map(s => `<th class="n" style="cursor:default"><span class="sw" style="background:${esc(s.col)}"></span>${esc(s.name)}</th>`).join('')}<th class="n" style="cursor:default;color:var(--muted)">Northeast, for reference</th></tr></thead>`;
  const rows = XS_ROWS.map(([l, f, fm, dist]) => `<tr><td>${esc(l)}${dist ? ` <small class="note">${DWORD()}</small>` : ''}</td>${sets.map(s => { const v = f(s.st); return `<td class="n">${v == null || !isFinite(v) ? '–' : fm(v)}</td>`; }).join('')}<td class="n" style="color:var(--muted)">${(v => v == null || !isFinite(v) ? '–' : fm(v))(f(ne))}</td></tr>`);
  if (L) rows.push(`<tr><td>Lines drawn on the map</td>${sets.map(s => `<td class="n">${s.lines ? fmtN(s.lines.cnt) : ''}</td>`).join('')}<td></td></tr>`,
    `<tr><td>Length of the lines <small class="note">${DWORD()}</small></td>${sets.map(s => `<td class="n">${s.lines && s.lines.cnt ? fmtDist(s.lines.len) + (s.lines.pend ? '…' : '') : ''}</td>`).join('')}<td></td></tr>`,
    `<tr><td>Separate clusters (a school on its own counts as one)</td>${sets.map(s => `<td class="n">${s.lines ? fmtN(s.lines.cl) : ''}</td>`).join('')}<td></td></tr>`);
  return head + `<tbody>${rows.join('')}</tbody>`;
}

/* ---------- key findings ---------- */
function xsFindHTML(sets, ne) {
  const F = [], gp = v => Math.round(v), hasE = sets.filter(s => s.st.enr);
  if (!sets.some(s => s.ps.length)) return '<p class="note">No schools in the sets you ticked, with these filters.</p>';
  for (const s of sets.slice(0, 8)) { const o = s.st; if (!o.n) { F.push(`<b>${esc(s.name)}</b>: no schools with these filters.`); continue; }
    F.push(`<b>${esc(s.name)}</b>: ${plural(o.n, 'school')}${o.enr ? `, ${fmtN(o.c)} children (${gp(o.gpb ?? 0)} girls per 100 boys), ${o.ppt ? o.ppt.toFixed(0) : '–'} children per teacher` : ''}${o.medNear != null ? `; the nearest other government school is typically ${fmtDist(o.medNear)} away ${DWORD()}` : ''}.`); }
  if (hasE.length > 1) {
    const by = (f, d = 1) => [...hasE].filter(s => f(s.st) != null).sort((a, b) => d * (f(b.st) - f(a.st)));
    const g = by(o => o.gpb); if (g.length > 1 && Math.abs(g[0].st.gpb - g[g.length - 1].st.gpb) >= 3) F.push(`Most girls for every 100 boys: <b>${esc(g[0].name)}</b> (${gp(g[0].st.gpb)}); fewest: <b>${esc(g[g.length - 1].name)}</b> (${gp(g[g.length - 1].st.gpb)}). Northeast: ${gp(ne.gpb)}.`);
    const t = by(o => o.ppt); if (t.length > 1) F.push(`Most children per teacher: <b>${esc(t[0].name)}</b> (${t[0].st.ppt.toFixed(1)}); fewest: <b>${esc(t[t.length - 1].name)}</b> (${t[t.length - 1].st.ppt.toFixed(1)}). Northeast: ${ne.ppt.toFixed(1)}.`);
    const sm = by(o => o.small / o.enr); if (sm.length > 1 && sm[0].st.small) F.push(`Smallest schools: in <b>${esc(sm[0].name)}</b>, ${pctS(sm[0].st.small, sm[0].st.enr)} of schools have fewer than 20 children (Northeast: ${pctS(ne.small, ne.enr)}).`);
  }
  for (const s of hasE) { const o = s.st; if (o.enr < 5) continue;
    const lo = o.lb[0] ? 100 * o.lg[0] / o.lb[0] : null, hi = o.lb[3] ? 100 * o.lg[3] / o.lb[3] : o.lb[2] ? 100 * o.lg[2] / o.lb[2] : null, hiN = o.lb[3] ? 'higher secondary' : 'secondary';
    if (lo != null && hi != null && Math.abs(hi - lo) >= 8) F.push(`In <b>${esc(s.name)}</b> girls ${hi > lo ? 'gain' : 'fall back'} as schools go up: ${gp(lo)} girls per 100 boys in primary schools, ${gp(hi)} in ${hiN} schools.`);
    if (o.t1 && o.t1 / o.enr >= 0.1) F.push(`${pctS(o.t1, o.enr)} of the schools in <b>${esc(s.name)}</b> (${fmtN(o.t1)}) have a single teacher${o.t0 ? `, and ${fmtN(o.t0)} report none` : ''}.`);
    if (o.over30 && o.over30 / o.enr >= 0.05) F.push(`${plural(o.over30, 'school')} in <b>${esc(s.name)}</b> ${o.over30 === 1 ? 'has' : 'have'} more than 30 children per teacher, the ratio the Right to Education Act sets for primary classes.`);
    if (o.near.length && o.far3 / o.near.length >= 0.1) F.push(`${pctS(o.far3, o.near.length)} of the schools in <b>${esc(s.name)}</b> are more than 3 km ${DWORD()} from any other government school: these places have no nearby alternative.`);
    if (o.zero) F.push(`${plural(o.zero, 'school')} in <b>${esc(s.name)}</b> reported no children at all.`);
  }
  for (const s of sets) { const L = s.lines; if (!L || !L.cnt) continue;
    F.push(`<b>${esc(s.name)}</b>: ${plural(L.cnt, 'line')} join${L.cnt === 1 ? 's' : ''} its schools, ${fmtDist(L.len)} ${DWORD()} in all, in ${plural(L.cl, 'separate cluster')}${L.longest ? `; the longest runs ${fmtDist(L.longest[2])} from ${esc(L.longest[0].name)} to ${esc(L.longest[1].name)}` : ''}.`); }
  if (!roadOn()) F.push(`<span class="note">Distances here are in a straight line. Choose <b>By road</b> above to use the road network (usually 1.5 to 3 times longer in the hills).</span>`);
  return `<ul class="fl">${F.slice(0, 22).map(f => `<li>${f}</li>`).join('')}</ul>`;
}

/* ---------- charts ---------- */
function xsLegend(sets, extra = '') { return `<div class="xslg">${sets.map(s => `<span><i style="background:${esc(s.col)}"></i>${esc(s.name)}</span>`).join('')}${extra}</div>`; }
function xsGender(el, sets, ne) {
  const rows = [...SCH_LV.map((l, i) => [l.n, o => o.lb[i] ? 100 * o.lg[i] / o.lb[i] : null, o => [o.lb[i], o.lg[i]]]), ['All schools', o => o.gpb, o => [o.b, o.g]]];
  const vals = rows.flatMap(([, f]) => [...sets.map(s => f(s.st)), f(ne)]).filter(v => v != null && isFinite(v));
  if (!vals.length) { el.innerHTML = '<p class="note">No figures for children in these sets.</p>'; return; }
  const W = el.clientWidth || 460, lw = 120, rh = 30, top = 22, H = rows.length * rh + top + 26;
  const x = d3.scaleLinear().domain([Math.min(80, d3.min(vals) - 4), Math.max(120, d3.max(vals) + 4)]).range([lw, W - 16]).nice();
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Girls per 100 boys by stage');
  svg.append('g').attr('class', 'ax').attr('transform', `translate(0,${H - 20})`).call(d3.axisBottom(x).ticks(6).tickSizeOuter(0));
  svg.append('line').attr('class', 'ref').attr('x1', x(100)).attr('x2', x(100)).attr('y1', top - 6).attr('y2', H - 20);
  svg.append('text').attr('class', 'reft').attr('x', x(100) + 4).attr('y', 10).text('100: as many girls as boys');
  rows.forEach(([l, f, raw], i) => {
    const y = top + i * rh + rh / 2, g = svg.append('g');
    g.append('line').attr('class', 'base').attr('x1', lw).attr('x2', W - 16).attr('y1', y).attr('y2', y).attr('stroke-opacity', 0.5);
    g.append('text').attr('x', lw - 8).attr('y', y).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'lbl' + (i === 4 ? ' b' : '')).text(l);
    const v0 = f(ne); if (v0 != null) g.append('path').attr('d', `M${x(v0)},${y - 8}v16`).attr('stroke', NE_COL).attr('stroke-width', 3).attr('stroke-linecap', 'round')
      .on('mousemove', e => xTip(e, `<b>Northeast</b>, ${esc(l.toLowerCase())}<br>${Math.round(v0)} girls per 100 boys<br>${fmtN(raw(ne)[1])} girls, ${fmtN(raw(ne)[0])} boys`)).on('mouseleave', e => xTip(e, null));
    sets.forEach((s, k) => { const v = f(s.st); if (v == null || !isFinite(v)) return; const [b, gg] = raw(s.st);
      g.append('circle').attr('cx', x(v)).attr('cy', y + (k - (sets.length - 1) / 2) * Math.min(3, 14 / sets.length)).attr('r', 5.5).attr('fill', s.col).attr('stroke', 'var(--panel)').attr('stroke-width', 2).style('cursor', 'default')
        .on('mousemove', e => xTip(e, `<b>${esc(s.name)}</b>, ${esc(l.toLowerCase())}<br>${Math.round(v)} girls per 100 boys<br>${fmtN(gg)} girls, ${fmtN(b)} boys`)).on('mouseleave', e => xTip(e, null)); });
  });
  el.innerHTML = xsLegend(sets, `<span><i style="background:${NE_COL};width:3px;border-radius:1px"></i>Northeast</span>`); el.append(svg.node());
}
function xsStage(el, sets) {
  const live = sets.filter(s => s.st.enr);
  if (!live.length) { el.innerHTML = '<p class="note">No figures for children in these sets.</p>'; return; }
  const W = el.clientWidth || 460, cols = Math.max(1, Math.min(live.length, Math.floor(W / 220))), cw = W / cols, rh = 20, lw = 116, ch = SCH_LV.length * rh + 40;
  const H = Math.ceil(live.length / cols) * ch;
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Children by stage and sex');
  const mx = d3.max(live, s => d3.max(SCH_LV, (_, i) => Math.max(s.st.lb[i], s.st.lg[i]) / s.st.c)) || 1;
  live.forEach((s, k) => {
    const g = svg.append('g').attr('transform', `translate(${(k % cols) * cw},${Math.floor(k / cols) * ch})`), half = (cw - lw - 12) / 2, mid = lw + half;
    const sc = d3.scaleLinear().domain([0, mx]).range([0, half - 30]);
    g.append('rect').attr('x', 2).attr('y', 3).attr('width', 10).attr('height', 10).attr('rx', 2).attr('fill', s.col);
    g.append('text').attr('x', 16).attr('y', 12).attr('class', 'hd').text(fitTxt(s.name, cw - 24, 12, 700));
    g.append('text').attr('x', mid - 4).attr('y', 30).attr('text-anchor', 'end').attr('class', 'lgd').text('Boys');
    g.append('text').attr('x', mid + 4).attr('y', 30).attr('class', 'lgd').text('Girls');
    SCH_LV.forEach((l, i) => { const y = 36 + i * rh, b = s.st.lb[i], gg = s.st.lg[i], t = `<b>${esc(s.name)}</b>, ${esc(l.n.toLowerCase())} schools<br>${fmtN(b)} boys (${pctS(b, s.st.c)}), ${fmtN(gg)} girls (${pctS(gg, s.st.c)})<br>${fmtN(s.st.lv[i])} schools`;
      const r = g.append('g').on('mousemove', e => xTip(e, t)).on('mouseleave', e => xTip(e, null));
      r.append('rect').attr('x', 0).attr('y', y).attr('width', cw - 8).attr('height', rh).attr('fill', 'transparent');
      r.append('text').attr('x', lw - 8).attr('y', y + rh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'lbl').text(l.n);
      r.append('rect').attr('x', mid - 1 - sc(b / s.st.c)).attr('y', y + 3).attr('width', sc(b / s.st.c)).attr('height', rh - 6).attr('rx', 3).attr('fill', 'var(--boy)');
      r.append('rect').attr('x', mid + 1).attr('y', y + 3).attr('width', sc(gg / s.st.c)).attr('height', rh - 6).attr('rx', 3).attr('fill', 'var(--girl)');
      if (b) r.append('text').attr('x', mid - 4 - sc(b / s.st.c)).attr('y', y + rh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'val').text(pctS(b, s.st.c));
      if (gg) r.append('text').attr('x', mid + 4 + sc(gg / s.st.c)).attr('y', y + rh / 2).attr('dy', '0.35em').attr('class', 'val').text(pctS(gg, s.st.c)); });
  });
  const ft = document.createElement('p'); ft.className = 'note'; ft.textContent = 'Share of each set\'s children, by the highest class their school teaches. Hover for the numbers.';
  el.replaceChildren(svg.node(), ft);
}
const XS_BINS = {
  size: {e: [0, 20, 50, 100, 200, 500, Infinity], l: ['Under 20', '20–49', '50–99', '100–199', '200–499', '500 or more'], f: p => kids(p), what: 'children per school'},
  near: {e: [0, 0.5, 1, 2, 3, 5, Infinity], l: null, f: p => nearK(p), what: 'km to the nearest other school'},
};
const nearLabels = () => { const u = S.unit === 'mi' ? ' mi' : ' km', e = [0, 0.5, 1, 2, 3, 5]; return ['Under ' + fmtDist(0.5), ...e.slice(1, -1).map((a, i) => `${fmtDist(a).replace(u, '')}–${fmtDist(e[i + 2])}`), fmtDist(5) + ' or more']; };
function xsBinOf(kind, v) { const e = XS_BINS[kind].e; for (let i = 0; i < e.length - 1; i++) if (v >= e[i] && v < e[i + 1]) return i; return e.length - 2; }
function xsHist(el, sets, ne, kind) {
  const B = XS_BINS[kind], labs = kind === 'near' ? nearLabels() : B.l, nb = labs.length;
  const share = ps => { const c = new Array(nb).fill(0); let n = 0; for (const p of ps) { const v = B.f(p); if (v == null || !isFinite(v)) continue; c[xsBinOf(kind, v)]++; n++; } return {c, n}; };
  const data = sets.map(s => ({s, ...share(s.ps)})).filter(d => d.n), neD = share(SCHP.filter(xsKeep));
  if (!data.length) { el.innerHTML = `<p class="note">${kind === 'near' && isRoad() && RD.st !== 'ready' ? 'Waiting for the road network…' : 'No figures for these sets.'}</p>`; return; }
  const W = el.clientWidth || 460, lw = 92, bh = Math.max(4, Math.min(12, 54 / data.length)), gap = 2, gh = data.length * (bh + gap) + 10, top = 6, H = nb * gh + top + 22;
  const mx = d3.max([...data.flatMap(d => d.c.map(v => v / d.n)), ...neD.c.map(v => v / neD.n)]) || 1;
  const x = d3.scaleLinear().domain([0, mx]).range([lw, W - 46]).nice();
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Share of schools by ' + B.what);
  svg.append('g').attr('class', 'ax').attr('transform', `translate(0,${H - 18})`).call(d3.axisBottom(x).ticks(5, '%').tickSizeOuter(0));
  labs.forEach((l, i) => {
    const y0 = top + i * gh, g = svg.append('g');
    g.append('text').attr('x', lw - 8).attr('y', y0 + (gh - 10) / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'lbl').text(l);
    data.forEach((d, k) => { const v = d.c[i] / d.n, y = y0 + k * (bh + gap), w = Math.max(v ? 1 : 0, x(v) - lw), r = Math.min(bh / 2, 4, w / 2);
      g.append('path').attr('d', `M${lw},${y}h${w - r}a${r},${r} 0 0 1 ${r},${r}v${bh - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - r)}z`).attr('fill', d.s.col)
        .on('mousemove', e => xTip(e, `<b>${esc(d.s.name)}</b><br>${esc(l)} ${kind === 'size' ? 'children' : DWORD()}: ${plural(d.c[i], 'school')} (${Math.round(100 * v)}%)<br>Northeast: ${Math.round(100 * neD.c[i] / neD.n)}%`)).on('mouseleave', e => xTip(e, null));
      if (data.length <= 3 && v) g.append('text').attr('x', lw + w + 4).attr('y', y + bh / 2).attr('dy', '0.35em').attr('class', 'val').style('font-size', '11px').text(Math.round(100 * v) + '%'); });
    const nv = neD.c[i] / neD.n; g.append('path').attr('d', `M${x(nv)},${y0 - 2}v${data.length * (bh + gap) + 2}`).attr('stroke', NE_COL).attr('stroke-width', 2.5).attr('stroke-linecap', 'round');
  });
  const ft = document.createElement('p'); ft.className = 'note';
  ft.textContent = `Share of each set's schools${kind === 'size' && data.some(d => d.n < d.s.ps.length) ? ' that have figures for children' : ''}. Grey ticks: the Northeast.${kind === 'near' ? ' Distance to any other government school.' : ''}`;
  el.innerHTML = xsLegend(data.map(d => d.s), `<span><i style="background:${NE_COL};width:3px;border-radius:1px"></i>Northeast</span>`); el.append(svg.node(), ft);
}

/* ---------- break it down ---------- */
const XS_DIMS = [['set', 'Set'], ['st', 'State'], ['d', 'District'], ['lv', 'Stage of school'], ['size', 'Size of school'], ['near', 'Distance to the nearest school']];
const XS_MS = [
  ['n', 'Schools', o => o.n, fmtN], ['c', 'Children', o => o.enr ? o.c : null, fmtN], ['gpb', 'Girls per 100 boys', o => o.gpb, v => Math.round(v)],
  ['gsh', 'Girls, share of children', o => o.c ? o.g / o.c : null, v => Math.round(100 * v) + '%'],
  ['t', 'Teachers', o => o.enr ? o.t : null, fmtN], ['ppt', 'Children per teacher', o => o.ppt, v => v.toFixed(1)],
  ['ms', 'Children in the middle-sized school', o => o.medSize, v => fmtN(Math.round(v))],
  ['sm', 'Schools with fewer than 20 children', o => o.enr ? o.small / o.enr : null, v => Math.round(100 * v) + '%'],
  ['t1', 'Schools with one teacher', o => o.enr ? o.t1 / o.enr : null, v => Math.round(100 * v) + '%'],
  ['mn', 'Nearest other school: typical distance', o => o.medNear, v => fmtDist(v)],
  ['f3', 'Schools more than 3 km from the next', o => o.near.length ? o.far3 / o.near.length : null, v => Math.round(100 * v) + '%'],
];
function xsRowsOf(sets, dim) { // [key, label, schools, colour]
  if (dim === 'set') return sets.map(s => [s.k, s.name, s.ps, s.col]);
  const m = new Map(); for (const s of sets) for (const p of s.ps) m.set(p.code, p); const all = [...m.values()];
  const key = {st: p => D.get(p.d).st, d: p => p.d, lv: p => p.lv, size: p => { const k = kids(p); return k == null ? 'x' : xsBinOf('size', k); }, near: p => { const v = nearK(p); return v == null ? 'x' : xsBinOf('near', v); }}[dim];
  const name = {st: k => ST.get(k).name, d: k => `${D.get(k).name}, ${ST.get(D.get(k).st).name}`, lv: k => SCH_LV[k].n, size: k => k === 'x' ? 'No figure' : XS_BINS.size.l[k], near: k => k === 'x' ? 'No figure' : nearLabels()[k]}[dim];
  const g = d3.group(all, key); let rows = [...g].map(([k, ps]) => [String(k), name(k), ps, BAR]);
  if (dim === 'lv' || dim === 'size' || dim === 'near') rows.sort((a, b) => (a[0] === 'x') - (b[0] === 'x') || +a[0] - +b[0]);
  return rows;
}
function xsBreak(sets) {
  const dim = XS_DIMS.some(d => d[0] === X.sdim) ? X.sdim : 'set', mm = XS_MS.find(m => m[0] === X.sm) || XS_MS[2];
  $('#xsDim').innerHTML = XS_DIMS.map(([k, l]) => `<option value="${k}"${k === dim ? ' selected' : ''}>${esc(l)}</option>`).join('');
  $('#xsM').innerHTML = XS_MS.map(([k, l]) => `<option value="${k}"${k === mm[0] ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const rows = xsRowsOf(sets, dim).map(([k, l, ps, col]) => ({k, l, ps, col, o: xsStats(ps)}));
  const ordered = dim === 'lv' || dim === 'size' || dim === 'near' || dim === 'set';
  const v = r => mm[2](r.o), withV = rows.filter(r => v(r) != null && isFinite(v(r)));
  const shown = ordered ? withV : [...withV].sort((a, b) => v(b) - v(a)).slice(0, 40);
  const el = $('#xsBd'), W = el.clientWidth || 600, rh = 22, lw = Math.min(240, W * 0.36), H = shown.length * rh + 8;
  if (!shown.length) el.innerHTML = '<p class="note">Nothing to show for this measure.</p>';
  else {
    const x = d3.scaleLinear().domain([0, d3.max(shown, v) || 1]).range([lw, W - 80]).nice();
    const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', mm[1] + ' by ' + XS_DIMS.find(d => d[0] === dim)[1]);
    const g = svg.selectAll('g').data(shown).join('g').attr('transform', (d, i) => `translate(0,${i * rh + 4})`).attr('class', d => 'row' + (X.sf && X.sf.dim === dim && X.sf.k === d.k ? ' on' : '')).style('cursor', 'pointer')
      .on('click', (e, d) => xsFilt(dim, d)).on('mousemove', (e, d) => xTip(e, `<b>${esc(d.l)}</b><br>${esc(mm[1])}: ${mm[3](v(d))}<br>${plural(d.o.n, 'school')}${d.o.enr ? `, ${fmtN(d.o.c)} children` : ''}<br><i>Click to list these schools below</i>`)).on('mouseleave', e => xTip(e, null));
    g.append('rect').attr('width', W).attr('height', rh).attr('fill', 'transparent');
    g.append('text').attr('x', lw - 8).attr('y', rh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'lbl').text(d => fitTxt(d.l, lw - 12));
    g.append('path').attr('d', d => { const w = Math.max(1, x(v(d)) - lw), h = rh - 8, r = Math.min(4, w / 2); return `M${lw},4h${w - r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - r)}z`; }).attr('fill', d => d.col);
    g.append('text').attr('x', d => x(v(d)) + 5).attr('y', rh / 2).attr('dy', '0.35em').attr('class', 'val').text(d => mm[3](v(d)));
    if (mm[0] === 'gpb') svg.append('line').attr('class', 'ref').attr('x1', x(100)).attr('x2', x(100)).attr('y1', 0).attr('y2', H);
    el.replaceChildren(svg.node());
  }
  $('#xsBdN').textContent = !ordered && withV.length > 40 ? `The 40 highest of ${withV.length}. The table has them all.` : rows.length > withV.length ? `${rows.length - withV.length} with no figure for this.` : '';
  const sk = X.bsort[0], sd = X.bsort[1], get = (r, k) => k === 'l' ? r.l : (XS_MS.find(m => m[0] === k) || XS_MS[0])[2](r.o);
  const srt = [...rows].sort((a, b) => { if (sk === 'v' && ordered) return 0; const x1 = get(a, sk === 'v' ? mm[0] : sk), y1 = get(b, sk === 'v' ? mm[0] : sk); if (x1 == null) return 1; if (y1 == null) return -1; return (typeof x1 === 'string' ? x1.localeCompare(y1) : x1 - y1) * sd; });
  $('#xsBdT').innerHTML = `<thead><tr><th data-bs="l">${esc(XS_DIMS.find(d => d[0] === dim)[1])}${sk === 'l' ? (sd > 0 ? ' ▲' : ' ▼') : ''}</th>${XS_MS.map(([k, l]) => `<th class="n" data-bs="${k}">${esc(l)}${sk === k ? (sd > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead><tbody>${srt.map(r => `<tr data-bk="${esc(r.k)}" class="${X.sf && X.sf.dim === dim && X.sf.k === r.k ? 'sel' : ''}"><td>${dim === 'set' ? `<span class="sw" style="background:${esc(r.col)}"></span>` : ''}${esc(r.l)}</td>${XS_MS.map(([, , f, fm]) => { const x1 = f(r.o); return `<td class="n">${x1 == null || !isFinite(x1) ? '–' : fm(x1)}</td>`; }).join('')}</tr>`).join('')}</tbody>`;
  xsBreak.rows = rows; xsBreak.dim = dim;
}
function xsFilt(dim, r) { X.sf = X.sf && X.sf.dim === dim && X.sf.k === r.k ? null : {dim, k: r.k, l: r.l}; renderSchools(); persist(); if (X.sf) $('#xsTabC').scrollIntoView({behavior: REDUCE ? 'auto' : 'smooth', block: 'start'}); }

/* ---------- the schools themselves ---------- */
let xsTabRows = [], xsQ = '', xsAll = false;
function xsTable(sets) {
  const inSets = new Map(); for (const s of sets) for (const p of s.ps) { const a = inSets.get(p.code) || []; a.push(s); inSets.set(p.code, a); }
  let ps = [...inSets.keys()].map(c => SCH_BY.get(c));
  if (X.sf) { const r = (xsBreak.rows || []).find(r => r.k === X.sf.k && xsBreak.dim === X.sf.dim); if (r) { const ok = new Set(r.ps.map(p => p.code)); ps = ps.filter(p => ok.has(p.code)); } else X.sf = null; }
  if (xsQ) { const q = norm(xsQ); ps = ps.filter(p => norm(p.name).includes(q) || norm(D.get(p.d).name).includes(q) || p.code.includes(q)); }
  const rd = RD.st === 'ready';
  const cols = [['name', 'School', p => p.name], ['set', 'In', p => inSets.get(p.code).map(s => s.name).join(', ')], ['d', 'District', p => D.get(p.d).name], ['lv', 'Stage', p => p.lv], ['c', 'Children', kids], ['b', 'Boys', p => p.b], ['g', 'Girls', p => p.g],
    ['gpb', 'Girls per 100 boys', p => p.b ? 100 * p.g / p.b : null], ['t', 'Teachers', p => p.t], ['ppt', 'Children per teacher', p => p.t && kids(p) != null ? kids(p) / p.t : null],
    ['nl', 'Nearest school, straight', p => { const v = nearL(p); return isFinite(v) ? v : null; }], ...(rd ? [['nr', 'Nearest school, by road', nearR]] : [])];
  const [sk, sd] = X.ssort, col = cols.find(c => c[0] === sk) || cols[4];
  ps.sort((a, b) => { const x1 = col[2](a), y1 = col[2](b); if (x1 == null && y1 == null) return 0; if (x1 == null) return 1; if (y1 == null) return -1; return (typeof x1 === 'string' ? x1.localeCompare(y1) : x1 - y1) * sd; });
  xsTabRows = ps.map(p => [p, inSets.get(p.code)]);
  const lim = xsAll ? ps.length : Math.min(ps.length, 300), fm = (k, v) => v == null || typeof v === 'number' && !isFinite(v) ? '–' : k === 'lv' ? SCH_LV[v].n : k === 'gpb' ? Math.round(v) : k === 'ppt' ? v.toFixed(1) : k === 'nl' || k === 'nr' ? fmtDist(v) : typeof v === 'number' ? fmtN(v) : esc(v);
  $('#xsTab').innerHTML = `<thead><tr>${cols.map(([k, l]) => `<th class="${['name', 'set', 'd', 'lv'].includes(k) ? '' : 'n'}" data-ss="${k}">${esc(l)}${sk === k ? (sd > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead><tbody>${ps.slice(0, lim).map(p => `<tr data-sc="${esc(p.code)}" title="Click to see this school on the map">${cols.map(([k, , f]) => k === 'name' ? `<td>${schGlyph(p.lv, SCH_LV[p.lv].c)} ${esc(p.name)}</td>` : k === 'set' ? `<td>${inSets.get(p.code).map(s => `<span class="sw" style="background:${esc(s.col)}" title="${esc(s.name)}"></span>`).join('')}</td>` : `<td class="${['d', 'lv'].includes(k) ? '' : 'n'}">${fm(k, f(p))}</td>`).join('')}</tr>`).join('')}</tbody>`;
  $('#xsTabN').innerHTML = `${plural(ps.length, 'school')}${X.sf ? ` in <b>${esc(X.sf.l)}</b> <button class="lnk" id="xsSfX">show all</button>` : ''}${ps.length > lim ? `; showing the first ${lim}. <button class="lnk" id="xsMore">Show all ${fmtN(ps.length)}</button>` : ''}. Click a school to see it on the map.`;
}
function xsCsv() {
  const rd = RD.st === 'ready', head = ['UDISE code', 'School', 'In sets', 'District', 'State', 'Stage', 'Children', 'Boys', 'Girls', 'Teachers', 'Latitude', 'Longitude', 'Nearest school km straight', ...(rd ? ['Nearest school km by road'] : [])];
  const rows = [head, ...xsTabRows.map(([p, ss]) => [p.code, p.name, ss.map(s => s.name).join('; '), D.get(p.d).name, ST.get(D.get(p.d).st).name, SCH_LV[p.lv].n, kids(p) ?? '', p.b ?? '', p.g ?? '', p.t ?? '', p.lat, p.lon, isFinite(nearL(p)) ? nearL(p).toFixed(2) : '', ...(rd ? [nearR(p) != null ? nearR(p).toFixed(2) : ''] : [])])];
  const csvT = rows.map(r => r.map(v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v).join(',')).join('\n') + '\n\nSchools: UDISE+ via DataMeet and bharatlas; Tripura: NIC School GIS via DataMeet. Roads: OpenStreetMap contributors via Overture Maps.';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csvT], {type: 'text/csv'})); a.download = 'pitchmap-schools.csv'; document.body.append(a); a.click(); a.remove();
}
function xsShow(p) {
  setView('map'); const st = D.get(p.d).st; if (!S.lay.sch) S.lay = {...S.lay, sch: 1}; if (S.schOff.includes(p.d)) S.schOff = S.schOff.filter(d => d !== p.d);
  const go = () => { const m = 0.006; fly(camFor([[p.x - m, p.y - m], [p.x + m, p.y + m]], 0.2)); note(`${p.name}, ${D.get(p.d).name}.`); };
  if (S.focus !== st) { openState(st); setTimeout(go, 700); } else go(); update();
}

/* ---------- switching between places and schools ---------- */
function setXMode(m) { X.mode = m; document.body.classList.toggle('xsch', m === 'schools'); $('#xs').hidden = m !== 'schools'; $('#xmP').classList.toggle('on', m !== 'schools'); $('#xmS').classList.toggle('on', m === 'schools'); $('#xmP').setAttribute('aria-pressed', m !== 'schools'); $('#xmS').setAttribute('aria-pressed', m === 'schools'); persist(); renderExplore(); }
$('#xmP').onclick = () => setXMode('places'); $('#xmS').onclick = () => setXMode('schools');
$('#xsSetsP').addEventListener('change', e => { const cb = e.target.closest('[data-xs]'); if (!cb) return; const cur = xsChosen().map(s => s.k); let ks = cb.checked ? [...cur, cb.dataset.xs] : cur.filter(k => k !== cb.dataset.xs);
  if (ks.length > 8) { cb.checked = false; note('Compare up to 8 sets at a time.'); return; } if (!ks.length) { cb.checked = true; note('Keep at least one set ticked.'); return; } X.ss = ks; X.sf = null; renderSchools(); persist(); });
$('#xsStgP').addEventListener('change', e => { const cb = e.target.closest('[data-xst]'); if (!cb) return; X.sst[+cb.dataset.xst] = cb.checked ? 1 : 0; if (!X.sst.some(Boolean)) { X.sst[+cb.dataset.xst] = 1; cb.checked = true; note('Keep at least one stage ticked.'); return; } X.sf = null; renderSchools(); persist(); });
for (const id of ['xsMin', 'xsMax']) $('#' + id).addEventListener('change', e => { X[id === 'xsMin' ? 'smin' : 'smax'] = e.target.value === '' ? '' : String(Math.max(0, Math.round(+e.target.value))); X.sf = null; renderSchools(); persist(); });
$('#xsLine').onclick = () => { S.dist = 'line'; update(); }; $('#xsRoad').onclick = () => { S.dist = 'road'; loadRoads(); update(); };
$('#xsDim').onchange = e => { X.sdim = e.target.value; X.bsort = ['v', -1]; renderSchools(); persist(); };
$('#xsM').onchange = e => { X.sm = e.target.value; X.bsort = ['v', -1]; renderSchools(); persist(); };
$('#xsCsv').onclick = xsCsv;
$('#xsQ').addEventListener('input', e => { xsQ = e.target.value.trim(); xsAll = false; xsTable(xsBuild()); });
$('#xs').addEventListener('click', e => {
  const th = e.target.closest('th[data-ss]'); if (th) { const k = th.dataset.ss; X.ssort = X.ssort[0] === k ? [k, -X.ssort[1]] : [k, ['name', 'set', 'd'].includes(k) ? 1 : -1]; xsTable(xsBuild()); persist(); return; }
  const bh = e.target.closest('th[data-bs]'); if (bh) { const k = bh.dataset.bs; X.bsort = X.bsort[0] === k ? [k, -X.bsort[1]] : [k, k === 'l' ? 1 : -1]; xsBreak(xsBuild()); persist(); return; }
  const br = e.target.closest('tr[data-bk]'); if (br) { const r = (xsBreak.rows || []).find(r => r.k === br.dataset.bk); if (r) xsFilt(xsBreak.dim, r); return; }
  const tr = e.target.closest('tr[data-sc]'); if (tr) { const p = SCH_BY.get(tr.dataset.sc); if (p) xsShow(p); return; }
  if (e.target.id === 'xsMore') { xsAll = true; xsTable(xsBuild()); return; }
  if (e.target.id === 'xsSfX') { X.sf = null; renderSchools(); persist(); }
});
setTimeout(() => setXMode(X.mode === 'schools' ? 'schools' : 'places')); // after the rest of the page has loaded
Object.assign(INFO, {
  ssets: ['What you can compare', '<p><b>Your groups</b>: every government school in the states and districts of a group. If a group has school networks in it, you can also take just the schools in those networks.</p><p><b>Your school networks</b>: the schools you picked on the map, together with the schools in their sub-groups.</p><p><b>Region and states</b>: every government school in the Northeast, or in one state, to set your own sets against.</p><p>Make groups and networks on the Map page; they appear here straight away.</p>'],
  sfind: ['Key findings', '<p>Facts worked out from the schools in the sets you ticked, with the Northeast for comparison. They change as you change the sets, stages, school size and distance above.</p><p>They describe the schools as UDISE+ records them; check anything surprising on the ground.</p>'],
  strail: ['How this selection was made', '<p>Step by step, how each set was put together: what you chose on the map, how many schools that gives, which were left out of which figures and why, and what the filters on this page took away.</p>'],
  scmp: ['Side by side', '<p>Each set in a column, with the whole Northeast in the last column for reference (with the same filters).</p><p><b>Children per teacher</b> divides all the children by all the teachers, in schools that report both. <b>The middle-sized school</b> is the median: half the schools have fewer children. <b>Typical distance</b> is the median distance from each school to the nearest other government school.</p>'],
  sgen: ['Girls per 100 boys', '<p>Each dot is a set; the grey tick is the Northeast. At 100 there are as many girls as boys. Above 100, more girls.</p><p>Schools are grouped by the highest class they teach, so the row for higher secondary schools counts every child in those schools, including the younger ones.</p>'],
  snear: ['Distance to the nearest school', '<p>For each school, how far it is to the nearest other government school of any stage, whether or not that school is in the set. A school far from any other is the only one its children can reach.</p><p>In a straight line, or by road once you choose <b>By road</b>. Road figures follow the mapped roads and paths from OpenStreetMap; where a school is far from any mapped road, they are rough.</p>'],
  sbd: ['Break it down', '<p>Split the schools of all the ticked sets by set, state, district, stage, size or distance, and show any measure for each part. Click a bar or a row to list just those schools in the table below.</p>'],
});
