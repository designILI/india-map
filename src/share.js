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
  return 'z' + b64u(z);
}
async function shUnpack(t) {
  const kind = t[0], u = unb64u(t.slice(1));
  const raw = kind === 'z' ? new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : u;
  if (raw.length > 400000) throw new Error('too big');
  return JSON.parse(new TextDecoder().decode(raw));
}
const shHasWork = () => S.groups.some(g => g.items.length) || S.nets.some(n => n.codes && n.codes.length);
const shWorkTxt = () => { const g = S.groups.filter(g => g.items.length).length, n = S.nets.length, p = S.focus != null ? ST.get(S.focus).name : '';
  return andList([g ? plural(g, 'group') : '', n ? plural(n, 'school network') : '', p ? `the view of ${p}` : ''].filter(Boolean)) || 'the map as it is'; };
const shInvites = () => +localStorage.getItem(SH_INV) || 0;
function shMsg() {
  const note = ($('#shNote') || {}).value || '', me = (($('#shMe') || {}).value || '').trim();
  return `${note.trim()}\n\n${SH.link}\n\n${SH.work ? `It opens with my work in it: ${shWorkTxt()}. ` : ''}You will need a sign-in name and password: ask ${me || 'me'} for them.`;
}
async function shBuild() {
  const me = ($('#shMe').value || '').trim(); localStorage.setItem(SH_ME, me);
  if (!SH.work) SH.link = shBase() + (location.hash || '');
  else { const st = pjState(); SH.link = shBase() + '?s=' + await shPack({v: 1, name: PJ.name, from: me, at: new Date().toISOString().slice(0, 10), state: st}) + (location.hash || ''); }
  $('#shLink').value = SH.link;
  const n = SH.link.length;
  $('#shLen').textContent = SH.work ? (n > 8000 ? `This link is long (${fmtN(n)} characters): some apps may cut it. If it does not open, save the project as a file (Projects) and send that instead.` : `The link carries your work inside it (${fmtN(n)} characters). Nothing is uploaded anywhere.`) : 'A plain link to Pitchmap.';
  $('#shQRb').disabled = n > 2300; $('#shQRb').title = n > 2300 ? 'Too long for a QR code: share the link instead' : 'Show a QR code to scan with a phone';
  $('#shQR').hidden = true;
}
function shOpen() {
  SH.work = shHasWork();
  const can = !!navigator.share, inv = shInvites();
  $('#shBody').innerHTML = `<div class="shh"><span class="shbig">🤝</span><div><h2>Invite a friend</h2><p class="note" style="margin:0">Send Pitchmap to a colleague or friend, with your work if you like.</p></div></div>
    <p class="fl2">What to share</p>
    <div class="shpick" role="radiogroup">
      <label class="shopt"><input type="radio" name="shW" value="0"${SH.work ? '' : ' checked'}><span class="shi">🗺️</span><span><b>Just Pitchmap</b><small>A link to the map, opening on ${esc(S.focus != null ? ST.get(S.focus).name : 'all of India')}</small></span></label>
      <label class="shopt"><input type="radio" name="shW" value="1"${SH.work ? ' checked' : ''}><span class="shi">🎁</span><span><b>Pitchmap with my work</b><small>${esc(shWorkTxt())}; your friend gets their own copy</small></span></label>
    </div>
    <label class="fl2" for="shMe">Your name <span class="note" style="font-weight:400">(so they know who it is from)</span></label><input id="shMe" type="text" autocomplete="name" placeholder="Optional" value="${esc(localStorage.getItem(SH_ME) || '')}">
    <label class="fl2" for="shNote">Your message</label><textarea id="shNote" rows="2">Hi! I am using Pitchmap to plan football in schools. Have a look:</textarea>
    <p class="fl2">Send it</p>
    <div class="shbtns">
      ${can ? '<button type="button" class="shb pri" id="shNative"><span>📲</span>Share…</button>' : ''}
      <a class="shb" id="shWa" target="_blank" rel="noopener"><span>💬</span>WhatsApp</a>
      <a class="shb" id="shMail"><span>✉️</span>Email</a>
      <button type="button" class="shb" id="shCopy"><span>🔗</span>Copy link</button>
      <button type="button" class="shb" id="shQRb"><span>▦</span>QR code</button>
    </div>
    ${can && navigator.canShare && navigator.canShare({files: [new File([''], 'a.png', {type: 'image/png'})]}) ? '<label class="ck" style="margin-top:6px"><input type="checkbox" id="shPic" checked> Attach a picture of the map (with Share…)</label>' : ''}
    <div id="shQR" hidden></div>
    <input id="shLink" readonly aria-label="The link" onclick="this.select()">
    <p class="note" id="shLen"></p>
    <p class="shcnt" id="shCnt">${inv ? `🎉 You have invited ${plural(inv, 'friend')} so far.` : 'Pitchmap is better with company: invite the people you plan with.'}</p>`;
  $('#shDlg').hidden = false; document.body.classList.add('fbopen');
  shBuild().then(() => shRefresh());
  setTimeout(() => ($('#shNative') || $('#shCopy')).focus(), 30);
}
function shRefresh() { const m = shMsg(); $('#shWa').href = 'https://wa.me/?text=' + encodeURIComponent(m); $('#shMail').href = `mailto:?subject=${encodeURIComponent('Have a look at Pitchmap')}&body=${encodeURIComponent(m)}`; }
function shClose() { $('#shDlg').hidden = true; document.body.classList.remove('fbopen'); }
function shDone(how) {
  const n = shInvites() + 1; localStorage.setItem(SH_INV, n);
  $('#shCnt').textContent = `🎉 ${how} You have invited ${plural(n, 'friend')} so far.`;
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
$('#shDlg').addEventListener('change', e => { if (e.target.name === 'shW') { SH.work = e.target.value === '1'; shBuild().then(shRefresh); } });
$('#shDlg').addEventListener('input', e => { if (e.target.id === 'shMe') { localStorage.setItem(SH_ME, e.target.value.trim()); clearTimeout(SH.t); SH.t = setTimeout(() => shBuild().then(shRefresh), 300); } if (e.target.id === 'shNote' || e.target.id === 'shMe') shRefresh(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#shDlg').hidden) { e.stopImmediatePropagation(); shClose(); } }, true);

/* ---------- receiving: a link that carries someone's work ---------- */
(() => { const q = new URLSearchParams(location.search), s = q.get('s'); if (!s) return;
  try { sessionStorage.setItem(SH_IN, s); } catch (e) {}
  q.delete('s'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); })();
/* shows the shared work, if any; then() runs after it is closed. Returns false when there is nothing to show */
function shInbox(then) {
  let t; try { t = sessionStorage.getItem(SH_IN); } catch (e) {} if (!t) return false;
  shUnpack(t).then(o => {
    if (!o || !o.state) throw new Error('empty');
    const st = o.state, g = (st.groups || []).filter(g => g.items && g.items.length).length, n = (st.nets || []).length, pl = st.place && ST.has(st.place.focus) ? ST.get(st.place.focus).name : '';
    $('#shBody').innerHTML = `<div class="shh"><span class="shbig">🎁</span><div><h2>${o.from ? esc(o.from) + ' shared' : 'Someone shared'} their work with you</h2><p class="note" style="margin:0">${o.name && o.name !== 'Untitled project' ? `“${esc(o.name)}”, ` : ''}${o.at ? `shared on ${esc(o.at)}` : ''}</p></div></div>
      <ul class="shsum">${g ? `<li>🗂️ ${plural(g, 'group')} of states or districts</li>` : ''}${n ? `<li>🔗 ${plural(n, 'school network')}</li>` : ''}${pl ? `<li>📍 Opens on ${esc(pl)}</li>` : ''}<li>🔒 It opens as your own copy: your work stays as it is, saved under Projects.</li></ul>
      <div class="shbtns"><button type="button" class="shb pri" id="shTake"><span>📂</span>Open it</button><button type="button" class="shb" id="shSkip"><span>⏭️</span>Not now</button></div>`;
    $('#shDlg').hidden = false; document.body.classList.add('fbopen');
    const fin = take => { try { sessionStorage.removeItem(SH_IN); } catch (e) {} shClose();
      if (take) { if (PJ.id || pjDirty()) pjSave(false); pjOpen({id: uid(), name: (o.name && o.name !== 'Untitled project' ? o.name : 'Shared project') + (o.from ? ` (from ${o.from})` : ''), notes: o.from ? `Shared by ${o.from}${o.at ? ' on ' + o.at : ''}.` : '', saved: null, state: st}); pjSave(false); note(`Opened “${PJ.name}”. It is saved under Projects.`); confetti(1200); }
      then && then(); };
    $('#shTake').onclick = () => fin(true); $('#shSkip').onclick = () => fin(false);
  }).catch(() => { try { sessionStorage.removeItem(SH_IN); } catch (e) {} note('That shared link could not be opened: it may have been cut short. Ask for it again, or for the project file.'); then && then(); });
  return true;
}
setTimeout(() => { if (curUser()) shInbox(null); });
