// Sound effects: mixes short sounds at given moments, plays them in step with the preview, and hands the same mix to the video file.
const Snd = (() => {
  const RATE = 48000; let ctx = null, bankP = null; const buf = {}, at = {};
  // kind of movement -> [sound, loudness] in each pack
  // a kind may have more than one sound: then they take turns, so repeats never sound copied
  const PACKS = {
    soft: { label: 'Soft', desc: 'Light air and gentle pops', whoosh: [['whoosh'], 0.8], deep: [['deep'], 0.9], swish: [['swish'], 0.55], pop: [['pop'], 0.9], hit: [['thump'], 0.85], click: [['tap'], 0.8], spark: [['chime'], 0.6], type: [['tick'], 0.22], flip: [['whoosh2'], 0.6], shut: [['swish2'], 0.5], glitch: [['blip'], 0.5], out: [['away'], 0.5] },
    punchy: { label: 'Punchy', desc: 'Deep hits for sales and drops', whoosh: [['whoosh2'], 1], deep: [['deep'], 1.15], swish: [['swish'], 0.75], pop: [['pop2'], 1.05], hit: [['boom'], 1.2], click: [['click'], 1.2], spark: [['spark'], 0.7], type: [['key'], 0.35], flip: [['whoosh2'], 0.9], shut: [['swish2'], 0.7], glitch: [['glitch'], 0.6], out: [['away'], 0.75] },
    digital: { label: 'Digital', desc: 'Clicks and blips for tech', whoosh: [['swish'], 0.75], deep: [['whoosh'], 0.8], swish: [['swish2'], 0.55], pop: [['blip'], 0.85], hit: [['thump'], 0.9], click: [['pluck'], 0.55], spark: [['glass'], 0.8], type: [['tick'], 0.26], flip: [['swish'], 0.7], shut: [['swish2'], 0.55], glitch: [['glitch'], 0.6], out: [['swish'], 0.5] },
    paper: { label: 'Paper', desc: 'Page turns and wooden taps', whoosh: [['flip'], 0.85], deep: [['whoosh'], 0.75], swish: [['flip2'], 0.6], pop: [['drop'], 0.9], hit: [['thump'], 0.75], click: [['tap'], 1], spark: [['glass'], 0.6], type: [['key'], 0.3], flip: [['flip'], 1], shut: [['flip2'], 0.65], glitch: [['flip2'], 0.6], out: [['flip'], 0.55] },
  };
  const KINDS = { whoosh: 'Whoosh', deep: 'Deep whoosh', swish: 'Swish', pop: 'Pop', hit: 'Hit', click: 'Click', spark: 'Sparkle', type: 'Typing', flip: 'Page turn', glitch: 'Glitch' };
  const heard = {};
  const can = () => !!(window.OfflineAudioContext && window.AudioContext);
  const live = () => ctx || (ctx = new AudioContext({ latencyHint: 'interactive' }));
  function bank() { // half a megabyte, so it is only fetched when somebody wants sound
    if (!bankP) bankP = (async () => {
      if (!window.SFXBANK) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'sfxbank.js'; s.onload = ok; s.onerror = () => no(new Error('the sounds did not load')); document.head.append(s); });
      const c = new OfflineAudioContext(1, 1, RATE); await Promise.all(Object.entries(window.SFXBANK).map(async ([k, [b, p]]) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); buf[k] = await c.decodeAudioData(u.buffer); at[k] = p; }));
    })().catch(e => { bankP = null; throw e; });
    return bankP;
  }
  // cues: [{t: the moment it should land, k: kind, g: loudness, p: where it is, -1 left to 1 right, r: pitch}]
  function lay(c, cues, pack, vol, D) {
    const P = PACKS[pack] || PACKS.soft, bus = c.createDynamicsCompressor(), out = c.createGain(); bus.threshold.value = -14; bus.ratio.value = 3; bus.knee.value = 12; bus.attack.value = 0.004; bus.release.value = 0.16; out.gain.value = vol; bus.connect(out); out.connect(c.destination);
    const turn = {}; for (const q of cues) { const [N, g] = P[q.k] || P.whoosh, n = N[(turn[q.k] = (turn[q.k] ?? -1) + 1) % N.length], b = buf[n]; if (!b) continue; const r = q.r || 1, s = c.createBufferSource(), a = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = b; s.playbackRate.value = r; let t0 = q.t - at[n] / r, off = 0; if (t0 < 0) { off = -t0 * r; t0 = 0; } if (off >= b.duration || t0 >= D) continue; a.gain.value = g * (q.g === undefined ? 1 : q.g); if (off > 0.01) { const v = a.gain.value; a.gain.setValueAtTime(0, 0); a.gain.linearRampToValueAtTime(v, 0.03); } s.connect(a); if (pan) { pan.pan.value = Math.max(-0.55, Math.min(0.55, q.p || 0)); a.connect(pan); pan.connect(bus); } else a.connect(bus); s.start(t0, off); }
  }
  async function mix(cues, pack, vol, D) { await bank(); const c = new OfflineAudioContext(2, Math.max(1, Math.round(D * RATE)), RATE); lay(c, cues, pack, vol * 2.2, D); const b = await c.startRendering(); { const n = Math.min(b.length, Math.round(RATE * 0.02)); for (let h = 0; h < 2; h++) { const d = b.getChannelData(h); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > 0.7) d[i] = Math.sign(d[i]) * (0.7 + 0.25 * Math.tanh((v - 0.7) / 0.25)); } for (let i = 0; i < n; i++) d[b.length - 1 - i] *= i / n; } } return b; }
  /* ---- beside the preview: the sound is the clock, so the picture can never drift away from it ---- */
  let node = null, mixB = null, key = '', busy = '', t0 = 0, D0 = 1;
  const stop = () => { if (node) { try { node.stop(); } catch (e) { /* already over */ } node.disconnect(); node = null; } };
  function play(t) { stop(); if (!mixB || !ctx || ctx.state !== 'running') return false; node = ctx.createBufferSource(); node.buffer = mixB; node.loop = true; node.connect(ctx.destination); D0 = mixB.duration; t = ((t % D0) + D0) % D0; node.start(0, t); t0 = ctx.currentTime - t; return true; }
  const time = () => { if (!node || !ctx || ctx.state !== 'running') return null; const v = ctx.currentTime - t0 - Math.min(0.12, ctx.outputLatency || ctx.baseLatency || 0); return ((v % D0) + D0) % D0; };
  async function ready(cues, pack, vol, D) { // a new mix only when something changed; true once it can be heard
    const k = JSON.stringify([cues.map(q => [q.t.toFixed(3), q.k, q.g, q.p, q.r]), pack, vol, D.toFixed(3)]); if (k === key && mixB) return true; if (busy === k) return false; busy = k; const b = await mix(cues, pack, vol, D); if (busy !== k) return false; mixB = b; key = k; busy = ''; stop(); return true;
  }
  const wake = () => { const c = live(); return c.state === 'suspended' ? c.resume() : Promise.resolve(); };
  async function sample(kind, pack, vol = 0.7) { await bank(); await wake(); const c = live(), [N, g] = (PACKS[pack] || PACKS.soft)[kind] || PACKS.soft.whoosh, n = N[(heard[kind] = (heard[kind] ?? -1) + 1) % N.length], s = c.createBufferSource(), a = c.createGain(); s.buffer = buf[n]; a.gain.value = Math.min(1.6, g * vol * 2.2); s.connect(a); a.connect(c.destination); s.start(); return buf[n].duration; }
  /* ---- inside the video file ---- */
  async function codec() { // AAC plays everywhere; Opus only where a browser cannot write AAC
    if (!('AudioEncoder' in window)) return null; const base = { sampleRate: RATE, numberOfChannels: 2, bitrate: 160000 };
    for (const [mux, codec] of [['aac', 'mp4a.40.2'], ['opus', 'opus']]) { try { const s = await AudioEncoder.isConfigSupported({ ...base, codec }); if (s && s.supported) return { mux, cfg: { ...base, codec } }; } catch (e) { /* try the next one */ } } return null;
  }
  async function encode(b, C, muxer) {
    let err = null, zero = null; const enc = new AudioEncoder({ output: (c, m) => { if (err) return; try { if (zero === null) zero = c.timestamp; muxer.addAudioChunk(c, m, c.timestamp - zero); } catch (e) { err = e; } }, error: e => { err = e; } }); enc.configure(C.cfg); const L = b.getChannelData(0), R = b.getChannelData(1), N = 4800;
    for (let i = 0; i < b.length && !err; i += N) { const n = Math.min(N, b.length - i), d = new Float32Array(n * 2); d.set(L.subarray(i, i + n), 0); d.set(R.subarray(i, i + n), n); const a = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i * 1e6 / RATE), data: d }); enc.encode(a); a.close(); }
    await enc.flush(); enc.close(); if (err) throw err;
  }
  return { PACKS, KINDS, RATE, can, bank, mix, ready, play, stop, time, wake, sample, codec, encode, get on() { return !!node; }, get awake() { return !!ctx && ctx.state === 'running'; } };
})();
