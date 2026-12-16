/* ---------- Explore data: Schools. Compare the schools in groups, networks and states ---------- */
const XS_DEF = {mode: 'places', ss: null, sst: [1, 1, 1, 1], smin: '', smax: '', sdim: 'set', sm: 'gpb', ssort: ['c', -1], bsort: ['v', -1], sf: null, swho: 'all', sxd: [], goal: 'girls', plan: [], wrk: 'n'};
Object.assign(X_DEF, XS_DEF);
for (const [k, v] of Object.entries(XS_DEF)) if (X[k] === undefined) X[k] = JSON.parse(JSON.stringify(v));
const ST_COL = ['#2E6F95', '#5B8C3A', '#B5467B', '#C9A227', '#6C5BA8', '#2A9D8F', '#8C5A3C', '#D1495B'];
const NE_COL = '#7A7F8A';
const pctS = (a, b) => b ? Math.round(100 * a / b) + '%' : '–';
const plural = (n, w, ws) => `${fmtN(n)} ${n === 1 ? w : ws || w + 's'}`;
const med = a => { if (!a.length) return null; const s = Float64Array.from(a).sort(); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const kids = p => p.b == null || p.g == null ? null : p.b + p.g;
/* "Who": all children, girls only or boys only. It changes how school size is counted */
const WHO = () => ['g', 'b'].includes(X.swho) ? X.swho : 'all';
const WW = () => ({all: 'children', g: 'girls', b: 'boys'})[WHO()];
const kidsW = p => { const w = WHO(); return w === 'g' ? (p.g ?? null) : w === 'b' ? (p.b ?? null) : kids(p); };
const XS_AGE = ['ages about 6 to 10', 'ages about 11 to 13', 'ages about 14 to 15', 'ages about 16 to 17'];
const XD_COL = ['#3B6FB6', '#C0504D', '#4E9A6B', '#B8860B', '#7B5EA7', '#D2691E', '#2F8F9D', '#A0522D'];
const gDists = g => [...new Set(g.items.flatMap(k => { const [t, v] = k.split(':'); return t === 's' ? distsOf.get(+v) || [] : [+v]; }))];
const SCH_BY_D = d3.group(SCHP, p => p.d);
const schOfDs = ds => ds.flatMap(d => SCH_BY_D.get(d) || []);

/* nearest other Gvt school, in a straight line (from the road file once loaded, else a grid search) and by road */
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
    if (ds.length) a.push({k: 'g:' + g.id, kind: 'g', name: g.name, sub: 'all Gvt schools in its places', col: g.color, depth: 0});
    if (nets.length) a.push({k: 'gn:' + g.id, kind: 'gn', name: g.name + ': its networks', sub: `the schools in its ${nets.length === 1 ? 'network' : nets.length + ' networks'}`, col: g.color, depth: 1});
  }
  for (const [n, d] of netTree()) a.push({k: 'n:' + n.id, kind: 'n', name: n.name, sub: netPathName(n), col: n.color, depth: d});
  (X.sxd || []).filter(d => D.has(d) && SCH_BY_D.has(d)).forEach((d, i) => a.push({k: 'd:' + d, kind: 'd', name: D.get(d).name, sub: ST.get(D.get(d).st).name, col: XD_COL[i % XD_COL.length], depth: 0}));
  a.push({k: 'ne', kind: 'ne', name: 'Northeast, all 8 states', sub: 'every Gvt school in the data', col: NE_COL, depth: 0});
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
  if (s.kind === 'd') return SCH_BY_D.get(+s.k.slice(2)) || [];
  if (s.kind === 'g') return schOfDs(gDists(S.groups.find(g => g.id === s.k.slice(2))));
  if (s.kind === 'gn') { const m = new Map(); for (const n of S.nets.filter(n => n.parent === 'g:' + s.k.slice(3))) for (const p of netAllSchools(n)) m.set(p.code, p); return [...m.values()]; }
  return netAllSchools(netById(s.k.slice(2)));
}
const xsLim = () => { const a = X.smin === '' ? null : +X.smin, b = X.smax === '' ? null : +X.smax; return [a != null && isFinite(a) ? a : null, b != null && isFinite(b) ? b : null]; };
function xsKeep(p) {
  if (!X.sst[p.lv]) return false;
  const [a, b] = xsLim(); if (a == null && b == null) return true;
  const k = kidsW(p); if (k == null) return false; return (a == null || k >= a) && (b == null || k <= b);
}
const xsFiltered = () => !X.sst.every(Boolean) || xsLim().some(v => v != null);

/* the figures for a list of schools */
function xsStats(ps) {
  const o = {n: ps.length, lv: [0, 0, 0, 0], lb: [0, 0, 0, 0], lg: [0, 0, 0, 0], b: 0, g: 0, t: 0, kt: 0, enr: 0, noenr: 0, nodraw: 0, t1: 0, t0: 0, over30: 0, small: 0, zero: 0, sizes: [], near: [], nearL: [], nearRd: [], ds: new Set(), sts: new Set()};
  for (const p of ps) {
    o.lv[p.lv]++; o.ds.add(p.d); o.sts.add(D.get(p.d).st); if (!p.ok) o.nodraw++;
    const k = kids(p);
    if (k == null) o.noenr++; else { const kw = kidsW(p); o.enr++; o.b += p.b; o.g += p.g; o.lb[p.lv] += p.b; o.lg[p.lv] += p.g; o.sizes.push(kw); if (kw < 20) o.small++; if (kw === 0) o.zero++;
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
const xsNE = () => { const k = X.sst.join('') + xsLim().join('|') + roadOn() + WHO(); if (!xsNeMemo || xsNeMemo.k !== k) xsNeMemo = {k, o: xsStats(SCHP.filter(xsKeep))}; return xsNeMemo.o; };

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
function xsRelabel() { const w = WW();
  const set = (arr, i, from, to) => { const r = arr.find(r => r[i].startsWith(from)); if (r) r[i] = to; };
  set(XS_ROWS, 0, 'Children in the middle', w === 'children' ? 'Children in the middle-sized school' : `${w[0].toUpperCase() + w.slice(1)} in the middle-sized school`);
  set(XS_ROWS, 0, 'Schools with fewer than 20', `Schools with fewer than 20 ${w}`);
  set(XS_MS, 1, 'Children in the middle', w === 'children' ? 'Children in the middle-sized school' : `${w[0].toUpperCase() + w.slice(1)} in the middle-sized school`);
  set(XS_MS, 1, 'Schools with fewer than 20', `Schools with fewer than 20 ${w}`);
  $('#xsSizeH').textContent = w === 'children' ? 'How big the schools are' : `How many ${w} each school has`;
}
function renderSchools() {
  xsRelabel();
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
  $('#xsDistH').textContent = `How far to the nearest other Gvt school, ${DWORD()}`;
  xsBreak(sets);
  xsTable(sets);
  xsWhat(sets, ne);
}

function xsBarHTML(sets) {
  const av = xsAvail(), on = new Set(sets.map(s => s.k)), lab2 = {g: 'Your groups (all Gvt schools in their places)', n: 'Your school networks', d: 'Single districts', r: 'Region and states'};
  const sec = (title, list) => list.length ? `<div class="gkg"><div class="gkh"><span>${esc(title)}</span></div>${list.map(s => `<div class="gkr${on.has(s.k) ? '' : ' off'}" style="padding-left:${4 + s.depth * 14}px"><label title="${esc(s.sub || '')}"><input type="checkbox" data-xs="${esc(s.k)}"${on.has(s.k) ? ' checked' : ''}><span class="sw" style="background:${esc(s.col)}"></span><span>${esc(s.name)}</span></label><button type="button" class="lk" data-xsonly="${esc(s.k)}" title="Compare only ${esc(s.name)}">only</button></div>`).join('')}</div>` : '';
  $('#xsSetsP').innerHTML = `<p class="note" style="margin:0 0 2px"><b>${on.size} of 8</b> ticked. ${on.size >= 8 ? '8 is the most: untick one to add another.' : 'Tick up to 8 to compare; <b>only</b> compares just that one.'}</p>${sec(lab2.g, av.filter(s => s.kind === 'g' || s.kind === 'gn'))}${sec(lab2.n, av.filter(s => s.kind === 'n'))}${sec(lab2.d, av.filter(s => s.kind === 'd'))}<label class="ck" style="display:grid;gap:2px"><span class="note" style="margin:0">Add a single district to compare</span><select id="xsAddD"><option value="">Choose a district…</option>${[...SCHD.states].sort((a, b) => ST.get(a).name.localeCompare(ST.get(b).name)).map(st => `<optgroup label="${esc(ST.get(st).name)}">${schDsOf(st).filter(d => SCH_BY_D.has(d) && !(X.sxd || []).includes(d)).map(d => `<option value="${d}">${esc(D.get(d).name)}</option>`).join('')}</optgroup>`).join('')}</select></label>${(X.sxd || []).length ? '<button type="button" class="lnk" id="xsClrD">Remove the single districts</button>' : ''}${sec(lab2.r, av.filter(s => s.kind === 'ne' || s.kind === 's'))}
    ${!S.nets.length && !S.groups.some(g => g.items.length) ? '<p class="note">Make groups of states or districts, or school networks, on the map to compare them here.</p>' : ''}`;
  $('#xsSetsS').textContent = sets.length === 1 ? sets[0].name : `${sets.length} sets: ${sets.map(s => s.name).join(', ')}`.slice(0, 80);
  const stN = [0, 0, 0, 0], seen = new Set(); for (const s of sets) for (const p of (s.raw || xsRaw(s))) if (!seen.has(p)) { seen.add(p); stN[p.lv]++; }
  const nOn = X.sst.filter(Boolean).length;
  $('#xsStgP').innerHTML = `<p class="note" style="margin:0 0 2px"><b>${nOn} of 4</b> stages ticked. ${nOn < 4 ? `<b>Filter:</b> ${esc(andList(SCH_LV.filter((_, i) => X.sst[i]).map(l => l.n.toLowerCase())))}.` : 'Tick what to compare; <b>only</b> keeps just that stage.'}</p>
    <div class="gkg"><div class="gkh"><span>Stage <small style="text-transform:none;letter-spacing:0;font-weight:400">(schools in the sets compared)</small></span>${nOn < 4 ? '<button type="button" class="lk" data-xstall="1">show all</button>' : ''}</div>${SCH_LV.map((l, i) => `<div class="gkr${X.sst[i] ? '' : ' off'}"><label><input type="checkbox" data-xst="${i}"${X.sst[i] ? ' checked' : ''}>${schGlyph(i, l.c)}<span>${esc(l.n)} <small class="note">${esc(l.d)}, ${XS_AGE[i]}</small></span></label><span class="n">${fmtN(stN[i])}</span><button type="button" class="lk" data-xstonly="${i}" title="Compare only ${esc(l.n.toLowerCase())} schools">only</button></div>`).join('')}</div>` + '<p class="note">A school counts by the highest class it teaches, so a higher secondary school has younger children too. Ages are the usual ages for those classes.</p>';
  $('#xsStgS').textContent = X.sst.every(Boolean) ? 'All stages' : SCH_LV.filter((_, i) => X.sst[i]).map(l => l.n).join(', ') || 'None';
  document.querySelectorAll('#xsWho button').forEach(b => { const on = b.dataset.who === WHO(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $('#xsMinL').textContent = WW()[0].toUpperCase() + WW().slice(1) + ' per school';
  $('#xsMin').value = X.smin; $('#xsMax').value = X.smax;
  $('#xsLine').classList.toggle('on', !isRoad()); $('#xsRoad').classList.toggle('on', isRoad());
  $('#xsRdN').textContent = isRoad() ? (RD.st === 'loading' ? 'Loading the road network…' : RD.st === 'error' ? 'Road network failed to load: straight lines shown.' : '') : '';
}

/* how each set was put together, step by step */
function xsTrailHTML(sets) {
  const lvTxt = lv => andList(SCH_LV.map((l, i) => lv[i] ? `${fmtN(lv[i])} ${l.n.toLowerCase()}` : '').filter(Boolean));
  const filt = s => { const out = []; if (!X.sst.every(Boolean)) out.push(`only ${andList(SCH_LV.filter((_, i) => X.sst[i]).map(l => l.n.toLowerCase()))} schools`);
    const [a, b] = xsLim(); if (a != null || b != null) out.push(`only schools with ${a != null && b != null ? `${fmtN(a)} to ${fmtN(b)}` : a != null ? `at least ${fmtN(a)}` : `at most ${fmtN(b)}`} ${WW()}${s.raw.some(p => kids(p) == null) ? ' (schools with no figure for children drop out)' : ''}`);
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
      if (s.kind === 'g') h += `<li>On the map you put ${places.length ? andList(places) : 'no places'} in group <b>${esc(g.name)}</b>.</li>${noData.length ? `<li>No school data for ${esc(andList(noData))}: the school map covers the Northeast only.</li>` : ''}<li>UDISE+ lists <b>${plural(r.length, 'Gvt school')}</b> in its ${plural(st.ds.size, 'district')}: ${lvTxt(st.lv)}.</li>`;
      else { const nets = S.nets.filter(n => n.parent === 'g:' + g.id); h += `<li>The school networks you put in group <b>${esc(g.name)}</b>: ${andList(nets.map(n => `${esc(n.name)} (${plural(netAllSchools(n).length, 'school')})`))}.</li><li>Together, counting each school once: <b>${plural(r.length, 'school')}</b> in ${plural(st.ds.size, 'district')}: ${lvTxt(st.lv)}.</li>`; }
    } else if (s.kind === 'n') {
      const n = netById(s.k.slice(2)), own = netSchools(n), kids2 = netDesc(n), L = s.lines;
      h += `<li><b>${esc(netPathName(n))}</b>: you picked ${plural(own.length, 'school')} on the map or by name${own.length ? ` (${esc(andList(own.slice(0, 4).map(p => p.name)))}${own.length > 4 ? ' and more' : ''})` : ''}.</li>`;
      if (kids2.length) { const ownC = new Set(own.map(p => p.code)); h += `<li>Its sub-group${kids2.length === 1 ? '' : 's'} add${kids2.length === 1 ? 's' : ''}: ${andList(kids2.map(k => { const a = netSchools(k), nw = a.filter(p => !ownC.has(p.code)).length; return `${esc(k.name)} (${plural(a.length, 'school')}${nw ? `, ${fmtN(nw)} not in ${esc(n.name)} itself` : ''})`; }))}.</li><li>Together, counting each school once: <b>${plural(r.length, 'school')}</b>.</li>`; }
      h += `<li>${plural(r.length, 'school')} in ${plural(st.ds.size, 'district')} of ${andList([...st.sts].map(x => esc(ST.get(x).name)))}: ${lvTxt(st.lv) || 'none yet'}.</li>`;
      if (L) h += `<li>Lines: ${esc((NET_SHAPES.find(x => x[0] === netShape(n)) || [, ''])[1])}${kids2.length ? ' (and each sub-group\'s own)' : ''}. ${L.cnt ? `${plural(L.cnt, 'line')}, ${fmtDist(L.len)} in all ${DWORD()}${L.pend ? ' (some still being worked out)' : ''}; ${plural(L.cl, 'separate cluster')}.` : 'No lines drawn.'}</li>`;
    } else if (s.kind === 'd') h += `<li>Every Gvt school UDISE+ lists in <b>${esc(s.name)}</b> district, ${esc(s.sub)}: <b>${fmtN(r.length)}</b>: ${lvTxt(st.lv)}.</li>`;
    else if (s.kind === 's') h += `<li>Every Gvt school UDISE+ lists in <b>${esc(s.name)}</b>: <b>${fmtN(r.length)}</b> in ${plural(st.ds.size, 'district')}: ${lvTxt(st.lv)}.</li>`;
    else h += `<li>Every Gvt school in the data, in the eight states of the Northeast: <b>${fmtN(r.length)}</b>: ${lvTxt(st.lv)}.</li>`;
    return `<details class="trail"${sets.length <= 3 ? ' open' : ''}><summary><span class="sw" style="background:${esc(s.col)}"></span><b>${esc(s.name)}</b> <span class="note">${plural(s.ps.length, 'school')}${s.ps.length !== r.length ? ` of ${fmtN(r.length)}` : ''}</span></summary><ol>${h}${common(s, r)}</ol></details>`;
  };
  const all = new Map(), times = new Map(); for (const s of sets) for (const p of s.ps) { all.set(p.code, p); times.set(p.code, (times.get(p.code) || 0) + 1); }
  const multi = [...times.values()].filter(v => v > 1).length;
  return sets.map(one).join('') + `<p class="note">Across the ${sets.length === 1 ? 'set' : sets.length + ' sets'}: ${plural(all.size, 'different school')}${multi ? `; ${plural(multi, 'school')} ${multi === 1 ? 'is' : 'are'} in more than one set, so ${multi === 1 ? 'it is' : 'they are'} counted in each` : ''}. Children, boys, girls and teachers are as each school reported them to UDISE+. A school's stage is the highest class it teaches, so "secondary" counts every child in a school that goes up to class X, including its younger classes. Distances to the nearest school are to any other Gvt school, of any stage, whether or not it is in the set.</p>`;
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
    F.push(`<b>${esc(s.name)}</b>: ${plural(o.n, 'school')}${o.enr ? `, ${fmtN(o.c)} children (${gp(o.gpb ?? 0)} girls per 100 boys), ${o.ppt ? o.ppt.toFixed(0) : '–'} children per teacher` : ''}${o.medNear != null ? `; the nearest other Gvt school is typically ${fmtDist(o.medNear)} away ${DWORD()}` : ''}.`); }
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
    if (o.near.length && o.far3 / o.near.length >= 0.1) F.push(`${pctS(o.far3, o.near.length)} of the schools in <b>${esc(s.name)}</b> are more than 3 km ${DWORD()} from any other Gvt school: these places have no nearby alternative.`);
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
  size: {e: [0, 20, 50, 100, 200, 500, Infinity], l: ['Under 20', '20–49', '50–99', '100–199', '200–499', '500 or more'], f: p => kidsW(p), what: 'children per school'},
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
        .on('mousemove', e => xTip(e, `<b>${esc(d.s.name)}</b><br>${esc(l)} ${kind === 'size' ? WW() : DWORD()}: ${plural(d.c[i], 'school')} (${Math.round(100 * v)}%)<br>Northeast: ${Math.round(100 * neD.c[i] / neD.n)}%`)).on('mouseleave', e => xTip(e, null));
      if (data.length <= 3 && v) g.append('text').attr('x', lw + w + 4).attr('y', y + bh / 2).attr('dy', '0.35em').attr('class', 'val').style('font-size', '11px').text(Math.round(100 * v) + '%'); });
    const nv = neD.c[i] / neD.n; g.append('path').attr('d', `M${x(nv)},${y0 - 2}v${data.length * (bh + gap) + 2}`).attr('stroke', NE_COL).attr('stroke-width', 2.5).attr('stroke-linecap', 'round');
  });
  const ft = document.createElement('p'); ft.className = 'note';
  ft.textContent = `Share of each set's schools${kind === 'size' && data.some(d => d.n < d.s.ps.length) ? ' that have figures for children' : ''}. Grey ticks: the Northeast.${kind === 'near' ? ' Distance to any other Gvt school.' : ''}`;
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
  const key = {st: p => D.get(p.d).st, d: p => p.d, lv: p => p.lv, size: p => { const k = kidsW(p); return k == null ? 'x' : xsBinOf('size', k); }, near: p => { const v = nearK(p); return v == null ? 'x' : xsBinOf('near', v); }}[dim];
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
  setView('map'); const st = D.get(p.d).st; if (!S.lay.sch) S.lay = {...S.lay, sch: 1}; if (S.schOff.includes(p.d)) checkpoint(), S.schOff = S.schOff.filter(d => d !== p.d);
  const go = () => { const m = 0.006; fly(camFor([[p.x - m, p.y - m], [p.x + m, p.y + m]], 0.2)); note(`${p.name}, ${D.get(p.d).name}.`); };
  if (S.focus !== st) { openState(st); setTimeout(go, 700); } else go(); update();
}

/* ---------- switching between places and schools ---------- */
function setXMode(m) { X.mode = m; document.body.classList.toggle('xsch', m === 'schools'); $('#xs').hidden = m !== 'schools'; $('#xmP').classList.toggle('on', m !== 'schools'); $('#xmS').classList.toggle('on', m === 'schools'); $('#xmP').setAttribute('aria-pressed', m !== 'schools'); $('#xmS').setAttribute('aria-pressed', m === 'schools'); persist(); renderExplore(); }
$('#xmP').onclick = () => setXMode('places'); $('#xmS').onclick = () => setXMode('schools');
$('#xsSetsP').addEventListener('change', e => { const cb = e.target.closest('[data-xs]'); if (!cb) return; const cur = xsChosen().map(s => s.k); let ks = cb.checked ? [...cur, cb.dataset.xs] : cur.filter(k => k !== cb.dataset.xs);
  if (ks.length > 8) { cb.checked = false; note('Compare up to 8 sets at a time.'); return; } if (!ks.length) { cb.checked = true; note('Keep at least one set ticked.'); return; } X.ss = ks; X.sf = null; renderSchools(); persist(); });
$('#xsStgP').addEventListener('click', e => { const o = e.target.closest('[data-xstonly]'), al = e.target.closest('[data-xstall]'); if (!o && !al) return; X.sst = al ? [1, 1, 1, 1] : [0, 1, 2, 3].map(i => i === +o.dataset.xstonly ? 1 : 0); X.sf = null; renderSchools(); persist(); });
$('#xsStgP').addEventListener('change', e => { const cb = e.target.closest('[data-xst]'); if (!cb) return; X.sst[+cb.dataset.xst] = cb.checked ? 1 : 0; if (!X.sst.some(Boolean)) { X.sst[+cb.dataset.xst] = 1; cb.checked = true; note('Keep at least one stage ticked.'); return; } X.sf = null; renderSchools(); persist(); });
for (const id of ['xsMin', 'xsMax']) $('#' + id).addEventListener('change', e => { X[id === 'xsMin' ? 'smin' : 'smax'] = e.target.value === '' ? '' : String(Math.max(0, Math.round(+e.target.value))); X.sf = null; renderSchools(); persist(); });
$('#xsLine').onclick = () => { S.dist = 'line'; update(); }; $('#xsRoad').onclick = () => { S.dist = 'road'; loadRoads(); update(); };
$('#xsDim').onchange = e => { X.sdim = e.target.value; X.bsort = ['v', -1]; renderSchools(); persist(); };
$('#xsM').onchange = e => { X.sm = e.target.value; X.bsort = ['v', -1]; renderSchools(); persist(); };
$('#xsCsv').onclick = xsCsv;
$('#xsWho').addEventListener('click', e => { const b = e.target.closest('[data-who]'); if (!b) return; X.swho = b.dataset.who; X.sf = null; renderSchools(); persist(); });
$('#xsSetsP').addEventListener('change', e => { if (e.target.id !== 'xsAddD' || !e.target.value) return; const d = +e.target.value;
  X.sxd = [...(X.sxd || []).filter(x => x !== d), d]; const cur = xsChosen().map(s => s.k);
  if (cur.length >= 8) note(`${D.get(d).name} is added to the list. Untick a set to compare it: up to 8 at a time.`); else X.ss = [...cur, 'd:' + d];
  X.sf = null; renderSchools(); persist(); });
$('#xsSetsP').addEventListener('click', e => { const o = e.target.closest('[data-xsonly]'); if (!o) return; X.ss = [o.dataset.xsonly]; X.sf = null; renderSchools(); persist(); });
$('#xsSetsP').addEventListener('click', e => { if (e.target.id !== 'xsClrD') return; X.sxd = []; X.ss = (X.ss || []).filter(k => !k.startsWith('d:')); renderSchools(); persist(); });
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
  ssets: ['What you can compare', '<p><b>Your groups</b>: every Gvt school in the states and districts of a group. If a group has school networks in it, you can also take just the schools in those networks.</p><p><b>Your school networks</b>: the schools you picked on the map, together with the schools in their sub-groups.</p><p><b>Region and states</b>: every Gvt school in the Northeast, or in one state, to set your own sets against.</p><p>Make groups and networks on the Map page; they appear here straight away.</p>'],
  sfind: ['Key findings', '<p>Facts worked out from the schools in the sets you ticked, with the Northeast for comparison. They change as you change the sets, stages, school size and distance above.</p><p>They describe the schools as UDISE+ records them; check anything surprising on the ground.</p>'],
  strail: ['How this selection was made', '<p>Step by step, how each set was put together: what you chose on the map, how many schools that gives, which were left out of which figures and why, and what the filters on this page took away.</p>'],
  scmp: ['Side by side', '<p>Each set in a column, with the whole Northeast in the last column for reference (with the same filters).</p><p><b>Children per teacher</b> divides all the children by all the teachers, in schools that report both. <b>The middle-sized school</b> is the median: half the schools have fewer children. <b>Typical distance</b> is the median distance from each school to the nearest other Gvt school.</p>'],
  sgen: ['Girls per 100 boys', '<p>Each dot is a set; the grey tick is the Northeast. At 100 there are as many girls as boys. Above 100, more girls.</p><p>Schools are grouped by the highest class they teach, so the row for higher secondary schools counts every child in those schools, including the younger ones.</p>'],
  snear: ['Distance to the nearest school', '<p>For each school, how far it is to the nearest other Gvt school of any stage, whether or not that school is in the set. A school far from any other is the only one its children can reach.</p><p>In a straight line, or by road once you choose <b>By road</b>. Road figures follow the mapped roads and paths from OpenStreetMap; where a school is far from any mapped road, they are rough.</p>'],
  sbd: ['Break it down', '<p>Split the schools of all the ticked sets by set, state, district, stage, size or distance, and show any measure for each part. Click a bar or a row to list just those schools in the table below.</p>'],
});

/* ---------- What it means for us: goals, plain-language takeaways, my plan ---------- */
const XS_GOALS = [
  {k: 'girls', sh: o => o.enr ? o.gn / o.enr : null, shv: 'of schools have 15 or more girls', ic: ico('people'), n: "Girls' football", q: 'Where are there enough girls in each school to start girls\' teams?',
    sc: o => o.gs, val: o => `${fmtN(o.gs)} girls`, why: o => `${fmtN(o.gs)} girls in ${plural(o.gn, 'school')} that each have 15 or more girls; ${o.b ? Math.round(100 * o.g / o.b) : '–'} girls for every 100 boys`,
    idea: "Start girls' teams where many schools each have enough girls for a squad of their own (15 or more), so girls play with girls from their own school."},
  {k: 'reach', sh: o => o.nn ? o.closeN / o.nn : null, shv: 'of schools have another within 1 km', ic: ico('net'), n: 'Reach the most children', q: 'Where can one coach reach the most children, because schools sit close together?',
    sc: o => o.close, val: o => `${fmtN(o.close)} ${WW()}`, why: o => `${fmtN(o.close)} ${WW()} in ${plural(o.closeN, 'school')} that have another Gvt school within 1 km ${DWORD()}`,
    idea: 'Set up hubs where schools sit close together: one coach can walk between several schools, and children from nearby schools can meet at one ground.'},
  {k: 'remote', sh: o => o.nn ? o.far / o.nn : null, shv: 'of schools are more than 3 km from the next', ic: ico('compass'), n: 'Hard-to-reach schools', q: 'Where are schools far from any other school, so children have no nearby alternative?',
    sc: o => o.far, val: o => plural(o.far, 'school'), why: o => `${plural(o.far, 'school')} more than 3 km ${DWORD()} from any other Gvt school, out of ${fmtN(o.nn)}`,
    idea: 'Children in far-off schools have no other school nearby to play against. Plan visits by a travelling coach, or holiday camps that bring them together.'},
  {k: 'small', sh: o => o.enr ? o.small / o.enr : null, shv: 'of schools are this small', ic: ico('groups'), n: 'Small schools team up', q: 'Where are schools too small to make a team on their own?',
    sc: o => o.small, val: o => plural(o.small, 'school'), why: o => `${plural(o.small, 'school')} with fewer than 20 ${WW()}, out of ${fmtN(o.enr)} with figures`,
    idea: 'Join each small school with its nearest neighbours to make one team. Make a school network on the map to see which schools could play together and how far apart they are.'},
  {k: 'teach', sh: o => o.enr ? o.thin / o.enr : null, shv: 'of schools', ic: ico('book'), n: 'Stretched teachers', q: 'Where do teachers have the least time to spare for sport?',
    sc: o => o.thin, val: o => plural(o.thin, 'school'), why: o => `${plural(o.thin, 'school')} with a single teacher or more than 30 children per teacher, out of ${fmtN(o.enr)} with figures`,
    idea: 'Where teachers are stretched, sport needs other hands: young people from the community trained as coaches, or a coach shared by nearby schools.'},
];
function xsByDistrict(ps) {
  const m = new Map();
  for (const p of ps) {
    let o = m.get(p.d); if (!o) m.set(p.d, o = {d: p.d, n: 0, enr: 0, b: 0, g: 0, gs: 0, gn: 0, close: 0, closeN: 0, far: 0, nn: 0, small: 0, thin: 0});
    o.n++; const k = kids(p), kw = kidsW(p), nk = nearK(p);
    if (nk != null) { o.nn++; if (nk > 3) o.far++; if (nk <= 1 && kw != null) { o.close += kw; o.closeN++; } }
    if (k == null) continue;
    o.enr++; o.b += p.b; o.g += p.g; if (p.g >= 15) { o.gs += p.g; o.gn++; } if (kw < 20) o.small++;
    if (p.t === 1 || (p.t > 0 && k / p.t > 30)) o.thin++;
  }
  return [...m.values()];
}
const xsPct = (a, b) => b ? Math.round(100 * a / b) : 0;
function xsWhat(sets, ne) {
  const el = $('#xsWhat'); if (!el) return;
  const all = new Map(); for (const s of sets) for (const p of s.ps) all.set(p.code, p);
  const ps = [...all.values()], u = xsStats(ps), G = XS_GOALS.find(g => g.k === X.goal) || XS_GOALS[0], hasE = sets.filter(s => s.st.enr), W = WW();
  const pins = []; const pin = t => { pins.push(t); const on = (X.plan || []).some(x => x.t === t); return `<button type="button" class="pin${on ? ' on' : ''}" data-wpin="${pins.length - 1}" title="${on ? 'In your plan' : 'Add to my plan'}" aria-label="${on ? 'In your plan' : 'Add to my plan'}">${ico('bookmark')}</button>`; };
  if (!ps.length) { el.innerHTML = '<div class="ch"><h3>' + ico('target') + ' What it means for us</h3></div><p class="note">No schools in what you are comparing. Change the sets or filters above.</p>'; return; }
  // 1. goal and where to start
  const SH = X.wrk === 's', sc = o => SH ? G.sh(o) : G.sc(o), val = o => SH ? `${Math.round(100 * G.sh(o))}% ${G.shv}` : G.val(o);
  const rows = xsByDistrict(ps).filter(o => (!SH || o.enr >= 20) && sc(o) > 0).sort((a, b) => sc(b) - sc(a)).slice(0, 8), mx = rows.length ? sc(rows[0]) : 1;
  const rank = rows.length ? `<ol class="wrank">${rows.map((o, i) => { const nm = `${D.get(o.d).name}, ${ST.get(D.get(o.d).st).name}`, t = `${G.n}: start with ${nm}: ${SH ? val(o) + '; ' : ''}${G.why(o)}.`;
    return `<li><span class="wn">${i + 1}</span><div class="wb"><b>${esc(D.get(o.d).name)}</b> <span class="note">${esc(ST.get(D.get(o.d).st).name)}</span><span class="wbar"><i style="width:${Math.max(2, 100 * sc(o) / mx).toFixed(1)}%"></i><em>${esc(val(o))}</em></span><small>${esc(G.why(o))}</small></div><span class="wact"><button type="button" class="sm" data-wshow="${o.d}" title="List these schools in the table above">${ico('search')}<span class="vh"> List the schools in ${esc(D.get(o.d).name)}</span></button>${pin(t)}</span></li>`; }).join('')}</ol>`
    : '<p class="note">No district in what you are comparing fits this goal. Try another goal, or tick more sets above.</p>';
  // 2. what each chart tells you, in simple words
  const by = f => [...hasE].filter(s => f(s.st) != null && isFinite(f(s.st))).sort((a, b) => f(b.st) - f(a.st));
  const most = (f, fm, word) => { const a = by(f); if (!a.length) return ''; if (a.length === 1) return `${a[0].name}: ${fm(f(a[0].st))} ${word}.`; return `${a[0].name} has the most ${word} (${fm(f(a[0].st))}); ${a[a.length - 1].name} the fewest (${fm(f(a[a.length - 1].st))}).`; };
  const lo = u.lb[0] ? 100 * u.lg[0] / u.lb[0] : null, hiI = u.lb[3] ? 3 : 2, hi = u.lb[hiI] ? 100 * u.lg[hiI] / u.lb[hiI] : null;
  const prim = u.c ? xsPct(u.lb[0] + u.lg[0] + u.lb[1] + u.lg[1], u.c) : 0;
  const sz = hasE.map(s => `${s.name}: half the schools have fewer than ${fmtN(Math.round(s.st.medSize))} ${W}`).slice(0, 4).join('. ');
  const nr = sets.filter(s => s.st.medNear != null).map(s => `${s.name}: typically ${fmtDist(s.st.medNear)}, and ${xsPct(s.st.far3, s.st.near.length)}% are more than 3 km away`).slice(0, 4).join('. ');
  const mm = XS_MS.find(m => m[0] === X.sm) || XS_MS[2], bdr = (xsBreak.rows || []).filter(r => mm[2](r.o) != null && isFinite(mm[2](r.o))).sort((a, b) => mm[2](b.o) - mm[2](a.o));
  const C = [
    [ico('list'), 'Side by side', 'Every measure for each set, in its own column, with the whole Northeast at the end to compare against.',
      [most(o => o.enr ? o.c : null, fmtN, 'children'), most(o => o.ppt, v => v.toFixed(1), 'children per teacher')].filter(Boolean).join(' '),
      'Read down one column to get to know a place before a visit; read across a row to see which place stands out.'],
    [ico('people'), 'Girls per 100 boys', 'For each stage of school, how many girls there are for every 100 boys. 100 means as many girls as boys.',
      [most(o => o.gpb, v => Math.round(v), 'girls for every 100 boys'), lo != null && hi != null ? `Across everything you are comparing, there are ${Math.round(lo)} girls per 100 boys in primary schools and ${Math.round(hi)} in ${hiI === 3 ? 'higher secondary' : 'secondary'} schools: girls ${hi >= lo + 3 ? 'stay in school as they grow older' : hi <= lo - 3 ? 'drop out more than boys as they grow older' : 'and boys keep about the same balance as they grow older'}.` : ''].filter(Boolean).join(' '),
      hi != null && lo != null && hi <= lo - 3 ? 'Girls leave school earlier than boys here: keeping teenage girls playing matters most, for example with girls-only sessions and women coaches.' : 'Girls are at least as many as boys: girls\' football can start from the same schools as boys\'.'],
    [ico('chart'), 'Boys and girls by stage', 'How each set\'s children split between primary, upper primary, secondary and higher secondary schools, and the share of boys and girls in each.',
      u.c ? `${prim}% of the children are in schools that stop at class V or class VIII (ages about 6 to 13).` : '',
      prim >= 50 ? 'Most children are young: start with football for under-11s and under-13s, in primary and upper primary schools.' : 'Many children are in secondary schools: teams for under-15s and under-17s can be built inside schools.'],
    [ico('school'), W === 'children' ? 'How big the schools are' : `How many ${W} each school has`, `How many schools fall into each size band, counting ${W}.`, sz ? sz + '.' : '',
      'Big schools can run their own teams. Small schools need to join their neighbours: make a network on the map to group them.'],
    [ico('ruler'), 'How far to the nearest school', `How far each school is from the nearest other Gvt school, ${DWORD()}.`, nr ? nr + '.' : '',
      'Where schools are close, one coach can serve several. Where they are far apart, plan visits and camps rather than weekly sessions.'],
    [ico('layers'), 'Break it down', 'Any measure, split by set, state, district, stage, size or distance.',
      bdr.length > 1 ? `By ${XS_DIMS.find(d => d[0] === (xsBreak.dim || 'set'))[1].toLowerCase()}, ${mm[1].toLowerCase()} is highest in ${bdr[0].l} (${mm[3](mm[2](bdr[0].o))}) and lowest in ${bdr[bdr.length - 1].l} (${mm[3](mm[2](bdr[bdr.length - 1].o))}).` : '',
      'Try "By District" with "Schools with one teacher", or "By Stage of school" with "Girls per 100 boys", to find where help is needed most.'],
  ];
  const expl = C.filter(c => c[3]).map(([ic, h, what, simple, idea], i) => `<details class="wcx"${i === 0 && !xsWhat.seen ? ' open' : ''}><summary><span class="wic">${ic}</span><b>${esc(h)}</b><span class="wsim">${esc(simple)}</span></summary>
    <dl><dt>What it shows</dt><dd>${esc(what)}</dd><dt>In simple words</dt><dd>${esc(simple)} ${pin(`${h}: ${simple}`)}</dd><dt>What we could do</dt><dd>${esc(idea)} ${pin(`Idea (${h}): ${idea}`)}</dd></dl></details>`).join('');
  xsWhat.seen = true;
  // 3. my plan
  const plan = X.plan || [];
  const planH = `<div class="wplan"><div class="ch"><h4>${ico('bookmark')} My plan</h4><span class="wcnt">${plan.length ? plural(plan.length, 'idea') : 'empty'}</span><span class="sp"></span>${plan.length ? '<button type="button" class="sm" id="wCopy">Copy</button><button type="button" class="sm" id="wDl">Download</button><button type="button" class="sm" id="wClr">Clear</button>' : ''}</div>
    ${plan.length ? `<ol>${plan.map((x, i) => `<li><span>${esc(x.t)}</span><button type="button" class="nx" data-wdel="${i}" aria-label="Remove from my plan" title="Remove">×</button></li>`).join('')}</ol>` : `<p class="note">Press ${ico('bookmark')} next to any finding or idea to collect it here. Your plan is saved with your project.</p>`}
    <form id="wAddF" class="wadd"><input id="wAdd" type="text" placeholder="Add your own note or next step" aria-label="Add your own note or next step"><button class="sm pri">Add</button></form></div>`;
  el.innerHTML = `<div class="ch"><h3>${ico('target')} What it means for us</h3><span class="sp"></span><span class="note" style="margin:0">Ideas to discuss, worked out from the ${plural(ps.length, 'school')} you are comparing above</span></div>
    <p class="wq">1. Pick a goal</p><div class="chips goals">${XS_GOALS.map(g => `<button type="button" class="chip" data-goal="${g.k}" aria-pressed="${g.k === G.k}"><span class="g">${g.ic}</span>${esc(g.n)}</button>`).join('')}</div>
    <p class="wq">2. Where to start: <b>${esc(G.q)}</b></p><p class="wrk"><span class="note" style="margin:0">Rank districts by</span><span class="seg"><button type="button" data-wrk="n" class="${SH ? '' : 'on'}" aria-pressed="${!SH}" title="Biggest numbers first: where the most children or schools are">Number</button><button type="button" data-wrk="s" class="${SH ? 'on' : ''}" aria-pressed="${SH}" title="Highest share first: where it is most common, whatever the district's size (districts with at least 20 schools)">Share</button></span></p>${rank}<p class="widea">${ico('bulb')} ${esc(G.idea)} ${pin(`Idea (${G.n}): ${G.idea}`)}</p>
    <p class="wq">3. What each chart tells you</p><div class="wcxs">${expl}</div>
    <p class="wq">4. Build your plan</p>${planH}`;
  xsWhat.pins = pins;
}
function xsPlanText() { return `Pitchmap: my plan (${new Date().toLocaleDateString()})\n\n` + (X.plan || []).map((x, i) => `${i + 1}. ${x.t}`).join('\n') + '\n\nFrom Gvt school data: UDISE+, located by NCOG (BISAG-N). Ideas to discuss, not decisions.\n'; }
$('#xsWhat').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.wrk) { X.wrk = t.dataset.wrk; xsWhat(xsBuild(), xsNE()); persist(); return; }
  if (t.dataset.goal) { X.goal = t.dataset.goal; xsWhat(xsBuild(), xsNE()); persist(); return; }
  if (t.dataset.wshow) { const d = +t.dataset.wshow; X.sdim = 'd'; X.bsort = ['v', -1]; X.sf = {dim: 'd', k: String(d), l: `${D.get(d).name}, ${ST.get(D.get(d).st).name}`}; renderSchools(); persist(); $('#xsTabC').scrollIntoView({behavior: REDUCE ? 'auto' : 'smooth', block: 'start'}); return; }
  if (t.dataset.wpin != null) { const txt = (xsWhat.pins || [])[+t.dataset.wpin]; if (!txt) return; const p = X.plan || []; const i = p.findIndex(x => x.t === txt);
    X.plan = i >= 0 ? p.filter((_, j) => j !== i) : [...p, {t: txt}].slice(-60); if (i < 0) note('Added to your plan.'); xsWhat(xsBuild(), xsNE()); persist(); return; }
  if (t.dataset.wdel != null) { X.plan = (X.plan || []).filter((_, j) => j !== +t.dataset.wdel); xsWhat(xsBuild(), xsNE()); persist(); return; }
  if (t.id === 'wClr') { if (confirm('Remove every idea from your plan?')) { X.plan = []; xsWhat(xsBuild(), xsNE()); persist(); } return; }
  if (t.id === 'wCopy') { navigator.clipboard.writeText(xsPlanText()).then(() => note('Your plan is copied. Paste it into an email or a document.'), () => note('Copying was blocked by the browser: use Download instead.')); return; }
  if (t.id === 'wDl') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([xsPlanText()], {type: 'text/plain'})); a.download = 'pitchmap-plan.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
});
$('#xsWhat').addEventListener('submit', e => { if (e.target.id !== 'wAddF') return; e.preventDefault(); const v = $('#wAdd').value.trim(); if (!v) return; X.plan = [...(X.plan || []), {t: v}].slice(-60); xsWhat(xsBuild(), xsNE()); persist(); $('#wAdd').focus(); });
