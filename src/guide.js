/* ---------- Sign-in, guided tour and feedback ----------
   Settings in one place. users: one account for now; add more entries later.
   h is the SHA-256 (hex) of "name:password", in lower case. */
const KBU = {
  org: 'KBU',
  mark: /*KBU_MARK*/'', // the mountains alone, for small places; from assets/kbu-mark.png
  contact: '', // the address feedback goes to; empty means "download the feedback file and send it to us"
  users: [{u: 'kbu', h: 'ad4e0d0a275140a43dc567ad8a0d7a1ef9f15cfc18186faccb5833cc46d8165d', name: 'KBU'}],
};
const kbuLogo = (h = 18) => `<span class="kbu" title="${esc(KBU.org)}: Khangchendzonga Buddhist University">${KBU.mark ? `<img src="${KBU.mark}" alt="" height="${h}">` : ''}<b>${esc(KBU.org)}</b></span>`;
const poweredBy = () => `<p class="pwr">Powered by ${kbuLogo()}</p>`;

/* ---------- sign in ---------- */
const USER_KEY = 'pitchmap.user';
async function sha256(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const curUser = () => { try { const o = JSON.parse(localStorage.getItem(USER_KEY)); return KBU.users.find(u => u.u === o.u && u.h === o.h) || null; } catch { return null; } };
function gate() {
  const u = curUser();
  document.body.classList.toggle('locked', !u);
  $('#gate').hidden = !!u;
  $('#who').textContent = u ? 'Signed in as ' + u.name : ''; $('#ava').textContent = u ? u.name.slice(0, 1).toUpperCase() : '';
  $('#gatePw').value = '';
  if (!u) setTimeout(() => $('#gateU').focus(), 50);
  return u;
}
$('#gateF').addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('#gateU').value.trim().toLowerCase(), pw = $('#gatePw').value;
  const h = await sha256(name + ':' + pw), u = KBU.users.find(x => x.u === name && x.h === h);
  if (!u) { $('#gateMsg').textContent = 'That name and password do not match. Check them and try again.'; $('#gateCard').classList.remove('shake'); void $('#gateCard').offsetWidth; $('#gateCard').classList.add('shake'); return; }
  localStorage.setItem(USER_KEY, JSON.stringify({u: u.u, h: u.h, t: Date.now()})); $('#gateMsg').textContent = '';
  gate(); const go = () => { if (!tourState().done && !tourState().off) setTimeout(() => tourStart(0), 300); }; if (!shInbox(go)) go();
});
$('#signOut').onclick = () => { $('#userM').open = false; localStorage.removeItem(USER_KEY); tourEnd(true); gate(); };

/* ---------- celebrations ---------- */
function confetti(ms = 1600) {
  if (REDUCE) return;
  const c = document.createElement('canvas'), W = innerWidth, H = innerHeight, k = devicePixelRatio || 1;
  c.className = 'confetti'; c.width = W * k; c.height = H * k; document.body.append(c);
  const g = c.getContext('2d'); g.scale(k, k);
  const cols = ['#F2A922', '#3446A6', '#F8F6F1', '#1A1F3D', '#7D8AD6', '#F7CE6B'];
  const P = Array.from({length: 140}, () => ({x: W / 2 + (Math.random() - 0.5) * 160, y: H * 0.42, vx: (Math.random() - 0.5) * 14, vy: -6 - Math.random() * 10, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, w: 6 + Math.random() * 6, h: 4 + Math.random() * 4, c: cols[Math.floor(Math.random() * cols.length)]}));
  const t0 = performance.now();
  const step = t => { const dt = t - t0; g.clearRect(0, 0, W, H);
    for (const p of P) { p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - dt / ms); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
    if (dt < ms) requestAnimationFrame(step); else c.remove(); };
  requestAnimationFrame(step);
}

/* ---------- the tour ---------- */
const TOUR_KEY = 'pitchmap.tour';
const tourState = () => { try { return JSON.parse(localStorage.getItem(TOUR_KEY)) || {}; } catch { return {}; } };
const saveTour = o => localStorage.setItem(TOUR_KEY, JSON.stringify({...tourState(), ...o}));
const neOpen = () => { if (S.focus == null || !SCH_ST.has(S.focus)) { setView('map'); openState(11); } };
const LEVELS = [
  {n: 'Find your way', badge: ico('compass'), done: 'You can move around India and open any state.'},
  {n: 'See the schools', badge: ico('school'), done: 'You can show government schools and read their figures.'},
  {n: 'Build a school network', badge: ico('net'), done: 'You can pick schools and join them up.'},
  {n: 'Group places', badge: ico('groups'), done: 'You can make groups of states and districts.'},
  {n: 'Explore the data', badge: ico('chart'), done: 'You can compare your groups and networks in charts.'},
  {n: 'Save and share', badge: ico('folder'), done: 'You can keep your work and share it.'},
];
let tk0 = 1;
const STEPS = [
  {l: 0, t: 'Welcome to Pitchmap', b: '<p>A map of India for planning: people, government schools and football, state by state.</p><p>This short guide shows you one thing at a time, in <b>6 levels</b>. Try each step yourself; the guide moves on when you have done it. It takes about 5 minutes.</p>', before: () => { setView('map'); }},
  {l: 0, el: '#mapwrap', t: 'This is the map', b: '<p><b>Scroll</b> (or pinch on a phone) to zoom in and out. <b>Drag</b> to move around.</p><p class="try">Try it: zoom in a little.</p>', before: () => { tk0 = T.k; }, done: () => T.k > tk0 * 1.4 || T.k < tk0 / 1.4},
  {l: 0, el: '.stpick', t: 'Go to a state', b: '<p>Pick a state from this list, or click a state on the map. The arrows step to the next state.</p><p class="try">Try it: choose any state.</p>', done: () => S.focus != null},
  {l: 0, el: '#info', t: 'Everything about this place', b: '<p>This panel shows the place you are looking at: its people, schools, football and children by age.</p><p>Click a heading to open it, and again to close it. Click a district on the map to see the same for the district.</p>'},
  {l: 1, el: '.chip[data-lay="sch"]', t: 'Turn on the schools', b: '<p>The <b>Show</b> buttons choose what is on the map. Orange with a tick means on.</p><p class="try">Try it: click <b>Schools</b>.</p>', before: neOpen, done: () => !!S.lay.sch},
  {l: 1, el: '#schkey', t: 'The schools key', b: '<p>Each shape is a stage of school, from primary to higher secondary. Click a stage to hide or show it.</p><p><b>Showing schools in</b> picks the states or districts to show.</p>'},
  {l: 1, el: '#mapwrap', t: 'Point at a school', b: '<p>Hold the mouse over any school (or tap it on a phone, then look at the box that appears) to see its children, boys and girls, teachers and the nearest school.</p><p>Zoom in to see more of them.</p>'},
  {l: 2, el: '#netFind', t: 'Pick schools', b: '<p>A <b>school network</b> is a set of schools you choose: the schools one coach could serve, say.</p><p>Click schools on the map to add them, or type a school\'s name here.</p><p class="try">Try it: add two schools.</p>', before: () => { if (!S.lay.sch) { S.lay = {...S.lay, sch: 1}; update(); } }, done: () => S.nets.some(n => n.codes.length >= 2)},
  {l: 2, el: '#nets', t: 'Join them up', b: '<p>Your network\'s card. Under <b>Join</b>, choose how lines are drawn: the shortest lines, in your order, a closed loop, or <b>My own links</b>, where each click links to the last school and clicking the first one again closes the loop.</p><p>The card adds up the children, boys, girls and teachers, and the distances.</p>'},
  {l: 2, el: '#dLine', up: 1, t: 'Straight line or by road', b: '<p>Distances can be measured straight across, or <b>by road</b> along the mapped roads. In the hills the road is often two or three times longer.</p>'},
  {l: 3, el: '#mode', up: 1, t: 'Make a group', b: '<p>A <b>group</b> is a set of states or districts, such as the districts where you plan to work.</p><p class="try">Try it: set the pointer menu to <b>Click adds to a group</b>.</p>', before: () => { setView('map'); }, done: () => S.mode === 'add'},
  {l: 3, el: '#mapwrap', t: 'Click places to add them', b: '<p>Now click a state, or a district inside an open state. It takes the group\'s colour. Click it again to take it out.</p><p class="try">Try it: add one place.</p>', done: () => S.groups.some(g => g.items.length)},
  {l: 3, el: '#groups', t: 'Your group', b: '<p>The group shows its people and children. You can rename it, change its colour, and put school networks inside it.</p><p>When you are done adding, set the pointer menu back to <b>Click opens a place</b>.</p>'},
  {l: 4, el: '.vseg', t: 'Explore the data', b: '<p><b>Explore data</b> turns the map into charts and tables for the same places.</p><p class="try">Try it: click <b>Explore data</b> (the chart icon).</p>', done: () => S.view === 'explore'},
  {l: 4, el: '.xmode', t: 'Places or schools', b: '<p><b>Places and people</b> compares states and districts. <b>Schools</b> compares your groups, networks and states school by school.</p><p class="try">Try it: click <b>Schools</b>.</p>', done: () => X.mode === 'schools'},
  {l: 4, el: '#xs .xbar', t: 'Choose what to compare', b: '<p>Tick the sets to compare, and narrow them by stage, size of school and distance. Everything below changes as you go.</p>'},
  {l: 4, el: '#xsFind', up: 1, t: 'Key findings', b: '<p>The most useful facts, worked out for you, then how each selection was made, the numbers side by side, charts, and every school in a table you can download.</p>'},
  {l: 5, el: '#projB', t: 'Keep your work', b: '<p><b>Projects</b> saves everything under a name, so you can come back to it or pass it on as a file.</p>', before: () => { setView('map'); }},
  {l: 5, el: '#snap', t: 'Save a picture', b: '<p>The <b>camera</b> saves the map as it is now, with a key, ready for a report or a message.</p>'},
  {l: 5, el: '#shareB', t: 'Invite a friend', b: '<p>The <b>share</b> button sends Pitchmap to a friend by WhatsApp, email, a link or a QR code. Choose <b>with my work</b> and the link carries your groups and networks: your friend opens them as their own copy.</p>'},
  {l: 5, el: '#undo', t: 'Nothing is lost', b: '<p>The <b>Undo</b> arrow takes back the last change, as many times as you need. Every "i" button explains the thing next to it.</p>'},
  {l: 5, el: '#helpBar', t: 'Help is always here', b: '<p>The <b>compass</b> starts this tour again. The <b>speech bubble</b> lets you tell us what worked and what did not, by text, voice note or picture.</p>'},
];
let TS_ = null; // {i, raf, timer}
function tourStart(i = 0) {
  tourEnd(true); closeInfo(); TS_ = {i: -1}; $('#tour').hidden = false; document.body.classList.add('touring'); tourGo(i);
  const loop = () => { if (!TS_) return; tourPlace(); TS_.raf = requestAnimationFrame(loop); }; loop();
}
function tourEnd(silent) {
  if (!TS_) return; cancelAnimationFrame(TS_.raf); clearInterval(TS_.timer); clearTimeout(TS_.adv); TS_ = null;
  $('#tour').hidden = true; document.body.classList.remove('touring'); $('#tourCard').className = '';
  if (!silent) note('Tour closed. It will not open by itself again: click the compass (Guide) at the top whenever you want it.');
}
function tourTarget(s) {
  if (!s || !s.el) return null; let e = document.querySelector(s.el); if (!e) return null;
  if (s.up) e = e.closest('.fld, .seg, .card, .row') || e;
  const sd = e.closest('details.secd'); if (sd && !sd.open) sd.open = true;
  const r = e.getBoundingClientRect(); return r.width && r.height ? e : null;
}
function tourGo(i, noLv) {
  if (!TS_) return; clearInterval(TS_.timer); clearTimeout(TS_.adv); TS_.cel = false;
  if (i >= STEPS.length) { tourFinish(); return; }
  const prev = TS_.i; if (!noLv && prev >= 0 && i > prev && STEPS[prev].l !== STEPS[i].l) { tourLevelUp(STEPS[prev].l, i); return; }
  TS_.i = i; const s = STEPS[i]; saveTour({at: i});
  if (s.before) s.before();
  setTimeout(() => { if (!TS_ || TS_.i !== i) return; const e = tourTarget(s); if (e) e.scrollIntoView({block: 'nearest', inline: 'nearest'}); }, 60);
  const L = LEVELS[s.l], inL = STEPS.filter(x => x.l === s.l), k = inL.indexOf(s);
  const ok = s.done && s.done();
  $('#tourCard').className = 'show'; $('#tourCard').innerHTML = `
    <div class="tlv"><span class="tbadge">${L.badge}</span><span>Level ${s.l + 1} of ${LEVELS.length} · ${esc(L.n)}</span><button class="tx" id="tourX" aria-label="Close the guide" title="Close the guide">×</button></div>
    <div class="tbar"><i style="width:${Math.round(100 * i / STEPS.length)}%"></i></div>
    <h3>${esc(s.t)}</h3>${s.b}
    <p class="tok" ${ok ? '' : 'hidden'}>${ico('check')} Well done!</p>
    <div class="tnav"><span class="tdots">${inL.map((_, j) => `<i class="${j < k ? 'd' : j === k ? 'c' : ''}"></i>`).join('')}</span><span class="sp"></span>
      ${i ? '<button class="sm" id="tourBack">Back</button>' : ''}<button class="sm pri" id="tourNext">${i === 0 ? 'Let\'s start' : s.done && !ok ? 'Skip this step' : 'Next'}</button></div>`;
  if (s.done && !ok) TS_.timer = setInterval(() => { if (!TS_ || TS_.i !== i || !s.done()) return; clearInterval(TS_.timer); $('#tourCard .tok').hidden = false; $('#tourNext').textContent = 'Next'; $('#tourCard').classList.add('pop'); TS_.adv = setTimeout(() => tourGo(i + 1), 1300); }, 250);
  setTimeout(() => { const b = $('#tourNext'); b && b.focus({preventScroll: true}); }, 30);
  tourPlace();
}
function tourPlace() {
  if (!TS_ || TS_.i < 0) return; const s = STEPS[TS_.i], e = TS_.cel ? null : tourTarget(s), hole = $('#tourHole'), card = $('#tourCard'), pad = 8;
  const W = innerWidth, H = innerHeight;
  let r = e ? e.getBoundingClientRect() : null;
  if (r) r = {left: Math.max(12, r.left - pad), top: Math.max(12, r.top - pad), right: Math.min(W - 12, r.right + pad), bottom: Math.min(H - 12, r.bottom + pad)};
  if (r && (r.right <= r.left || r.bottom <= r.top)) r = null;
  const B = $('#tour').querySelectorAll('.tb');
  if (!r) { hole.style.cssText = `left:${W / 2}px;top:${H / 2}px;width:0;height:0`; hole.classList.add('none'); B[0].style.cssText = `left:0;top:0;width:${W}px;height:${H}px`; for (let k = 1; k < 4; k++) B[k].style.cssText = 'display:none'; }
  else {
    hole.classList.remove('none'); hole.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.right - r.left}px;height:${r.bottom - r.top}px`;
    B[0].style.cssText = `left:0;top:0;width:${W}px;height:${r.top}px`; B[1].style.cssText = `left:0;top:${r.bottom}px;width:${W}px;height:${H - r.bottom}px`;
    B[2].style.cssText = `left:0;top:${r.top}px;width:${r.left}px;height:${r.bottom - r.top}px`; B[3].style.cssText = `left:${r.right}px;top:${r.top}px;width:${W - r.right}px;height:${r.bottom - r.top}px`;
  }
  const tag = $('#tourTag');
  if (!r) tag.hidden = true;
  else { const up = r.top >= 46; tag.hidden = false; tag.innerHTML = (up ? ico('arrow') : ico('arrow', 'flip')) + ' Look here'; const tw = tag.offsetWidth || 120;
    tag.style.left = Math.min(W - tw - 8, Math.max(8, (r.left + r.right) / 2 - tw / 2)) + 'px'; tag.style.top = (up ? r.top - 42 : Math.min(H - 40, r.bottom + 14)) + 'px'; }
  const cw = card.offsetWidth, ch = card.offsetHeight, m = 14; let x, y;
  if (!r || W < 640) { x = (W - cw) / 2; y = !r ? (H - ch) / 2 : (r.bottom + ch + m < H ? r.bottom + m : r.top - ch - m >= 0 ? r.top - ch - m : r.top > H - r.bottom ? m : H - ch - m); } /* no room either side: sit where more of the target stays in view */
  else if (W - r.right >= cw + m * 2) { x = r.right + m; y = Math.min(Math.max(m, r.top), H - ch - m); }
  else if (r.left >= cw + m * 2) { x = r.left - cw - m; y = Math.min(Math.max(m, r.top), H - ch - m); }
  else if (H - r.bottom >= ch + m * 2) { x = Math.min(Math.max(m, r.left), W - cw - m); y = r.bottom + m; }
  else if (r.top >= ch + m * 2) { x = Math.min(Math.max(m, r.left), W - cw - m); y = r.top - ch - m; }
  else { x = W - cw - m; y = H - ch - m; }
  card.style.left = Math.max(m, x) + 'px'; card.style.top = Math.max(m, y) + 'px';
  if (r && !tag.hidden) { const cy = Math.max(m, y), tt = parseFloat(tag.style.top); /* keep the tag off the card: just below it, pointing down at the target */
    if (tt + 34 > cy && tt < cy + ch) { tag.style.top = (cy + ch + 8) + 'px'; tag.innerHTML = ico('arrow') + ' Look here'; } }
}
function tourLevelUp(l, next) {
  const L = LEVELS[l], N = LEVELS[l + 1]; TS_.i = next - 1; TS_.cel = true; saveTour({lv: Math.max(tourState().lv || 0, l + 1)});
  const B = $('#tour').querySelectorAll('.tb'); B[0].style.cssText = `left:0;top:0;width:${innerWidth}px;height:${innerHeight}px`; for (let k = 1; k < 4; k++) B[k].style.cssText = 'display:none';
  $('#tourHole').classList.add('none');
  $('#tourCard').className = 'show cel'; $('#tourCard').innerHTML = `<div class="cbadge">${L.badge}</div><p class="clv">Level ${l + 1} of ${LEVELS.length} complete</p><h3>${esc(L.n)}: done!</h3><p>${esc(L.done)}</p>
    <div class="cprog">${LEVELS.map((x, j) => `<span class="${j <= l ? 'on' : ''}" title="${esc(x.n)}">${x.badge}</span>`).join('')}</div>
    <div class="tnav"><button class="sm" id="tourX2">Explore on my own</button><span class="sp"></span><button class="sm pri" id="tourNext">Next level: ${esc(N.n)} →</button></div>`;
  confetti(); tourPlace(); setTimeout(() => $('#tourNext').focus({preventScroll: true}), 30);
  TS_.after = next;
}
function tourFinish() {
  saveTour({done: true, lv: LEVELS.length});
  const B = $('#tour').querySelectorAll('.tb'); B[0].style.cssText = `left:0;top:0;width:${innerWidth}px;height:${innerHeight}px`; for (let k = 1; k < 4; k++) B[k].style.cssText = 'display:none';
  $('#tourHole').classList.add('none'); TS_.i = STEPS.length - 1; TS_.after = null; TS_.cel = true;
  $('#tourCard').className = 'show cel fin'; $('#tourCard').innerHTML = `<div class="cbadge">${ico('trophy')}</div><p class="clv">All ${LEVELS.length} levels complete</p><h3>You are ready to explore!</h3>
    <div class="cprog">${LEVELS.map(x => `<span class="on" title="${esc(x.n)}">${x.badge}</span>`).join('')}</div>
    <p>You know the map, the schools, networks, groups, the data page and how to save. Now try your own question: which schools could one coach reach? Where are the girls?</p>
    <p class="note">Stuck? Every <b>i</b> button explains the thing beside it, and <b>Guide</b> at the top brings this tour back.</p>
    <div class="tnav"><button class="sm" id="tourFb">Tell us how it went</button><span class="sp"></span><button class="sm pri" id="tourDone">Start exploring</button></div>${poweredBy()}`;
  confetti(2400); tourPlace(); setTimeout(() => $('#tourDone').focus({preventScroll: true}), 30);
}
$('#tour').addEventListener('click', e => {
  if (!TS_) return;
  if (e.target.closest('#tourX, #tourX2, #tourDone')) { saveTour({off: true}); tourEnd(!!e.target.closest('#tourDone')); return; }
  if (e.target.closest('#tourFb')) { saveTour({off: true}); tourEnd(true); fbOpen(); return; }
  if (e.target.closest('#tourBack')) { if (TS_.i > 0) tourGo(TS_.i - 1, true); return; }
  if (e.target.closest('#tourNext')) { if (TS_.after != null) { const n = TS_.after; TS_.after = null; tourGo(n, true); } else tourGo(TS_.i + 1); return; }
  if (e.target.classList.contains('tb')) { const c = $('#tourCard'); c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge'); }
});
document.addEventListener('keydown', e => { if (!TS_) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); saveTour({off: true}); tourEnd(); } }, true);
$('#guideB').onclick = () => { const st = tourState(); tourStart(st.done || !st.at ? 0 : Math.min(st.at, STEPS.length - 1)); };

/* ---------- feedback ---------- */
const FBK = {ease: null, friendly: null, shots: [], voice: null, rec: null, chunks: [], t0: 0, tick: 0};
const EASE = [['😖', 'Very hard'], ['😕', 'Hard'], ['😐', 'OK'], ['🙂', 'Easy'], ['🤩', 'Very easy']];
const FRIEND = [['🥶', 'Cold'], ['😶', 'Meh'], ['🙂', 'Fine'], ['😊', 'Friendly'], ['🤗', 'Loved it']];
const EASE_SAY = ['Sorry! Tell us where you got stuck.', 'Thanks for saying so: what was hardest?', 'Good to know. What would make it easier?', 'Glad to hear it!', 'Brilliant, thank you!'];
const FRIEND_SAY = ['Brr. Help us warm it up.', 'Fair. What felt off?', 'Thanks!', 'Lovely!', 'That made our day!'];
function fbOpen() {
  closeInfo(); FBK.ease = FBK.friendly = null;
  const face = (k, set) => set.map(([e, l], i) => `<button type="button" class="face" data-${k}="${i}" aria-pressed="false" title="${esc(l)}"><span>${e}</span><small>${esc(l)}</small></button>`).join('');
  $('#fbBody').innerHTML = `
    <h2>Tell us what you think</h2><p class="note" style="margin-top:0">Two taps, then anything you would like to add: text, a voice note or a picture.</p>
    <fieldset><legend>How easy was Pitchmap to use?</legend><div class="faces">${face('ease', EASE)}</div><p class="fsay" id="fbEaseSay"></p></fieldset>
    <fieldset><legend>How friendly does it feel?</legend><div class="faces">${face('fr', FRIEND)}</div><p class="fsay" id="fbFrSay"></p></fieldset>
    <label for="fbTxt" class="fl2">What worked? What got in the way? Any ideas?</label><textarea id="fbTxt" rows="4" placeholder="Type here (optional)"></textarea>
    <div class="fbrow"><span class="fl2">Voice note</span><button type="button" class="sm" id="fbRec">${ico('mic')} Record</button><span id="fbRecT" class="note" style="margin:0"></span><span id="fbVoice"></span></div>
    <div class="fbrow"><span class="fl2">Pictures</span><button type="button" class="sm" id="fbShot">${ico('camera')} Add the map as it is now</button><label class="sm filebtn">${ico('image')} Attach a picture<input type="file" id="fbFile" accept="image/*" multiple hidden></label><span class="note" style="margin:0">or paste one here (Ctrl+V)</span></div>
    <div id="fbShots" class="shots"></div>
    <div class="fbrow"><label for="fbName" class="fl2">Your name</label><input id="fbName" type="text" placeholder="Optional"><label for="fbMail" class="fl2">Email</label><input id="fbMail" type="email" placeholder="Optional, if you want a reply"></div>
    <div class="fbrow" style="margin-top:12px"><button type="button" class="sm pri" id="fbSend">${KBU.contact ? 'Send to us' : 'Save my feedback'}</button><span id="fbMsg" class="note" style="margin:0"></span></div>
    <h3 style="margin-top:18px">Contact us</h3>
    <p class="note" style="margin-top:2px">${KBU.contact ? `Questions, ideas or problems: write to <a href="mailto:${esc(KBU.contact)}">${esc(KBU.contact)}</a>. We read every message.` : 'Your feedback is saved as one file with your text, ratings, voice note and pictures. Send it to the person who shared Pitchmap with you.'}</p>
    ${poweredBy()}`;
  fbShots(); $('#fbDlg').hidden = false; document.body.classList.add('fbopen'); setTimeout(() => $('#fbDlg .face').focus(), 30);
}
function fbClose() { if (FBK.rec && FBK.rec.state === 'recording') FBK.rec.stop(); $('#fbDlg').hidden = true; document.body.classList.remove('fbopen'); }
function fbShots() {
  $('#fbShots').innerHTML = FBK.shots.map((s, i) => `<span class="shot"><img src="${s}" alt="Picture ${i + 1}"><button type="button" data-shx="${i}" aria-label="Remove this picture">×</button></span>`).join('');
  $('#fbVoice').innerHTML = FBK.voice ? `<audio controls src="${FBK.voice}"></audio><button type="button" class="sm" id="fbVx" aria-label="Delete the voice note">Delete</button>` : '';
}
const readImg = f => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
async function fbRec() {
  if (FBK.rec && FBK.rec.state === 'recording') { FBK.rec.stop(); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { $('#fbRecT').textContent = 'This browser cannot record. Type instead, or send a voice note from your phone.'; return; }
  let st; try { st = await navigator.mediaDevices.getUserMedia({audio: true}); } catch { $('#fbRecT').textContent = 'No microphone, or permission was not given.'; return; }
  FBK.chunks = []; FBK.rec = new MediaRecorder(st); FBK.rec.ondataavailable = e => e.data.size && FBK.chunks.push(e.data);
  FBK.rec.onstop = async () => { st.getTracks().forEach(t => t.stop()); clearInterval(FBK.tick); $('#fbRec').innerHTML = ico('mic') + ' Record again'; $('#fbRec').classList.remove('rec');
    const b = new Blob(FBK.chunks, {type: FBK.rec.mimeType || 'audio/webm'}); FBK.voice = await readImg(b); $('#fbRecT').textContent = ''; fbShots(); };
  FBK.rec.start(); FBK.t0 = Date.now(); $('#fbRec').textContent = 'Stop recording'; $('#fbRec').classList.add('rec');
  FBK.tick = setInterval(() => { const s = Math.round((Date.now() - FBK.t0) / 1000); $('#fbRecT').textContent = `Recording… ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} (up to 2 minutes)`; if (s >= 120) FBK.rec.stop(); }, 250);
}
function fbFile() { // one HTML file with everything in it, easy to attach to an email or a message
  const d = new Date(), when = d.toLocaleString(), name = $('#fbName').value.trim(), mail = $('#fbMail').value.trim(), txt = $('#fbTxt').value.trim();
  const where = `${S.view === 'explore' ? 'Explore data' : 'Map'}${S.focus != null ? ', ' + ST.get(S.focus).name : ''}`;
  const html = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Pitchmap feedback ${esc(when)}</title><body style="font:16px/1.5 system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#1A1F3D">
<h1>Pitchmap feedback</h1><p><b>When:</b> ${esc(when)}<br><b>From:</b> ${esc(name || 'not given')}${mail ? ' &lt;' + esc(mail) + '&gt;' : ''}<br><b>Signed in as:</b> ${esc((curUser() || {}).name || '')}<br><b>Was on:</b> ${esc(where)}</p>
<p><b>How easy:</b> ${FBK.ease != null ? EASE[FBK.ease].join(' ') + ` (${FBK.ease + 1} of 5)` : 'not rated'}<br><b>How friendly:</b> ${FBK.friendly != null ? FRIEND[FBK.friendly].join(' ') + ` (${FBK.friendly + 1} of 5)` : 'not rated'}</p>
<h2>Comments</h2><p style="white-space:pre-wrap">${esc(txt || '(none)')}</p>
${FBK.voice ? `<h2>Voice note</h2><audio controls src="${FBK.voice}"></audio>` : ''}
${FBK.shots.length ? `<h2>Pictures</h2>${FBK.shots.map(s => `<p><img src="${s}" style="max-width:100%;border:1px solid #ccc"></p>`).join('')}` : ''}
<p style="color:#666;font-size:13px">Powered by ${esc(KBU.org)}</p></body></html>`;
  const fn = `pitchmap-feedback-${d.toISOString().slice(0, 16).replace(/[:T]/g, '-')}.html`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], {type: 'text/html'})); a.download = fn; document.body.append(a); a.click(); a.remove();
  const log = JSON.parse(localStorage.getItem('pitchmap.feedback') || '[]'); log.push({t: d.toISOString(), ease: FBK.ease, friendly: FBK.friendly, txt, name, mail}); localStorage.setItem('pitchmap.feedback', JSON.stringify(log.slice(-50)));
  return {fn, txt, name, where};
}
$('#fbDlg').addEventListener('click', async e => {
  if (e.target.id === 'fbDlg' || e.target.closest('#fbX')) { fbClose(); return; }
  const f = e.target.closest('[data-ease], [data-fr]');
  if (f) { const k = f.dataset.ease != null ? 'ease' : 'fr', v = +(f.dataset.ease ?? f.dataset.fr); if (k === 'ease') FBK.ease = v; else FBK.friendly = v;
    f.parentNode.querySelectorAll('.face').forEach(b => { const on = b === f; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $(k === 'ease' ? '#fbEaseSay' : '#fbFrSay').textContent = (k === 'ease' ? EASE_SAY : FRIEND_SAY)[v]; if (v === 4) confetti(900); return; }
  if (e.target.closest('#fbRec')) { fbRec(); return; }
  if (e.target.closest('#fbVx')) { FBK.voice = null; fbShots(); return; }
  if (e.target.closest('#fbShot')) { draw(performance.now()); $('#map').toBlob(async b => { if (b) { FBK.shots.push(await readImg(b)); fbShots(); } else $('#fbMsg').textContent = 'Could not take the picture: open the map first.'; }); return; }
  const x = e.target.closest('[data-shx]'); if (x) { FBK.shots.splice(+x.dataset.shx, 1); fbShots(); return; }
  if (e.target.closest('#fbSend')) {
    if (FBK.ease == null && FBK.friendly == null && !$('#fbTxt').value.trim() && !FBK.voice && !FBK.shots.length) { $('#fbMsg').textContent = 'Tap a face or write a line first.'; return; }
    const r = fbFile();
    if (KBU.contact) { const body = `Ease: ${FBK.ease != null ? FBK.ease + 1 : '-'} of 5, friendly: ${FBK.friendly != null ? FBK.friendly + 1 : '-'} of 5\nWas on: ${r.where}\n\n${r.txt}\n\n(Please attach ${r.fn} from your downloads: it has the voice note and pictures.)`;
      location.href = `mailto:${encodeURIComponent(KBU.contact)}?subject=${encodeURIComponent('Pitchmap feedback' + (r.name ? ' from ' + r.name : ''))}&body=${encodeURIComponent(body)}`; }
    $('#fbBody').innerHTML = `<div class="fbthx"><div class="cbadge">${ico('heart')}</div><h2>Thank you!</h2><p>Your feedback is saved as <b>${esc(r.fn)}</b> in your downloads${KBU.contact ? `. Your email app should open: attach that file and press send` : `: send that file to us`}.</p><p class="note">Every note helps us make Pitchmap easier.</p><button class="sm pri" id="fbX">Back to the map</button>${poweredBy()}</div>`;
    FBK.shots = []; FBK.voice = null; confetti(); return; }
});
$('#fbDlg').addEventListener('change', async e => { if (e.target.id === 'fbFile') { for (const f of e.target.files) if (f.type.startsWith('image/')) FBK.shots.push(await readImg(f)); e.target.value = ''; fbShots(); } });
document.addEventListener('paste', async e => { if ($('#fbDlg').hidden) return; for (const it of e.clipboardData.items) if (it.type.startsWith('image/')) { FBK.shots.push(await readImg(it.getAsFile())); fbShots(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#fbDlg').hidden) { e.stopImmediatePropagation(); fbClose(); } }, true);
$('#fbB').onclick = fbOpen;
$('#pwr').innerHTML = 'Powered by ' + kbuLogo(); $('#gatePwr').innerHTML = 'Powered by ' + kbuLogo();

/* start: sign in first, then the tour the first time */
setTimeout(() => { if (gate() && !tourState().done && !tourState().off) tourStart(tourState().at || 0); }, 400);
