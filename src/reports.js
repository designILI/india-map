/* ---------- small SVG charts (strings, so they also go into the PDF) and the "From the reports" panel ---------- */
const TXC = c => ({'#257de0': '#1b5fb0', '#f47230': '#b84f16', '#00b894': '#00775f', '#f2a600': '#8a5d00'})[c] || c;
const VC = {a: '#257de0', b: '#f47230', c: '#00b894', d: '#f2a600', ink: '#1A1F3D', mut: '#5B6170', grid: '#EEE8DC', track: '#F2EDE3'};
const SEQ = ['#0e3d7e', '#1b64be', '#338ced', '#84b9f3', '#cce3fd'];
const xe = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const svgT = (x, y, t, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 12}" font-weight="${o.w || 400}" fill="${o.c || VC.ink}"${o.a ? ` text-anchor="${o.a}"` : ''} font-family="'Source Sans 3', Arial, sans-serif">${xe(t)}</text>`;
const svgWrap = (W, H, body, label) => `<svg class="vz" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${xe(label)}" style="max-width:${W}px;display:block">${body}</svg>`;
const p1 = v => v == null ? '–' : (Math.round(v * 100) / 100) + '%';
// a rounded bar from the baseline: square at the start, 3px round at the data end
const barPath = (x, y, w, h) => { const r = Math.min(3, w / 2, h / 2); return `M${x},${y}h${Math.max(0, w - r)}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 -${r},${r}h-${Math.max(0, w - r)}z`; };

// horizontal bars; with b set on a row it becomes a two-value dot plot (a = first series, b = second)
function hbars(rows, o = {}) {
  const W = o.W || 600, lw = o.lw || 150, vw = o.vw || 60, rh = o.rh || 22, top = o.legend ? 26 : 6, H = top + rows.length * rh + 18;
  const mx = o.max || Math.max(...rows.flatMap(r => [r.a || 0, r.b || 0]), 0.01) * 1.05, x = v => lw + (W - lw - vw) * v / mx;
  let s = '';
  if (o.legend) { let lx = lw; for (const [c, t, sh] of o.legend) { s += sh === 'd' ? `<rect x="${lx}" y="6" width="9" height="9" transform="rotate(45 ${lx + 4.5} 10.5)" fill="${c}"/>` : `<circle cx="${lx + 5}" cy="10.5" r="5" fill="${c}"/>`; s += svgT(lx + 14, 15, t, {s: 12, w: 600, c: TXC(c)}); lx += 26 + t.length * 6.6; } }
  s += `<line x1="${x(0)}" x2="${x(0)}" y1="${top}" y2="${H - 18}" stroke="${VC.grid}"/>`;
  rows.forEach((r, i) => {
    const y = top + i * rh, cy = y + rh / 2;
    s += `<g data-tip="${xe(r.tip || '')}">` + `<rect x="0" y="${y}" width="${W}" height="${rh}" fill="transparent"/>` + svgT(lw - 8, cy + 4, r.label, {a: 'end', w: r.hi ? 700 : 400, s: 12.5});
    if (o.dots) {
      const xs = [r.a, r.b].filter(v => v != null).map(x);
      if (xs.length === 2) s += `<line x1="${Math.min(...xs)}" x2="${Math.max(...xs)}" y1="${cy}" y2="${cy}" stroke="#B9C3D3" stroke-width="2"/>`;
      if (r.a != null) s += `<circle cx="${x(r.a)}" cy="${cy}" r="5" fill="${VC.a}" stroke="#fff" stroke-width="2"/>`;
      if (r.b != null) s += `<rect x="${x(r.b) - 4.5}" y="${cy - 4.5}" width="9" height="9" transform="rotate(45 ${x(r.b)} ${cy})" fill="${VC.b}" stroke="#fff" stroke-width="1.5"/>`;
      s += svgT(W - vw + 6, cy + 4, r.vl != null ? r.vl : p1(r.a ?? r.b), {s: 12, c: VC.mut});
    } else {
      s += `<path d="${barPath(lw, y + 4, Math.max(1, x(r.a || 0) - lw), rh - 8)}" fill="${r.c || (r.hi ? VC.a : '#84b9f3')}"/>`;
      s += svgT(x(r.a || 0) + 5, cy + 4, r.vl != null ? r.vl : p1(r.a), {s: 12, c: VC.mut});
    }
    s += '</g>';
  });
  s += svgT(lw, H - 4, o.axis || '', {s: 12, c: VC.mut});
  return svgWrap(W, H, s, o.label || 'Bar chart');
}

// 100% stacked bars: rows {label, segs: [{v, c, t, tip}], note}
function stack100(rows, o = {}) {
  const W = o.W || 600, lw = o.lw ?? 140, rh = o.rh || 30;
  let s = '', lx = lw, ly = 0;
  if (o.legend) for (const [c, t] of o.legend) { const w = 24 + t.length * 6.4; if (lx + w > W && lx > lw) { lx = lw; ly += 20; } s += `<rect x="${lx}" y="${ly + 5}" width="11" height="11" rx="2" fill="${c}"/>` + svgT(lx + 15, ly + 15, t, {s: 12, c: VC.mut}); lx += w; }
  const top = o.legend ? ly + 26 : 4, H = top + rows.length * rh + 4;
  rows.forEach((r, i) => {
    const y = top + i * rh, bw = W - lw - 4, tot = r.segs.reduce((a, g) => a + g.v, 0) || 1;
    if (lw) s += svgT(lw - 8, y + rh / 2 + 3, r.label, {a: 'end', s: 12.5, w: 600});
    let cx = lw;
    for (const g of r.segs) {
      const w = bw * g.v / Math.max(100, tot); if (w <= 0) continue;
      s += `<g data-tip="${xe(g.tip || '')}"><rect x="${cx}" y="${y + 3}" width="${Math.max(0.5, w - 2)}" height="${rh - 8}" rx="2" fill="${g.c}"/>`;
      if (g.t && w > g.t.length * 6.4 + 8) s += svgT(cx + 5, y + rh / 2 + 3, g.t, {s: 12, w: 600, c: g.dark ? VC.ink : '#fff'});
      s += '</g>'; cx += w;
    }
  });
  return svgWrap(W, H, s, o.label || 'Stacked bar');
}

// two-line chart over seasons
function lines2(xl, series, o = {}) {
  const W = o.W || 600, H = o.H || 200, ml = 38, mr = 110, mt = 12, mb = 26;
  const mx = Math.max(...series.flatMap(s => s.v)) * 1.1, x = i => ml + (W - ml - mr) * i / (xl.length - 1), y = v => H - mb - (H - mt - mb) * v / mx;
  let s = '';
  for (const t of d3.ticks(0, mx, 4)) s += `<line x1="${ml}" x2="${W - mr}" y1="${y(t)}" y2="${y(t)}" stroke="${VC.grid}"/>` + svgT(ml - 6, y(t) + 4, t + '%', {a: 'end', s: 12, c: VC.mut});
  xl.forEach((l, i) => { if (i % 2 === 0 || i === xl.length - 1) s += svgT(x(i), H - 8, l, {a: 'middle', s: 12, c: VC.mut}); });
  const ends = series.map(sr => ({sr, y: y(sr.v[sr.v.length - 1])})).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;
  for (const sr of series) {
    s += `<path d="${sr.v.map((v, i) => (i ? 'L' : 'M') + x(i) + ',' + y(v)).join('')}" fill="none" stroke="${sr.c}" stroke-width="2"/>`;
    sr.v.forEach((v, i) => { s += `<g data-tip="${xe(`${sr.n}, ${xl[i]}: ${v}%`)}"><circle cx="${x(i)}" cy="${y(v)}" r="9" fill="transparent"/><circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${sr.c}" stroke="#fff" stroke-width="2"/></g>`; });
  }
  for (const e of ends) s += svgT(W - mr + 8, e.y + 4, `${e.sr.n} ${e.sr.v[e.sr.v.length - 1]}%`, {s: 12, w: 600, c: TXC(e.sr.c)});
  return svgWrap(W, H, s, o.label || 'Line chart');
}

// rank grid: rows of states, columns of categories, cells shaded by rank (1 darkest)
const RANK_COLS = [['all', 'All minutes'], ['isl', 'ISL'], ['il', 'I-League'], ['isl_deb', 'ISL debuts'], ['il_deb', 'I-League debuts'], ['sr', 'Senior'], ['u23', 'U-23'], ['u20', 'U-20'], ['u17', 'U-17']];
const rankFill = r => r == null ? null : r <= 1 ? SEQ[0] : r <= 3 ? SEQ[1] : r <= 5 ? SEQ[2] : r <= 10 ? SEQ[3] : SEQ[4];
function rankGrid(sts, o = {}) {
  const W = o.W || 600, lw = 128, cw = (W - lw) / RANK_COLS.length, rh = 28, top = 38, H = top + sts.length * rh + 4;
  let s = '';
  RANK_COLS.forEach(([, l], j) => { const words = l.split(' '); words.forEach((w, k) => { s += svgT(lw + j * cw + cw / 2, 14 + k * 13 + (words.length === 1 ? 6 : 0), w, {a: 'middle', s: 12, c: VC.mut}); }); });
  sts.forEach((st, i) => {
    const r = FB.st[st] || {}, y = top + i * rh;
    s += svgT(lw - 8, y + rh / 2 + 4, ST.get(st).name, {a: 'end', s: 12.5, w: 600});
    RANK_COLS.forEach(([k, l], j) => {
      const v = r[k], f = v ? rankFill(v[2]) : null, x = lw + j * cw;
      s += `<g data-tip="${xe(v ? `${ST.get(st).name}, ${l}: ${ordn(v[2])} in India, ${p1(v[0])} of minutes${v[1] ? `, ${v[1]} players` : ''}` : `${ST.get(st).name}, ${l}: not in the report's top 10`)}">`;
      s += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${cw - 3}" height="${rh - 3}" rx="3" fill="${f || VC.track}"/>`;
      s += svgT(x + cw / 2, y + rh / 2 + 4, v ? ordn(v[2]) : '–', {a: 'middle', s: 12, w: v ? 700 : 400, c: !v ? '#9A9384' : v[2] <= 5 ? '#fff' : VC.ink});
      s += '</g>';
    });
  });
  return svgWrap(W, H, s, 'State ranks by category');
}
const rankKey = () => `<div class="rkey">Rank in India: ${[['1st', SEQ[0]], ['2nd–3rd', SEQ[1]], ['4th–5th', SEQ[2]], ['6th–10th', SEQ[3]], ['lower', SEQ[4]]].map(([t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}<span><i style="background:${VC.track}"></i>not listed</span></div>`;

const tiles = ts => `<div class="tiles">${ts.map(([v, l, n]) => `<div class="tile"><b>${v}</b><span>${l}</span>${n ? `<small>${n}</small>` : ''}</div>`).join('')}</div>`;
// each chart title carries a small section icon, chosen from what the chart is about
const VIZ_IC = [[/where .*(come from|grew up)/i, 'pin'], [/rank|national teams/i, 'trophy'], [/which league|minutes are in/i, 'ball'], [/clubs?/i, 'groups'], [/by age|children|playing now/i, 'people'], [/games|matches/i, 'ball'], [/district/i, 'pin'], [/share of people|states/i, 'map']];
const vizIc = t => (VIZ_IC.find(([re]) => re.test(t)) || [, 'chart'])[1];
const viz = (title, svg, note, ic) => `<figure class="viz"><figcaption>${ico(ic || vizIc(title), 'hic')}${title}</figcaption>${svg}${note ? `<p class="vnote">${note}</p>` : ''}</figure>`;

// state names as printed in the reports -> state ids
const stByName = n => { if (n === 'Greater Mumbai') return 27; const k = norm(n); for (const [id, s] of ST) if (norm(s.name) === k || norm(s.name).replace(/ and /g, ' ') === k.replace(/ and /g, ' ')) return id; return null; };
const NESET = new Set(NE);

/* ---------- what the panel is about ---------- */
function repScope() {
  if (S.view === 'explore') { const sc = scope(); return {kind: X.area === 'india' ? 'india' : 'area', name: sc.name, dIds: sc.dIds}; }
  if (S.sel && S.sel.startsWith('d:')) { const id = +S.sel.slice(2); return {kind: 'district', id, name: D.get(id).name + ', ' + ST.get(D.get(id).st).name, dIds: [id]}; }
  if (S.focus != null) return {kind: 'state', id: S.focus, name: ST.get(S.focus).name, dIds: distsOf.get(S.focus) || []};
  const sg = spotGroups();
  if (sg) { const ids = POP.districts.filter(d => inSpot(d.id, sg)).map(d => d.id); return {kind: 'area', name: S.spot === 'all' ? 'My groups' : S.groups.find(g => g.id === S.spot).name, dIds: ids}; }
  return {kind: 'india', name: 'All India', dIds: POP.districts.map(d => d.id)};
}

function clusterCard(name, f) {
  const k = FB.clusters[name]; if (!k) return '';
  const inArea = new Set(f ? f.es.map(e => e.n.toLowerCase()) : []);
  let h = `<div class="ccard"><h4>${ico('pin', 'hic')}${esc(name)} <small>cluster · report A p.${k.page}</small></h4>`;
  h += tiles([
    [k.pop_m != null ? `${k.pop_m} m` : '–', 'people', k.pop_pct != null ? `${k.pop_pct}% of India` : 'not usable as printed'],
    [`${k.reserve[0]}%`, 'of reserve-team minutes in the development league', `rank ${k.reserve[1]}`],
    [`${k.local}%`, `local talent fielded by ${esc(k.local_of)}`, ''],
    k.champ ? [`${k.champ[0]}%`, 'of development-league championship minutes', `rank ${k.champ[1]}`] : null,
  ].filter(Boolean));
  if (k.top5) h += viz('Where its professionals come from: share of the state\'s ISL and I-League minutes', hbars(k.top5.map(([n, pl, pro, stm, ip]) => ({label: n, a: stm, vl: `${p1(stm)} · ${pl} players`, hi: inArea.has(n.toLowerCase()),
    tip: `${n}: ${pl} players; ${p1(stm)} of the state's minutes${pro != null ? `; ${p1(pro)} of all Indian pro minutes` : ''}; ${ip}% of India's people`})), {lw: 140, vw: 120, label: `${name}: top districts`}), 'Each row: share of the state\'s professional minutes, and players counted, 2014-15 to 2024-25.');
  if (k.split) h += viz('Which league those minutes are in', stack100([{label: '', segs: [{v: k.split[1], c: VC.a, t: `ISL ${k.split[1]}%`, tip: `ISL: ${k.split[1]}%`}, {v: k.split[0], c: VC.b, t: `I-League ${k.split[0]}%`, tip: `I-League: ${k.split[0]}%`}]}], {lw: 0, rh: 34, label: 'League split'}));
  h += viz('National teams: share of India\'s minutes, by team', hbars(['sr', 'u23', 'u20', 'u17'].map(t => { const v = k.nt[t]; return {label: {sr: 'Senior', u23: 'Under-23', u20: 'Under-20', u17: 'Under-17'}[t], a: v[1], vl: `${p1(v[1])} · ${ordn(v[2])}`, hi: v[2] <= 3, tip: `${v[0]} players, ${p1(v[1])} of minutes, ${ordn(v[2])} of the states`}; }), {lw: 110, vw: 90, label: `${name}: national teams`}), 'Bold, darker bars: top three in India.');
  if (k.trend) h += viz('Share of Indian players\' minutes, season by season', lines2(FB.seasons, [{n: 'ISL', v: k.trend.isl, c: VC.a}, {n: 'I-League', v: k.trend.il, c: VC.b}], {label: `${name}: by season`}), 'Report A appendix.');
  if (k.age) { const top = Math.max(...k.age.v.map(([, v]) => v)); h += viz(`Who is playing now: ${esc(k.age.state)} players' minutes by age, 2024-25`, hbars(k.age.v.map(([a, v]) => ({label: a, a: v, c: VC.a, hi: v === top, vl: `${v}%`, tip: `${a}: ${v}% of minutes`})), {lw: 110, vw: 60, max: 100, label: 'Minutes by age'}), 'Youngest at the top. Bars on a scale of 100%, so they add up to the whole.'); }
  if (k.clubs) h += viz('Clubs that recruited its players: share of the state\'s minutes', hbars(k.clubs.slice(0, 10).map(([c, loc, lvl, se, pl, stm, cm]) => ({label: c + (loc ? ' (local)' : ''), a: stm, c: loc ? VC.a : '#84b9f3', hi: !!loc, vl: `${p1(stm)}`,
    tip: `${c} (${lvl}): ${pl} players over ${se} seasons; ${p1(stm)} of the state's minutes; they were ${p1(cm)} of the club's minutes`})), {lw: 150, label: `${name}: clubs`}), 'Dark bars: the region\'s own clubs. Top 10 of 15 in the report.');
  if (k.flag) h += `<p class="vnote">${esc(k.flag)}</p>`;
  return h + '</div>';
}

function clubsViz(home) {
  const cl = FB.neclubs.filter(c => !home || home.has(c.home)); if (!cl.length) return '';
  const rows = cl.map(c => ({label: c.club, segs: [...c.s.map(([n, pl, v]) => { const id = stByName(n), t = id === c.home ? 0 : NESET.has(id) ? 1 : 2; return {v, c: [VC.a, VC.c, VC.b][t], t: v >= 9 ? `${n.replace('Greater ', '')} ${Math.round(v)}%` : '', tip: `${c.club}: ${n}, ${pl} player${pl > 1 ? 's' : ''}, ${p1(v)} of the club's minutes`, k: t}; }).sort((a, b) => a.k - b.k || b.v - a.v)]}));
  return viz('Northeast clubs: where their Indian players grew up (share of club minutes)', stack100(rows, {lw: 130, legend: [[VC.a, 'Club\'s own state'], [VC.c, 'Other Northeast states'], [VC.b, 'Rest of India']], label: 'Northeast clubs by players\' home state'}),
    'Report B appendix, ISL and I-League 2014-15 to 2022-23. Hover a segment for the state and players.');
}

function repHTML(rs) {
  const f = fbScope(rs.dIds), sts = [...new Set(rs.dIds.map(id => D.get(id).st))], india = rs.kind === 'india';
  const ds = new Set(rs.dIds), peop = sts.reduce((a, st) => { const all = distsOf.get(st) || []; return a + (all.every(id => ds.has(id)) ? ST.get(st).p11 : all.filter(id => ds.has(id)).reduce((b, id) => b + (D.get(id).p11 || 0), 0)); }, 0);
  const share = 100 * peop / META.india_2011;
  let h = '';
  // at a glance
  if (india) {
    h += tiles([[`${FB.headline.pro_top35}%`, 'of ISL and I-League minutes by Indian players', `from 35 districts with ${FB.headline.pro_top35_pop}% of India's people`],
      [`${FB.headline.rfdl_top35}%`, 'of development-league minutes', 'from the top 35 districts of the next generation'],
      [`${FB.top7.pop}%`, 'of India\'s people live in the top 7 football states', 'and give 72% to 82% of the minutes in every category']]);
    const cats = [['isl', 'ISL'], ['il', 'I-League'], ['sr', 'Senior team'], ['u23', 'Under-23'], ['u20', 'Under-20'], ['u17', 'Under-17']];
    h += viz('The top 7 states against their share of people', hbars([{label: 'Share of people', a: FB.top7.pop, c: '#9A9384'}, ...cats.map(([k, l]) => ({label: l, a: FB.top7[k], hi: true, tip: `${l}: ${FB.top7[k]}% of minutes from the top 7 states`}))], {lw: 120, max: 100, label: 'Top 7 states share'}),
      'Mizoram, West Bengal, Manipur, Punjab, Greater Mumbai, Kerala and Goa. Report B p.21.');
  } else if (f.pro.length || f.rf.length) {
    const pro = f.pro.reduce((a, e) => a + e.pro, 0), rf = f.rf.reduce((a, e) => a + e.rfdl, 0);
    h += tiles([[p1(pro), 'of ISL and I-League minutes by Indian players', `from ${f.pro.length} district${f.pro.length === 1 ? '' : 's'} here`],
      [p1(share), 'of India\'s people live here', share > 0 && pro ? `${Math.round(pro / share)} times its share` : ''],
      [p1(rf), 'of development-league minutes', `${f.rf.length} district${f.rf.length === 1 ? '' : 's'} in the next generation's top 35`]]);
  } else h += `<p class="note">No district here is in either report's top 35${sts.some(st => FB.st[st]) ? '' : ', and no state here is in the reports\' top 10'}. The panels below show the nearest clusters and the national picture.</p>`;

  // district card
  if (rs.kind === 'district') {
    const e = FB_BY_D.get(rs.id), r = fbRole(rs.id);
    h += `<div class="ccard"><h4>${ico('target', 'hic')}${esc(D.get(rs.id).name)} <span class="role r-${r}">${ROLE[r][0]}</span></h4><p class="note">${ROLE[r][1]}</p>`;
    if (e && (e.pro != null || e.rfdl != null)) h += tiles([[p1(e.pro), 'of pro minutes', e.pro != null ? `${ordn(FB_ORD.get(e))} of India's districts` : 'not in the top 35'], [p1(e.rfdl), 'of development-league minutes', e.rfdl != null ? `${ordn(FB_ORD_R.get(e))}` : 'not in the top 35'], [e.pl || '–', 'professional players counted', e.ds.length > 1 ? `the report counts ${esc(e.n)} as one place` : '']]);
    h += '</div>';
  }
  // districts: pros vs next generation
  const es = india ? [...FB.d].filter(e => e.pro != null || e.rfdl != null).sort((a, b) => (b.pro || 0) - (a.pro || 0)).slice(0, 20) : [...f.es].filter(e => e.pro != null || e.rfdl != null).sort((a, b) => (b.pro ?? -1) - (a.pro ?? -1) || (b.rfdl || 0) - (a.rfdl || 0));
  if (es.length) h += viz(india ? 'Top 20 districts: professionals now and the next generation' : 'Its districts: professionals now and the next generation',
    hbars(es.map(e => ({label: e.n, a: e.pro, b: e.rfdl, vl: e.pro != null ? p1(e.pro) : `${p1(e.rfdl)}*`, hi: rs.kind === 'district' && e === FB_BY_D.get(rs.id),
      tip: `${e.n}: ${e.pro != null ? `${p1(e.pro)} of ISL and I-League minutes (${ordn(FB_ORD.get(e))})` : 'not in the pro top 35'}; ${e.rfdl != null ? `${p1(e.rfdl)} of development-league minutes (${ordn(FB_ORD_R.get(e))})` : 'not in the development-league top 35'}`})),
      {dots: true, lw: 150, legend: [[VC.a, 'Professionals, 2014-25'], [VC.b, 'Next generation, RFDL 2022-25', 'd']], label: 'Districts, professionals and next generation'}),
    'A diamond to the right of the dot: more young players coming through than professionals today. * development league only.');
  // state ranks
  const rsts = (india ? Object.keys(FB.st).map(Number) : sts.filter(st => FB.st[st])).sort((a, b) => ((FB.st[a].all || [0, 0, 99])[2]) - ((FB.st[b].all || [0, 0, 99])[2]));
  if (rsts.length) h += viz('States: rank in India in each category', rankGrid(rsts), 'Report B, ISL and I-League 2014-15 to 2022-23 and national teams. Hover a cell for the share and players.') + rankKey();
  // clusters and solo districts
  const cls = india ? Object.keys(FB.clusters) : [...new Set(f.es.map(e => e.cl).filter(c => c && FB.clusters[c]))];
  for (const c of (india ? cls.slice(0, 2) : cls)) h += clusterCard(c, f);
  if (india && cls.length > 2) h += `<p class="note">The other clusters (${andList(cls.slice(2).map(esc))}) open when you choose their state.</p>`;
  const solo = FB.solo.filter(([stn, dn]) => india || sts.includes(stByName(stn)));
  if (solo.length) h += viz('Standalone talent districts outside the 7 clusters: which league their minutes are in', stack100(solo.map(([stn, dn, rk, pc, il, isl]) => ({label: dn, segs: [{v: isl, c: VC.a, t: `ISL ${isl}%`, tip: `${dn} (${stn}): ${ordn(rk)} district in India, ${pc}% of pro minutes; ISL ${isl}%`}, {v: il, c: VC.b, t: `I-League ${il}%`, tip: `${dn}: I-League ${il}%`}]})), {lw: 130, label: 'Standalone districts'}), 'Report A p.27.');
  // clubs
  const home = india ? null : new Set(sts.filter(st => NESET.has(st)));
  if (india || home.size) h += clubsViz(india ? null : home);
  h += `<p class="cav">From two reports by ${esc(FB.sources.by)}: “${esc(FB.sources.A.title)}” (A) and “${esc(FB.sources.B.title)}” (B). Every figure in this panel comes from his work, with thanks. ${esc(FB.sources.note)}</p>`;
  return h;
}

function renderRep() {
  const el = $('#rep'); if (!el || el.hidden) return;
  const rs = repScope(), key = S.view + '|' + rs.kind + '|' + rs.name + '|' + rs.dIds.length;
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  $('#repH').innerHTML = ico('ball', 'hic') + esc(rs.name);
  $('#repB').innerHTML = repHTML(rs);
}
function openRep(on = true) { const el = $('#rep'); el.hidden = !on; el.dataset.key = ''; document.body.classList.toggle('repon', on); const t = $('#repT'); if (t) t.setAttribute('aria-pressed', String(on)); el.style.top = document.querySelector('header').offsetHeight + 'px'; if (on) { renderRep(); el.focus(); } }
document.addEventListener('click', e => { const b = e.target.closest('[data-act="rep"]'); if (b) { e.preventDefault(); openRep(b.id === 'repT' ? $('#rep').hidden : true); } });
$('#repX').onclick = () => openRep(false);
// hover notes on chart marks
document.addEventListener('mousemove', e => { const g = e.target.closest && e.target.closest('svg.vz [data-tip]'); if (g && g.dataset.tip) xTip(e, esc(g.dataset.tip)); else if (e.target.closest && e.target.closest('svg.vz')) xTip(e, null); });
document.addEventListener('mouseout', e => { if (e.target.closest && e.target.closest('svg.vz') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('svg.vz'))) xTip(e, null); });
