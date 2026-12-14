/* ---------- Share and invite: a link to Pitchmap, optionally carrying your work ---------- */
const SH_INV = 'pitchmap.invites', SH_ME = 'pitchmap.myname', SH_IN = 'pitchmap.inbox';
const SH = {work: null, link: '', busy: false};
const shBase = () => location.href.split(/[?#]/)[0];
const b64u = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
async function shPack(o) {
  const raw = new TextEncoder().encode(JSON.stringify(o));
  if (typeof CompressionStream === 'undefined') return 'j' + b64u(raw);
  const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  return z.length < raw.length ? 'z' + b64u(z) : 'j' + b64u(raw);
}
async function shUnpack(t) {
  const kind = t[0], u = unb64u(t.slice(1));
  const raw = kind === 'z' ? new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : u;
  if (raw.length > 400000) throw new Error('too big');
  return JSON.parse(new TextDecoder().decode(raw));
}
/* Short links (v2): only what differs from a fresh start, schools as small numbers instead of 11-digit codes */
const SHK = {view: 'v', cmap: 'c', combo: 'k', data: 'D', mode: 'm', names: 'N', lay: 'l', schL: 'L', distLines: 'dl', numfmt: 'nf', sortI: 'si', sortS: 'ss', unit: 'u', netNames: 'nn', dist: 'di', folds: 'fo'};
const SHK_R = Object.fromEntries(Object.entries(SHK).map(([a, b]) => [b, a]));
const shSame = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
const shCol = c => { const i = PAL.indexOf(c), j = NET_PAL.indexOf(c); return i >= 0 ? i : j >= 0 ? -1 - j : c; };
const shColR = (c, pal) => typeof c === 'number' ? (c >= 0 ? PAL[c] : NET_PAL[-1 - c]) || pal[0] : c;
const shIx = code => { const p = code.startsWith('g:') ? null : SCH_BY.get(code); return p ? p.i.toString(36) : '~' + code; }; // a ground keeps its id: '~g:1a2b3c4d'
const shCode = t => t[0] === '~' ? t.slice(1) : (SCH_IX[parseInt(t, 36)] || {}).code;
const shDel = ids => { const a = [...ids].sort((x, y) => x - y); let l = 0; return a.map(v => { const d = v - l; l = v; return d.toString(36); }).join('.'); };
const shUndel = t => { let l = 0; return t ? t.split('.').map(d => (l += parseInt(d, 36))) : []; };
function shSmall() {
  const o = {}, gi = new Map(S.groups.map((g, i) => [g.id, i])), ni = new Map(S.nets.map((n, i) => [n.id, i]));
  const ref = v => typeof v === 'string' && /^[gn]:/.test(v) ? (v[0] === 'g' ? (gi.has(v.slice(2)) ? 'g#' + gi.get(v.slice(2)) : v) : (ni.has(v.slice(2)) ? 'n#' + ni.get(v.slice(2)) : v)) : v;
  for (const k of PJ_FIELDS) if (!['groups', 'active', 'nets', 'activeNet', 'schOff', 'sortI', 'sortS', 'folds'].includes(k) && !shSame(S[k], S0[k])) o[SHK[k] || k] = S[k];
  if (!(S.groups.length === 1 && !S.groups[0].items.length && S.groups[0].name === 'Group 1')) o.g = S.groups.map(g => [g.name, shCol(g.color), g.items.join(','), ...(g.off ? [1] : [])]);
  if (gi.has(S.active)) o.a = gi.get(S.active);
  if (S.nets.length) o.n = S.nets.map(n => { const {id, name, color, codes, links, shape, ...rest} = n; for (const k in rest) rest[k] = ref(rest[k]);
    return [name, shCol(color), shape || 0, (codes || []).map(shIx).join('.'), (links || []).map(l => l.map(shIx).join('-')).join('.'), ...(Object.keys(rest).length ? [rest] : [])]; });
  if (ni.has(S.activeNet)) o.an = ni.get(S.activeNet);
  if (S.schOff.length) { const off = new Set(S.schOff), on = SCH_DS.filter(d => !off.has(d)); o.o = on.length < off.size ? '!' + shDel(on) : shDel(off); }
  const x = {}; for (const k of Object.keys(X)) if (!['sort', 'ssort', 'bsort'].includes(k) && !shSame(X[k], X_DEF[k])) x[k] = X[k]; if (Object.keys(x).length) o.x = x;
  if (S.focus != null) o.p = S.sel ? [S.focus, S.sel] : [S.focus];
  return o;
}
function shBig(o) {
  const st = JSON.parse(JSON.stringify(S0)); delete st.groups;
  for (const [k, v] of Object.entries(o)) if (SHK_R[k] || PJ_FIELDS.includes(k)) st[SHK_R[k] || k] = v;
  st.groups = (o.g || [['Group 1', 0, '']]).map(g => ({id: uid(), name: g[0], color: shColR(g[1], PAL), items: g[2] ? g[2].split(',') : [], ...(g[3] ? {off: true} : {})}));
  st.active = o.a != null && st.groups[o.a] ? st.groups[o.a].id : null;
  st.nets = (o.n || []).map(n => ({id: uid(), name: n[0], color: shColR(n[1], NET_PAL), codes: n[3] ? n[3].split('.').map(shCode).filter(Boolean) : [], links: n[4] ? n[4].split('.').map(l => l.split('-').map(shCode)).filter(l => l.length === 2 && l[0] && l[1]) : [], ...(n[2] ? {shape: n[2]} : {}), ...(n[5] || {})}));
  const fix = v => typeof v === 'string' && /^[gn]#\d+$/.test(v) ? ((v[0] === 'g' ? st.groups : st.nets)[+v.slice(2)] ? v[0] + ':' + (v[0] === 'g' ? st.groups : st.nets)[+v.slice(2)].id : null) : v;
  for (const n of st.nets) for (const k in n) if (!['id', 'name', 'color', 'codes', 'links', 'shape'].includes(k)) n[k] = fix(n[k]);
  st.activeNet = o.an != null && st.nets[o.an] ? st.nets[o.an].id : null;
  st.schOff = !o.o ? [] : o.o[0] === '!' ? (s => SCH_DS.filter(d => !s.has(d)).sort((a, b) => a - b))(new Set(shUndel(o.o.slice(1)))) : shUndel(o.o);
  st.x = o.x || {}; st.place = {focus: o.p ? o.p[0] : null, sel: o.p && o.p[1] || null};
  return st;
}
const shHasWork = () => S.groups.some(g => g.items.length) || S.nets.some(n => n.codes && n.codes.length);
const shWorkTxt = () => { const g = S.groups.filter(g => g.items.length).length, n = S.nets.length, p = S.focus != null ? ST.get(S.focus).name : '';
  return andList([g ? plural(g, 'group') : '', n ? plural(n, 'school network') : '', p ? `the view of ${p}` : ''].filter(Boolean)) || 'the map as it is'; };
const shInvites = () => +localStorage.getItem(SH_INV) || 0;
const shNoteDef = () => SH.work ? '⚽ Have a look at my Pitchmap plan:' : '⚽ Have a look at Pitchmap, for planning football in schools:';
function shMsg() {
  const note = (($('#shNote') || {}).value || '').trim(), me = (($('#shMe') || {}).value || '').trim();
  return `${note ? note + ' ' : ''}${SH.link} (ask ${me || 'me'} for the sign-in)`;
}
async function shBuild() {
  const me = ($('#shMe').value || '').trim(); localStorage.setItem(SH_ME, me);
  if (!SH.work) SH.link = shBase() + (location.hash || '');
  else { const o = {v: 2, s: shSmall()}; if (PJ.name && PJ.name !== 'Untitled project') o.t = PJ.name; if (me) o.f = me; SH.link = shBase() + '?s=' + await shPack(o); }
  $('#shLink').value = SH.link;
  const n = SH.link.length;
  $('#shLen').textContent = SH.work ? (n > 8000 ? `This link is long (${fmtN(n)} characters): some apps may cut it. If it does not open, save the project as a file (Projects) and send that instead.` : `The link carries your work inside it (${fmtN(n)} characters). Nothing is uploaded anywhere.`) : 'A plain link to Pitchmap.';
  $('#shQRb').disabled = n > 2300; $('#shQRb').title = n > 2300 ? 'Too long for a QR code: share the link instead' : 'Show a QR code to scan with a phone';
  $('#shQR').hidden = true;
}
function shOpen() {
  SH.work = shHasWork();
  const can = !!navigator.share, inv = shInvites();
  $('#shBody').innerHTML = `<div class="shh"><span class="shbig">${ico('people')}</span><div><h2>Invite a friend</h2><p class="note" style="margin:0">Send Pitchmap to a colleague or friend, with your work if you like.</p></div></div>
    <p class="fl2">What to share</p>
    <div class="shpick" role="radiogroup">
      <label class="shopt"><input type="radio" name="shW" value="0"${SH.work ? '' : ' checked'}><span class="shi">${ico('map')}</span><span><b>Just Pitchmap</b><small>A link to the map, opening on ${esc(S.focus != null ? ST.get(S.focus).name : 'all of India')}</small></span></label>
      <label class="shopt"><input type="radio" name="shW" value="1"${SH.work ? ' checked' : ''}><span class="shi">${ico('gift')}</span><span><b>Pitchmap with my work</b><small>${esc(shWorkTxt())}; your friend gets their own copy</small></span></label>
    </div>
    <label class="fl2" for="shMe">Your name <span class="note" style="font-weight:400">(so they know who it is from)</span></label><input id="shMe" type="text" autocomplete="name" placeholder="Optional" value="${esc(localStorage.getItem(SH_ME) || '')}">
    <label class="fl2" for="shNote">Your message <span class="note" style="font-weight:400">(one line; the link goes after it)</span></label><input id="shNote" type="text" value="${esc(shNoteDef())}">
    <p class="fl2">Send it</p>
    <div class="shbtns">
      ${can ? '<button type="button" class="shb pri" id="shNative">' + ico('share') + 'Share…</button>' : ''}
      <a class="shb" id="shWa" target="_blank" rel="noopener">${ico('chat')}WhatsApp</a>
      <a class="shb" id="shMail">${ico('mail')}Email</a>
      <button type="button" class="shb" id="shCopy">${ico('link')}Copy link</button>
      <button type="button" class="shb" id="shQRb">${ico('qr')}QR code</button>
    </div>
    ${can && navigator.canShare && navigator.canShare({files: [new File([''], 'a.png', {type: 'image/png'})]}) ? '<label class="ck" style="margin-top:6px"><input type="checkbox" id="shPic" checked> Attach a picture of the map (with Share…)</label>' : ''}
    <div id="shQR" hidden></div>
    <input id="shLink" readonly aria-label="The link" onclick="this.select()">
    <p class="note" id="shLen"></p>
    <p class="shcnt" id="shCnt">${inv ? `You have invited ${plural(inv, 'friend')} so far.` : 'Pitchmap is better with company: invite the people you plan with.'}</p>`;
  $('#shDlg').hidden = false; document.body.classList.add('fbopen');
  shBuild().then(() => shRefresh());
  setTimeout(() => ($('#shNative') || $('#shCopy')).focus(), 30);
}
function shRefresh() { const m = shMsg(); $('#shWa').href = 'https://wa.me/?text=' + encodeURIComponent(m); $('#shMail').href = `mailto:?subject=${encodeURIComponent('Have a look at Pitchmap')}&body=${encodeURIComponent(m)}`; }
function shClose() { $('#shDlg').hidden = true; document.body.classList.remove('fbopen'); }
function shDone(how) {
  const n = shInvites() + 1; localStorage.setItem(SH_INV, n);
  $('#shCnt').textContent = `${how} You have invited ${plural(n, 'friend')} so far.`;
  if (n === 1 || n % 5 === 0) confetti(1400);
}
function shPicture() { return new Promise(res => { try { draw(performance.now()); $('#map').toBlob(b => res(b ? new File([b], 'pitchmap.png', {type: 'image/png'}) : null)); } catch (e) { res(null); } }); }
$('#shareB').onclick = shOpen;
$('#shDlg').addEventListener('click', async e => {
  if (e.target.id === 'shDlg' || e.target.closest('#shX')) { shClose(); return; }
  const b = e.target.closest('button, a'); if (!b) return;
  if (b.id === 'shCopy') { try { await navigator.clipboard.writeText(shMsg()); shDone('Copied: paste it into a message.'); } catch (er) { $('#shLink').select(); $('#shCnt').textContent = 'Copying was blocked: the link is selected below, copy it with Ctrl+C (or long-press).'; } }
  if (b.id === 'shWa') shDone('WhatsApp is opening.');
  if (b.id === 'shMail') shDone('Your email app is opening.');
  if (b.id === 'shNative') { const d = {title: 'Pitchmap', text: shMsg()}; if ($('#shPic') && $('#shPic').checked) { const f = await shPicture(); if (f && navigator.canShare({files: [f]})) d.files = [f]; }
    try { await navigator.share(d); shDone('Shared.'); } catch (er) { if (er.name !== 'AbortError') $('#shCnt').textContent = 'Sharing did not work here: use Copy link instead.'; } }
  if (b.id === 'shQRb') { const q = qrcode(0, 'M'); q.addData(SH.link); q.make(); const box = $('#shQR'); box.innerHTML = `${q.createSvgTag({cellSize: 4, margin: 2, scalable: true})}<p class="note">Scan with a phone camera to open Pitchmap${SH.work ? ' with your work' : ''}.</p>`; box.hidden = false; shDone('QR code ready to scan.'); }
});
$('#shDlg').addEventListener('change', e => { if (e.target.name === 'shW') { SH.work = e.target.value === '1'; const n = $('#shNote'); if (!n.dataset.own) n.value = shNoteDef(); shBuild().then(shRefresh); } });
$('#shDlg').addEventListener('input', e => { if (e.target.id === 'shMe') { localStorage.setItem(SH_ME, e.target.value.trim()); clearTimeout(SH.t); SH.t = setTimeout(() => shBuild().then(shRefresh), 300); } if (e.target.id === 'shNote') e.target.dataset.own = 1; if (e.target.id === 'shNote' || e.target.id === 'shMe') shRefresh(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#shDlg').hidden) { e.stopImmediatePropagation(); shClose(); } }, true);

/* ---------- receiving: a link that carries someone's work ---------- */
(() => { const q = new URLSearchParams(location.search), s = q.get('s'); if (!s) return;
  try { sessionStorage.setItem(SH_IN, s); } catch (e) {}
  q.delete('s'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); })();
/* shows the shared work, if any; then() runs after it is closed. Returns false when there is nothing to show */
function shInbox(then) {
  let t; try { t = sessionStorage.getItem(SH_IN); } catch (e) {} if (!t) return false;
  shUnpack(t).then(o => {
    if (o && o.v === 2) { o.state = shBig(o.s || {}); o.name = o.t; o.from = o.f; }
    if (!o || !o.state) throw new Error('empty');
    const st = o.state, g = (st.groups || []).filter(g => g.items && g.items.length).length, n = (st.nets || []).length, pl = st.place && ST.has(st.place.focus) ? ST.get(st.place.focus).name : '';
    $('#shBody').innerHTML = `<div class="shh"><span class="shbig">${ico('gift')}</span><div><h2>${o.from ? esc(o.from) + ' shared' : 'Someone shared'} their work with you</h2><p class="note" style="margin:0">${o.name && o.name !== 'Untitled project' ? `“${esc(o.name)}”, ` : ''}${o.at ? `shared on ${esc(o.at)}` : ''}</p></div></div>
      <ul class="shsum">${g ? `<li>${ico('groups')}${plural(g, 'group')} of states or districts</li>` : ''}${n ? `<li>${ico('net')}${plural(n, 'school network')}</li>` : ''}${pl ? `<li>${ico('pin')}Opens on ${esc(pl)}</li>` : ''}<li>${ico('lock')}It opens as your own copy: your work stays as it is, saved under Projects.</li></ul>
      <div class="shbtns"><button type="button" class="shb pri" id="shTake">${ico('folder')}Open it</button><button type="button" class="shb" id="shSkip">Not now</button></div>`;
    $('#shDlg').hidden = false; document.body.classList.add('fbopen');
    const fin = take => { try { sessionStorage.removeItem(SH_IN); } catch (e) {} shClose();
      if (take) { if (PJ.id || pjDirty()) pjSave(false); pjOpen({id: uid(), name: (o.name && o.name !== 'Untitled project' ? o.name : 'Shared project') + (o.from ? ` (from ${o.from})` : ''), notes: o.from ? `Shared by ${o.from}${o.at ? ' on ' + o.at : ''}.` : '', saved: null, state: st}); pjSave(false); note(`Opened “${PJ.name}”. It is saved under Projects.`); confetti(1200); }
      then && then(); };
    $('#shTake').onclick = () => fin(true); $('#shSkip').onclick = () => fin(false);
  }).catch(() => { try { sessionStorage.removeItem(SH_IN); } catch (e) {} note('That shared link could not be opened: it may have been cut short. Ask for it again, or for the project file.'); then && then(); });
  return true;
}
setTimeout(() => { if (curUser()) shInbox(null); });
