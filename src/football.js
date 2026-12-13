/* ---------- football: talent data from two reports, and a development plan for the area chosen (inlined after explore.js) ---------- */
const FB = JSON.parse($('#fb').textContent);
const FB_BY_D = new Map();
for (const e of FB.d) for (const id of e.ds) FB_BY_D.set(id, e);
const FB_ORD = new Map([...FB.d].filter(e => e.pro != null).sort((a, b) => b.pro - a.pro).map((e, i) => [e, i + 1]));
const FB_ORD_R = new Map([...FB.d].filter(e => e.rfdl != null).sort((a, b) => b.rfdl - a.rfdl).map((e, i) => [e, i + 1]));
const DNEIGH = new Map();
{ const gs = topo.objects.districts.geometries; topojson.neighbors(gs).forEach((ns, i) => DNEIGH.set(gs[i].properties.id, ns.map(j => gs[j].properties.id))); }
const FB_CAT = {all: 'all minutes', isl: 'ISL', il: 'I-League', isl_deb: 'ISL debuts', il_deb: 'I-League debuts', sr: 'senior national team', u23: 'under-23 team', u20: 'under-20 team', u17: 'under-17 team'};
const ordn = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
const pc2 = v => v.toFixed(2).replace(/0$/, '') + '%';
// a district's role: talent district (professional top 35), rising (development league top 35 only), next to a talent district, or open ground
function fbRole(id) {
  const e = FB_BY_D.get(id);
  if (e && e.pro != null) return 'core';
  if (e && e.rfdl != null) return 'rising';
  if ((DNEIGH.get(id) || []).some(n => { const x = FB_BY_D.get(n); return x && (x.pro != null || x.rfdl != null); })) return 'next';
  return 'open';
}
const ROLE = {
  core: ['Talent district', 'Among the 35 districts that gave 80% of ISL and I-League minutes to Indian players, 2014-15 to 2024-25.'],
  rising: ['Rising district', 'Among the top 35 districts of the next generation (RF Development League) but not of the professional leagues.'],
  next: ['Next to a talent district', 'Shares a border with a talent or rising district, so its children can join that district\'s leagues and clubs.'],
  open: ['Open ground', 'Not in either top 35 and not next to one.'],
};

/* what the reports say about the places in an area */
function fbScope(dIds) {
  const set = new Set(dIds), es = FB.d.filter(e => e.ds.some(id => set.has(id)));
  const part = e => !e.ds.every(id => set.has(id));
  const sts = [...new Set(dIds.map(id => D.get(id).st))];
  const roles = {core: [], rising: [], next: [], open: []};
  for (const id of dIds) roles[fbRole(id)].push(id);
  return {set, es, part, sts, roles, pro: es.filter(e => e.pro != null), rf: es.filter(e => e.rfdl != null),
    clusters: [...new Set(es.map(e => e.cl).filter(c => c && FB.clusters[c]))]};
}
const kidsOf = ids => ids.reduce((a, id) => { const u = unitD(D.get(id)); const v = u18(u); return a + (v || 0); }, 0);
const popOf = ids => ids.reduce((a, id) => { const d = D.get(id); return a + (d.p11 != null ? dPop(d) || 0 : 0); }, 0);
const eName = e => `<b>${esc(e.n)}</b>`;

/* lines for Key findings (worked into explore.js's findings) */
function fbFindings(sc, F, IDEAS) {
  const f = fbScope(sc.dIds);
  if (f.pro.length) {
    const pro = f.pro.reduce((a, e) => a + e.pro, 0), ids = [...new Set(f.pro.flatMap(e => e.ds.filter(id => f.set.has(id))))];
    const sh = 100 * popOf(ids) / popM(indiaUnit());
    F.push([0, `<b>${f.pro.length} of India's top 35 football talent districts</b> are here (${andList(f.pro.slice(0, 4).map(eName))}${f.pro.length > 4 ? ' and more' : ''}). They gave <b>${pc2(pro)}</b> of the ISL and I-League minutes played by Indians from 2014-15 to 2024-25, from ${sh.toFixed(2)}% of India's people${sh > 0 ? `: ${Math.round(pro / sh)} times their share` : ''}.`]);
    IDEAS.push([0, `“Fish where the fish are”: put the first year-round leagues and training centres in ${andList(f.pro.slice(0, 3).map(eName))}, where professional players already come from. The reports find the highest impact in existing clusters.`]);
  } else if (f.rf.length) {
    F.push([0, `No district here is in the professional top 35, but ${andList(f.rf.map(eName))} ${f.rf.length > 1 ? 'are' : 'is'} in the top 35 of the next generation (RF Development League).`]);
    IDEAS.push([0, `Build on ${andList(f.rf.slice(0, 3).map(eName))}: link its young players to senior local leagues and clubs so they stay and progress at home.`]);
  } else if (sc.dIds.length) {
    F.push([12, 'None of the districts here is in either report\'s top 35 for football talent.']);
  }
}

/* the development plan card */
function planHTML(sc) {
  const f = fbScope(sc.dIds), B = FB.bench, A = sc.all, av = ageV(A), out = [];
  // 1. talent picture
  const t = [];
  if (f.pro.length) {
    const pro = f.pro.reduce((a, e) => a + e.pro, 0);
    t.push(`<b>Talent districts:</b> ${f.pro.map(e => `${eName(e)} ${pc2(e.pro)} (${ordn(FB_ORD.get(e))})${f.part(e) ? '*' : ''}`).join(', ')}. Together <b>${pc2(pro)}</b> of ISL and I-League minutes by Indian players, 2014-15 to 2024-25.`);
  }
  if (f.rf.length) {
    const rf = f.rf.reduce((a, e) => a + e.rfdl, 0);
    t.push(`<b>Next generation</b> (RF Development League, 2022-23 to 2024-25): ${f.rf.length} district${f.rf.length > 1 ? 's' : ''} here in the top 35, together ${pc2(rf)} of minutes${f.rf.length <= 4 ? ` (${f.rf.map(e => `${eName(e)} ${pc2(e.rfdl)}`).join(', ')})` : `, led by ${andList([...f.rf].sort((a, b) => b.rfdl - a.rfdl).slice(0, 3).map(e => `${eName(e)} ${pc2(e.rfdl)}`))}`}.`);
    const up = f.es.filter(e => e.rfdl != null && (e.pro == null || e.rfdl > 1.3 * e.pro)), down = f.es.filter(e => e.pro != null && (e.rfdl == null || e.rfdl < 0.6 * e.pro));
    if (up.length) t.push(`<b>Rising:</b> ${andList(up.map(e => `${eName(e)} (${e.pro == null ? 'new in the top 35' : `${pc2(e.rfdl)} of young players' minutes against ${pc2(e.pro)} of professionals'`})`))}.`);
    if (down.length) t.push(`<b>Fewer young players coming through:</b> ${andList(down.map(e => `${eName(e)} (${e.rfdl == null ? 'not in the development league top 35' : `${pc2(e.rfdl)} against ${pc2(e.pro)}`})`))}.`);
  }
  for (const st of f.sts) {
    const r = FB.st[st]; if (!r) continue;
    const best = Object.entries(r).filter(([k]) => k !== 'all').sort((a, b) => a[1][2] - b[1][2] || b[1][0] - a[1][0]).slice(0, 3);
    t.push(`<b>${esc(ST.get(st).name)}</b>${r.all ? `: ${ordn(r.all[2])} in India for minutes played (${pc2(r.all[0])})` : ''}${best.length ? `${r.all ? ';' : ':'} ${best.map(([k, v]) => `${ordn(v[2])} for ${FB_CAT[k]} (${pc2(v[0])}${v[1] ? `, ${v[1]} players` : ''})`).join(', ')}` : ''}.`);
  }
  for (const c of f.clusters) {
    const k = FB.clusters[c];
    t.push(`<b>${esc(c)} cluster:</b> ${k.local}% of the young players fielded by ${esc(k.local_of)} in the development league are local; ${ordn(k.nt.u17[2])} for under-17 and ${ordn(k.nt.sr[2])} for senior national team minutes.`);
  }
  if (!t.length) t.push('None of the districts here is in either report\'s top 35, and no state here is in the reports\' top 10. Talent clusters form where football culture, local role models and early, regular play come together; the reports find that this cannot be replaced by investment alone.');
  out.push(`<div><h4>Talent picture <button class="ib" data-i="fbdata" aria-label="About the football data">i</button></h4><ul>${t.map(x => `<li>${x}</li>`).join('')}</ul>${f.es.some(f.part) ? '<p class="cav">* The report counts this place as one; only part of it is in this area.</p>' : ''}</div>`);

  // 2. district roles
  const act = {
    core: 'Close the play deficit: a year-round calendar of 40+ weeks and 35 to 50 matches a season for every age group; keep players at home clubs until they are proven.',
    rising: 'Strengthen pathways: link development-league players to senior local leagues and clubs, and to a regional training centre.',
    next: 'Extend the neighbouring cluster: open its leagues, coaches and referees to these districts first.',
    open: 'Start with access: football from age 4 to 6 in schools, community spaces and free play, before formal academies.',
  };
  const rows = Object.entries(f.roles).filter(([, ids]) => ids.length).map(([r, ids]) => {
    const top = [...ids].filter(id => D.get(id).p11 != null).sort((a, b) => kidsOf([b]) - kidsOf([a])).slice(0, 4).map(id => esc(D.get(id).name));
    return `<tr><td><span class="role r-${r}">${ROLE[r][0]}</span></td><td class="n">${ids.length}</td><td class="n">${fmtN(kidsOf(ids))}</td><td>${top.join(', ')}${ids.length > 4 ? '…' : ''}</td><td>${act[r]}</td></tr>`;
  });
  const talentDiv = out.pop();
  out.push(`<div class="wide"><h4>Where to work <button class="ib" data-i="roles" aria-label="About district roles">i</button></h4><div class="tscroll" style="max-height:none"><table class="xt"><thead><tr><th>Role</th><th class="n">Districts</th><th class="n">Children under 18${Y26() ? ' (est.)' : ''}</th><th>Largest by children</th><th>What to do (from the reports)</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
    <p><button class="sm" data-act="fbmap">Show talent districts on the map</button></p></div>`);

  // 3. targets from global benchmarks x this area's children
  if (av) {
    const b = i => av[i] + av[NB + i];
    const ph = [['5 to 9', b(1) + b(2), '30 games, small-sided'], ['10 to 13', b(3) + b(4), '30 games, small-sided'], ['14 to 17', b(5) + b(6), '35 to 40 games, 11-a-side']];
    const kids = ph.reduce((a, p) => a + p[1], 0), lo = kids * B.engaged_pct[0] / 100, hi = kids * B.engaged_pct[1] / 100, mr = B.porto.matches / B.porto.players;
    out.push(`<div class="wide"><h4>Targets for this area <button class="ib" data-i="targets" aria-label="About the targets">i</button></h4>
      <table class="xt"><thead><tr><th>Ages</th><th class="n">Children${Y26() ? ' (est.)' : ''}</th><th class="n">Playing regularly, 8% to 20%</th><th>Games a season (benchmark)</th></tr></thead><tbody>
      ${ph.map(([a, n, g]) => `<tr><td>${a}</td><td class="n">${fmtN(n)}</td><td class="n">${short(Math.round(n * 0.08))} to ${short(Math.round(n * 0.2))}</td><td>${g}</td></tr>`).join('')}
      <tr style="font-weight:700"><td>5 to 17</td><td class="n">${fmtN(kids)}</td><td class="n">${short(Math.round(lo))} to ${short(Math.round(hi))}</td><td>40+ weeks a year</td></tr></tbody></table>
      <ul><li>At Porto's rate (${fmtN(B.porto.matches)} matches for ${fmtN(B.porto.players)} players a season), that is about <b>${short(Math.round(lo * mr))} to ${short(Math.round(hi * mr))} organised matches a season</b>.</li>
      <li>The aim is <b>540+ competitive games before age 21</b>; Indian players today reach fewer than 200 by 20.</li>
      ${f.pro.length ? `<li>Possible sites for decentralised training centres, one per cluster: ${andList(centreSites(f).slice(0, 6).map(esc))}. Japan runs ${B.centres.Japan}, France ${B.centres.France}.</li>` : ''}</ul></div>`);
  }

  // 4. steps
  const manipur = f.sts.includes(14), mizo = f.sts.includes(15);
  const steps = [
    ['Solve for access', `Make football easy and abundant on every platform (schools, clubs, community) and introduce it at age 4 to 6. Aim to engage a critical mass: 8 to 20% of each age group.${f.roles.open.length ? ` In open-ground districts, start with play, not academies.` : ''}`],
    ['Optimise pathways', `Keep players in their home districts until they are proven talents.${manipur ? ' Manipur in particular loses peak players early to weaker talent pools.' : ''}${manipur || mizo ? ` Local clubs here already field mostly local players (${manipur ? 'Manipuri' : 'Mizo'} clubs 95%): back them.` : ''}`],
    ['Progression platform', 'Run decentralised training centres for the best players of each cluster; players return to their clubs after each cycle, and selection stays open.'],
    ['Everyone grows', 'A year-round calendar also trains coaches, referees and volunteers, match by match. Check ages: age fraud distorts youth results and scouting.'],
  ];
  const stepsDiv = `<div><h4>Step by step</h4><ol class="steps">${steps.map(([h, x]) => `<li><b>${h}.</b> ${x}</li>`).join('')}</ol></div>`;
  return `<div class="plan">${talentDiv}${stepsDiv}${out.join('')}</div><p class="cav">Football figures: two independent reports, “${esc(FB.sources.A.title)}” and “${esc(FB.sources.B.title)}”, which say they are not formal documents. Children: Census 2011${Y26() ? ', scaled to 2026 (estimate)' : ''}. The plan applies the reports' benchmarks to this area; it is a starting point, not a costed programme.</p>`;
}

// one site per cluster (or per district outside the clusters): the largest town of its talent districts in the area
function centreSites(f) {
  const by = new Map();
  for (const e of f.pro) { const k = e.cl && FB.clusters[e.cl] ? e.cl : e.n; if (!by.has(k)) by.set(k, []); by.get(k).push(...e.ds.filter(id => f.set.has(id))); }
  return [...by.values()].map(ids => { const tw = ids.flatMap(id => (PL_BY_D.get(id) || []).filter(t => t.pop || t.kind === 2)).sort((a, b) => (b.kind === 2) - (a.kind === 2) || (b.pop || 0) - (a.pop || 0)); return tw[0] ? tw[0].name : (HQ.get(ids[0]) || {}).name; }).filter(Boolean);
}
/* side panel rows on the map */
function fbDistHTML(id) {
  const e = FB_BY_D.get(id), r = fbRole(id);
  let h = `<span class="role r-${r}">${ROLE[r][0]}</span>`;
  if (e && (e.pro != null || e.rfdl != null)) {
    h += ` ${e.pro != null ? `${pc2(e.pro)} of ISL and I-League minutes by Indians, 2014-15 to 2024-25 (${ordn(FB_ORD.get(e))} of India's districts)` : ''}${e.pro != null && e.rfdl != null ? '; ' : ''}${e.rfdl != null ? `${pc2(e.rfdl)} of development-league minutes (${ordn(FB_ORD_R.get(e))})` : ''}${e.pl ? `; ${e.pl} professional players counted` : ''}${e.ds.length > 1 ? `. The report counts ${esc(e.n)} as one place.` : '.'}`;
  } else if (e && e.pl) h += ` ${e.pl} professional players counted (outside the top 35).`;
  else if (r === 'next') h += ` Next to ${andList([...new Set((DNEIGH.get(id) || []).map(n => FB_BY_D.get(n)).filter(x => x && (x.pro != null || x.rfdl != null)).map(x => esc(x.n)))])}.`;
  return `<div class="fbrow"><p class="lbl">Football <button class="ib" data-i="fbdata" aria-label="About the football data">i</button></p><p class="note" style="margin:0">${h}</p></div>`;
}
function fbStateHTML(st) {
  const r = FB.st[st], ds = (distsOf.get(st) || []).filter(id => fbRole(id) === 'core');
  const es = [...new Set(ds.map(id => FB_BY_D.get(id)))];
  if (!r && !es.length && !FB.stnote[st]) return '';
  const best = r ? Object.entries(r).filter(([k]) => k !== 'all').sort((a, b) => a[1][2] - b[1][2] || b[1][0] - a[1][0]).slice(0, 3) : [];
  return `<div class="fbrow"><p class="lbl">Football <button class="ib" data-i="fbdata" aria-label="About the football data">i</button></p><p class="note" style="margin:0">${r && r.all ? `${ordn(r.all[2])} in India for ISL and I-League minutes (${pc2(r.all[0])}, 2014-15 to 2022-23). ` : ''}${best.length ? `Best: ${best.map(([k, v]) => `${ordn(v[2])} for ${FB_CAT[k]}`).join(', ')}. ` : ''}${es.length ? `Talent districts: ${es.map(e => `${esc(e.n)} (${pc2(e.pro)})`).join(', ')}.` : ''}${FB.stnote[st] ? ' ' + esc(FB.stnote[st]) : ''}</p></div>`;
}

/* colour the map by football talent */
const FB_COL = [['#0e3d7e', 'Talent district, 4% or more of minutes', e => e.pro >= 4], ['#1b64be', 'Talent district, 2% to 4%', e => e.pro >= 2], ['#338ced', 'Talent district, under 2%', e => e.pro != null],
  ['#f2a600', 'Rising: development league only', e => e.rfdl != null], ['#cce3fd', 'Next to a talent or rising district', null]];
function buildFbCM() {
  const d = new Map(), by = new Map();
  for (const x of POP.districts) {
    const e = FB_BY_D.get(x.id), r = fbRole(x.id);
    const k = e ? FB_COL.findIndex(([, , t]) => t && t(e)) : r === 'next' ? 4 : -1;
    d.set(x.id, k >= 0 ? FB_COL[k][0] : C.mute); by.set('d:' + x.id, x.id);
  }
  CM = {lvl: 'd', d, s: new Map(), by, tip: key => { const id = +key.split(':')[1]; if (key[0] !== 'd') return ''; const e = FB_BY_D.get(id); return `<br>${ROLE[fbRole(id)][0]}${e && e.pro != null ? `: ${pc2(e.pro)} of pro minutes` : e && e.rfdl != null ? `: ${pc2(e.rfdl)} of development-league minutes` : ''}`; }};
  $('#cmleg').hidden = false;
  $('#cmleg').innerHTML = `<b>Football talent by district</b><br><small>ISL and I-League minutes by Indian players, 2014-15 to 2024-25, and the RF Development League (two reports)</small>
    ${FB_COL.map(([c, l]) => `<div class="cmr"><i style="background:${c}"></i>${l}</div>`).join('')}<div class="cmr"><i style="background:${C.mute}"></i>Not in either top 35</div><button class="sm" id="cmOff">Back to group colours</button>`;
}

/* info notes */
Object.assign(INFO, {
  fbdata: ['Football data', `<p>From two independent reports on where India's professional players grew up:</p><p><b>${esc(FB.sources.A.title)}</b>: share of ISL and I-League minutes by Indian players, 2014-15 to 2024-25, for the top 35 districts (together ${FB.headline.pro_top35}% of minutes from ${FB.headline.pro_top35_pop}% of people), and the top 35 districts of the RF Development League (the next generation).</p><p><b>${esc(FB.sources.B.title)}</b>: state rankings, 2014-15 to 2022-23, for the leagues, debuts and national teams.</p><p class="fb">Both say they are not formal documents. Figures are copied as printed; age fraud in youth football can distort the junior figures.</p>`],
  roles: ['District roles', `<p><b>${ROLE.core[0]}</b>: ${ROLE.core[1]}</p><p><b>${ROLE.rising[0]}</b>: ${ROLE.rising[1]}</p><p><b>${ROLE.next[0]}</b>: ${ROLE.next[1]}</p><p><b>${ROLE.open[0]}</b>: ${ROLE.open[1]}</p>`],
  targets: ['Targets', `<p>The reports' global benchmarks applied to the children of this area: in top football regions, 8 to 20% of each age group plays regularly, for 40+ weeks a year and 35 to 50 matches a season, and reaches 540+ games before age 21.</p><p>Games a season follow the report's phases: 30 small-sided games from 5 to 13, then 35 to 40 eleven-a-side games. Matches to organise use Porto's season (25,600 matches for 19,600 players).</p><p class="fb">These are targets to plan towards, not counts of players today.</p>`],
  plan: ['Football development plan', '<p>A plan for the area chosen, built from the two football reports and the Census figures: who already produces players, which districts to work in first, how many children to reach and how much football they need, and the four steps the reports recommend.</p><p>It changes as you change the area or the groups.</p>'],
});
$('#fbMap').onclick = () => { S.cmap = {fb: 1}; $('#layers').open = false; update(); };

/* ---------- download the plan as a PDF (jsPDF + AutoTable, inlined) ---------- */
const WINANSI = new Set([...'€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ']);
const pdfClean = s => s.replace(/[   ]/g, ' ').replace(/[−]/g, '-').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/→/g, '->').replace(/₹/g, 'Rs ')
  .replace(/[^\n\x20-\xff]/g, c => WINANSI.has(c) ? c : '');
const fbColOf = id => { const e = FB_BY_D.get(id); const k = e ? FB_COL.findIndex(([, , t]) => t && t(e)) : fbRole(id) === 'next' ? 4 : -1; return k >= 0 ? FB_COL[k][0] : null; };

// the area's districts coloured by football talent, on an offscreen canvas
function planMapCanvas(dIds, wpx, maxH, labels) {
  const set = new Set(dIds); let b = null;
  for (const id of dIds) { const q = DB.get(id); if (!q) continue; b = b ? [[Math.min(b[0][0], q[0][0]), Math.min(b[0][1], q[0][1])], [Math.max(b[1][0], q[1][0]), Math.max(b[1][1], q[1][1])]] : [[...q[0]], [...q[1]]]; }
  if (!b) return null;
  const bw = b[1][0] - b[0][0], bh = b[1][1] - b[0][1], pad = 0.04 * Math.max(bw, bh);
  const v = [[b[0][0] - pad, b[0][1] - pad], [b[1][0] + pad, b[1][1] + pad]], vw2 = v[1][0] - v[0][0], vh2 = v[1][1] - v[0][1];
  const hpx = Math.min(maxH, Math.round(wpx * vh2 / vw2)), s = Math.min(wpx / vw2, hpx / vh2);
  const cvs = document.createElement('canvas'); cvs.width = wpx; cvs.height = hpx;
  const c = cvs.getContext('2d'); c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, wpx, hpx);
  c.setTransform(s, 0, 0, s, (wpx - vw2 * s) / 2 - v[0][0] * s, (hpx - vh2 * s) / 2 - v[0][1] * s);
  const L = levelFor(s * 0.7), hit = q => q && !(q[1][0] < v[0][0] || q[0][0] > v[1][0] || q[1][1] < v[0][1] || q[0][1] > v[1][1]);
  c.lineJoin = 'round';
  for (const d of POP.districts) {
    if (!hit(DB.get(d.id))) continue;
    const p = dPath(L, d.id);
    c.fillStyle = set.has(d.id) ? fbColOf(d.id) || '#E2DCCF' : '#FAF8F4'; c.fill(p);
    c.strokeStyle = set.has(d.id) ? '#FFFFFF' : '#E4DDCF'; c.lineWidth = 0.8 / s; c.stroke(p);
  }
  c.strokeStyle = '#8F836C'; c.lineWidth = 1.3 / s;
  for (const st of POP.states) { const ids = distsOf.get(st.id) || []; if (ids.some(id => hit(DB.get(id)))) c.stroke(sPath(L, st.id)); }
  if (labels) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.font = `600 ${Math.round(wpx / 80)}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const tx = x => (wpx - vw2 * s) / 2 + (x - v[0][0]) * s, ty = y => (hpx - vh2 * s) / 2 + (y - v[0][1]) * s, placed = [];
    for (const id of dIds) {
      const r = fbRole(id); if (r !== 'core' && r !== 'rising') continue;
      const q = DB.get(id), x = tx((q[0][0] + q[1][0]) / 2), y = ty((q[0][1] + q[1][1]) / 2), nm = D.get(id).name, w = c.measureText(nm).width / 2 + 3, h = wpx / 140;
      if (placed.some(p => Math.abs(p[0] - x) < w + p[2] && Math.abs(p[1] - y) < h * 2)) continue;
      placed.push([x, y, w]);
      c.lineWidth = wpx / 300; c.strokeStyle = '#FFFFFF'; c.fillStyle = '#16233B'; c.strokeText(nm, x, y); c.fillText(nm, x, y);
    }
  }
  return cvs;
}

function planPDF() {
  const J = window.jspdf && window.jspdf.jsPDF;
  if (!J || !window.autoTable) { alert('The PDF maker did not load in this browser.'); return; }
  const sc = scope(), host = document.createElement('div'); host.innerHTML = planHTML(sc);
  const doc = new J({unit: 'mm', format: 'a4'}), PW = 210, PH = 297, M = 14, CW = PW - 2 * M, BOT = PH - 16, NAVY = [22, 35, 59], MUTED = [91, 97, 112];
  let y = 0;
  const font = (b, size, col) => { doc.setFont('helvetica', b ? 'bold' : 'normal'); if (size) doc.setFontSize(size); doc.setTextColor(...(col || NAVY)); };
  const ensure = h => { if (y + h > BOT) { doc.addPage(); y = 16; } };
  const runsOf = (el, b = false, out = []) => { for (const n of el.childNodes) { if (n.nodeType === 3) out.push({t: pdfClean(n.textContent), b}); else if (n.nodeType === 1 && n.tagName !== 'BUTTON') runsOf(n, b || n.tagName === 'B' || n.tagName === 'STRONG', out); } return out; };
  // rich paragraph with bold runs, wrapped to width w
  const para = (runs, x, w, size, col, lead) => {
    const toks = []; for (const r of runs) for (const m of r.t.split(/(\s+)/)) if (m) toks.push({t: /^\s+$/.test(m) ? ' ' : m, b: r.b});
    const lines = []; let line = [], lw = 0;
    for (const k of toks) {
      font(k.b, size); const tw = k.t === ' ' ? size * 0.3528 * 0.32 : doc.getTextWidth(k.t);
      if (k.t === ' ') { if (line.length) { line.push({...k, w: tw}); lw += tw; } continue; }
      if (lw + tw > w && line.length) { while (line.length && line[line.length - 1].t === ' ') line.pop(); lines.push(line); line = []; lw = 0; }
      line.push({...k, w: tw}); lw += tw;
    }
    if (line.length) lines.push(line);
    const lh = size * 0.3528 * 1.38;
    lines.forEach((ln, i) => {
      ensure(lh); if (i === 0 && lead) { font(false, size, col); doc.text(lead, x - 5, y + lh * 0.75); }
      let cx = x; for (const sg of ln) { font(sg.b, size, col); doc.text(sg.t, cx, y + lh * 0.75); cx += sg.w; }
      y += lh;
    });
  };
  const heading = t => { ensure(32); y += 3; font(true, 12.5); doc.text(pdfClean(t).toUpperCase(), M, y + 4.5); doc.setDrawColor(14, 61, 126); doc.setLineWidth(0.6); doc.line(M, y + 6.5, M + 18, y + 6.5); y += 10; };
  const table = tb => {
    const ths = [...tb.querySelectorAll('thead th')], num = ths.map(th => th.classList.contains('n'));
    const roleCol = ths[0] && /role/i.test(ths[0].textContent), ROLEFILL = {[ROLE.core[0]]: [[14, 61, 126], [255, 255, 255]], [ROLE.rising[0]]: [[242, 166, 0], NAVY], [ROLE.next[0]]: [[204, 227, 253], NAVY], [ROLE.open[0]]: [[236, 233, 226], NAVY]};
    const body = [...tb.querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => ({content: pdfClean(td.textContent.trim()), bold: tr.style.fontWeight === '700'})));
    window.autoTable(doc, {
      startY: y, margin: {left: M, right: M, bottom: 18}, head: [ths.map(th => pdfClean(th.textContent.trim()))], body: body.map(r => r.map(c => c.content)),
      theme: 'grid', styles: {font: 'helvetica', fontSize: 8.6, cellPadding: 1.8, textColor: NAVY, lineColor: [221, 213, 197], lineWidth: 0.2, valign: 'top'},
      headStyles: {fillColor: [242, 237, 227], textColor: NAVY, fontStyle: 'bold'},
      columnStyles: Object.fromEntries(num.map((n, i) => [i, n ? {halign: 'right', minCellWidth: 26} : {}]).filter(([, v]) => v.halign)),
      didParseCell: d => {
        if (d.section !== 'body') { if (num[d.column.index]) d.cell.styles.halign = 'right'; return; }
        if (body[d.row.index][0].bold) d.cell.styles.fontStyle = 'bold';
        if (roleCol && d.column.index === 0) { const f = ROLEFILL[d.cell.raw]; if (f) { d.cell.styles.fillColor = f[0]; d.cell.styles.textColor = f[1]; d.cell.styles.fontStyle = 'bold'; } }
      },
    });
    y = doc.lastAutoTable.finalY + 4;
  };
  const block = el => {
    for (const n of el.children) {
      if (n.tagName === 'H4') heading(runsOf(n).map(r => r.t).join('').trim());
      else if (n.tagName === 'UL' || n.tagName === 'OL') { [...n.children].forEach((li, i) => { para(runsOf(li), M + 5, CW - 5, 9.6, NAVY, n.tagName === 'OL' ? `${i + 1}.` : '•'); y += 1.4; }); y += 1; }
      else if (n.tagName === 'TABLE') table(n);
      else if (n.querySelector && n.querySelector('table')) table(n.querySelector('table'));
      else if (n.tagName === 'P' && !n.querySelector('button')) { para(runsOf(n), M, CW, n.classList.contains('cav') ? 8.2 : 9.6, n.classList.contains('cav') ? MUTED : NAVY); y += 1.5; }
    }
  };

  // header band
  const yrTxt = Y26() ? 'Projected 2026 (district and age figures are estimates, not official)' : 'Census 2011';
  doc.setFillColor(...NAVY); doc.rect(0, 0, PW, 30, 'F');
  font(true, 18, [248, 246, 241]); doc.text('Football development plan', M, 13);
  font(false, 11.5, [248, 246, 241]); doc.text(doc.splitTextToSize(pdfClean(sc.name), CW)[0], M, 21);
  font(false, 8, [200, 205, 215]); doc.text(pdfClean(`Population figures: ${yrTxt}. Made ${new Date().toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'})}.`), M, 26.5);
  y = 36;

  // the map
  const cvs = planMapCanvas(sc.dIds, 1800, 1500, sc.dIds.length <= 260);
  if (cvs) {
    let mh = CW * cvs.height / cvs.width, mw = CW; if (mh > 112) { mw = CW * 112 / mh; mh = 112; }
    font(true, 10.5); doc.text('Where the talent is', M, y + 3); y += 5;
    doc.addImage(cvs.toDataURL('image/jpeg', 0.9), 'JPEG', M + (CW - mw) / 2, y, mw, mh); doc.setDrawColor(221, 213, 197); doc.setLineWidth(0.2); doc.rect(M + (CW - mw) / 2, y, mw, mh); y += mh + 3;
    const leg = [...FB_COL.map(([c, l]) => [c, l]), ['#E2DCCF', 'Open ground (in this area)'], ['#FAF8F4', 'Outside this area']];
    let lx = M; font(false, 7.6, NAVY);
    for (const [c, l] of leg) { const w = 5 + doc.getTextWidth(l) + 5; if (lx + w > M + CW) { lx = M; y += 4.6; } doc.setFillColor(c); doc.setDrawColor(190, 182, 166); doc.rect(lx, y, 3.2, 3.2, 'FD'); doc.text(l, lx + 4.4, y + 2.6); lx += w; }
    y += 6; font(true, 8.6); doc.text(pdfClean(META.credit), M, y); y += 2;
    font(false, 7.4, MUTED); doc.text('Talent: share of ISL and I-League minutes by Indian players, 2014-15 to 2024-25, and the RF Development League (two reports). Labels: talent and rising districts.', M, y + 3); y += 7;
  }

  // the plan, in a reading order: talent, where to work, targets, steps
  const secs = [...host.querySelectorAll('.plan > div')], byH = re => secs.find(d => re.test((d.querySelector('h4') || {}).textContent || ''));
  for (const re of [/^Talent/, /^Where/, /^Targets/, /^Step/]) { const d = byH(re); if (d) block(d); }
  y += 2; heading('Sources and caveats');
  for (const p of host.querySelectorAll(':scope > p.cav')) { para(runsOf(p), M, CW, 8.4, MUTED); y += 1.5; }
  para([{t: pdfClean(`${META.credit}. ${META.pop_credit}.${Y26() ? ' 2026 district and age figures are estimates made by scaling 2011 counts by each state\'s projected change; they are not official.' : ''}`), b: false}], M, CW, 8.4, MUTED);
  y += 1.5;
  para([{t: 'The targets apply the reports\' benchmarks to this area\'s children. They are a starting point for planning, not a count of players today and not a costed programme.', b: false}], M, CW, 8.4, MUTED);

  // footer on every page: the boundary credit (the PDF carries a map) and page numbers
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setDrawColor(221, 213, 197); doc.setLineWidth(0.2); doc.line(M, PH - 11, PW - M, PH - 11);
    font(true, 7.6, NAVY); doc.text(pdfClean(META.credit), M, PH - 7);
    font(false, 7.6, MUTED); doc.text(pdfClean(`Football development plan: ${sc.name}`).slice(0, 70) + `   ·   page ${i} of ${n}`, PW - M, PH - 7, {align: 'right'});
  }
  const name = 'football-plan-' + slug(sc.name) + '.pdf', blob = doc.output('blob'), url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  $('#mbody').innerHTML = `<h2>PDF saved</h2><p class="note">It should be in your downloads as <b>${esc(name)}</b> (${n} page${n > 1 ? 's' : ''}). If not, <a href="${url}" target="_blank" rel="noopener">open the PDF</a> and save it from there.</p>`;
  $('#modal').hidden = false;
}
$('#xPdf').onclick = () => { try { planPDF(); } catch (e) { console.error(e); alert('Could not make the PDF: ' + e.message); } };
