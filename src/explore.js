/* ---------- Explore: charts, slicers and a table over the same data (inlined into app.html by bake.py) ---------- */
const IND = JSON.parse($('#ind').textContent);
const IX = Object.fromEntries(IND.keys.map((k, i) => [k, i]));
const X_DEF = {level: 's', area: 'india', m: 'u18', c: 'lit', comp: 'work', top: 20, asc: false, sel: null, sort: ['m', -1]};
const X = Object.assign(JSON.parse(JSON.stringify(X_DEF)), S.x || {});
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
    {k: 'gap', l: 'Gap, male minus female literacy (points), 2011', f: u => { const a = rt(I(u, 'mlit'), I(u, 'm') - I(u, 'm06')), b = rt(I(u, 'flit'), I(u, 'f') - I(u, 'f06')); return a == null || b == null ? null : a - b; }, t: 'pt'},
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
/* rates the map is coloured by when the chosen measure is a count (Tufte: standardised units, so big places don't win by size alone) */
const MX = [
  {k: 'dens11', l: 'People per km², 2011', f: u => u.area && u.p11 != null ? u.p11 / u.area : null, t: 'n0'},
  {k: 'dens26', l: 'People per km², 2026 (projected)', f: u => u.area && u.p26 != null ? u.p26 / u.area : null, t: 'n0', est: () => true},
  {k: 'townr', l: 'Towns of 10,000 or more, per 10 lakh people, 2011', f: u => rt(u.towns, u.p11, 1e6), t: 'd2'},
  ...AGES.bands.map((b, i) => ({k: 'bp' + i, l: () => `Children aged ${b.toLowerCase()} (% of people), ${yr()}`, f: u => rt(band(u, i), band(u, i) == null ? null : popM(u)), t: 'p1', est: () => Y26()})),
];
const RATE = {pop: 'dens', p11: 'dens11', p26: 'dens26', hh: 'hhs', towns: 'townr', u18: 'u18p', ...Object.fromEntries(AGES.bands.map((b, i) => ['b' + i, 'bp' + i]))};
const MM = new Map([...MS.flatMap(([, ms]) => ms), ...MX].map(m => [m.k, m]));
const lab = m => typeof m.l === 'function' ? m.l() : m.l;
const isEst = (m, lvl) => (m.est && m.est()) && (lvl === 'd' || lvl === 'sp' || m.k !== 'pop' && m.k !== 'p26');
function fmtV(v, t) {
  if (v == null || !isFinite(v)) return '–';
  return t === 'p1' ? v.toFixed(1) + '%' : t === 'pt' ? v.toFixed(1) + ' points' : t === 'd2' ? v.toFixed(2) : fmtN(Math.round(v));
}
const COMPS = {
  work: {l: 'Workers by type, 2011', parts: [['Cultivators', u => I(u, 'cl')], ['Agricultural labourers', u => I(u, 'al')], ['Household industry', u => I(u, 'hhi')], ['Other work', u => I(u, 'ot')]], col: ['#257de0', '#f47230', '#00b894', '#f2a600']},
  social: {l: 'Scheduled Castes and Tribes, 2011', parts: [['Scheduled Castes', u => I(u, 'sc')], ['Scheduled Tribes', u => I(u, 'st')], ['Others', u => I(u, 'p') - I(u, 'sc') - I(u, 'st')]], col: ['#257de0', '#f47230', '#00b894']},
  urban: {l: 'Towns and villages, 2011', parts: [['In towns', u => I(u, 'urb')], ['In villages', u => I(u, 'p') - I(u, 'urb')]], col: ['#257de0', '#f47230']},
  age: {l: () => `Children by age, ${yr()}`, parts: [['Under 5', u => band(u, 0)], ['5 to 9', u => band(u, 1) + band(u, 2)], ['10 to 13', u => band(u, 3) + band(u, 4)], ['14 to 17', u => band(u, 5) + band(u, 6)]], col: ['#84b9f3', '#338ced', '#1b64be', '#0e3d7e']},
  sex: {l: () => `Children under 18 by sex, ${yr()}`, parts: [['Boys', u => u18(u, 'b')], ['Girls', u => u18(u, 'g')]], col: ['var(--boy)', 'var(--girl)']},
};

/* ---------- areas made of whole states and parts of states: the Northeast, one group, or several groups combined ---------- */
const NE = [12, 18, 14, 17, 15, 13, 11, 16]; // Arunachal Pradesh, Assam, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim, Tripura
const liveGroups = () => S.groups.filter(g => g.items.length);
function comboIds() { const live = liveGroups().map(g => g.id); const c = (S.combo || live).filter(id => live.includes(id)); return c.length ? c : live; }
// which states are wholly covered, and which only in part, by the districts the groups colour on the map
function cover(gids) {
  const want = new Set(gids), full = [], part = [];
  for (const st of ORDER) {
    const ds = distsOf.get(st) || [], inn = ds.filter(id => dGroups(id).some(g => want.has(g.id)));
    if (inn.length && inn.length === ds.length) full.push(st); else if (inn.length) part.push([st, inn]);
  }
  return {full, part};
}
function partUnit(st, ids) {
  const s = ST.get(st), o = agg(ids.map(id => unitD(D.get(id))), s.name);
  return Object.assign(o, {key: 'sp:' + st, kind: 'sp', id: st, st, name: `${s.name} (part)`, sub: `${ids.length} of ${(distsOf.get(st) || []).length} districts`});
}
// the whole of an area: official state totals where a state is wholly in it, district sums for the rest
function coverAgg(cv, name) {
  const us = [...cv.full.map(st => unitS(ST.get(st))), ...cv.part.flatMap(([, ids]) => ids.map(id => unitD(D.get(id))))];
  const o = agg(us, name); o.est = cv.part.length > 0; o.cv = cv; return o;
}
const coverDists = cv => [...cv.full.flatMap(st => distsOf.get(st) || []), ...cv.part.flatMap(([, ids]) => ids)];
function areaCover(a) {
  if (a === 'ne') return {full: [...NE], part: []};
  if (a === 'combo') return cover(comboIds());
  if (a.startsWith('g:')) return cover([a.slice(2)]);
  return null;
}
function areaName(a) {
  if (a === 'india') return 'All India';
  if (a === 'ne') return 'Northeast region';
  if (a.startsWith('st:')) return ST.get(+a.slice(3)).name;
  if (a.startsWith('g:')) return (S.groups.find(g => g.id === a.slice(2)) || {}).name || 'Group';
  const gs = comboIds().map(id => S.groups.find(g => g.id === id).name);
  return gs.length > 3 ? `${gs.length} groups combined` : gs.join(' + ');
}
/* the places in view, from the slicers */
function scope() {
  const lvl = X.level, a = X.area, name = areaName(a);
  let units, all, dIds;
  if (a.startsWith('st:')) {
    const st = +a.slice(3); dIds = distsOf.get(st) || [];
    units = dIds.map(id => unitD(D.get(id))); all = unitS(ST.get(st));
    return {units, all, name, lvl: 'd', dIds};
  }
  const cv = areaCover(a);
  if (cv) {
    dIds = coverDists(cv);
    units = lvl === 's' ? [...cv.full.map(st => unitS(ST.get(st))), ...cv.part.map(([st, ids]) => partUnit(st, ids))] : dIds.map(id => unitD(D.get(id)));
    all = coverAgg(cv, name);
  } else {
    dIds = POP.districts.map(d => d.id);
    units = lvl === 's' ? POP.states.map(unitS) : POP.districts.map(d => unitD(d));
    all = indiaUnit();
  }
  return {units, all, name, lvl, dIds, cv};
}
function indiaUnit() {
  return {key: 'agg', kind: 'agg', name: 'All India', p11: META.india_2011, p26: META.india_2026, ind: IND.india, a11: AGES.india, a26: AGES.p26.india,
    area: POP.states.reduce((a, s) => a + areaOf('s:' + s.id), 0), towns: PL.filter(t => t.pop).length, n: 0, miss: 0};
}
const colOf = u => { const g = u.kind === 's' ? groupOf('s:' + u.id) : u.kind === 'sp' ? null : dGroups(u.id)[0]; return g ? g.color : u.kind === 'sp' ? '#9DB3CF' : null; };
const anyGroups = () => S.groups.some(g => g.items.length);
const BAR = '#2370cd';

/* ---------- layout ---------- */
const topicOf = k => MS.find(([, ms]) => ms.some(m => m.k === k))[0];
function exploreHTML() {
  const live = liveGroups();
  if (X.area === 'groups') X.area = 'combo';
  $('#xArea').innerHTML = `<option value="india">All India</option><option value="ne">Northeast region (8 states)</option>${live.length ? `<optgroup label="My groups">${live.length > 1 ? '<option value="combo">Groups combined…</option>' : ''}${live.map(g => `<option value="g:${g.id}">${esc(g.name)}</option>`).join('')}</optgroup>` : ''}<optgroup label="One state, by district">${ORDER.map(st => `<option value="st:${st}">${esc(ST.get(st).name)}</option>`).join('')}</optgroup>`;
  if (![...$('#xArea').options].some(o => o.value === X.area)) X.area = 'india';
  $('#xArea').value = X.area;
  const ids = comboIds();
  $('#xComboF').hidden = X.area !== 'combo';
  $('#xComboS').textContent = ids.length === live.length ? `All ${live.length} groups` : ids.map(id => S.groups.find(g => g.id === id).name).join(' + ');
  $('#xComboP').innerHTML = `<span class="note" style="margin:0">Tick the groups to add together</span>${live.map(g => `<label class="ck"><input type="checkbox" data-cg="${g.id}"${ids.includes(g.id) ? ' checked' : ''}><span class="sw" style="background:${esc(g.color)}"></span>${esc(g.name)}</label>`).join('')}`;
  $('#xLvl').value = X.area.startsWith('st:') ? 'd' : X.level; $('#xLvl').disabled = X.area.startsWith('st:');
  const tp = topicOf(X.m);
  $('#xT').innerHTML = MS.map(([cat]) => `<option${cat === tp ? ' selected' : ''}>${esc(cat)}</option>`).join('');
  $('#xM').innerHTML = MS.find(([cat]) => cat === tp)[1].map(m => `<option value="${m.k}"${m.k === X.m ? ' selected' : ''}>${esc(lab(m))}</option>`).join('');
  $('#xC').innerHTML = MS.map(([cat, ms]) => `<optgroup label="${esc(cat)}">${ms.map(m => `<option value="${m.k}"${m.k === X.c ? ' selected' : ''}>${esc(lab(m))}</option>`).join('')}</optgroup>`).join('');
  $('#xComp').innerHTML = Object.entries(COMPS).map(([k, c]) => `<option value="${k}"${k === X.comp ? ' selected' : ''}>${esc(typeof c.l === 'function' ? c.l() : c.l)}</option>`).join('');
  $('#xTop').value = String(X.top);
  const rk = RATE[X.m]; $('#xMap').textContent = rk ? 'Colour the map by ' + lab(MM.get(rk)).replace(/, (2011|2026).*$/, '').replace(/^./, c => c.toLowerCase()) : 'Colour the map by this';
  $('#xMap').title = rk ? 'The map shows a rate, not the count, so big places do not stand out by size alone' : 'Shade the map by this measure';
}

let xTipEl = null;
function xTip(e, html) { const t = $('#tip'); if (!html) { t.style.display = 'none'; return; } t.innerHTML = html; t.style.display = 'block'; t.style.left = Math.min(innerWidth - 290, e.clientX + 14) + 'px'; t.style.top = (e.clientY + 14) + 'px'; }
function tipFor(u, sc) {
  const m = MM.get(X.m), c = MM.get(X.c);
  return `<b>${esc(u.name)}</b>${u.kind === 'd' || u.kind === 'sp' ? ` <i>${esc(u.sub)}</i>` : ''}<br>${esc(lab(m))}: ${fmtV(m.f(u), m.t)}${isEst(m, u.kind) ? ' <i>(estimate)</i>' : ''}<br>${esc(lab(c))}: ${fmtV(c.f(u), c.t)}${isEst(c, u.kind) ? ' <i>(estimate)</i>' : ''}${u.ext ? '<br><i>2011 figures for the district as it was then</i>' : ''}<br><i>Click to select</i>`;
}
function setSel(k) { X.sel = X.sel === k ? null : k; renderExplore(); persist(); }

function renderExplore() {
  if (typeof renderRep === 'function') setTimeout(renderRep);
  if (S.view !== 'explore') return;
  if (X.mode === 'schools' && typeof renderSchools === 'function') { renderSchools(); return; }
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
    ['pop', 'p11', 'p26'].includes(m.k) ? [`${esc(sc.name)}: children under 18`, fmtN(u18(sc.all)) + (Y26() ? ' <span class="est">estimate</span>' : ''), `${short(u18(sc.all))} · ${Y26() ? '2026' : 'Census 2011'}`] : [`${esc(sc.name)}: people`, fmtN(popM(sc.all)), `${short(popM(sc.all))} · ${Y26() ? 'projected 2026' : 'Census 2011'}`],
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
  if (sc.all.est && Y26() && sc.all.cv && sc.all.cv.part.length) $('#xNote').innerHTML += ' For states that are only partly in this area, the 2026 figures add up district estimates.';
  $('#xFindH').textContent = `Key findings: ${sc.name}`;
  $('#xFind').innerHTML = findingsHTML(sc);
  groupsSideBySide(m);
  $('#xPlanH').textContent = `Football development plan: ${sc.name}`;
  $('#xPlan').innerHTML = planHTML(sc);
  rankChart($('#xRank'), withV, val, m, allV, sc, lvl);
  pyramid($('#xPyr'), sel, sc);
  if ($('#xMore').open) {
    scatter($('#xScat'), units, m, c, sc, lvl);
    compChart($('#xCompC'), sorted, sel, sc);
    table($('#xTab'), units, m, c, lvl);
  } else tabRows = [...units];
  $('#xRankH').textContent = lab(m); $('#xScatH').textContent = `${lab(m)} against ${lab(c)}`;
  $('#xPyrH').textContent = `Children by age and sex, ${yr()}: ${sel ? sel.name : sc.name}`;
}

const fitTxt = (t, w, size = 12, weight = 400) => { if (tw(t, size, weight) <= w) return t; while (t.length > 3 && tw(t + '…', size, weight) > w) t = t.slice(0, -1); return t.trimEnd() + '…'; };
const inkOn = c => c.startsWith('#') && lum(c) > 0.3 ? '#1A1F3D' : '#FFFFFF';
/* ranked bars */
function rankChart(el, us, val, m, allV, sc, lvl) {
  const o = [...us].sort((a, b) => (val(a) - val(b)) * (X.asc ? 1 : -1));
  const n = X.top === 0 ? o.length : Math.min(X.top, o.length), rows = o.slice(0, n);
  if (X.sel && !rows.some(u => u.key === X.sel)) { const s = o.find(u => u.key === X.sel); if (s) rows.push(s); }
  const W = el.clientWidth || 500, rh = 22, top = 16, H = rows.length * rh + top + 10, lw = Math.min(170, W * 0.34), vw2 = 78;
  const vmax = d3.max(rows, val) || 1, vmin = Math.min(0, d3.min(rows, val) || 0);
  const x = d3.scaleLinear().domain([vmin, Math.max(vmax, allV || 0)]).range([lw, W - vw2]).nice();
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', `Ranking by ${lab(m)}`);
  svg.append('line').attr('class', 'base').attr('x1', x(0)).attr('x2', x(0)).attr('y1', top).attr('y2', H - 4);
  const g = svg.append('g').selectAll('g').data(rows).join('g').attr('transform', (d, i) => `translate(0,${i * rh + 4 + top})`).attr('class', d => 'row' + (d.key === X.sel ? ' on' : '')).style('cursor', 'pointer')
    .on('click', (e, d) => setSel(d.key)).on('mousemove', (e, d) => xTip(e, tipFor(d))).on('mouseleave', e => xTip(e, null));
  g.append('rect').attr('x', 0).attr('width', W).attr('height', rh).attr('fill', 'transparent');
  g.append('text').attr('x', lw - 8).attr('y', rh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'lbl').text(d => fitTxt((d === rows[n] ? '' : (o.indexOf(d) + 1) + '. ') + d.name, lw - 12));
  const bc = d => (d.key === X.sel ? C.navy : anyGroups() ? colOf(d) || '#9DB3CF' : BAR);
  g.append('path').attr('d', d => { const x0 = x(Math.min(0, val(d))), x1 = x(Math.max(0, val(d))), w = Math.max(1, x1 - x0), h = rh - 8, r = Math.min(4, w / 2); return `M${x0},4h${w - r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - r)}z`; }).attr('fill', bc);
  g.append('text').attr('x', d => x(Math.max(0, val(d))) + 5).attr('y', rh / 2).attr('dy', '0.35em').attr('class', 'val').text(d => fmtV(val(d), m.t));
  if (allV != null) {
    const ax = x(allV);
    svg.append('line').attr('x1', ax).attr('x2', ax).attr('y1', top - 2).attr('y2', H - 4).attr('class', 'ref');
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
  const tf = t => v => t === 'p1' ? v + '%' : t === 'pt' ? v + ' pts' : compactN(v);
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
  const lines = [head.map(q).join(','), ...tabRows.map(u => [u.name, ...(lvl === 'd' ? [u.sub, D.get(u.id).lgd ?? ''] : [u.id]), ...ms.map(m => { const v = m.f(u); return v == null || !isFinite(v) ? '' : m.t === 'p1' || m.t === 'pt' || m.t === 'd2' ? v.toFixed(2) : Math.round(v); })].map(q).join(','))];
  lines.push('', q(`Sources: ${META.credit}. ${META.pop_credit}. Census 2011 Primary Census Abstract and table C-13. Estimates are not official.`));
  const b = new Blob(['﻿' + lines.join('\n')], {type: 'text/csv'}), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = `india-${slug(sc.name)}-${lvl === 's' ? 'states' : 'districts'}-${yr()}.csv`; document.body.append(a); a.click(); a.remove();
}

/* ---------- colour the map by a measure ---------- */
const CM_COL = ['#cce3fd', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e'];
let CM = null;
function buildCM() {
  CM = null; if (!S.cmap) return;
  if (S.cmap.fb) { buildFbCM(); return; }
  const m0 = MM.get(S.cmap.m); if (!m0) { S.cmap = null; return; }
  const m = RATE[m0.k] ? MM.get(RATE[m0.k]) : m0, from = m === m0 ? null : m0;
  const lvl = m.only || S.cmap.lvl;
  const us = lvl === 's' ? POP.states.map(unitS) : POP.districts.map(d => unitD(d));
  const vals = us.map(u => [u, m.f(u)]).filter(([, v]) => v != null && isFinite(v));
  const q = d3.scaleQuantile().domain(vals.map(([, v]) => v)).range(CM_COL);
  const by = new Map(vals.map(([u, v]) => [u.key, v]));
  CM = {m, from, lvl, q, by, s: new Map(), d: new Map()}; if (from) CM.cnt = new Map(us.map(u => [u.key, from.f(u)]));
  if (lvl === 's') for (const s of POP.states) { const v = by.get('s:' + s.id); CM.s.set(s.id, v == null ? C.mute : q(v)); }
  else for (const d of POP.districts) { const v = by.get('d:' + d.id); CM.d.set(d.id, v == null ? C.mute : q(v)); }
  const th = q.quantiles(), ext = d3.extent(vals, ([, v]) => v);
  const edges = [ext[0], ...th, ext[1]];
  $('#cmleg').hidden = false;
  $('#cmleg').innerHTML = `<b>${esc(lab(m))}</b>${isEst(m, lvl) ? ' <span class="est">estimate</span>' : ''}<br><small>${lvl === 's' ? 'States' : 'Districts'}, in five equal-sized sets${from ? '. A rate, so big places don\'t stand out by size alone' : ''}</small>
    ${CM_COL.map((c, i) => `<div class="cmr"><i style="background:${c}"></i>${fmtV(edges[i], m.t)} to ${fmtV(edges[i + 1], m.t)}</div>`).join('')}
    <div class="cmr"><i style="background:${C.mute}"></i>No figure</div><button class="sm" id="cmOff">Back to group colours</button>`;
}
function cmValue(key) { if (!CM) return ''; if (CM.tip) return CM.tip(key); const [t, v] = key.split(':'); const k = CM.lvl === 's' ? 's:' + (t === 's' ? v : D.get(+v).st) : key; const x = CM.by.get(k); return `<br>${esc(lab(CM.m))}: ${fmtV(x, CM.m.t)}` + (CM.cnt ? `<br>${esc(lab(CM.from))}: ${fmtV(CM.cnt.get(k), CM.from.t)}` : ''); }

/* ---------- key findings: worked out from the figures in view, with ideas for football development ---------- */
const sumA = v => v ? v.reduce((a, b) => a + b, 0) : null;
const andList = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
let neMemo = null;
function neAgg() { const k = S.data; if (!neMemo || neMemo.k !== k) neMemo = {k, u: coverAgg({full: [...NE], part: []}, 'Northeast')}; return neMemo.u; }
function findings(sc, area) {
  const A = sc.all, F = [], IDEAS = [], IN = indiaUnit(), isIndia = area === 'india';
  const isNE = area === 'ne' || (sc.cv && !sc.cv.part.length && sc.cv.full.length === NE.length && NE.every(st => sc.cv.full.includes(st)));
  const touchesNE = !isIndia && !isNE && sc.dIds.some(id => NE.includes(D.get(id).st));
  const B = [...(isIndia ? [] : [['India', IN]]), ...(touchesNE ? [['Northeast', neAgg()]] : [])];
  const mv = (k, u) => MM.get(k).f(u), fv = (k, u = A) => fmtV(mv(k, u), MM.get(k).t);
  const bm = k => { const xs = B.map(([n, u]) => `${n} ${fv(k, u)}`); return xs.length ? ` <span class="bm">(${xs.join('; ')})</span>` : ''; };
  const E = Y26() ? ' <span class="est">estimate</span>' : '';
  fbFindings(sc, F, IDEAS);
  const dU = sc.dIds.map(id => unitD(D.get(id))).filter(u => u.p11 != null && u.ind);
  const nm = u => `<b>${esc(u.name)}</b>`;
  const extreme = (k, low) => { const us = dU.filter(u => mv(k, u) != null && isFinite(mv(k, u))); if (us.length < 3) return null; return us.reduce((a, b) => (low ? mv(k, b) < mv(k, a) : mv(k, b) > mv(k, a)) ? b : a); };

  // 1. how many children, and how young the place is
  const kids = u18(A), boys = u18(A, 'b'), girls = u18(A, 'g');
  if (kids) {
    let t = `<b>${fmtN(kids)}</b> children under 18 (${fmtN(boys)} boys, ${fmtN(girls)} girls)${E}. Children are ${fv('u18p')} of all people${bm('u18p')}.`;
    if (!isIndia) t += ` That is ${(100 * kids / u18(IN)).toFixed(1)}% of India's children, from ${(100 * popM(A) / popM(IN)).toFixed(1)}% of its people.`;
    F.push([1, t]);
  }
  // 2. the age pipeline
  const av = ageV(A);
  if (av) {
    const b = i => av[i] + av[NB + i], a1013 = b(3) + b(4), a1417 = b(5) + b(6), u5 = b(0);
    F.push([6, `<b>${fmtN(a1013)}</b> are aged 10 to 13 and <b>${fmtN(a1417)}</b> aged 14 to 17, the ages of under-13 to under-17 football${E}.`]);
    const r = (u5 / 5) / (a1417 / 4) - 1, k11 = sumA(A.a11), k26 = sumA(A.a26);
    if (Math.abs(r) >= 0.05) F.push([7, `Each year of age under 5 has ${Math.abs(100 * r).toFixed(0)}% ${r < 0 ? 'fewer' : 'more'} children than each year from 14 to 17${E}: ${r < 0 ? 'fewer children are coming up behind today\'s teenagers' : 'more children are coming up behind today\'s teenagers'}.`]);
    if (k11 && k26 && A.p11 && A.p26) {
      const rc = 100 * (k26 / k11 - 1), rp = 100 * (A.p26 / A.p11 - 1);
      F.push([4, `From 2011 to 2026 the number of children under 18 ${rc < 0 ? 'falls' : 'rises'} by ${Math.abs(rc).toFixed(1)}% (${short(k11)} to ${short(k26)}), while the whole population ${rp < 0 ? 'falls' : 'grows'} by ${Math.abs(rp).toFixed(1)}% <span class="est">estimate</span>.`]);
      if (rc < -3) IDEAS.push([4, `There will be fewer children each year, not more. Grow football by keeping more children playing (girls, village children, older teenagers) rather than counting on a bigger pool.`]);
      else if (rc > 3) IDEAS.push([4, `The number of children is still growing: expect more demand for grassroots football (ages 5 to 12) in the coming years and plan grounds and coaches for it.`]);
    }
    IDEAS.push([6, `About ${short(a1013 + a1417)} children are aged 10 to 17. Age-group leagues (under-13, under-15, under-17) give them regular matches and a path upwards.`]);
  }
  // 3. girls
  if (girls) {
    let t = `<b>${fv('g18')}</b> girls for every 1,000 boys under 18${bm('g18')}${E}.`;
    const lo = extreme('g18', true); if (lo) t += ` Fewest girls per boy: ${nm(lo)} (${fv('g18', lo)}).`;
    F.push([3, t]);
    IDEAS.push([3, `Girls are ${(100 * girls / kids).toFixed(0)}% of the children here (${short(girls)}). Girls' teams, women coaches and safe grounds close to home, planned from the start, open football to this half of the pool.`]);
  }
  // 4. where the children are
  const dk = dU.filter(u => u18(u) != null).sort((a, b) => u18(b) - u18(a));
  if (dk.length >= 4) {
    const tot = dk.reduce((a, u) => a + u18(u), 0); let c = 0, k = 0; while (c < tot / 2 && k < dk.length) c += u18(dk[k++]);
    F.push([2, `Half of the children live in <b>${k} of the ${dk.length}</b> districts with figures${k <= 6 ? ': ' + andList(dk.slice(0, k).map(nm)) : `, led by ${andList(dk.slice(0, 4).map(nm))}`}.`]);
    IDEAS.push([1, `Start where the children are: the first centres in ${andList(dk.slice(0, Math.min(3, k)).map(nm))} sit in the districts with the most children.`]);
  }
  // 5. towns and villages
  const urb = mv('urb', A);
  if (urb != null) {
    const set = new Set(sc.dIds), tw = PL.filter(t => t.pop && set.has(t.d)).sort((a, b) => b.pop - a.pop);
    F.push([5, `${fv('urb')} of people live in towns${bm('urb')}.${tw.length ? ` There are ${fmtN(tw.length)} towns of 10,000 or more; the largest are ${andList(tw.slice(0, 3).map(t => `${esc(t.name)} (${short(t.pop)})`))} in 2011.` : ''}`]);
    if (urb < 40) IDEAS.push([2, `Most children live in villages. School- and village-based play reaches more of them than town academies alone${tw.length ? `; the bigger towns (such as ${esc(tw[0].name)}) can host training hubs, leagues and coach courses` : ''}.`]);
    else IDEAS.push([2, `Many people live in towns, where school leagues and shared grounds can reach many children cheaply. Make sure village children are not left out.`]);
  }
  // 6. how spread out people are
  const dn = mv('dens', A);
  if (dn != null) {
    const lo = [...dU].filter(u => mv('dens', u) != null).sort((a, b) => mv('dens', a) - mv('dens', b)).slice(0, 2);
    F.push([8, `<b>${fv('dens')}</b> people per km²${bm('dens')}.${lo.length === 2 && dU.length >= 3 ? ` Most thinly settled: ${lo.map(u => `${nm(u)} (${fv('dens', u)})`).join(' and ')}.` : ''}`]);
    if (lo.length && mv('dens', lo[0]) < 150) IDEAS.push([5, `Where people are spread thin, as in ${nm(lo[0])}, children travel far to play. Weekend festivals, cluster centres or residential camps may work better than daily sessions.`]);
  }
  // 7. literacy
  if (mv('lit', A) != null) {
    let t = `Literacy is ${fv('lit')}${bm('lit')}: ${fv('flit')} for women and girls, ${fv('mlit')} for men and boys (2011, age 7 and over).`;
    const g = extreme('gap'); if (g && mv('gap', g) > 15) t += ` Widest gap: ${nm(g)} (${fv('gap', g).replace('%', '')} points).`;
    F.push([9, t]);
    if (mv('gap', A) > 12) IDEAS.push([7, `Far fewer women and girls than men and boys can read. Reach girls through families, schools and women's groups, not only through printed notices and forms.`]);
  }
  // 8. Scheduled Tribes
  if (mv('stp', A) >= 20) {
    F.push([10, `Scheduled Tribes are ${fv('stp')} of the people${bm('stp')}.`]);
    IDEAS.push([8, `Plan with community and village institutions and in local languages, so that local people help run the programme.`]);
  }
  // 9. official growth, state by state
  const sts = isIndia ? POP.states.map(s => s.id) : sc.cv ? sc.cv.full : [];
  if (sts.length >= 2) {
    const us = sts.map(st => ST.get(st)).filter(s => s.p11 && s.p26).sort((a, b) => b.p26 / b.p11 - a.p26 / a.p11), f = us[0], l = us[us.length - 1];
    F.push([11, `Official projection, 2011 to 2026: <b>${esc(f.name)}</b> grows fastest (${pct(f.p26 / f.p11)}), <b>${esc(l.name)}</b> slowest (${pct(l.p26 / l.p11)}).`]);
  }
  const nNew = sc.dIds.filter(id => D.get(id).p11 == null).length;
  const foot = nNew ? `${nNew} district${nNew > 1 ? 's' : ''} here ${nNew > 1 ? 'were' : 'was'} created after 2011 and ${nNew > 1 ? 'have' : 'has'} no separate figures; ${nNew > 1 ? 'their' : 'its'} people are counted in the district ${nNew > 1 ? 'they' : 'it'} came from, when that district is in this area too.` : '';
  const ord = a => a.sort((x, y) => x[0] - y[0]).map(x => x[1]);
  return {F: ord(F), IDEAS: ord(IDEAS), foot};
}
function findingsHTML(sc) {
  const {F, IDEAS, foot} = findings(sc, X.area), NF = 5, NI = 4, li = xs => xs.map(x => `<li>${x}</li>`).join('');
  const more = F.length > NF || IDEAS.length > NI;
  const tip = X.area !== 'ne' && !sc.dIds.some(id => NE.includes(D.get(id).st)) ? ' Choose “Northeast region” under Area to see these for the Northeast.' : '';
  return `<div class="cols"><div><h4>What the numbers show</h4><ul>${li(F.slice(0, NF))}</ul></div>
    <div class="ideas"><h4>Ideas for developing football</h4><ul>${li(IDEAS.slice(0, NI))}</ul></div></div>
    ${more ? `<details class="fmore"${X.fmore ? ' open' : ''}><summary>${X.fmore ? 'Show fewer' : `Show ${F.length - Math.min(NF, F.length) + IDEAS.length - Math.min(NI, IDEAS.length)} more findings and ideas`}</summary><div class="cols"><div><ul>${li(F.slice(NF))}</ul></div><div class="ideas"><ul>${li(IDEAS.slice(NI))}</ul></div></div></details>` : ''}
    <p class="cav">The ideas are suggestions read from the Census figures and the two football reports by Richard Hood (where players grew up). Neither has data on grounds, coaches or local clubs, so check them against what you know on the ground.${foot ? ' ' + esc(foot) : ''}${tip}</p>`;
}
$('#xFind').addEventListener('toggle', e => { if (e.target.matches('.fmore')) { X.fmore = e.target.open; e.target.querySelector('summary').textContent = X.fmore ? 'Show fewer' : 'Show more findings and ideas'; persist(); } }, true);

/* ---------- groups side by side, when groups are combined ---------- */
function groupsSideBySide(m) {
  const ids = comboIds(), show = X.area === 'combo' && ids.length >= 2;
  $('#xGcmpC').hidden = !show; if (!show) return;
  const sc = scope(), rows = [...ids.map(id => { const g = S.groups.find(x => x.id === id); return [g, coverAgg(cover([id]), g.name)]; }), [null, sc.all], [null, indiaUnit()]];
  const ks = ['u18', 'u18p', 'g18', 'urb', 'dens', 'lit', 'stp'], mk = ['pop', 'p11', 'p26', ...ks].includes(m.k) ? ks : [m.k, ...ks];
  const hd = mm => lab(mm).replace(/, (2011|2026)$/, '');
  const cols = [['People', u => fmtN(popM(u))], ...mk.map(k => { const mm = MM.get(k); return [hd(mm), u => fmtV(mm.f(u), mm.t)]; }), ['Share of the combined children', u => { const a = u18(u), t = u18(sc.all); return a == null || !t ? '–' : (100 * a / t).toFixed(1) + '%'; }]];
  $('#xGcmp').innerHTML = `<caption class="note" style="caption-side:bottom;text-align:left;padding-top:6px">${Y26() ? 'People: projected 2026; children: estimates for 2026, not official; other measures: Census 2011.' : 'All figures: Census 2011.'}</caption><thead><tr><th>Group</th>${cols.map(([l]) => `<th class="n" style="white-space:normal;min-width:84px">${esc(l)}</th>`).join('')}</tr></thead><tbody>${rows.map(([g, u], i) => `<tr${g ? '' : ' style="font-weight:700"'}><td style="white-space:nowrap">${g ? `<span class="sw" style="background:${esc(g.color)}"></span>${esc(g.name)}` : i === rows.length - 1 ? 'All India' : 'Combined'}</td>${cols.map(([, f], j) => `<td class="n">${i === rows.length - 1 && j === cols.length - 1 ? '' : f(u)}</td>`).join('')}</tr>`).join('')}</tbody>`;
}

/* ---------- combine groups, in the Groups box of the map view ---------- */
function setCombo(id, on) {
  const ids = new Set(comboIds()); if (on) ids.add(id); else ids.delete(id);
  S.combo = [...ids]; update();
}
function renderCombo() {
  const live = liveGroups(), box = $('#combo');
  if (!live.length) { box.innerHTML = ''; return; }
  if (live.length === 1) { box.innerHTML = `<div class="row"><button class="sm primary" data-act="xfind" data-a="g:${live[0].id}">Key findings for ${esc(live[0].name)}</button></div>`; return; }
  const ids = comboIds(), cv = cover(ids), A = coverAgg(cv, 'Combined'), kids = u18(A);
  const fd = findings({all: A, dIds: coverDists(cv), cv, name: 'Combined'}, 'combo');
  box.innerHTML = `<div class="cbx"><h3>Combine groups <button class="ib" data-i="combine" aria-label="About combining groups">i</button></h3>
    <div class="gl">${live.map(g => `<label class="ck"><input type="checkbox" data-cg="${g.id}"${ids.includes(g.id) ? ' checked' : ''}><span class="sw" style="background:${esc(g.color)}"></span>${esc(g.name)}</label>`).join('')}</div>
    <div class="tot">${YLBL()}, together: <b>${fmtN(popM(A))}</b> people${A.miss ? ` <small>(${A.miss} district${A.miss > 1 ? 's' : ''} created since 2011 without a separate figure)</small>` : ''}${kids ? `<br>Under 18: <b>${fmtN(kids)}</b> <small>(${fmtN(u18(A, 'b'))} boys, ${fmtN(u18(A, 'g'))} girls)</small>` : ''}${Y26() ? ' ' + EST : ''}</div>
    <ul>${fd.F.slice(0, 2).concat(fd.IDEAS.slice(0, 1)).map(x => `<li>${x}</li>`).join('')}</ul>
    <button class="sm primary" data-act="xfind" data-a="combo">See all key findings and charts</button></div>`;
}
$('#combo').addEventListener('change', e => { const cb = e.target.closest('[data-cg]'); if (cb) setCombo(cb.dataset.cg, cb.checked); });
$('#combo').addEventListener('click', e => { const b = e.target.closest('[data-act="xfind"]'); if (!b) return; X.area = b.dataset.a; X.sel = null; X.touched = true; setView('explore'); });
$('#addNE').onclick = () => {
  checkpoint();
  const ks = new Set(NE.flatMap(st => ['s:' + st, ...(distsOf.get(st) || []).map(id => 'd:' + id)]));
  for (const g of S.groups) g.items = g.items.filter(k => !ks.has(k));
  const used = new Set(S.groups.map(g => g.color.toUpperCase()));
  const g = {id: uid(), name: 'Northeast', color: PAL.find(c => !used.has(c)) || PAL[S.groups.length % PAL.length], items: NE.map(st => 's:' + st)};
  S.groups.push(g); S.active = g.id; $('#addNE').closest('details').open = false; update();
  note('Added a Northeast group with its 8 states. Use Undo to take it back.');
};

/* ---------- the "i" buttons: what a thing is and what it means ---------- */
const MI = {
  pop: ['How many people live there.', 'Bigger places need more grounds, coaches and teams. Use it with the share of children to see how many young players there could be.'],
  p11: ['People counted in the Census of 2011, the last full count of India.', 'The firm base number. Every other measure here is worked out from Census 2011 unless it says 2026.'],
  p26: ['The government\'s projection of the population on 1 March 2026. Official for India and states; for districts it is this map\'s estimate.', 'Closer to today than 2011. Use it to size programmes, remembering it is a projection, not a count.'],
  chg: ['How much the population is projected to grow (or shrink) from 2011 to 2026, in per cent. States only.', 'Fast growth means more children to reach in the future; slow growth means planning for a steady or smaller pool.'],
  dens: ['People per square kilometre: how crowded or spread out a place is.', 'Low numbers mean villages are far apart and children travel further to play. High numbers mean many children within walking distance of one ground.'],
  hh: ['The number of households (families living together) in 2011.', 'Useful for reaching families directly, for example with door-to-door or school letters.'],
  hhs: ['The average number of people in a household.', 'Larger households often mean more children per family.'],
  sexr: ['Women for every 1,000 men, all ages. 1,000 means equal numbers.', 'Below about 940 (India\'s figure) means fewer women than usual.'],
  urb: ['The share of people living in towns rather than villages.', 'Low numbers mean most children live in villages, so football has to go to the villages and schools, not only to town grounds.'],
  towns: ['Towns with 10,000 or more people in 2011.', 'Towns are natural hubs for training centres, leagues and coach courses that villages around them can reach.'],
  u18: ['Children under 18 years old.', 'The main pool of young players for grassroots and youth football.'],
  u18p: ['Children under 18 as a share of all people.', 'A high share means a young population: more potential players for each adult, and more demand for youth sport.'],
  g18: ['Girls under 18 for every 1,000 boys under 18. 1,000 means equal numbers.', 'Shows how many girls could play. Where the number is low, girls\' football may need extra care to reach families.'],
  c06: ['Children aged 0 to 6 as a share of all people, in 2011.', 'These children are now about 15 to 22: today\'s youth players and young adults.'],
  csr: ['Girls aged 0 to 6 for every 1,000 boys of that age, in 2011.', 'A widely watched sign of whether girls are valued. Low numbers deserve attention in any girls\' programme.'],
  lit: ['The share of people aged 7 and over who can read and write.', 'Shows how well written material (forms, schedules, coaching notes) will reach families.'],
  mlit: ['The share of men and boys aged 7 and over who can read and write.', ''],
  flit: ['The share of women and girls aged 7 and over who can read and write.', 'Where it is low, reach girls and mothers through people and schools rather than paper.'],
  gap: ['Male literacy minus female literacy, in percentage points.', 'A big gap points to places where girls have had fewer chances. Girls\' football there may need family and community support.'],
  sc: ['People from Scheduled Castes, as a share of everyone.', 'Helps make sure programmes include all communities.'],
  stp: ['People from Scheduled Tribes, as a share of everyone. Very high in much of the Northeast.', 'Work with community and village institutions, and in local languages.'],
  wpr: ['People who did any work in the year, as a share of everyone.', ''],
  fwpr: ['Women who did any work in the year, as a share of all women.', 'Where many women work, girls may have more chores or less free time; timing of sessions matters.'],
  cl: ['Workers who farm their own or rented land, as a share of all workers.', 'Farming areas have busy seasons (sowing, harvest) when children help at home; plan leagues around them.'],
  al: ['Workers who work on other people\'s farms for wages, as a share of all workers.', 'Often poorer families: free kit, transport and food at sessions may decide whether children can come.'],
  hhi: ['Workers in household industries such as weaving or crafts.', ''],
  ot: ['All other workers: services, trade, government, factories and so on.', 'Higher in towns.'],
};
const MI_BAND = ['Children in this age band.', 'The bands follow age-group football (under-10 up to under-18): use them to size teams for each age group.'];
const INFO = {
  yr: ['Census 2011 or Projected 2026', '<p><b>Census 2011</b> is the last count of every person in India.</p><p><b>Projected 2026</b> is the government\'s official estimate for 1 March 2026, for India and each state. There is no official figure for districts or for children by age, so for those the map works out an estimate from the state\'s projected change. These are marked <span class="est">estimate</span>.</p>'],
  zones: ['Regions of India', '<p>The regions follow the five zonal councils set up under the States Reorganisation Act, 1956, plus the North Eastern Council: <b>North</b> (Jammu and Kashmir, Ladakh, Himachal Pradesh, Punjab, Chandigarh, Haryana, Delhi, Rajasthan), <b>Central</b> (Uttar Pradesh, Uttarakhand, Madhya Pradesh, Chhattisgarh), <b>East</b> (Bihar, Jharkhand, Odisha, West Bengal), <b>West</b> (Goa, Gujarat, Maharashtra, Dadra and Nagar Haveli and Daman and Diu), <b>South</b> (Andhra Pradesh, Karnataka, Kerala, Tamil Nadu, Telangana, Puducherry) and <b>Northeast</b> (the eight north-eastern states, Sikkim included). Andaman and Nicobar and Lakshadweep are under <b>Islands</b>.</p><p>Source: Ministry of Home Affairs, Inter-State Council Secretariat.</p>'],
  mview: ['Map view', '<p><b>One state at a time</b>: open a state and it comes to the front; the other states fade.</p><p><b>All states side by side</b>: nothing fades. Zoom in and every state shows its districts, names, towns and your group colours, so you can move across state borders freely. Click a district in any state to see its figures; with <b>Click adds to a group</b>, click districts in any state to group them.</p><p><b>My groups, across states</b>: fits the map to all your groups, wherever they are, and mutes everything else.</p>'],
  mode: ['Clicking the map', '<p><b>Opens the place</b>: click a state to zoom into it and see its districts; click a district to see its figures.</p><p><b>Adds it to a group</b>: click states or districts to add them to the group you have chosen in the Groups box. Click again to take them out. Holding Shift does the same at any time.</p>'],
  reports: ['Football reports', '<p>Opens a panel of charts from the two football reports for whatever you are looking at: all of India, a state, a district, a group or the area chosen in Explore. It follows you as you move around.</p><p>It shows which districts produce professional players and the next generation, each state\'s rank in every category, the talent clusters (where their players come from, national-team minutes, season trends, the clubs that signed them, ages), and where the Northeast clubs\' players grew up.</p><p class="fb">Figures are copied from the reports as printed; both say they are not formal documents.</p>'],
  nets: ['School networks', '<p>A network is a set of schools you pick, for example the schools one coach or one hub would serve. Turn on <b>Schools</b> under Show and click schools on the map, or find them by name. Click a school again to take it out.</p><p><b>Children</b> are the boys and girls enrolled, as UDISE+ records them for each school; the source does not say which school year. They are grouped by the stage of the school (a higher secondary school counts all its children, from class I or VI up to XII), because UDISE+ gives enrolment for the whole school, not by class.</p><p><b>Distances</b> can be measured two ways; switch with <b>Straight line</b> / <b>By road</b>. A straight line is over the ground, as the crow flies. <b>By road</b> is the shortest drive on the roads mapped in OpenStreetMap (via Overture Maps, release of November 2026), in India only, from the road point nearest each school; one-way rules are ignored. A school more than 1 km from any mapped road is joined to it in a straight line (or along a mapped footpath, if that is shorter), so its road figures are rough; the app says so. The first switch to By road loads the road network, about 6 MB.</p><p>The <b>lines</b> on the map join the schools: as the shortest set of lines, in list order, or as a closed loop. By road they are dashed, because they show which schools are joined, not the road itself.</p><p>Each network is saved with your project. Download it as CSV to use in a spreadsheet.</p>'],
  grounds: ['Grounds and stadiums', '<p>Public grounds and stadiums in the <b>eight north-eastern states</b> (Arunachal Pradesh, Assam, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim and Tripura), from two open sources, checked against Wikipedia.</p><p><b>OpenStreetMap</b>, the map volunteers make: areas drawn as a stadium, a pitch (football, cricket, several sports, or no sport recorded) or a recreation ground. Courts for basketball, tennis and the like are left out, and so are small unnamed patches. Because they are drawn as areas, Pitchmap can say roughly how big each one is. On the map they are <b>filled</b> pitches.</p><p><b>Overture Maps places</b> (mostly from Meta): named places that are stadiums, sports fields or playgrounds, or whose name says ground, stadium, maidan, football or futsal. They are points, unchecked; some are only a name someone added on a phone map. On the map they are <b>hollow</b> pitches. A place within 150 m of an OpenStreetMap ground counts as the same ground.</p><p>Each ground shows how many Gvt schools are within 1 km and 2 km, and the nearest one, in a straight line. Neither source is an official list: some grounds are missing, and some may be private or used for other things. Check on the ground before planning.</p><p>© OpenStreetMap contributors (ODbL); Overture Maps places (CDLA Permissive 2.0); Overture release 2026-11-18.0.</p>'],
  schools: ['Gvt School', '<p>From UDISE+, the Ministry of Education\'s register of schools, with each school\'s location as mapped by NCOG (BISAG-N). Compiled by DataMeet and published under CC0; served by bharatlas. The register does not say which school year it reflects; the compiled file is from March 2026.</p><p><b>Gvt</b> (government) means run by a government body: the state education department, tribal or social welfare departments, Kendriya Vidyalayas, Navodaya Vidyalayas and Central Tibetan Schools. Local bodies, Sainik and railway schools count as government. Government-aided schools (run privately), private schools and unrecognised schools are not counted; the district panel gives their numbers.</p><p><b>Stage</b> is the highest class a school teaches, following India\'s school stages: <b>primary</b>, classes I–V; <b>upper primary</b> (middle), up to class VIII; <b>secondary</b> (high school), up to class X; <b>higher secondary</b> (senior secondary), up to class XII. Each school is counted once. Pre-primary (nursery, LKG, UKG) is not a separate kind of school in UDISE+: those classes run inside primary schools.</p><p><b>District</b> is the one UDISE+ records for the school, so the counts use it. Some schools have a mapped location outside that district, some by tens of kilometres; those are counted but not drawn on the map.</p><p>The eight north-eastern states so far. <b>Tripura</b> is not in that file, so its schools come from a second source: NIC School GIS (the government\'s school map, with the same UDISE+ codes), as copied by DataMeet in June 2021. That copy is older than the other states\' and has no enrolment or teacher counts, so Tripura\'s schools show no children. UDISE+ has not moved schools into the newest districts (in Nagaland and Arunachal Pradesh) yet; those schools are counted in the district they came from.</p>'],
  layers: ['What the map shows', '<p>Click a button to show it, click again to hide it. Turn them all off for a plain map of the states.</p><p><b>★ State capitals</b>: the capital of every state and union territory.</p><p><b>● Major cities</b>: every city of 1 lakh people or more in Census 2011 (the Census calls these Class I cities), plus the three largest towns of every state, so that smaller states show their main towns too (in Sikkim: Gangtok, Namchi and Rangpo).</p><p><b>◉ District HQs</b>: the headquarters town of each district.</p><p><b>• Other towns</b>: the remaining towns of 10,000 people or more; more appear as you zoom in.</p><p><b>■ Govt schools</b>: Gvt schools from UDISE+, by stage (primary, upper primary, secondary, higher secondary). North-eastern states so far.</p><p><b>District borders</b>: when off, district borders appear only inside the state you open, or once you zoom in close. Turn it on to see every district border in India, even at the whole-country view.</p><p><b>More</b> holds the number format (lakh and crore, or million).</p>'],
  groups: ['Groups', '<p>A group is a set of states or districts you choose, for example the districts where you plan to work. Each group gets its own colour on the map and its own totals.</p><p>A place can be in only one group, so groups never overlap and always add up.</p>'],
  combine: ['Combining groups', '<p>Tick two or more groups to add them together. The totals, charts and key findings then cover all the places in the ticked groups as one area.</p><p>Where a whole state is in, its official state figures are used. Where only some districts are in, their figures are added up.</p><p class="fb">Use it to compare plans: for example “Phase 1 + Phase 2” against India or the Northeast.</p>'],
  area: ['Area', '<p>Which part of India the page looks at: all of India, the Northeast region (Arunachal Pradesh, Assam, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim and Tripura), one of your groups, several groups combined, or one state district by district.</p>'],
  level: ['States or districts', '<p>Whether the charts list whole states or single districts inside the area. Districts show much more detail: two districts in one state can be very different.</p>'],
  find: ['Key findings', '<p>The most useful facts about the area, worked out from the figures, with comparisons to India and the Northeast in brackets.</p><p class="fb">The <b>ideas for developing football</b> are suggestions drawn from those facts: where the children are, how many girls, villages or towns, how spread out people are. The map has no football data, so test them against local knowledge.</p>'],
  gcmp: ['Groups side by side', '<p>Each ticked group in a row, then the combined total and all of India, so you can see which group has more children, more girls, more villages, and so on.</p><p>The last column shows each group\'s share of all the children in the combined area.</p>'],
  rank: ['Ranking', '<p>Places in order of the measure you chose, highest first. The dashed line is the figure for the whole area.</p><p>Bars take their group\'s colour when you have groups. Click a bar to select that place in every chart.</p>'],
  pyr: ['Children by age and sex', '<p>Boys on the left, girls on the right, youngest at the bottom. Each bar is the share of all children under 18 in that age band.</p><p>If the bottom bars are shorter than the top ones, fewer children are being born than before.</p><p class="fb">The bands match age-group football: under-10, under-12, under-14, under-16, under-18.</p>'],
  scat: ['Comparing two measures', '<p>Each dot is a place. Up the side is the measure you chose; along the bottom is the one you compare it with. Bigger dots have more people. The dashed lines are the whole area.</p><p>Dots top right are high on both; bottom left low on both.</p>'],
  comp: ['What it is made of', '<p>Each bar splits a place\'s people into parts, such as town and village, or types of work, adding up to 100%.</p>'],
  tab: ['Table', '<p>Every place with its numbers. Click a column heading to sort. Download CSV saves every measure as a spreadsheet.</p>'],
};
function infoHTML(k) {
  if (k === 'measure') {
    const m = MM.get(X.m), d = MI[m.k] || (/^b\d$/.test(m.k) ? MI_BAND : ['', '']);
    return `<h4>${esc(lab(m))}</h4><p>${esc(d[0])}</p>${d[1] ? `<p class="fb">${esc(d[1])}</p>` : ''}<p class="note">${isEst(m, 'd') ? 'In 2026 this is an estimate, not an official figure. ' : ''}Source: Census of India 2011${m.k === 'p26' || m.k === 'chg' ? ' and the official population projections' : ''}.</p>`;
  }
  const [t, h] = INFO[k] || ['', '']; return `<h4>${esc(t)}</h4>${h}`;
}
let ipBtn = null;
function closeInfo() { $('#ipop').hidden = true; if (ipBtn) { ipBtn.classList.remove('on'); ipBtn.setAttribute('aria-expanded', 'false'); } ipBtn = null; }
document.addEventListener('click', e => {
  const b = e.target.closest('.ib');
  if (b) {
    e.preventDefault(); e.stopPropagation();
    if (ipBtn === b) { closeInfo(); return; }
    closeInfo(); ipBtn = b; b.classList.add('on'); b.setAttribute('aria-expanded', 'true');
    const p = $('#ipop'); $('#ipopB').innerHTML = infoHTML(b.dataset.i); p.hidden = false;
    const r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    let x = Math.min(innerWidth - w - 8, Math.max(8, r.left - 12)), y = r.bottom + 6; if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 6);
    p.style.left = x + 'px'; p.style.top = y + 'px'; $('#ipopX').focus({preventScroll: true});
    return;
  }
  if (!e.target.closest('#ipop')) closeInfo();
  for (const d of document.querySelectorAll('details.dd[open]')) if (!d.contains(e.target)) d.open = false;
}, true);
$('#ipopX').onclick = () => { const b = ipBtn; closeInfo(); b && b.focus(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#ipop').hidden) { const b = ipBtn; closeInfo(); b && b.focus(); } });

/* ---------- switching views ---------- */
function setView(v) {
  if (S.view !== v) note('');
  S.view = v; document.body.classList.toggle('xview', v === 'explore');
  $('#vMap').classList.toggle('on', v !== 'explore'); $('#vExp').classList.toggle('on', v === 'explore');
  $('#vMap').setAttribute('aria-pressed', v !== 'explore'); $('#vExp').setAttribute('aria-pressed', v === 'explore');
  if (v === 'explore') { if (X.area === 'india' && S.focus != null && !X.touched) { X.area = 'st:' + S.focus; X.level = 'd'; } renderExplore(); }
  persist(); update();
}
$('#vMap').onclick = () => setView('map');
$('#home').onclick = e => { e.preventDefault(); if (typeof openRep === 'function' && !$('#rep').hidden) openRep(false); setView('map'); goIndia(); };
$('#vExp').onclick = () => setView('explore');
const xset = (k, v) => { X[k] = v; X.touched = true; renderExplore(); persist(); };
$('#xLvl').onchange = e => xset('level', e.target.value);
$('#xArea').onchange = e => { const v = e.target.value; X.sel = null; if (v.startsWith('st:')) X.level = 'd'; xset('area', v); if (v === 'combo') $('#xCombo').open = true; };
$('#xT').onchange = e => xset('m', MS.find(([cat]) => cat === e.target.value)[1][0].k);
$('#xM').onchange = e => xset('m', e.target.value);
$('#xComboP').addEventListener('change', e => { const cb = e.target.closest('[data-cg]'); if (!cb) return; setCombo(cb.dataset.cg, cb.checked); });
$('#xMore').addEventListener('toggle', () => renderExplore());
$('#xC').onchange = e => xset('c', e.target.value);
$('#xComp').onchange = e => xset('comp', e.target.value);
$('#xTop').onchange = e => xset('top', +e.target.value);
$('#xAsc').onclick = () => { xset('asc', !X.asc); $('#xAsc').textContent = X.asc ? 'Lowest first' : 'Highest first'; };
$('#xCsv').onclick = csv;
$('#xMap').onclick = () => { const sc = scope(); S.cmap = {m: X.m, lvl: sc.lvl === 's' ? 's' : 'd'}; if (X.area.startsWith('st:')) { setView('map'); openState(+X.area.slice(3)); } else setView('map'); };
$('#explore').addEventListener('click', e => {
  const th = e.target.closest('th[data-xs]'); if (th) { const k = th.dataset.xs; X.sort = X.sort[0] === k ? [k, -X.sort[1]] : [k, k === 'name' || k === 'sub' ? 1 : -1]; renderExplore(); return; }
  const tr = e.target.closest('tr[data-xk]'); if (tr) { setSel(tr.dataset.xk); return; }
  if (e.target.id === 'xClear') { X.sel = null; renderExplore(); }
  if (e.target.closest('[data-act="fbmap"]')) { S.cmap = {fb: 1}; setView('map'); }
  if (e.target.id === 'xOpen' && X.sel) { const [t, v] = X.sel.split(':'); setView('map'); if (t === 's' || t === 'sp') openState(+v); else selectDistrict(+v, true); }
});
$('#mapwrap').addEventListener('click', e => { if (e.target.id === 'cmOff') { S.cmap = null; $('#cmleg').hidden = true; update(); } });
let xrT = 0;
new ResizeObserver(() => { if (S.view === 'explore') { clearTimeout(xrT); xrT = setTimeout(renderExplore, 120); } }).observe($('#explore'));

if (S.view === 'explore') setTimeout(() => setView('explore'));
