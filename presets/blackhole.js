// Black hole: a row of flyers slides past, flat and clear in the middle. Near the edges of the page space itself bends: pictures, lines and numbers stretch and are pulled out of sight.
const LENS = 1600, { pow } = Math;
const WVS = `#version 300 es
precision highp float;
in vec2 aP; uniform vec4 uB, uPg, uWp, uE; uniform vec2 uComp; uniform float uTurn, uZ; out vec2 vP; out float vE;
// uB: place and half size. uPg: half the page, along and across, which way the row runs, -. uWp: pull, where it starts, stretch along, speed
void main(){
  vec2 q=vec2(uB.z*(aP.x*2.-1.),uB.w*(aP.y*2.-1.)), p=uB.xy+q; vP=q; float up=uPg.z;
  float al=up>.5?p.y:p.x, cr=up>.5?p.x:p.y, x=al/uPg.x, a=abs(x), st=uWp.y, e=max(0.,(a-st)/(1.-st)), c=min(e,.96), g=(1.-sqrt(1.-c*c))+max(0.,e-.96)*3.2; vE=e;
  cr*=1.+uWp.x*g; al=sign(x)*uPg.x*(a+uWp.z*(1.-st)*e*e*(.42+.30*min(e,2.)));
  vec2 w=up>.5?vec2(cr,al):vec2(al,cr); vec2 s=uE.xy+uE.z*w; gl_Position=vec4(s.x/uComp.x*2.-1.,1.-s.y/uComp.y*2.,uZ,1.); }`;
const WFS = `#version 300 es
precision highp float; precision highp int;
in vec2 vP; in float vE; out vec4 o; uniform int uKind; uniform vec4 uB, uK, uPg; uniform vec3 uC; uniform float uR; uniform sampler2D uTex;
float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){
  if(uKind==3){ // a soft shadow that bends along
    float d=box(vP,uB.zw-uR,uR*.6), x=clamp(.5-d/(2.*uR),0.,1.); float a=uK.x*x*x*(3.-2.*x); o=vec4(uC*a,a); return; }
  float d=box(vP,uB.zw-1.5,uR), w=max(length(vec2(dFdx(d),dFdy(d))),1e-4), a=clamp(.5-d/w,0.,1.); if(uKind==2) a=1.;
  vec2 uv=vP/uB.zw*.5+.5; vec3 c;
  if(uKind==0){ float s=uK.y*min(vE,1.6)*.011; vec2 dx=uPg.z>.5?vec2(0.,s):vec2(s,0.); // light of each colour bends by its own amount
    vec4 m=texture(uTex,uv); c=s>1e-5?vec3(texture(uTex,clamp(uv-dx,.002,.998)).r,m.g,texture(uTex,clamp(uv+dx,.002,.998)).b):m.rgb; c*=uK.w; float t=min(vE,1.4); c=mix(c,uC,clamp(uK.z*t*t*.62,0.,.92)); }
  else if(uKind==1) c=uC;
  else { o=texture(uTex,uv)*uK.x; return; }
  a*=uK.x; c+=(h1(gl_FragCoord.xy)-.5)/255.; o=vec4(clamp(c,0.,1.)*a,a); }`;
function more(gl, prog, env, D) {
  const G = prog(gl, WVS, WFS), g = G.u, NX = 72, NY = 40, V = [], I = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) V.push(i / NX, j / NY); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i; I.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); }
  const va = gl.createVertexArray(); gl.bindVertexArray(va); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); const l = gl.getAttribLocation(G.p, 'aP'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null);
  const words = new Map(), ready = f => { try { if (document.fonts.check(f)) return 1; document.fonts.load(f); } catch (e) {} return 0; };
  // words on their own little picture; when a page has very many, the oldest go
  function word(s, w, c, fam, px, trk) { const ff = `${fam ? `"${fam}", ` : ''}"Inter Tight", "Inter", "Segoe UI", Arial, sans-serif`, f = `${w} ${px}px ${ff}`, key = [s, w, c, fam, px, trk, ready(`${w} ${px}px "${fam || 'Inter Tight'}"`)].join('|'); let t = words.get(key); if (t) return t; const m = document.createElement('canvas'), x = m.getContext('2d'), L = String(s).split('\n'); const set = () => { x.font = f; if ('letterSpacing' in x) x.letterSpacing = trk * px + 'px'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = c; }; set(); const W = min(4096, ceil(max(...L.map(q => x.measureText(q).width))) + px * 0.4), H = ceil(L.length * px * 1.12 + px * 0.3); m.width = W; m.height = H; set(); L.forEach((q, i) => x.fillText(q, W / 2 + trk * px / 2, px * 0.15 + (i + 0.54) * px * 1.12, W));
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, q] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, q);
    if (words.size > 90) { const k = words.keys().next().value; gl.deleteTexture(words.get(k).t); words.delete(k); } t = { t: tx, w: W / px, h: H / px }; words.set(key, t); return t; }
  const use = (d, box) => { const E = env(); if (E.on !== 3) { E.on = 3; gl.useProgram(G.p); gl.uniform4f(g.uE, ...E.E); gl.uniform2f(g.uComp, ...E.S); gl.uniform1i(g.uTex, 0); gl.uniform1f(g.uZ, 0); gl.activeTexture(gl.TEXTURE0); } gl.uniform4f(g.uPg, ...d.pg); gl.uniform4f(g.uWp, ...d.wp); gl.uniform4f(g.uB, ...box); };
  const go = () => { gl.bindVertexArray(va); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0); gl.enable(gl.DEPTH_TEST); };
  return {
    pic1(d, o) { // a flyer, or a plain piece without a picture
      if (d.sh > 0) { const r = d.box[2] * 0.16; use(d, [d.box[0], d.box[1] + d.box[3] * 0.035, d.box[2] + r * 0.55, d.box[3] + r * 0.55]); gl.uniform1i(g.uKind, 3); gl.uniform3f(g.uC, 0, 0, 0); gl.uniform1f(g.uR, r); gl.uniform4f(g.uK, d.sh, 0, 0, 0); go(); }
      use(d, d.box); const flat = d.i === undefined; if (!flat) gl.bindTexture(gl.TEXTURE_2D, o.texs[d.i % o.texs.length]); gl.uniform1i(g.uKind, flat ? 1 : 0); gl.uniform3f(g.uC, ...d.c); gl.uniform1f(g.uR, d.r); gl.uniform4f(g.uK, d.a === undefined ? 1 : d.a, d.split || 0, d.dim || 0, d.lit || 1); go(); },
    say(d) { const t = word(d.t, d.w || 600, d.c, d.fam, d.px || 64, d.trk || 0), h = d.h * t.h, w = d.h * t.w, k = d.max ? min(1, d.max / w) : 1; use(d, [d.p[0] + (d.ax || 0) * w * k / 2, d.p[1], w * k / 2, h * k / 2]); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(g.uKind, 2); gl.uniform1f(g.uR, 0); gl.uniform4f(g.uK, d.a, 0, 0, 1); if (d.inv) gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE_MINUS_SRC_COLOR); go(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); },
  };
}
//@use lib
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const app = () => { try { return Packs.app.st(); } catch (e) { return null; } };
function make(o, v) {
  const N = o.real || o.n, FH = o.FH, ar = FH / FW, sp = o.speed / clamp(v.pace, 0.4, 2.5), A = frameSize(o), E = curves(v), up = v.way === 'up' || v.way === 'down', wy = v.way === 'right' || v.way === 'down' ? -1 : 1, La = up ? A.H : A.W, Lc = up ? A.W : A.H;
  const tr = 0.98 * sp, hold = o.hold * 0.55 + 0.30, P = hold + tr, D = P * N, rows = v.rows === 'auto' ? 1 : +v.rows;
  // the size: the flyer in the middle stays clear of the bent part, and its neighbours reach in from both sides
  let al = up ? La * 0.50 : La * 0.53, cr = up ? al / ar : al * ar; const room = Lc * (rows > 1 ? 0.60 : 0.66); if (cr > room) { al *= room / cr; cr = room; } al *= v.size; cr *= v.size; const gap = al * 0.115 * v.gap, stp = al + gap, w = up ? cr : al, h = up ? al : cr, rad = min(w, h) * v.round * 0.36, side = up ? h : w;
  const st0 = clamp(max(v.start * 0.62, al / La * 0.94), 0.2, 0.93), dx = v.x * A.W * 0.5, dy = v.y * A.H * 0.5, c1 = rgb(v.b1), ink = rgb(v.ink), pull = rgb(v.pullC), light = lumi(c1) > 0.5;
  const p_ = t => { const n = floor(t / P), m = t - n * P, a = seg(m, hold, P), k = E.GO(a), b = clamp((a - 0.5) * 2); return n + k + 0.030 * v.drift * (m / P - k) + 0.060 * v.bounce * sin(PI * b) * b * (1 - b); };
  const lab = i => (v.names === 'num' ? String(i + 1).padStart(2, '0') : v.names === 'day' ? 'DAY ' + (i + 1) : v.names === 'mon' ? MONTHS[mod(i, 12)].toUpperCase() : '');
  function cards(t) {
    t = mod(t, D); const p = p_(t), sp0 = abs(p_(t + 0.012) - p_(max(0, t - 0.012))) / 0.024 * sp, rush = clamp(sp0 / 4.2) * v.surge, pg = [La / 2, Lc / 2, up ? 1 : 0, 0], wp = [v.pull * (0.62 + 0.55 * rush), lerp(st0, st0 * 0.93, rush), 0.55 * v.pull * (1 + 0.5 * rush), 0], ops = [];
    if (ownBack(v)) ops.push({ k: 'bg', c: c1, c2: rgb(v.b2), c3: mixv(c1, light ? [1, 1, 1] : pull, light ? 0.7 : 0.4), g1: [0, 0, 0.7, light ? 0.5 : 0.30], vig: light ? 0.02 : 0.25 });
    const at2 = (a, c) => (up ? [c + dx, a + dy] : [a + dx, c + dy]), reach = ceil(La * 0.62 / stp) + 1, gc = gap * 0.95, U = min(A.W, A.H);
    for (let r = 0; r < rows; r++) {
      const q = rows === 1 ? 0 : rows === 2 ? r - 0.5 : r - 1, off = q * (cr + gc), flip = rows > 1 && mod(r, 2) === (rows === 2 ? 1 : 0) && v.weave ? -1 : 1, sh = rows === 1 ? 0 : [0, 2, 5][r], pr = flip * p; if (abs(off) - cr / 2 > Lc / 2 * 1.02) continue;
      for (let j = floor(pr) - reach; j <= ceil(pr) + reach; j++) {
        const a = wy * (j - pr) * stp, i = mod(j + sh, N), [x, y] = at2(a, off), near = clamp(1 - abs(j - pr)), bx = [x, y, w / 2, h / 2];
        ops.push({ k: 'pic1', i, box: bx, r: rad, pg, wp, sh: v.shadow * (light ? 0.26 : 0.5), split: v.split * (1 + 0.6 * rush), dim: v.dark, c: pull, lit: 1 });
        if (r !== (rows === 3 ? 1 : 0)) continue;
        const lineA = a - wy * stp / 2, lc = cr / 2 * 0.985; if (v.lines) { const [lx, ly] = at2(lineA, 0), t2 = max(U * 0.0011, 0.9), b = up ? [lx, ly, lc, t2] : [lx, ly, t2, lc]; ops.push({ k: 'pic1', box: b, r: 0, pg, wp, c: ink, a: 0.30 }); }
        if (rows === 1 && v.names !== 'none') { const c = -cr / 2 - U * 0.034, q2 = at2(lineA, up ? cr / 2 + U * 0.020 : c); ops.push({ k: 'say', t: lab(i), w: 600, c: v.ink, p: q2, ax: up ? 1 : 0, h: U * 0.0225 * v.nameS, trk: 0.02, pg, wp, a: 0.92 }); }
        if (rows === 1 && v.under !== 'none' && !up && near > 0.02) { const s = app(), txt = v.under === 'count' ? `${i + 1} / ${N}` : ((s && s.handle && s.handle.name) || 'InspiredDZN'); ops.push({ k: 'say', t: txt, w: 600, c: v.ink, p: at2(a, cr / 2 + U * 0.040), h: U * 0.025 * v.nameS, trk: 0.01, pg, wp, a: E.SOFT(clamp(near * 1.6 - 0.6)) }); }
      }
    }
    if (v.title !== 'none') { const s = app(), hd = s && s.head, txt = (hd ? hd.lines.map(l => l.text).filter(x => x && x.trim()).join('\n') : 'Your headline') || ''; if (txt) { const flat = [0, 0.99, 0, 0], tp = v.title === 'top'; ops.push({ k: 'say', t: txt, w: (hd && hd.weight) || 600, fam: hd && hd.font, trk: -0.03, px: 150, c: tp ? v.ink : '#ffffff', inv: tp ? 0 : 1, p: tp ? [dx, dy - (up ? A.H * 0.44 : cr / 2 + U * 0.14)] : [dx, dy], h: U * 0.078 * v.titleS, max: A.W * 0.9, pg, wp: flat, a: 1 }); } }
    ops.push(...cornerLogo(v, A)); return frameOf(ops, p * stp);
  }
  const windows = Array.from({ length: N }, (_, i) => ({ i, a: mod(i * P - tr * 0.5, D), b: mod(i * P - tr * 0.5, D) + P, open: i * P }));
  return { N: o.n, D, per: P, start: 0, cards, windows: N === 1 ? [{ i: 0, a: 0, b: D, open: 0 }] : windows, clicks: Array.from({ length: N }, (_, i) => ({ t: mod(i * P + hold + tr * 0.5, D), g: 0.5 })), subs: (t, fps, n = 5) => { const m = mod(t, P) - hold; if (m < 0) return [t]; if (n > 3 && m > tr * 0.12 && m < tr * 0.62) n = n * 3; return Array.from({ length: n }, (_, j) => t + j / n * 0.42 / fps); } };
}
const controls = [
  { h: 'Colours' }, looks([['Paper', '#efeff1', '#e6e6ea', '#141416', '#000000'], ['Black', '#0a0a0c', '#121217', '#f4f4f6', '#000000'], ['Lime', '#d6f84e', '#bfe326', '#12160a', '#12160a'], ['Sand', '#efe6d8', '#e2d4be', '#2a2016', '#2a2016'], ['Blue', '#1d5bff', '#0b3bd0', '#ffffff', '#041a66'], ['Night', '#070b1e', '#0d1738', '#e6edff', '#2c55ff'], ['Purple', '#1a0b33', '#2a1258', '#f1e8ff', '#7a3dff'], ['Red', '#d8141f', '#a90c16', '#ffffff', '#3d0206'], ['Green', '#0b5a3a', '#07402a', '#eafff4', '#02140c'], ['White', '#ffffff', '#ffffff', '#111113', '#000000']], ['b1', 'b2', 'ink', 'pullC']),
  C_('b1', 'Background', '#efeff1'), C_('b2', 'Background, lower', '#e6e6ea'), C_('ink', 'Words and lines', '#141416'),
  { h: 'Black hole' }, R_('pull', 'Pull', 1, 0, 2, 0.05, pct), R_('start', 'Where it starts', 1, 0.4, 1.4, 0.02, pct), R_('surge', 'Pulls harder on the move', 1, 0, 2, 0.05, pct), R_('split', 'Colours split', 1, 0, 3, 0.05, pct), R_('dark', 'Dark edges', 0.25, 0, 1.5, 0.05, pct), C_('pullC', 'Edge colour', '#000000'),
  { h: 'The row' }, P_('way', 'Moves to the', 'left', [['left', 'Left'], ['right', 'Right'], ['up', 'Up'], ['down', 'Down']]), P_('rows', 'Rows', 'auto', [['auto', 'One'], ['2', 'Two'], ['3', 'Three']]), { t: 'switch', k: 'weave', label: 'Rows go opposite ways', d: true }, R_('gap', 'Space between', 1, 0.3, 2.5, 0.05, pct), R_('round', 'Round corners', 0.2, 0, 1, 0.02, pct), R_('shadow', 'Shadow', 0.6, 0, 2, 0.05, pct),
  { h: 'Words' }, P_('names', 'On the lines', 'num', [['num', '01, 02'], ['day', 'Day 1'], ['mon', 'Months'], ['none', 'Hide']]), { t: 'switch', k: 'lines', label: 'Thin lines', d: true }, P_('under', 'Under the flyer', 'count', [['count', '1 / 10'], ['handle', 'My handle'], ['none', 'Hide']]), P_('title', 'My headline', 'none', [['none', 'Hide'], ['mid', 'Middle'], ['top', 'On top']]), R_('titleS', 'Headline size', 1, 0.4, 2.4, 0.05, pct), R_('nameS', 'Small words', 1, 0.6, 2, 0.05, pct),
  ...moves(0.8, 0.4), R_('pace', 'Speed', 1, 0.5, 2, 0.05, pct), R_('drift', 'Slow creep', 1, 0, 3, 0.1, pct),
  ...place, ...logoSet('off'), ...backSet('Only the row'),
];
return { controls, make, stage };
