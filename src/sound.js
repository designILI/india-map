/* ---------- Sound: effects and music, made in the browser with Web Audio (no sound files) ---------- */
/* The engine (SND_ENGINE) only needs an AudioContext, so the same code can also be rendered offline for checking. */
const SND_ENGINE = (() => {
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  let noiseBuf = null;
  const noise = ctx => { if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf; const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (noiseBuf = b); };
  /* one note: oscillator through an envelope */
  function tone(ctx, out, t, {f, f2, type = 'sine', a = 0.004, d = 0.18, v = 0.3, lp, det = 0}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * 0.8); o.detune.value = det;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    let n = o; if (lp) { const f_ = ctx.createBiquadFilter(); f_.type = 'lowpass'; f_.frequency.value = lp; o.connect(f_); n = f_; } else n = o;
    n.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + 0.05);
  }
  function hiss(ctx, out, t, {d = 0.1, v = 0.2, hp = 4000, bp, f2, q = 1}) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(ctx);
    if (bp) { f.type = 'bandpass'; f.frequency.setValueAtTime(bp, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d); f.Q.value = q; } else { f.type = 'highpass'; f.frequency.value = hp; }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.02, d / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
  }
  /* ---- effects: short, soft, and in the same key as the music (D major) ---- */
  const FX = {
    tick: (c, o, t) => tone(c, o, t, {f: 1900, type: 'sine', d: 0.035, v: 0.05}),
    pick: (c, o, t) => { tone(c, o, t, {f: hz(74), d: 0.12, v: 0.16, type: 'triangle'}); tone(c, o, t + 0.07, {f: hz(81), d: 0.2, v: 0.14, type: 'triangle'}); },
    whoosh: (c, o, t) => hiss(c, o, t, {d: 0.32, v: 0.12, bp: 500, f2: 2600, q: 0.8}),
    add: (c, o, t) => { tone(c, o, t, {f: hz(78), d: 0.09, v: 0.16, type: 'triangle'}); tone(c, o, t + 0.06, {f: hz(85), d: 0.22, v: 0.15, type: 'triangle'}); },
    remove: (c, o, t) => { tone(c, o, t, {f: hz(81), d: 0.08, v: 0.13, type: 'triangle'}); tone(c, o, t + 0.06, {f: hz(74), d: 0.18, v: 0.12, type: 'triangle'}); },
    kick: (c, o, t) => { tone(c, o, t, {f: 190, f2: 55, d: 0.16, v: 0.45}); hiss(c, o, t, {d: 0.03, v: 0.18, hp: 2500}); tone(c, o, t + 0.05, {f: hz(86), d: 0.16, v: 0.08, type: 'triangle'}); },
    undo: (c, o, t) => tone(c, o, t, {f: 900, f2: 420, d: 0.14, v: 0.1, type: 'triangle'}),
    redo: (c, o, t) => tone(c, o, t, {f: 420, f2: 900, d: 0.14, v: 0.1, type: 'triangle'}),
    step: (c, o, t) => { tone(c, o, t, {f: hz(86), d: 0.08, v: 0.07}); tone(c, o, t + 0.09, {f: hz(81), d: 0.12, v: 0.06}); },
    level: (c, o, t) => { [74, 78, 81, 86].forEach((m, i) => tone(c, o, t + i * 0.09, {f: hz(m), d: 0.35, v: 0.15, type: 'triangle'})); FX.whistle(c, o, t + 0.45); },
    whistle: (c, o, t) => { /* a referee's two-blast whistle, kept quiet */
      for (const [s, d] of [[0, 0.14], [0.2, 0.32]]) { const o1 = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain();
        o1.frequency.value = 2650; lfo.frequency.value = 38; lg.gain.value = 140; lfo.connect(lg); lg.connect(o1.frequency);
        g.gain.setValueAtTime(0.0001, t + s); g.gain.exponentialRampToValueAtTime(0.045, t + s + 0.015); g.gain.setValueAtTime(0.045, t + s + d - 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + s + d);
        o1.connect(g); g.connect(o); o1.start(t + s); lfo.start(t + s); o1.stop(t + s + d + 0.02); lfo.stop(t + s + d + 0.02); } },
    sparkle: (c, o, t) => [86, 90, 93, 98, 102].forEach((m, i) => tone(c, o, t + i * 0.06, {f: hz(m), d: 0.25, v: 0.07})),
    cheer: (c, o, t) => { hiss(c, o, t, {d: 1.4, v: 0.05, bp: 1200, f2: 900, q: 0.6}); FX.sparkle(c, o, t + 0.1); },
  };
  /* ---- music: an original, calm loop in D major, I-vi-IV-V (D, Bm, G, A), 84 beats a minute ---- */
  const CH = [[50, [62, 66, 69, 74]], [47, [62, 66, 71, 74]], [43, [62, 67, 71, 74]], [45, [61, 64, 69, 73]]];
  const PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81];
  function mkMusicBus(ctx, out) {
    const bus = ctx.createGain(), dly = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 5200; dly.delayTime.value = 60 / 84 * 0.75; fb.gain.value = 0.32; wet.gain.value = 0.28;
    bus.connect(lp); lp.connect(out); bus.connect(dly); dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(out);
    return bus;
  }
  function bar(ctx, bus, t, n, rnd) { /* one 4/4 bar starting at time t */
    const b = 60 / 84, [root, ch] = CH[(n >> 1) % 4], sect = (n >> 3) % 4;
    if (n % 2 === 0) for (const m of ch) for (const det of [-6, 6]) { /* pad, two bars long */
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = hz(m - 12); o.detune.value = det; f.type = 'lowpass'; f.frequency.value = 900;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.018, t + 1.2); g.gain.setValueAtTime(0.018, t + b * 8 - 0.9); g.gain.linearRampToValueAtTime(0.0001, t + b * 8 + 0.3);
      o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + b * 8 + 0.4); }
    tone(ctx, bus, t, {f: hz(root), d: b * 1.6, v: 0.16, a: 0.02, lp: 400}); tone(ctx, bus, t + b * 2, {f: hz(root), d: b * 1.2, v: 0.13, a: 0.02, lp: 400}); tone(ctx, bus, t + b * 3.5, {f: hz(root + 7), d: b * 0.4, v: 0.08, a: 0.02, lp: 400});
    if (sect > 0) { for (const k of [0, 2]) tone(ctx, bus, t + b * k, {f: 120, f2: 48, d: 0.22, v: 0.22}); for (let k = 0; k < 4; k++) hiss(ctx, bus, t + b * (k + 0.5), {d: 0.06, v: k % 2 ? 0.035 : 0.025, hp: 7000}); }
    if (sect > 1) for (let k = 0; k < 8; k++) hiss(ctx, bus, t + b * k / 2 + b / 4, {d: 0.03, v: 0.012, hp: 9000});
    /* the melody wanders over chord tones, a fresh line each time */
    let p = PENTA.indexOf(ch[1 + (n % 3)]); if (p < 0) p = 3;
    for (let k = 0; k < 8; k++) { if (rnd() < (sect === 0 ? 0.35 : 0.55)) { p = Math.max(0, Math.min(PENTA.length - 1, p + [-2, -1, -1, 1, 1, 2][Math.floor(rnd() * 6)]));
      tone(ctx, bus, t + b * k / 2 + (k % 2 ? 0.02 : 0), {f: hz(PENTA[p]), d: 0.45, v: 0.07 + rnd() * 0.03, type: 'triangle', a: 0.006}); } }
  }
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  return {FX, mkMusicBus, bar, rng, barLen: 4 * 60 / 84};
})();

/* ---------- app glue ---------- */
const SND_KEY = 'pitchmap.sound';
const SND = (() => { let o = {}; try { o = JSON.parse(localStorage.getItem(SND_KEY)) || {}; } catch (e) {} return {fx: o.fx !== false, music: !!o.music, vol: o.vol == null ? 0.7 : +o.vol}; })();
const sndSave = () => { try { localStorage.setItem(SND_KEY, JSON.stringify({fx: SND.fx, music: SND.music, vol: SND.vol})); } catch (e) {} };
let AC = null, AM = null, AFX = null, AMU = null, MUS = null;
/* iPhones mute Web Audio when the ring/silent switch is on. Asking for a 'playback' audio session (Safari 16.4+),
   or, on older iPhones, playing a silent looping <audio> element, makes the page play like a music app. */
let SND_UNLOCK = null;
function sndUnlock() {
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
  if (!SND_UNLOCK && /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) {
    const n = 2205, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer), w = (o, t) => [...t].forEach((c, i) => b[o + i] = c.charCodeAt(0));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 22050, true); v.setUint32(28, 44100, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    SND_UNLOCK = new Audio(URL.createObjectURL(new Blob([b], {type: 'audio/wav'}))); SND_UNLOCK.loop = true; SND_UNLOCK.setAttribute('playsinline', ''); SND_UNLOCK.volume = 0.01;
  }
  if (SND_UNLOCK && SND_UNLOCK.paused && (SND.fx || SND.music)) SND_UNLOCK.play().catch(() => {});
}
function sndCtx() {
  sndUnlock();
  if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    AC = new C(); const comp = AC.createDynamicsCompressor(); AM = AC.createGain(); AFX = AC.createGain(); AMU = AC.createGain();
    AM.gain.value = SND.vol; AMU.gain.value = 0; AFX.connect(AM); AMU.connect(AM); AM.connect(comp); comp.connect(AC.destination); }
  if (AC.state !== 'running') AC.resume().catch(() => {});
  return AC;
}
let sndLast = 0;
function sfx(name) {
  document.documentElement.dataset.sfx = name; /* the last effect asked for: for tests */
  if (!SND.fx || document.hidden) return; const c = sndCtx(); if (!c) return;
  const now = c.currentTime; if (name === 'tick' && now - sndLast < 0.05) return; sndLast = now;
  try { SND_ENGINE.FX[name](c, AFX, now + 0.005); } catch (e) {}
}
function musicStart() {
  const c = sndCtx(); if (!c || MUS) return;
  const bus = SND_ENGINE.mkMusicBus(c, AMU), rnd = SND_ENGINE.rng(Date.now());
  MUS = {n: 0, next: c.currentTime + 0.1, bus};
  AMU.gain.cancelScheduledValues(c.currentTime); AMU.gain.setValueAtTime(AMU.gain.value, c.currentTime); AMU.gain.linearRampToValueAtTime(0.55, c.currentTime + 2.5);
  const pump = () => { if (!MUS) return; while (MUS.next < c.currentTime + 1.2) { SND_ENGINE.bar(c, bus, MUS.next, MUS.n++, rnd); MUS.next += SND_ENGINE.barLen; } document.documentElement.dataset.bars = MUS.n; };
  pump(); MUS.timer = setInterval(pump, 250);
}
function musicStop() {
  if (!MUS || !AC) return; const m = MUS; MUS = null; clearInterval(m.timer);
  AMU.gain.cancelScheduledValues(AC.currentTime); AMU.gain.setValueAtTime(AMU.gain.value, AC.currentTime); AMU.gain.linearRampToValueAtTime(0, AC.currentTime + 0.8);
  setTimeout(() => { try { m.bus.disconnect(); } catch (e) {} }, 4000);
}
function sndSync() {
  const b = $('#sndB'); if (!b) return; const any = SND.fx || SND.music;
  b.querySelector('use').setAttribute('href', any ? '#i-sound' : '#i-mute'); b.setAttribute('aria-pressed', any);
  b.title = `Sound: effects ${SND.fx ? 'on' : 'off'}, music ${SND.music ? 'playing' : 'off'}`;
  $('#sndFx').checked = SND.fx; $('#sndVol').value = Math.round(SND.vol * 100);
  $('#sndMus').classList.toggle('on', SND.music); $('#sndMus').setAttribute('aria-pressed', SND.music);
  $('#sndMus').innerHTML = `<svg class="ic" aria-hidden="true"><use href="#${SND.music ? 'i-pause' : 'i-music'}"/></svg>${SND.music ? 'Pause music' : 'Play music'}`;
  if (AM) AM.gain.setTargetAtTime(SND.vol, AC.currentTime, 0.05);
}
$('#sndB').onclick = e => { e.stopPropagation(); const p = $('#sndPop'); p.hidden = !p.hidden; if (!p.hidden) sndPlace(); };
function sndPlace() { const p = $('#sndPop'), r = $('#sndB').getBoundingClientRect(), w = p.offsetWidth;
  p.style.right = 'auto'; p.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px'; p.style.top = (r.bottom + 8) + 'px'; }
addEventListener('resize', () => { if (!$('#sndPop').hidden) sndPlace(); });
document.addEventListener('click', e => { const p = $('#sndPop'); if (p && !p.hidden && !e.target.closest('#sndPop, #sndB')) p.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sndPop').hidden) $('#sndPop').hidden = true; });
$('#sndFx').onchange = e => { SND.fx = e.target.checked; sndSave(); sndSync(); if (SND.fx) sfx('pick'); };
$('#sndMus').onclick = () => { SND.music = !SND.music; sndSave(); sndSync(); SND.music ? musicStart() : musicStop(); };
$('#sndVol').oninput = e => { SND.vol = e.target.value / 100; sndSave(); sndSync(); };
$('#sndVol').onchange = () => sfx('pick');
$('#sndOff').onclick = () => { SND.fx = false; SND.music = false; sndSave(); musicStop(); sndSync(); if (SND_UNLOCK) SND_UNLOCK.pause(); };
sndSync();
/* music only starts after a click (browsers require it); it carries on where it was left if it was playing */
const sndWake = () => { if (AC && AC.state !== 'running' && (SND.fx || SND.music)) { sndUnlock(); AC.resume().catch(() => {}); } if (SND.music && !MUS && curUser()) musicStart(); };
document.addEventListener('pointerdown', sndWake, true); document.addEventListener('touchend', sndWake, true); document.addEventListener('keydown', sndWake, true);
document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) { AC.suspend(); if (SND_UNLOCK) SND_UNLOCK.pause(); } else if (SND.fx || SND.music) { AC.resume().catch(() => {}); } });
/* a soft tick for buttons and switches */
document.addEventListener('click', e => { const el = e.target.closest('button, summary, .chip, [role=tab], input[type=checkbox], input[type=radio], select'); if (el && !el.closest('#sndPop') && !el.disabled) sfx('tick'); }, true);
/* the moments that matter get their own sound */
{
  const wrapFx = (fn, pick) => function (...a) { const before = pick.pre && pick.pre(...a); const r = fn.apply(this, a); try { const n = pick(before, r, ...a); if (n) sfx(n); } catch (e) {} return r; };
  const nItems = () => S.groups.reduce((s, g) => s + g.items.length, 0), nCodes = () => S.nets.reduce((s, n) => s + (n.codes || []).length, 0);
  const cnt = f => { const p = b => { const a = f(); return a > b ? 'add' : a < b ? 'remove' : null; }; p.pre = f; return p; };
  toggleItem = wrapFx(toggleItem, cnt(nItems));
  toggleSchool = wrapFx(toggleSchool, (() => { const p = b => { const a = nCodes(); return a > b ? 'kick' : a < b ? 'remove' : 'tick'; }; p.pre = nCodes; return p; })());
  schSet = wrapFx(schSet, () => 'pick');
  undo = wrapFx(undo, () => 'undo'); redo = wrapFx(redo, () => 'redo'); $('#undo').onclick = undo; $('#redo').onclick = redo;
  openState = wrapFx(openState, (b, r, st, sel, opts) => opts && opts.instant ? null : 'pick');
  goIndia = wrapFx(goIndia, (b, r, opts) => opts && opts.instant ? null : 'whoosh');
  setView = wrapFx(setView, (() => { const p = (b, r, v) => b !== v ? 'whoosh' : null; p.pre = () => S.view; return p; })());
  tourGo = wrapFx(tourGo, () => TS_ && !TS_.cel ? 'step' : null); tourLevelUp = wrapFx(tourLevelUp, () => 'level'); tourFinish = wrapFx(tourFinish, () => 'cheer');
  shDone = wrapFx(shDone, () => 'sparkle'); pjSave = wrapFx(pjSave, (b, r) => r ? 'sparkle' : null);
}
