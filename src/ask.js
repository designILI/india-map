/* ---------- Ask Pitchmap: questions answered in the browser from Pitchmap's own data and help (no AI, nothing sent anywhere) ---------- */
/* A typed question is read for a place (state, district, one of your groups, your groups together, or India), a measure
   (literacy, children, sex ratio…) and what is asked (how many, which is highest, how two places compare, how to do something).
   Every answer comes from the same figures and calculations as the rest of Pitchmap. */

// the place a question is about when it names none: what you are looking at
function askCtx() {
  if (S.sel && S.sel.startsWith('d:')) { const d = D.get(+S.sel.slice(2)); return {kind: 'd', id: d.id, name: d.name}; }
  if (S.focus != null) return {kind: 's', id: S.focus, name: ST.get(S.focus).name};
  if (S.sel && S.sel.startsWith('s:')) { const st = +S.sel.slice(2); return {kind: 's', id: st, name: ST.get(st).name}; }
  const g = activeGroup(); if (g && g.items.length) return {kind: 'g', id: g.id, name: g.name};
  return {kind: 'india', name: 'India'};
}
const INDIA_C = {kind: 'india', name: 'India'};
const askUnit = c => c.kind === 'd' ? unitD(D.get(c.id)) : c.kind === 's' ? unitS(ST.get(c.id)) : c.kind === 'g' ? coverAgg(cover([c.id]), c.name) : c.kind === 'combo' ? coverAgg(cover(liveGroups().map(g => g.id)), c.name) : indiaUnit();
const askDists = c => c.kind === 'd' ? [c.id] : c.kind === 's' ? (distsOf.get(c.id) || []) : c.kind === 'g' ? coverDists(cover([c.id])) : c.kind === 'combo' ? coverDists(cover(liveGroups().map(g => g.id))) : POP.districts.map(d => d.id);
const askName = c => c.kind === 'd' ? `${c.name} (${D.get(c.id).state})` : c.name;
const askKey = c => c.kind === 'd' ? 'd:' + c.id : c.kind === 's' ? 's:' + c.id : null;

/* ---------- reading a question ---------- */
const ASK_ALIAS = [['jammu and kashmir', 1], ['kashmir', 1], ['j and k', 1], ['andaman', 35], ['nicobar', 35], ['orissa', 21], ['bengal', 19], ['pondicherry', 34], ['daman', 38], ['dadra', 38], ['delhi ncr', 7]];
let ASK_IX = null;
const DIR_D = new Set(['north', 'south', 'east', 'west', 'central']); // Delhi's districts named for directions: asked as "north delhi"
function askIndex() {
  if (ASK_IX) return ASK_IX;
  ASK_IX = [...POP.states.map(s => ({n: norm(s.name), c: {kind: 's', id: s.id, name: s.name}})), ...ASK_ALIAS.filter(([, id]) => ST.has(id)).map(([n, id]) => ({n, c: {kind: 's', id, name: ST.get(id).name}})),
    ...POP.districts.map(d => ({n: DIR_D.has(norm(d.name)) ? norm(d.name) + ' delhi' : norm(d.name), c: {kind: 'd', id: d.id, name: d.name}}))].filter(x => x.n.length > 2);
  return ASK_IX;
}
// every place named in the text, longest names first, without overlaps
function askPlaces(q) {
  let t = ' ' + q + ' '; const out = [];
  const gs = liveGroups().map(g => ({n: norm(g.name), c: {kind: 'g', id: g.id, name: g.name}})).filter(x => x.n.length > 1);
  const cands = [...gs, ...askIndex()].sort((a, b) => b.n.length - a.n.length);
  for (const x of cands) {
    const i = t.indexOf(' ' + x.n + ' '); if (i < 0) continue;
    // a district name used in more than one state: prefer the one in the open state
    let c = x.c; if (c.kind === 'd') { const same = askIndex().filter(y => y.n === x.n && y.c.kind === 'd'); const inF = same.find(y => D.get(y.c.id).st === S.focus); if (inF) c = inF.c; }
    out.push({c, at: i}); t = t.slice(0, i) + ' ' + '_'.repeat(x.n.length) + ' ' + t.slice(i + x.n.length + 2);
  }
  if (/\b(my|our|all) groups\b|\bgroups (together|combined)\b/.test(q)) out.push({c: {kind: 'combo', name: 'your groups together'}, at: q.search(/groups/)});
  else if (/\b(my|this|the|selected|our) group\b/.test(q) && activeGroup()) out.push({c: {kind: 'g', id: activeGroup().id, name: activeGroup().name}, at: q.search(/group/)});
  if (/\b(india|country|nation|all india|whole country)\b/.test(q)) out.push({c: INDIA_C, at: q.search(/india|country|nation/)});
  t = t.replace(/\b(all india|whole country|india|country|nation)\b/g, ' ');
  return {places: out.sort((a, b) => a.at - b.at).map(x => x.c), rest: t};
}
// measures, by the words people use for them; the longest match wins (female literacy before literacy)
const ASK_M = [
  ['pop', 'population|populous|most people|people|how many people|inhabitants|live in|lives in|residents'], ['chg', 'growth|grow|change in population|growing'],
  ['dens', 'density|crowded|people per km|per square|densely'], ['hh', 'households|families|number of households'], ['hhs', 'household size|people per household|size of households'],
  ['sexr', 'sex ratio|for every 1000 men|for every 1 000 men|women per 1000 men|women per men|gender ratio'], ['urb', 'urban|live in towns|urbanisation|urbanization|in cities|town dwellers'],
  ['u18', 'children|kids|under 18|under eighteen|minors|young people|youth|boys and girls'], ['u18p', 'share of children|percent children|proportion of children|children as a share|children percent'],
  ['g18', 'girls per 1000 boys|for every 1000 boys|for every 1 000 boys|girls for every 1000 boys|girls for every 1 000 boys|girls per boys|girls to boys'], ['csr', 'child sex ratio|girls aged 0 to 6'], ['c06', 'aged 0 to 6|under 7|under seven|young children'],
  ['lit', 'literacy|literate|read and write|education level'], ['flit', 'female literacy|women literacy|literacy of women|girls literacy|women literate'], ['mlit', 'male literacy|men literacy|literacy of men'],
  ['gap', 'literacy gap|gender gap|gap in literacy'], ['sc', 'scheduled caste|scheduled castes|dalit'], ['stp', 'scheduled tribe|scheduled tribes|tribal|tribes|adivasi'],
  ['wpr', 'working|workers|employment|work rate|jobs'], ['fwpr', 'women working|women work|women who work|share of women work|female workers|women in work|working women'], ['cl', 'cultivators|farmers|farming'], ['al', 'agricultural labourers|farm labourers|farm workers'],
  ['towns', 'how many towns|number of towns'],
].map(([k, s]) => [k, s.split('|').map(norm)]);
// "population" is a weak word: "tribal population" means Scheduled Tribes, so any other measure beats it
function askMeasure(t) { let best = null, bl = 0, pop = false; for (const [k, ws] of ASK_M) for (const w of ws) if ((' ' + t + ' ').includes(' ' + w + ' ')) { if (k === 'pop') { pop = true; continue; } if (w.length > bl) { best = k; bl = w.length; } } if (best === 'u18' && /\b(share|percent|percentage|proportion|what part)\b/.test(t)) best = 'u18p'; return best || (pop ? 'pop' : null); }
const has = (t, re) => re.test(' ' + t + ' ');
const RANK_RE = /\b(which|what|where)\b.*\b(most|highest|largest|biggest|top|lowest|least|smallest|fewest|best|worst|more|less)\b|\b(rank|ranking|top \d+|top ten|top five|list)\b|\b(most|highest|largest|biggest|lowest|least|smallest|fewest|top|bottom)\b.*\b(districts|states)\b|\b(districts|states)\b.*\b(most|highest|largest|biggest|lowest|least|smallest|fewest)\b/;
const ASK_STOP = new Set('what is the a an of in for and about tell me show give info information on whats how big are vs versus compare with to district districts state states details facts figures data numbers'.split(' '));
const LOW_RE = /\b(lowest|least|smallest|fewest|worst|bottom|less)\b/;

/* ---------- answers ---------- */
const fmtM = (m, v) => fmtV(v, m.t);
const askEst = (m, c) => isEst(m, c.kind === 'd' ? 'd' : c.kind === 'g' || c.kind === 'combo' ? 'sp' : 's');
const goBtn = c => askKey(c) ? `<button class="sm" data-askgo="${askKey(c)}">Show ${esc(c.name)} on the map</button>` : '';
const placeBtn = c => askKey(c) ? `<button class="lk" data-askgo="${askKey(c)}">${esc(askName(c))}</button>` : esc(askName(c));
const SRC_PCA = 'Census of India 2011 (Primary Census Abstract; ages from table C-13); 2026: Technical Group on Population Projections (2020), district figures estimated by Pitchmap.';

function ansMeasure(k, c, c2) { askLast = askLast || 'chart';
  const m = MM.get(k), l = lab(m);
  if (c2) { // two places side by side
    const a = m.f(askUnit(c)), b = m.f(askUnit(c2));
    const diff = a != null && b != null ? (a === b ? 'the same' : `${placeBtn(a > b ? c : c2)} is higher`) : '';
    return {q: `${l}: ${askName(c)} and ${askName(c2)}`, html: `<dl class="kv"><dt>${placeBtn(c)}</dt><dd><b>${fmtM(m, a)}</b></dd><dt>${placeBtn(c2)}</dt><dd><b>${fmtM(m, b)}</b></dd>${c.kind === 'india' || c2.kind === 'india' ? '' : `<dt>India</dt><dd>${fmtM(m, m.f(indiaUnit()))}</dd>`}</dl>${diff ? `<p>${diff}.</p>` : ''}${askEst(m, c) || askEst(m, c2) ? '<p class="note">District figures for 2026 are estimates, not official.</p>' : ''}`, src: SRC_PCA};
  }
  const v = m.f(askUnit(c));
  if (v == null) return {q: `${l} in ${askName(c)}`, html: `<p>Pitchmap has no figure for this${c.kind === 'd' && D.get(c.id).p11 == null ? `: ${esc(c.name)} was ${D.get(c.id).noncensus ? 'not counted in Census 2011' : 'created after 2011, so the census has no separate count for it'}` : ''}.</p>`, src: SRC_PCA};
  const cmp = [];
  if (c.kind === 'd') { const s = D.get(c.id).st, sv = m.f(unitS(ST.get(s))); cmp.push(`${esc(ST.get(s).name)}: ${fmtM(m, sv)}`); }
  if (c.kind !== 'india') cmp.push(`India: ${fmtM(m, m.f(indiaUnit()))}`);
  let rank = ''; // where a district or state stands
  if (c.kind === 'd' || c.kind === 's') {
    const peers = c.kind === 'd' ? (distsOf.get(D.get(c.id).st) || []).map(id => ({id, v: m.f(unitD(D.get(id)))})) : POP.states.map(s => ({id: s.id, v: m.f(unitS(s))}));
    const ok = peers.filter(p => p.v != null).sort((a, b) => b.v - a.v), r = ok.findIndex(p => p.id === c.id) + 1;
    if (r) rank = `${ordn(r)} highest of ${ok.length} ${c.kind === 'd' ? 'districts in ' + esc(D.get(c.id).state) : 'states and union territories'}.`;
  }
  return {q: `${l} in ${askName(c)}`, html: `<p class="big2">${fmtM(m, v)}</p>${cmp.length ? `<p>${cmp.join(' · ')}</p>` : ''}${rank ? `<p>${rank}</p>` : ''}${askEst(m, c) ? '<p class="note">An estimate, not an official figure: district figures for 2026 are the 2011 count times the state\'s projected change.</p>' : ''}`, acts: goBtn(c), src: SRC_PCA};
}
// which places score highest (or lowest) inside a place: states of India, districts of a state or of your groups
function ansRank(k, c, t) { askLast = askLast || 'trophy';
  const low = has(t, LOW_RE), byD = c.kind !== 'india' || has(t, /\bdistricts?\b/);
  const n = Math.min(50, +((t.match(/\b(\d{1,2})\b/) || [])[1]) || (has(t, /\bten\b/) ? 10 : 5));
  let rows, lbl, fmt, src;
  const ids = c.kind === 'd' ? (distsOf.get(D.get(c.id).st) || []) : askDists(c), within = c.kind === 'd' ? {kind: 's', id: D.get(c.id).st, name: D.get(c.id).state} : c;
  if (k === 'sch') { rows = ids.filter(id => SCHD.d[id]).map(id => ({c: {kind: 'd', id, name: D.get(id).name}, v: schN([id])})); lbl = 'Gvt schools'; fmt = v => fmtN(v); src = 'UDISE+ (Ministry of Education), located by NCOG (BISAG-N).'; }
  else if (k === 'gnd') { rows = ids.filter(id => GND_ST.has(D.get(id).st)).map(id => ({c: {kind: 'd', id, name: D.get(id).name}, v: GNDP.filter(g => g.d === id).length})); lbl = 'Grounds and stadiums'; fmt = v => fmtN(v); src = GND.credit; }
  else if (k === 'fb') { rows = FB.d.filter(e => e.pro != null && e.ds.some(id => ids.includes(id))).map(e => ({c: e.ds.length === 1 ? {kind: 'd', id: e.ds[0], name: D.get(e.ds[0]).name} : {kind: 'x', name: e.n}, v: e.pro})); lbl = 'Share of ISL and I-League minutes played by Indians, 2014-15 to 2024-25'; fmt = v => pc2(v); src = 'The two football reports (see Sources).'; }
  else { const m = MM.get(k); lbl = lab(m); fmt = v => fmtM(m, v); src = SRC_PCA;
    rows = byD ? ids.map(id => ({c: {kind: 'd', id, name: D.get(id).name}, v: m.f(unitD(D.get(id)))})) : POP.states.map(s => ({c: {kind: 's', id: s.id, name: s.name}, v: m.f(unitS(s))})); }
  rows = rows.filter(r => r.v != null).sort((a, b) => low ? a.v - b.v : b.v - a.v);
  const where = byD ? (c.kind === 'india' ? 'districts of India' : `districts ${c.kind === 's' || c.kind === 'd' ? 'of ' + esc(within.name) : 'in ' + esc(c.name)}`) : 'states and union territories';
  if (!rows.length) return {q: `${lbl}: ${where}`, html: `<p>Pitchmap has no figures for this here${k === 'sch' ? '. Gvt school data covers ' + andList([...SCH_ST].map(s => ST.get(s).name)) : k === 'gnd' ? '. Grounds data covers the eight north-eastern states' : ''}.</p>`, src};
  const top = rows.slice(0, n), ks = top.filter(r => r.c.kind === 'd').map(r => 'd:' + r.c.id);
  return {q: `${low ? 'Lowest' : 'Highest'}: ${lbl}, ${where}`, html: `<ol class="askol">${top.map(r => `<li>${r.c.kind === 'x' ? esc(r.c.name) : placeBtn(r.c)} <b>${fmt(r.v)}</b></li>`).join('')}</ol><p class="note">${rows.length > n ? `Showing ${n} of ${rows.length}. Ask for "top 10" to see more.` : `All ${rows.length} shown.`}</p>`,
    acts: ks.length > 1 ? `<button class="sm" data-askgrp="${ks.join(',')}" data-name="${esc((low ? 'Lowest ' : 'Top ') + ks.length + ': ' + lbl.replace(/,? 20\d\d.*$/, '').replace(/ \(.*\)$/, ''))}">Make a group of these</button>` : '', src};
}
function ansSchools(c) { askLast = askLast || 'school';
  const ids = askDists(c).filter(id => SCHD.d[id]);
  if (!ids.length) return {q: `Gvt schools in ${askName(c)}`, html: `<p>Pitchmap has Gvt school data for ${andList([...SCH_ST].map(s => esc(ST.get(s).name)))} so far, not for ${esc(askName(c))}.</p>`, src: 'UDISE+ (Ministry of Education).'};
  const stg = [0, 1, 2, 3].map(i => d3.sum(ids, id => SCHD.d[id][i] || 0)), L = ['Primary', 'Upper primary', 'Secondary', 'Higher secondary'];
  return {q: `Gvt schools in ${askName(c)}`, html: `<p class="big2">${fmtN(schN(ids))}</p><dl class="kv">${L.map((l, i) => `<dt>${l}</dt><dd>${fmtN(stg[i])}</dd>`).join('')}</dl>${askDists(c).some(id => !SCH_ST.has(D.get(id).st)) ? `<p class="note"><b>Only ${andList([...SCH_ST].map(s => esc(ST.get(s).name)))} so far</b>: Pitchmap has no Gvt school data for other states yet.</p>` : ''}<p class="note">Each school is counted at its highest stage. Turn on <b>Schools</b> above the map to see them.</p>`, acts: goBtn(c), src: 'UDISE+ (Ministry of Education), located by NCOG (BISAG-N).'};
}
function ansGrounds(c) { askLast = askLast || 'pin';
  const ids = new Set(askDists(c)), gs = GNDP.filter(g => ids.has(g.d));
  if (![...ids].some(id => GND_ST.has(D.get(id).st))) return {q: `Grounds and stadiums in ${askName(c)}`, html: `<p>Pitchmap has grounds data for the eight north-eastern states so far, not for ${esc(askName(c))}.</p>`, src: GND.credit};
  const by = d3.rollup(gs, v => v.length, g => g.k), named = gs.filter(g => g.k === 'stadium' && g.n).slice(0, 8);
  return {q: `Grounds and stadiums in ${askName(c)}`, html: `<p class="big2">${fmtN(gs.length)}</p>${[...ids].some(id => !GND_ST.has(D.get(id).st)) ? `<p class="note"><b>Only the eight north-eastern states so far</b>: Pitchmap has no grounds data for other states yet.</p>` : ''}<dl class="kv">${Object.entries(GND.kinds).filter(([k]) => by.get(k)).map(([k, l]) => `<dt>${esc(l)}</dt><dd>${fmtN(by.get(k))}</dd>`).join('')}</dl>${named.length ? `<p>Stadiums: ${named.map(g => esc(g.n)).join(', ')}${gs.filter(g => g.k === 'stadium' && g.n).length > 8 ? '…' : ''}.</p>` : ''}<p class="note">Turn on <b>Grounds</b> above the map to see them.</p>`, acts: goBtn(c), src: GND.credit};
}
function ansFootball(c) { askLast = askLast || 'ball';
  if (c.kind === 'd') { const e = FB_BY_D.get(c.id), r = fbRole(c.id);
    return {q: `Football in ${askName(c)}`, html: `<p><b>${esc(ROLE[r][0])}.</b> ${esc(ROLE[r][1])}</p>${e && e.pro != null ? `<p>${e.ds.length > 1 ? `In the reports, ${esc(e.n)} (which includes ${esc(c.name)}) ` : 'It '}gave <b>${pc2(e.pro)}</b> of the ISL and I-League minutes played by Indians, 2014-15 to 2024-25: ${ordn(FB_ORD.get(e))} in India.</p>` : ''}${e && e.rfdl != null ? `<p>In the RF Development League it is ${ordn(FB_ORD_R.get(e))} (${pc2(e.rfdl)}).</p>` : ''}<p class="note">More under Football in the place panel, and in Reports.</p>`, acts: goBtn(c), src: 'The two football reports (see Sources).'}; }
  const ids = askDists(c), cnt = r => ids.filter(id => fbRole(id) === r).length;
  const es = FB.d.filter(e => e.pro != null && e.ds.some(id => ids.includes(id)));
  return {q: `Football talent in ${askName(c)}`, html: `<dl class="kv"><dt>Talent districts</dt><dd>${cnt('core')}</dd><dt>Rising districts</dt><dd>${cnt('rising')}</dd><dt>Next to a talent district</dt><dd>${cnt('next')}</dd></dl>${es.length ? `<p>Of the reports' 35 talent districts: ${es.slice(0, 8).map(e => esc(e.n)).join(', ')}${es.length > 8 ? '…' : ''}.</p>` : ''}<p class="note">Counted on today's map: Delhi is 13 districts and Mumbai 2, though the reports count each as one.</p>`, acts: goBtn(c), src: 'The two football reports (see Sources).'};
}
function ansNeighbours(c) { askLast = askLast || 'map';
  if (c.kind === 's') { const n = NEIGH.get(c.id) || []; return {q: `Neighbours of ${c.name}`, html: n.length ? `<p>${n.map(id => placeBtn({kind: 's', id, name: ST.get(id).name})).join(', ')}</p>` : '<p>No state shares a land border with it.</p>'}; }
  if (c.kind === 'd') { const n = DNEIGH.get(c.id) || []; return {q: `Districts next to ${askName(c)}`, html: n.length ? `<p>${n.map(id => placeBtn({kind: 'd', id, name: D.get(id).name})).join(', ')}</p>` : '<p>No district shares a border with it.</p>'}; }
  return null;
}
function ansCapital(c) { askLast = askLast || 'pin';
  if (c.kind === 's') { const cp = CAP.get(c.id); return {q: `Capital of ${c.name}`, html: `<p class="big2">${cp ? cp.map(t => esc(t.name)).join(' and ') : '–'}</p>`, src: 'Wikipedia.'}; }
  if (c.kind === 'd') { const h = HQ.get(c.id); return {q: `Headquarters of ${askName(c)}`, html: `<p class="big2">${h ? esc(h.name) : '–'}</p>`, src: 'Wikipedia.'}; }
  return null;
}
function ansTowns(c) { askLast = askLast || 'pin';
  const ts = askDists(c).flatMap(id => PL_BY_D.get(id) || []).filter(t => t.pop).sort((a, b) => b.pop - a.pop).slice(0, 8);
  return {q: `Largest towns in ${askName(c)}`, html: ts.length ? `<ol class="askol">${ts.map(t => `<li>${esc(t.name)} <b>${fmtN(t.pop)}</b></li>`).join('')}</ol>` : '<p>No town of 10,000 or more.</p>', src: 'Census of India 2011.'};
}
function ansGroup(c) { askLast = askLast || 'groups';
  const g = c.kind === 'g' ? S.groups.find(x => x.id === c.id) : null;
  if (!g) return null;
  return {q: `What is in ${g.name}`, html: `<p>${groupLine(g, true).join('<br>')}</p><p>${groupSum(g)}</p><p class="note">${g.items.map(itemName).map(esc).join(', ')}</p>`, src: SRC_PCA};
}

/* ---------- help: questions about using Pitchmap ---------- */
const FAQ = [
  ['find', 'How do I find a state or district?', 'find search look up go to state district where', '<p>Pick a state from the list at the top, or type a name in <b>Find a state or district</b> in the sidebar. You can also ask here, for example "literacy in Namchi", and press the place\'s name in the answer to open it. <b>←</b> and <b>→</b> move to the previous or next state.</p>'],
  ['rename', 'How do I rename a group or change its colour?', 'rename name colour color change group delete remove', '<p>In <b>Groups</b>, click a group\'s name and type a new one; the colour box beside it changes its colour. <b>×</b> deletes the group, and <b>Undo</b> brings it back. The × on a place\'s chip takes just that place out.</p>'],
  ['only', 'How do I show only one group on the map?', 'only one group hide show focus spotlight', '<p>Press <b>only</b> beside the group in <b>Groups</b>; press it again to show everything. Untick <b>On map</b> to hide a group for a while without deleting it.</p>'],
  ['ready', 'What are ready-made groups?', 'ready made ready-made groups zones preset quick', '<p>The <b>Ready-made groups</b> section in the sidebar makes a group in one click: zones of India, football talent and rising districts, places by size, and the states with school or ground data. It can also copy or split the selected group, or make a group of its neighbours.</p>'],
  ['schools map', 'How do I see Gvt schools on the map?', 'see show schools map gvt government udise stage primary secondary', '<p>Turn on <b>Schools</b> above the map. The schools key lets you choose stages (primary, upper primary, secondary, higher secondary), states and districts. Find one school by name or UDISE code in the school search. Gvt schools are in the north-eastern states so far.</p>'],
  ['grounds map', 'How do I see grounds and stadiums on the map?', 'see show grounds stadiums map fields kinds key', '<p>Turn on <b>Grounds</b> above the map. The grounds key lets you choose kinds (stadium, football ground, cricket ground, open ground, futsal arena), sources and districts. Click a ground for its details.</p>'],
  ['colour by', 'How do I colour the map by a measure, like literacy?', 'colour color shade map measure literacy heat choropleth', '<p>Open <b>Explore data</b>, choose a measure, and press <b>Colour the map by this</b>.</p>'],
  ['fb colour', 'How do I colour districts by football talent?', 'colour color football talent map districts', '<p>Press <b>Football talent</b> above the map. Press it again to go back to group colours.</p>'],
  ['year', 'How do I switch between 2011 and 2026 figures?', 'switch 2011 2026 year census projected figures change', '<p>Use the figures menu above the map: <b>Census 2011</b> or <b>Projected 2026</b>. Census measures other than population stay at 2011.</p>'],
  ['layers', 'How do I show capitals, headquarters and towns?', 'show capitals headquarters towns cities names borders layers labels', '<p>The <b>Map layers</b> section in the sidebar turns on state capitals, district headquarters, major cities, other towns, place names and district borders everywhere.</p>'],
  ['distance', 'How do I see distances between schools?', 'distance distances road crow far km between schools route directions', '<p>In a school network, the distance table gives every pair of schools as the crow flies and along the roads, and the distance from each ground to every school. <b>Google Maps</b> opens the schools as stops for directions.</p>'],
  ['keys', 'What keyboard shortcuts are there?', 'keyboard shortcuts keys shortcut', '<p><b>←</b> / <b>→</b> previous or next state · <b>+</b> / <b>−</b> zoom · <b>0</b> whole of India · <b>Ctrl+Z</b> undo · <b>Ctrl+Shift+Z</b> redo · <b>Esc</b> closes a window or goes back a step.</p>'],
  ['sound', 'How do I turn sound or music on or off?', 'sound music mute volume audio effects quiet', '<p>The <b>speaker</b> button at the top opens sound effects, music, volume and <b>Mute everything</b>. The choice is remembered.</p>'],
  ['guide', 'How do I start the guide again?', 'guide tour tutorial start again help learn', '<p>The <b>compass</b> button at the top starts the guide, picking up where you left off.</p>'],
  ['feedback', 'How do I give feedback?', 'feedback suggest report problem bug comment', '<p>The <b>speech-bubble</b> button at the top: rate it, write a comment, record a voice note and add pictures, then save it as one file to send us.</p>'],
  ['phone', 'Does Pitchmap work on a phone?', 'phone mobile tablet ipad iphone android', '<p>Yes. Pinch to zoom and drag the map with a finger; the schools key starts folded to leave room for the map.</p>'],
  ['private', 'Is my work private?', 'private privacy kept stored where data safe', '<p>Your groups, projects and notes are kept in this browser. They leave it only when you share a link with your work in it, download a file, or send feedback. Questions you ask here stay in the browser.</p>'],
  ['make a group', 'How do I make a group?', 'group add make create click', '<p>Set the pointer menu above the map to <b>Click adds to a group</b> (or hold Shift), then click places. At India level a click adds a whole state; with a state open it adds the district you click, also in a neighbouring state. Click a place again to take it out. <b>Add group</b> under Groups starts another group. For a quick start, <b>Ready-made groups</b> in the sidebar makes regions, football districts and more in one click.</p>'],
  ['several groups', 'Can a place be in more than one group?', 'several more than one two groups overlap stripes striped', '<p>Yes. A place in two or more groups shows <b>striped</b> in their colours on the map, and the tooltip and place panel name every group. Each group counts the place in its own totals; <b>Combine groups</b> counts it once.</p>'],
  ['states at once', 'How do I see several states at once?', 'several states multiple states faded fade side by side view', '<p>Use the <b>Map view</b> menu above the map (layers icon): <b>All states side by side</b> keeps every state in full colour with its districts and groups; <b>My groups, across states</b> fits the map to your groups.</p>'],
  ['faded', 'Why are some states faded?', 'faded pale lighter different colour shade', '<p>With <b>One state at a time</b> (Map view menu), the open state is in front and the others fade, including places of your groups there. Choose <b>All states side by side</b> to see everything at full colour.</p>'],
  ['save', 'How do I save my work?', 'save keep project projects open later file download', '<p><b>Projects</b> (top right, and a section in the sidebar) saves your groups, networks, what the map shows and your notes under a name, in this browser. <b>Download as a file</b> keeps a copy you can open anywhere.</p>'],
  ['share', 'How do I share my map with someone?', 'share send link friend colleague invite', '<p>The <b>share</b> button at the top makes a link, with your work in it if you like; whoever opens it signs in and can open your work as their own project. You can also save a <b>picture</b> of the map with the camera button, or download a project file.</p>'],
  ['undo', 'How do I undo a mistake or start again?', 'undo redo mistake back reset clear start again', '<p><b>Undo</b> (Ctrl+Z) and <b>Redo</b> (Ctrl+Shift+Z) are at the top and on the map. <b>Reset</b> clears the map and starts fresh after asking you twice; right after a reset, Undo brings everything back. Saved projects are never touched.</p>'],
  ['network', 'How do I build a school network?', 'network school schools hub join distance', '<p>Turn on <b>Schools</b> above the map, then click schools (or find one by name or UDISE code under School networks). They join up and are measured, in a straight line or by road. You can add grounds too, and Pitchmap suggests a ground for the whole network.</p>'],
  ['picture', 'How do I get a picture or a PDF?', 'picture image screenshot pdf print export download spreadsheet csv', '<p>The <b>camera</b> button on the map saves a picture of it. Explore data downloads its table as a spreadsheet, and the football plan downloads as a PDF.</p>'],
  ['sidebar', 'How do I hide or rearrange parts of the sidebar?', 'sidebar hide rearrange order customise customize section remove', '<p><b>Customise the sidebar</b> (at its foot, or click the dots beside a section title) shows or hides each section and each part of the place panel, and moves them up or down. You can also drag a section by its dots.</p>'],
  ['colours', 'What do the colours on the map mean?', 'colours colors mean legend key colour color', '<p>Each group has its own colour; striped places are in several groups. With <b>Football talent</b> on, districts are coloured by the football reports instead (a key appears). Explore data can colour the map by any measure.</p>'],
  ['explore', 'How do I compare places or see charts?', 'compare chart charts graph rank table explore data', '<p><b>Explore data</b> (top) shows rankings, charts, a table and key findings for India, a state, a group or your groups combined, for about 30 measures. You can also ask here: "literacy in Sikkim and Mizoram" or "which districts of Assam have the most children".</p>'],
];
const FAQ_DATA = [
  ['boundaries', 'Where do the boundaries come from?', 'boundaries borders map lines districts source lgd', '<p>Boundaries: LGD / NIC Bharatmaps via bharatlas. Districts are as they are today, so a few are newer than the 2011 census.</p>'],
  ['schools src', 'Where do the Gvt schools come from?', 'schools source udise where from located', '<p>UDISE+ (Ministry of Education), located by NCOG (BISAG-N). Each school is counted at its highest stage.</p>'],
  ['grounds src', 'Where do the grounds come from?', 'grounds stadiums source where from openstreetmap overture', '<p>OpenStreetMap and Overture Maps, for the eight north-eastern states. Stadium names were checked against Wikipedia.</p>'],
  ['measures', 'Which figures can I ask about?', 'measures figures which list what can ask census', () => `<p>${MS.map(([h, ms]) => `<b>${esc(h)}</b>: ${esc([...new Set(ms.map(m => lab(m).replace(/, (2011|2026.*|Census 2011)$/, '').replace(/,? \d{4}.*$/, '')))].join(', '))}`).join('<br>')}</p><p>Also Gvt schools, grounds and stadiums, football talent, neighbours, capitals and towns.</p>`],
  ['sexratio', 'What do sex ratio and child sex ratio mean?', 'sex ratio child mean meaning definition girls boys women men', '<p><b>Sex ratio</b>: women for every 1,000 men. <b>Child sex ratio</b>: girls aged 0 to 6 for every 1,000 boys of that age. Both from the 2011 census.</p>'],
  ['sources', 'Where do the numbers come from?', 'source sources data where from numbers figures', () => `<p>${esc(META.credit)}. Population: Census of India 2011; 2026 projection: Technical Group on Population Projections (2020). Schools: UDISE+, located by NCOG (BISAG-N). ${esc(GND.credit)}. Football: two reports, listed under Sources in the sidebar.</p>`],
  ['2026', 'Is the 2026 figure official?', '2026 official projection estimate projected', () => '<p>For India and the states, yes: it is the government\'s official projection for 1 March 2026. For districts there is no official 2026 figure, so Pitchmap estimates one: the district\'s 2011 count times its state\'s projected change. These are marked as estimates.</p>'],
  ['coverage', 'Which states have school and grounds data?', 'which states school data grounds data coverage cover', () => `<p>Gvt schools: ${andList([...SCH_ST].map(s => esc(ST.get(s).name)))}. Grounds and stadiums: ${andList([...GND_ST].map(s => esc(ST.get(s).name)))}. Population, children and the census measures cover all of India.</p>`],
  ['talent', 'What is a talent district?', 'talent district rising meaning what is', () => `<p><b>${esc(ROLE.core[0])}</b>: ${esc(ROLE.core[1])}</p><p><b>${esc(ROLE.rising[0])}</b>: ${esc(ROLE.rising[1])}</p><p><b>${esc(ROLE.next[0])}</b>: ${esc(ROLE.next[1])}</p>`],
  ['48', 'Why do talent districts show 48, not 35?', '48 35 talent count why', () => '<p>The reports name 35 districts as they were then. On today\'s map Delhi is 13 districts and Mumbai 2, so the 35 cover 48 districts. Rising districts are 11 in the reports and 12 on the map, because Burdwan is now two.</p>'],
];
const STOP = new Set(norm('a an the is are do does i we my our of in on at to for and or how what which why can it this that with be there about me you get see').split(' '));
const toks = s => norm(s).split(' ').filter(w => w && !STOP.has(w));
function faqMatch(t) {
  const ws = toks(t); if (!ws.length) return [];
  return [...FAQ.map(f => ({id: f[0], q: f[1], kw: f[1] + ' ' + f[2], a: () => f[3]})), ...FAQ_DATA.map(f => ({id: f[0], q: f[1], kw: f[1] + ' ' + f[2], a: typeof f[3] === 'function' ? f[3] : () => f[3]}))]
    .map(f => { const k = new Set(toks(f.kw)); return {f, s: ws.filter(w => k.has(w) || [...k].some(x => x.length > 4 && (x.startsWith(w) || w.startsWith(x)))).length}; })
    .filter(x => x.s > 0).sort((a, b) => b.s - a.s);
}
const faqAns = f => ({q: f.q, html: f.a(), faq: true});

/* ---------- the engine: a question in, an answer out ---------- */
function askAnswer0(raw) {
  const q = norm(raw); if (!q) return null;
  const ex = [...FAQ, ...FAQ_DATA].find(f => norm(f[1]) === q); // a help question from the library
  if (ex) return {q: ex[1], html: typeof ex[3] === 'function' ? ex[3]() : ex[3], faq: true};
  const {places, rest} = askPlaces(q), t = norm(rest), c = places[0] || (has(q, /\bstates\b/) ? INDIA_C : askCtx()), c2 = places[1] && places[1] !== places[0] ? places[1] : null;
  const isRank = has(q, RANK_RE) && !has(q, /\bhow many\b/);
  const topic = has(t, /\b(school|schools|udise)\b/) ? 'sch' : has(t, /\b(ground|grounds|stadium|stadiums|pitch|pitches|field|fields|futsal)\b/) ? 'gnd'
    : has(t, /\b(football|talent|isl|i league|footballers|players|rising)\b/) && !has(t, /\bwhat is a\b|\bmean|why\b/) ? 'fb'
    : has(t, /\b(neighbour|neighbours|neighbor|neighbors|border|borders|next to|bordering|adjacent)\b/) ? 'nb'
    : has(t, /\b(capital|headquarters|hq)\b/) ? 'cap' : has(t, /\b(largest towns|biggest towns|towns|cities|city)\b/) && !has(t, /\bhow many towns\b/) && !askMeasure(t) ? 'towns' : null;
  const k = askMeasure(t) || (isRank && !topic && has(t, /\b(largest|biggest|smallest|populous)\b/) ? 'pop' : null); // "smallest states": by people
  const faq = faqMatch(q);
  // a help question wins when it clearly is one ("how do I…", "why…", "what is a…") and names no measure or place
  if (faq.length && (k || topic ? has(q, /\b(how do|how can|how to|can i|why|mean|means|meaning|what does|where do)\b/) : has(q, /\b(how do|how can|how to|can i|why|what is a|what does|where do|where is|is the|is my|does)\b/) || !places.length) && faq[0].s >= (k || topic ? 2 : 1)) return faqAns(faq[0].f);
  if (topic === 'nb') return ansNeighbours(c) || {q: 'Neighbours', html: '<p>Ask about one state or district, for example "neighbours of Assam".</p>'};
  if (topic === 'cap') return ansCapital(c) || {q: 'Capital', html: '<p>Ask about one state or district, for example "capital of Mizoram".</p>'};
  if (isRank && (topic === 'sch' || topic === 'gnd' || topic === 'fb')) return ansRank(topic, c, q);
  if (topic === 'sch') return ansSchools(c);
  if (topic === 'gnd') return ansGrounds(c);
  if (topic === 'fb') return ansFootball(c);
  if (topic === 'towns') return ansTowns(c);
  if (k && isRank) return ansRank(k, c, q);
  if (isRank && !topic && has(t, /\b(largest|biggest|smallest|populous|districts|states)\b/)) return ansRank('pop', c, q); // "largest districts": by people
  if (k) return ansMeasure(k, c, c2);
  if (c.kind === 'g' && has(q, /\b(what|in|inside|contains|about)\b/)) return ansGroup(c);
  // just a place ("Sikkim", "tell me about Namchi"): how many people. Anything else left over is a question we can't answer.
  if (places.length && !t.split(' ').filter(w => w && !ASK_STOP.has(w)).length) return ansMeasure('pop', c, c2);
  if (faq.length) return faqAns(faq[0].f);
  return null;
}
// every answer carries a section icon for its kind, shown marigold beside the question in the answer card
const ASK_IC = {ansMeasure: 'chart', ansRank: 'trophy', ansSchools: 'school', ansGrounds: 'pin', ansFootball: 'ball', ansNeighbours: 'map', ansCapital: 'pin', ansTowns: 'pin', ansGroup: 'groups'};
let askLast = null;
function askAnswer(raw) {
  askLast = null; const a = askAnswer0(raw); if (!a) return a;
  if (!a.ic) a.ic = a.faq ? (FAQ_DATA.some(f => f[1] === a.q) ? 'book' : 'info') : (askLast || 'chart');
  return a;
}

/* ---------- the question library, filled in for what you are looking at ---------- */
const FAQ_CAT = {'make a group': 'Groups', 'several groups': 'Groups', 'rename': 'Groups', 'only': 'Groups', 'ready': 'Groups', 'states at once': 'The map', 'faded': 'The map', 'find': 'The map', 'colours': 'The map', 'colour by': 'The map', 'fb colour': 'The map', 'year': 'The map', 'layers': 'The map', 'keys': 'The map', 'network': 'Schools and grounds', 'schools map': 'Schools and grounds', 'grounds map': 'Schools and grounds', 'distance': 'Schools and grounds', 'save': 'Saving and sharing', 'share': 'Saving and sharing', 'undo': 'Saving and sharing', 'picture': 'Saving and sharing', 'private': 'Saving and sharing', 'sidebar': 'Settings and help', 'explore': 'The map', 'sound': 'Settings and help', 'guide': 'Settings and help', 'feedback': 'Settings and help', 'phone': 'Settings and help'};
const FAQ_HEADS = ['Groups', 'The map', 'Schools and grounds', 'Saving and sharing', 'Settings and help'];
function askLibrary() {
  const c = askCtx(), p = c.kind === 'india' ? 'India' : c.kind === 'combo' ? 'my groups' : c.name, st = c.kind === 'd' ? D.get(c.id).state : c.kind === 's' ? c.name : 'Assam';
  const pl = c.kind === 'd' || c.kind === 's', other = st === 'Sikkim' ? 'Mizoram' : 'Sikkim', g = liveGroups();
  const ag = activeGroup() && activeGroup().items.length ? activeGroup() : g[0];
  return [
    [`About ${p}`, [`How many people live in ${p}?`, `How many children under 18 are in ${p}?`, `What share of people in ${p} are children?`, `How many girls are there for every 1,000 boys in ${p}?`,
      `What is the literacy rate in ${p}?`, `What is the female literacy rate in ${p}?`, `How big is the literacy gap between men and women in ${p}?`, `What is the sex ratio in ${p}?`, `What is the child sex ratio in ${p}?`,
      `How many households are in ${p}?`, `How crowded is ${p}?`, `How fast is ${p} growing?`, `What share of people in ${p} live in towns?`, `What share of people in ${p} are Scheduled Tribes?`, `What share of women in ${p} work?`]],
    [`Schools, grounds and football in ${p}`, [`How many Gvt schools are in ${p}?`, `How many grounds and stadiums are in ${p}?`, `Is ${p} a football talent area?`,
      ...(pl ? [`What are the neighbours of ${p}?`, c.kind === 's' ? `What is the capital of ${p}?` : `What is the headquarters of ${p}?`] : []), `What are the largest towns in ${p}?`, `How many towns are in ${p}?`]],
    ['Compare and rank', [`Which districts of ${st} have the most children?`, `Which districts of ${st} have the lowest female literacy?`, `Which districts of ${st} have the most Gvt schools?`, `Which districts of ${st} have the most grounds?`,
      `Which districts of ${st} are the most crowded?`, `Which districts of ${st} have the lowest child sex ratio?`,
      'Which states have the highest literacy?', 'Which states have the lowest female literacy?', 'Which states have the most children?', 'Which states have the highest share of Scheduled Tribes?', 'Which are the smallest states by population?',
      'Which are the 10 largest districts of India by population?', 'Which districts of India are the most crowded?', 'Which districts of India gave the most football minutes?',
      pl ? `Compare literacy in ${c.kind === 'd' ? c.name : st} and India` : 'Compare literacy in Kerala and Bihar', `Compare children in ${st} and ${other}`, `Compare female literacy in ${st} and ${other}`]],
    ...(g.length ? [['My groups', [`What is in ${ag.name}?`, `How many people live in ${ag.name}?`, 'How many children are in my groups together?', 'Which districts in my groups have the most children?', 'What is the literacy rate in my groups?', 'What is the female literacy rate in my groups?']]] : []),
    ...FAQ_HEADS.map(h => [`Using Pitchmap: ${h.toLowerCase()}`, FAQ.filter(f => (FAQ_CAT[f[0]] || 'Settings and help') === h).map(f => f[1])]),
    ['About the data', FAQ_DATA.map(f => f[1])],
  ];
}

/* ---------- the panel (a window, and a short version in the sidebar) ---------- */
const ASK_RECENT = 'pitchmap.ask';
const askRecent = () => { try { return JSON.parse(localStorage.getItem(ASK_RECENT)) || []; } catch (e) { return []; } };
function askRemember(q) { const r = [q, ...askRecent().filter(x => x !== q)].slice(0, 6); try { localStorage.setItem(ASK_RECENT, JSON.stringify(r)); } catch (e) {} }
function askCard(a, raw) {
  if (!a) {
    const sug = faqMatch(norm(raw)).slice(0, 3).map(x => x.f.q);
    return `<div class="askA"><p><b class="askU">${ico('bulb', 'hic')}Pitchmap can't answer that yet.</b> It answers from its own data: population, children, literacy and the other census measures, Gvt schools, grounds, football talent, neighbours, capitals and towns, for a state, a district, your groups or India, and questions about using Pitchmap.</p>${sug.length ? `<p>Did you mean:</p><ul class="askq">${sug.map(s => `<li><button class="lk" data-askq="${esc(s)}">${esc(s)}</button></li>`).join('')}</ul>` : ''}<p class="note">Try "literacy in Mizoram", "which districts of Assam have the most children" or "how do I share my map".</p></div>`;
  }
  return `<div class="askA" aria-live="polite"><p class="askU">${ico(a.ic || 'chart', 'hic')}${esc(a.q)}</p>${a.html}${a.acts ? `<div class="row">${a.acts}</div>` : ''}${a.src ? `<p class="note asksrc">Source: ${esc(a.src)}</p>` : ''}</div>`;
}
function askBody(compact) {
  const c = askCtx(), lib = askLibrary(), rec = askRecent();
  const box = `<form class="askF" data-askform><label class="vh" for="askI${compact ? 's' : ''}">Ask a question</label><input id="askI${compact ? 's' : ''}" class="askI" type="search" autocomplete="off" placeholder="Ask, e.g. literacy in Sikkim" list="askDL"><button class="sm primary" type="submit">Ask</button></form>
    <p class="note askCtx">Questions that name no place are about <b>${esc(askName(c))}</b>${c.kind === 'india' ? '' : ' (what you are looking at)'}.</p><div class="askOut"></div>`;
  if (compact) return box + `<ul class="askq">${lib[0][1].slice(0, 4).map(s => `<li><button class="lk" data-askq="${esc(s)}">${esc(s)}</button></li>`).join('')}</ul><button class="sm" data-askall>All questions…</button>`;
  return `<div class="pj askW"><h2>Ask Pitchmap</h2><p class="note">Answers come from Pitchmap's own data and help, worked out in your browser. Nothing you type is sent anywhere.</p>${box}
    ${rec.length ? `<h3 class="arrh">You asked</h3><ul class="askq">${rec.map(s => `<li><button class="lk" data-askq="${esc(s)}">${esc(s)}</button></li>`).join('')}</ul>` : ''}
    ${lib.map(([h, qs], i) => `<details class="askG"${i < 1 ? ' open' : ''}><summary>${esc(h)} <small class="note">${qs.length}</small></summary><ul class="askq">${qs.map(s => `<li><button class="lk" data-askq="${esc(s)}">${esc(s)}</button></li>`).join('')}</ul></details>`).join('')}</div>`;
}
function askRun(root, raw) {
  const out = root.querySelector('.askOut'), inp = root.querySelector('.askI'); if (!out) return;
  inp.value = raw; const a = askAnswer(raw); out.innerHTML = askCard(a, raw);
  if (a) askRemember(raw); out.scrollIntoView({block: 'nearest'});
  askDim(root);
}
// the question just answered drops out of the short suggestion list beside it
function askDim(root) { const v = norm(root.querySelector('.askI')?.value || ''); if (!root.matches('#askSide')) return; root.querySelectorAll(':scope > .askq li').forEach(li => { li.hidden = norm(li.textContent) === v && !!root.querySelector('.askOut').innerHTML; }); }
function openAsk(q) { $('#mbody').innerHTML = askBody(false); $('#modal').hidden = false; const r = $('#mbody'); if (q) askRun(r, q); else r.querySelector('.askI').focus(); }
function renderAskSide() { const b = $('#askSide'); if (!b || b.closest('section').hidden) return; const v = b.querySelector('.askI')?.value, o = b.querySelector('.askOut')?.innerHTML; b.innerHTML = askBody(true); if (v) b.querySelector('.askI').value = v; if (o) b.querySelector('.askOut').innerHTML = o; askDim(b); }
// suggestions as you type: the library's questions
document.addEventListener('focusin', e => { if (!e.target.matches('.askI') || $('#askDL')) return; const dl = document.createElement('datalist'); dl.id = 'askDL'; dl.innerHTML = askLibrary().flatMap(x => x[1]).map(s => `<option value="${esc(s)}">`).join(''); document.body.append(dl); });
document.addEventListener('focusout', e => { if (e.target.matches('.askI')) setTimeout(() => { if (!document.activeElement?.matches('.askI')) $('#askDL')?.remove(); }, 300); });
document.addEventListener('submit', e => { const f = e.target.closest('[data-askform]'); if (!f) return; e.preventDefault(); const v = f.querySelector('.askI').value.trim(); if (v) askRun(f.parentNode, v); });
document.addEventListener('click', e => {
  const q = e.target.closest('[data-askq]'); if (q) { const root = q.closest('#mbody, #askSide'); if (root) askRun(root, q.dataset.askq); return; }
  if (e.target.closest('[data-askall]')) { openAsk(); return; }
  const g = e.target.closest('[data-askgo]'); if (g) { const [t, v] = g.dataset.askgo.split(':'); if (g.closest('#mbody')) $('#modal').hidden = true; if (t === 'd') selectDistrict(+v, true); else openState(+v); return; }
  const m = e.target.closest('[data-askgrp]'); if (m) { mkGroup(m.dataset.name, m.dataset.askgrp.split(',')); return; }
});
$('#askB').onclick = () => openAsk();
