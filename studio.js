{
const $ = q => document.querySelector(q), IN = .0254, FT = .3048, N = Design.N;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };

// ---------- State ----------
const BULBS = { halogen: ['Halogen, clear', 20, 12, 2900], incand: ['Incandescent, clear', 13, 30, 2700], cob: ['LED, single point (COB)', 90, 14, 3000], fil: ['LED, clear filament style', 90, 38, 2700], globe: ['LED, frosted globe', 90, 100, 2700] };
const FORMS = {
  cube: ['Cube', 60, 30, '<path d="M4 9l10-5 10 5v11l-10 5-10-5zM4 9l10 5 10-5M14 14v11"/>'], pyramid: ['Pyramid', 48, 40, '<path d="M14 3L3 21l12 4 10-6zM14 3l1 22"/>'],
  octa: ['Diamond', 44, 30, '<path d="M14 2L4 13l10 13 10-13zM4 13l9 4 11-4M14 2l-1 15 1 9"/>'], house: ['House', 93, 0, '<path d="M4 12l7-8 13 3v14l-9 4-11-4zM4 12l11 3 9-8M11 4M15 15v10"/>'], flat: ['Flat panel', 65, 40, '<path d="M14 3l11 11-11 11L3 14zM14 8l6 6-6 6-6-6z"/>'] };
const PALS = [['Blue and saffron', '#1b4fa8', '#1b4fa8', '#a8200f', '#ffffff', '#d08a12', '#ffffff', '#5a4b3f', '#e6e3dd'], ['Black and white', '#0d0d0e', '#0d0d0e', '#eeeae4', '#eeeae4', '#eeeae4', '#eeeae4', '#3c322b', '#eeeae4'], ['White and red', '#f1ece6', '#f1ece6', '#b3130f', '#b3130f', '#b3130f', '#b3130f', '#57483d', '#eeeae4'],
  ['Red and leaf', '#a5130f', '#a5130f', '#7d9a14', '#eeeae4', '#7d9a14', '#eeeae4', '#6e6256', '#eeeae4'], ['Turquoise', '#0a8f97', '#0a8f97', '#0a6a78', '#0a6a78', '#eeeae4', '#eeeae4', '#6b4d30', '#eeeae4'], ['Black in violet', '#0d0d0e', '#2b2140', '#5b3b8c', '#5b3b8c', '#d9a514', '#5b3b8c', '#4a3d36', '#e6e3dd']];
const PK = ['outer', 'inner', 'left', 'right', 'back', 'front', 'floor', 'ceil'];
const DEF = { form: 'cube', size: 60, hang: 30, turn: 0, tilt: 45, stand: 24, design: 'c1', upload: '', rect: null, upName: '', mode: 'auto', swap: false, rep: 1, frame: 2, wb: .6,
  bulb: 'halogen', watts: 300, lumens: 6000, src: 12, kelvin: 2900, dim: 100, lift: 0, lamps: 4, spread: 60, ldist: 84, ev: 0, w: 34, d: 32, h: 15, gloss: 55, finish: 1, people: 1, crowd: 'stand', fov: 68, away: 100 };
PK.forEach((k, i) => DEF[k] = PALS[0][i + 1]);
// Until version 10 the piece hung turned by 24 degrees unless you changed it. Designs saved back then, which have no walk distance yet, now hang straight.
function straight(j) { return j && !('away' in j) && j.turn === 24 ? { ...j, turn: 0 } : j; }
let S = { ...DEF, ...(straight(store.get('studio')) || {}) }, cam = store.get('studio-cam') || null, versions = store.get('studio-versions') || [], tab = 'Panel', hist = [JSON.stringify(S)], hi = 0, info = { line: .02, open: .5, loose: 0 }, skipped = [];
if (!FORMS[S.form]) S = { ...DEF };

const ftin = m => { const i = Math.round(m / IN); return i < 24 ? `${(m / IN).toFixed(m / IN < 10 ? 1 : 0)} in` : `${Math.floor(i / 12)} ft${i % 12 ? ` ${i % 12} in` : ''}`; };
const inch = v => v < 24 ? `${v} in` : ftin(v * IN);

// ---------- Geometry (metres, y up) ----------
const V = { a: (p, q) => p.map((x, i) => x + q[i]), s: (p, q) => p.map((x, i) => x - q[i]), m: (p, k) => p.map(x => x * k), d: (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], x: (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], n: p => V.m(p, 1 / Math.hypot(...p)) };
function build() {
  const s = S.size * IN, h = s / 2; let polys = [], c = [0, 0, 0], low = 0, top = 0;
  if (S.form === 'cube') { const p = (x, y, z) => [x * h, y * h, z * h]; polys = [[p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)], [p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)], [p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)], [p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)], [p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)], [p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)]]; low = -h; top = h; }
  if (S.form === 'pyramid') { const H = s * 1.1, l = -H * .33, b = [[-h, l, h], [h, l, h], [h, l, -h], [-h, l, -h]], a = [0, l + H, 0]; polys = b.map((p, i) => [p, b[(i + 1) % 4], a]); polys.push([...b].reverse()); low = l; top = l + H; }
  if (S.form === 'octa') { const H = s * .75, b = [[-h, 0, h], [h, 0, h], [h, 0, -h], [-h, 0, -h]]; b.forEach((p, i) => { const q = b[(i + 1) % 4]; polys.push([p, q, [0, H, 0]], [q, p, [0, -H, 0]]); }); low = -H; top = H; }
  if (S.form === 'house') { const w = s * 58 / 93 / 2, d = s * 72 / 93 / 2, e = s * .66, y = -s * .42, P = (x, yy, z) => [x, y + yy, z];
    polys = [[P(-w, 0, d), P(w, 0, d), P(w, e, d), P(0, s, d), P(-w, e, d)], [P(w, 0, -d), P(-w, 0, -d), P(-w, e, -d), P(0, s, -d), P(w, e, -d)], [P(w, 0, d), P(w, 0, -d), P(w, e, -d), P(w, e, d)], [P(-w, 0, -d), P(-w, 0, d), P(-w, e, d), P(-w, e, -d)], [P(w, e, d), P(w, e, -d), P(0, s, -d), P(0, s, d)], [P(-w, e, -d), P(-w, e, d), P(0, s, d), P(0, s, -d)]]; low = y; top = y + s; }
  const W = S.w * FT, D = S.d * FT, H = S.h * FT;
  let cy, rot, wire = null;
  if (S.form === 'flat') { const a = S.tilt * Math.PI / 180, R = h * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))), z = -D / 2 + S.stand * IN; cy = Math.min(H - R - .05, S.hang * IN + R); rot = p => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]];
    polys = [[[-h, -h, 0], [h, -h, 0], [h, h, 0], [-h, h, 0]]]; c = [0, cy, z]; }
  else { const a = S.turn * Math.PI / 180; cy = Math.min(H - top - .05, Math.max(.004, S.hang * IN) - low); rot = p => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)]; c = [0, cy, 0]; if (S.hang > 4) wire = [0, cy + top, 0]; }
  const faces = polys.map(P => { P = P.map(p => V.a(rot(p), c)); const n = V.n(V.x(V.s(P[1], P[0]), V.s(P[2], P[0]))); let u = S.form === 'flat' ? rot([1, 0, 0]) : Math.abs(n[1]) > .95 ? rot([1, 0, 0]) : V.n(V.x([0, 1, 0], n)); let v = V.x(n, u); if (S.form === 'octa' && n[1] < 0) { u = V.m(u, -1); v = V.m(v, -1); } const o = P[0], q = P.map(p => { const e = V.s(p, o); return [V.d(e, u), V.d(e, v)]; });
    const x = q.map(a => a[0]), y = q.map(a => a[1]), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), m = [x.reduce((a, b) => a + b) / x.length, y.reduce((a, b) => a + b) / y.length];
    const E = q.map((a, i) => { const b = q[(i + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let e = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; let k = -(e[0] * a[0] + e[1] * a[1]); if (e[0] * m[0] + e[1] * m[1] + k < 0) { e = [-e[0], -e[1]]; k = -k; } return [...e, k]; });
    while (E.length < 5) E.push([0, 0, 1e3]);
    const side = Math.max(x1 - x0, y1 - y0) - 2 * S.frame * IN; return { o, u, v, n, E, m: [(x0 + x1) / 2, (y0 + y1) / 2, side, side], side }; });
  // lights
  const real = S.lumens * S.dim / 100, K = S.kelvin * (S.bulb === 'halogen' || S.bulb === 'incand' ? Math.pow(S.dim / 100, .12) : 1);
  let L, dir, I, cosO = -2;
  if (S.form === 'flat') { const n = S.lamps, z = Math.min(D / 2 - .1, c[2] + S.ldist * IN), r = S.spread * IN; L = []; for (let i = 0; i < n; i++) { const a = n === 1 ? 0 : Math.PI / 4 + i * 2 * Math.PI / n; L.push([n === 1 ? 0 : r * Math.cos(a), Math.max(.15, Math.min(H - .15, cy + (n === 1 ? 0 : r * Math.sin(a)))), z]); }
    dir = L.map(p => V.n(V.s(c, p))); cosO = Math.cos(33 * Math.PI / 180); I = real / (2 * Math.PI * (1 - cosO)); }
  else { L = [[0, cy + S.lift / 100 * (S.lift > 0 ? top : -low) * .8, 0]]; dir = [[0, -1, 0]]; I = real / 4 / Math.PI; }
  // numbers for the readout
  let gap = 1e9; for (const f of faces) gap = Math.min(gap, Math.abs(V.d(V.s(f.o, L[0]), f.n)));
  const far = S.form === 'flat' ? L[0][2] + D / 2 : Math.min(W, D) / 2, src = S.src / 1000, mag = far / gap, blur = src * (far - gap) / gap, side = faces[0].side, line = info.line * side / S.rep;
  return { faces, L, dir, I, K, cosO, W, D, H, wire, cy, mag, blur, line, shadow: line * mag, lux: I / far / far, far, s };
}
const lin = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return .92 * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); });
// White balance: how far the picture adapts to the bulb's color. 0 = not at all, 1 = fully. Brightness stays the same.
function balance() { const L = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2], a = kelvin(G.K), g = a.map(v => Math.pow(Math.max(v, .02), -S.wb)), k = L(a) / L(a.map((v, i) => v * g[i])); return g.map(v => v * k); }
function kelvin(K) { const f = K => { const t = K / 100, c = v => Math.max(0, Math.min(255, v)); return [t <= 66 ? 255 : c(329.7 * Math.pow(t - 60, -.1332)), t <= 66 ? c(99.47 * Math.log(t) - 161.12) : c(288.1 * Math.pow(t - 60, -.0755)), t >= 66 ? 255 : t <= 19 ? 0 : c(138.52 * Math.log(t - 10) - 305.04)].map(v => (v / 255) ** 2.2); };
  const a = f(K), w = f(3700), r = a.map((x, i) => x / w[i]), l = .2126 * r[0] + .7152 * r[1] + .0722 * r[2]; return r.map(x => x / l); } // camera balanced to 3700 K, equal brightness

// ---------- Phones ----------
// Small touch screens get their own layout: the art fills the screen and the controls slide over it. Computers and tablets never match.
const small = matchMedia('(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 500px)');
let phone = small.matches;
// An upright phone is much taller than it is wide, so the lens takes in more, or the walls would be cut off.
const widen = () => phone && cv.height > cv.width ? Math.pow(cv.height / cv.width, cam.out ? 1 : .46) : 1;
const lens = () => Math.tan((cam.out ? 40 : S.fov) * Math.PI / 360) * widen();

// ---------- Renderer: a small progressive path tracer ----------
const cv = $('#view'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
let G = null, ok = false, dirty = true;
function program(fsrc) { const p = gl.createProgram(), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s.trim()); gl.compileShader(x); gl.attachShader(p, x); return x; }, par = gl.getExtension('KHR_parallel_shader_compile');
  const a = sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*4.-1.;gl_Position=vec4(p,0.,1.);}'), b = sh(gl.FRAGMENT_SHADER, fsrc); gl.linkProgram(p);
  const u = {}; return { p, done: () => !par || gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR), check() { if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error((gl.getShaderInfoLog(a) || '') + (gl.getShaderInfoLog(b) || '') + gl.getProgramInfoLog(p)); }, u: n => n in u ? u[n] : u[n] = gl.getUniformLocation(p, n) }; }
let fmt = null;
function target(w, h, f = fmt) { const mk = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f[0], w, h, 0, gl.RGBA, f[1], null); for (const k of ['MIN', 'MAG']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}_FILTER`], gl.NEAREST); for (const k of 'ST') gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_WRAP_${k}`], gl.CLAMP_TO_EDGE); const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f: b }; };
  return { w, h, W: w, H: h, a: mk(), b: mk(), n: 0 }; }
const drop = T => { if (T) for (const x of [T.a, T.b]) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } };
let trace, bounce, blur, lmS, lmSum = 0, show, maskTex, lo, hiT, lmT, compiled = false;
// Work is cut into small pieces, one in flight at a time, sized from how long the last one took, so a modest graphics chip never stalls.
let fence = null, sentAt = 0, sent = 0, looks = 0, slow = 0, pxCap = Math.min(4.5e6, Math.max(20000, 2 * store.get('studio-px') || 4.5e6)), px = Math.min(16000, pxCap);
function mark(n) { fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); sentAt = performance.now(); sent = n; looks = 0; }
function idle() { if (!fence) return true; const t = performance.now() - sentAt; looks++; if (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED && t < 2000) return false; gl.deleteSync(fence); fence = null;
  // A long wait with few looks means the page was paused, not that drawing was slow. So one slow piece is taken as a hiccup, and only several in a row as a trend.
  if (t > 40 || t > 30 && looks > 2) { slow += looks > 2 ? 2 : 1; if (slow > 3) px = Math.max(3000, px * (t > 90 ? .5 : .75)); } else { slow = 0; if (sent > px * .3 && (t < 24 || looks < 2)) px = Math.min(pxCap, px * 1.35); } return true; }
function setup() {
  if (gl.getExtension('EXT_color_buffer_float')) fmt = [gl.RGBA32F, gl.FLOAT]; else if (gl.getExtension('EXT_color_buffer_half_float')) fmt = [gl.RGBA16F, gl.HALF_FLOAT]; else throw Error('no float targets');
  const src = $('#fs').textContent.trim(); trace = program(src); bounce = program(src.replace('\n', '\n#define BOUNCE\n')); show = program($('#ds').textContent); blur = program($('#bs').textContent); maskTex = gl.createTexture(); gl.bindVertexArray(gl.createVertexArray()); lo = hiT = lmT = lmS = null; lmKey = ''; fence = null; Visitors.lose(); compiled = false; dirty = true; ok = true; $('#wait').hidden = false; $('#stop').hidden = true;
}
function sendMask(m) { info = Design.check(m); if (!ok) return; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, maskTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, m); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of 'ST') gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_WRAP_${k}`], gl.REPEAT); }
const exposure = () => .11 * 2 ** S.ev;
function camera() { const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), f = [sy * cp, sp, -cy * cp], r = [cy, 0, sy]; let p = cam.p;
  if (cam.out) p = V.a([0, G.H * .45, 0], V.m(f, -cam.dist)); return { p, f, r, u: V.x(r, f) }; }
function uniforms(pr) {
  const u = pr.u, c = camera(), flat = (k, w) => { const a = new Float32Array(8 * w); G.faces.forEach((f, i) => a.set(f[k], i * w)); return a; }, e = new Float32Array(120); G.faces.forEach((f, i) => f.E.forEach((x, j) => e.set(x, (i * 5 + j) * 3)));
  gl.useProgram(pr.p); gl.uniform3f(u('room'), G.W, G.H, G.D); gl.uniform3fv(u('camP'), c.p); gl.uniform3fv(u('camR'), c.r); gl.uniform3fv(u('camU'), c.u); gl.uniform3fv(u('camF'), c.f); gl.uniform1f(u('tanF'), lens()); for (const k of ['dP', 'dR', 'dU', 'dF']) gl.uniform3f(u(k), 0, 0, 0);
  gl.uniform1i(u('nf'), G.faces.length); gl.uniform3fv(u('fo'), flat('o', 3)); gl.uniform3fv(u('fu'), flat('u', 3)); gl.uniform3fv(u('fv'), flat('v', 3)); gl.uniform3fv(u('fn'), flat('n', 3)); gl.uniform4fv(u('fm'), flat('m', 4)); gl.uniform3fv(u('fe'), e); gl.uniform1f(u('frameW'), S.frame * IN); gl.uniform1f(u('rep'), S.rep);
  const l3 = a => { const f = new Float32Array(12); a.forEach((x, i) => f.set(x, i * 3)); return f; };
  gl.uniform1i(u('nl'), G.L.length); gl.uniform3fv(u('lp'), l3(G.L)); gl.uniform3fv(u('ld'), l3(G.dir)); gl.uniform1f(u('lr'), S.src / 2000); gl.uniform1f(u('li'), G.I); gl.uniform1f(u('cosO'), G.cosO); gl.uniform3fv(u('lc'), kelvin(G.K)); gl.uniform1f(u('showB'), S.form === 'flat' ? 0 : 1); gl.uniform1f(u('bClamp'), 12 / exposure());
  const cw = new Float32Array(18);['left', 'right', 'back', 'front', 'floor', 'ceil'].forEach((k, i) => cw.set(lin(S[k]), i * 3)); gl.uniform3fv(u('colW'), cw); gl.uniform3fv(u('outer'), lin(S.outer)); gl.uniform3fv(u('inner'), lin(S.inner)); gl.uniform1f(u('gloss'), S.gloss / 100); gl.uniform1f(u('finish'), S.finish);
  if (pr === trace) Visitors.send(gl, u, S.people, cam.out ? null : [cam.p[0], cam.p[2], tour || filming ? 1.4 : .9]); gl.uniform4fv(u('wire'), G.wire ? [...G.wire, 1] : [0, 0, 0, 0]);
  gl.uniform1i(u('mask'), 0); gl.uniform1i(u('prev'), 1); gl.uniform1i(u('lm'), 2);
}
function pass(pr, T, spp, ns, wt, y, h) { // refine rows y..y+h of a target
  gl.useProgram(pr.p); const u = pr.u; gl.uniform2f(u('res'), T.w, T.h); gl.uniform1i(u('frame'), T.n + (T.seed || 0)); gl.uniform1i(u('first'), T.n ? 0 : 1); gl.uniform1i(u('spp'), spp); gl.uniform1i(u('ns'), ns); gl.uniform1f(u('wt'), wt); gl.uniform1f(u('pre'), pr === bounce ? 0 : T === lo || T.film ? 1 : 1 / Math.sqrt(T.n + 1)); // smooth while things change, exact as the still picture builds up
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, maskTex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.a.t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, pr === bounce ? null : lmS.a.t); if (pr === trace) Visitors.bind(gl); gl.bindFramebuffer(gl.FRAMEBUFFER, T.b.f); gl.viewport(0, 0, T.w, T.h);
  gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y, T.w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
  if (y + h >= T.h) { [T.a, T.b] = [T.b, T.a]; T.n++; }
}
function present(T, fb, w, h) { gl.useProgram(show.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.a.t); gl.uniform1i(show.u('t'), 0); gl.uniform2f(show.u('res'), w, h); gl.uniform2f(show.u('sz'), T.w, T.h); gl.uniform3fv(show.u('wb'), balance()); gl.uniform1f(show.u('ex'), exposure()); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!fb && !$('#hold').hidden) $('#hold').hidden = true; }

let movedAt = 0, last = 0, exporting = false, filming = false, keys = new Set(), raf = 0;
const MAX = 500;
function size() { if (filming || exporting && phone) return; const r = $('#stage').getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.5), w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k)); if (cv.width !== w || cv.height !== h) { freeze(); cv.width = w; cv.height = h; touch(); } }
// Changing the size of the view empties it. On a phone that happens every time the controls open, so the last picture stays on top until a new one is drawn.
function freeze() { const c = $('#hold'); if (!phone || !compiled || !c.hidden) return; c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); c.hidden = false; }
function fit(T, k, f) { const w = Math.max(2, Math.round(cv.width * k)), h = Math.max(2, Math.round(cv.height * k)); if (!T || T.W !== cv.width || T.H !== cv.height) { drop(T); T = target(cv.width, cv.height, f); } T.w = w; T.h = h; return T; } // the memory is set aside once per window size, and smaller pictures use part of it
const scaleFor = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Math.sqrt(n / (cv.width * cv.height)) * 8) / 8)); // in eighths, so targets are rarely remade
// Sharpness changes only when it has to for a while, because going back and forth between two sizes looks like flicker.
let scale = 0, unsure = 0; function steady(k, now) { if (k === scale) unsure = now; else if (Math.abs(k - scale) > .3 || now - unsure > 1200) { scale = k; unsure = now; } return scale; }
function touch() { dirty = true; movedAt = performance.now(); }
function band(pr, T, n, spp = 1, ns = 1, wt = 1 / (T.n + 1)) { T.row = T.row || 0; const h = Math.max(1, Math.min(T.h - T.row, Math.floor(n / T.w / spp))); pass(pr, T, spp, ns, wt, T.row, h); T.row += h; if (T.row >= T.h) { T.row = 0; return h * T.w * spp; } return -h * T.w * spp; } // negative while a pass is unfinished
// Bounced light is stored on the surfaces, so walking around costs nothing and adds no grain. It is refreshed only when the design changes.
let lmKey = '', lmAge = 0; const LM = [320, 120], LMMAX = 500;
const sceneKey = () => maskKey + JSON.stringify({ ...S, upload: 0, wb: 0, ev: 0, fov: 0, upName: 0, people: 0, crowd: 0, away: 0 });
function bounceStep(n) { if (lmAge >= LMMAX) return 0; const spp = Math.max(1, Math.min(12, Math.floor(n / (LM[0] * LM[1])))); const wt = !lmT.n ? 1 : lmT.n === lmAge ? 1 / (lmT.n + 1) : lmAge < 40 ? .1 : 1 / (lmAge - 20); const d = band(bounce, lmT, n, spp, 1, wt); if (d > 0) { lmAge++; lmSum = lmAge === 1 && lmT.n > 1 ? 400 : lmSum + spp; smooth(); } return Math.abs(d); }
function smooth() { gl.useProgram(blur.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, lmT.a.t); gl.uniform1i(blur.u('t'), 0); gl.uniform1f(blur.u('sg'), Math.max(.8, Math.min(2.6, 2.6 * Math.sqrt(150 / lmSum)))); gl.bindFramebuffer(gl.FRAMEBUFFER, lmS.a.f); gl.viewport(0, 0, ...LM); gl.drawArrays(gl.TRIANGLES, 0, 3); }
const settled = () => lmAge >= 45;
function prepare() { G = build(); place(); uniforms(trace); uniforms(bounce); if (!lmT) { lmT = target(...LM); lmS = target(...LM); } const k = sceneKey(); if (k !== lmKey) { lmKey = k; if (lmT.n) { lmT.seed = (lmT.seed || 0) + 1000; } lmAge = 0; lmT.row = 0; } }
// Visitors stand in set places, or stroll around the art and stop to look at it. They move only between pictures.
const strolling = () => S.crowd === 'walk' && S.people > 0 && Visitors.ready;
function space(eye) { const c = artCenter(), flat = S.form === 'flat', half = S.size * IN / 2; return { W: G.W, D: G.D, art: [c[0], c[2]], flat, round: flat ? half : half * 1.42 + .55, eye: eye && !cam.out ? [cam.p[0], cam.p[2]] : null }; }
let placed = '', crowdAt = 0;
function place() { const k = [S.form, S.size, S.w, S.d, S.stand, S.turn, S.crowd].join(); if (k !== placed) { const was = placed.split(',').pop(); placed = k; if (S.crowd !== 'walk' || was !== 'walk') Visitors.stand(space()); } }
function people() { if (S.people && !Visitors.ready) Visitors.load().then(touch, () => toast('The visitors could not be loaded.')); }
function frame(now) {
  raf = requestAnimationFrame(frame); if (!ok || exporting || document.hidden) { last = now; return; }
  if (!compiled) { if (![trace, bounce, blur, show].every(p => p.done())) return; try { trace.check(); bounce.check(); blur.check(); show.check(); } catch (e) { console.error(e); ok = false; $('#wait').hidden = true; $('#nogl').hidden = false; return; } compiled = true; dirty = true; }
  const dt = Math.min(100, now - last); last = now; walk(dt / 1000);
  if (!idle()) return; if (strolling()) { dirty = true; movedAt = now; }
  const still = now - movedAt > 180, share = settled() ? .8 : .5;
  // A started picture is always finished, or nothing would ever reach the screen while the visitor keeps moving.
  if (dirty && !(lo && lo.row && lo.W === cv.width && lo.H === cv.height)) { if (strolling()) { place(); Visitors.step(Math.min(.1, (now - crowdAt) / 1000), space(true), S.people); } crowdAt = now; prepare(); lo = fit(lo, steady(scaleFor(px * share * .7, .25, 1), now), [gl.RGBA16F, gl.HALF_FLOAT]); lo.n = 0; lo.row = 0; lo.seed = 0; // the same grain every time, so what stands still looks still
    if (hiT) { hiT.n = 0; hiT.row = 0; } dirty = false; }
  let used = bounceStep(settled() ? still ? px * .3 : px * .2 : px * .5);
  if (!lmT.n) return mark(used);
  if (!still || !settled() || lo.n < 6) { // moving, or light still settling
    if (still && lo.n >= 12 && !settled()) lo.n = 1; const area = lo.w * lo.h, spp = Math.max(1, Math.min(4, Math.floor(px * share / area))), d = band(trace, lo, Math.max(px * share, area / 4), spp, 4); used += Math.abs(d);
    if (d > 0) { present(lo, null, cv.width, cv.height); $('#wait').hidden = true; } return mark(used); }
  if (!hiT || !hiT.n && !hiT.row) hiT = fit(hiT, scaleFor(px * 8, .375, 1)); if (hiT.n >= MAX) return used ? mark(used) : 0;
  const d = band(trace, hiT, px, 1, 2); used += Math.abs(d); if (d > 0 && hiT.n >= 6) present(hiT, null, cv.width, cv.height); mark(used);
}
function lost() { ok = false; exporting = false; pxCap = Math.max(20000, Math.min(pxCap, px) / 4); px = Math.min(8000, pxCap); store.set('studio-px', pxCap); $('#wait').hidden = false; setTimeout(() => { if (!ok) { $('#wait').hidden = true; $('#stop').hidden = false; } }, 5000); }
$('#again').onclick = () => { store.set('studio', S); location.reload(); };

// ---------- Camera ----------
function clampCam() { if (cam.out) { cam.dist = Math.max(4, Math.min(60, cam.dist)); cam.pitch = Math.max(-1.5, Math.min(-.05, cam.pitch)); return; } cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch)); const x = S.w * FT / 2 - .25, z = S.d * FT / 2 - .25; cam.p[0] = Math.max(-x, Math.min(x, cam.p[0])); cam.p[2] = Math.max(-z, Math.min(z, cam.p[2])); cam.p[1] = Math.min(1.65, S.h * FT - .1); }
function go(dx, dz) { endTour(); if (cam.out) { cam.dist -= dz * 2; cam.yaw -= dx * .3; } else { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); cam.p[0] += dx * c + dz * s; cam.p[2] += dx * s - dz * c; } cam.view = ''; clampCam(); touch(); saveCam(); }
const KEY = { ArrowUp: 'f', w: 'f', ArrowDown: 'b', s: 'b', ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r' };
// Right mouse button: hold to walk forward, push the mouse up, down, left or right to go that way, tap for one step.
let stick = null, thumb = null, glide = 0;
function walk(t) {
  let x = keys.has('r') - keys.has('l'), z = keys.has('f') - keys.has('b');
  if (stick && (stick.moved || performance.now() - stick.t > 120)) { x += stick.x; z += stick.z; }
  if (thumb) { x += thumb.x; z += thumb.z; }
  if (glide > 0) { z += Math.min(1, glide / .12); glide -= t; }
  if (!x && !z) return tour && stroll(t); const v = 2.2 * t, had = cam.view; go(x * v, z * v); if (had) drawViews();
}
// Automatic walk: a loop around the piece, or a sweep back and forth in front of a flat panel, always turned to face it.
let tour = null;
function endTour() { if (tour) { tour = null; drawViews(); } }
function startTour() {
  if (cam.out) setView('Entrance'); const c = artCenter(); cam.view = ''; glide = 0;
  tour = { a: Math.atan2(cam.p[2] - c[2], cam.p[0] - c[0]), dir: 1, r: Math.hypot(cam.p[0] - c[0], cam.p[2] - c[2]), v: 0 }; drawViews();
}
function artCenter() { const n = G.faces.length, m = G.faces.map(f => V.a(f.o, V.a(V.m(f.u, f.m[0]), V.m(f.v, f.m[1])))); return [0, 1, 2].map(i => m.reduce((s, p) => s + p[i], 0) / n); }
function stroll(t) {
  const c = artCenter(), flat = S.form === 'flat', half = S.size * IN / 2, near = (flat ? .6 : half * 1.42) + .5, hx = G.W / 2 - .45, hz = G.D / 2 - .45;
  if (flat) { const off = Math.atan2(Math.sin(tour.a - Math.PI / 2), Math.cos(tour.a - Math.PI / 2)); if (Math.abs(off) > .95) tour.dir = -Math.sign(off); }
  // far enough back that the piece takes up about a quarter of the picture's height, inside the walls, and well behind anyone standing (strolling visitors step aside instead)
  let r = Math.max(half * 2.5, half / (.26 * lens() * Math.min(1, cv.width / cv.height))) * S.away / 100; const ca = Math.cos(tour.a), sa = Math.sin(tour.a);
  let wall = 99; for (const [w, k] of [[(ca > 0 ? hx - c[0] : hx + c[0]), Math.abs(ca)], [(sa > 0 ? hz - c[2] : hz + c[2]), Math.abs(sa)]]) if (k > .01) wall = Math.min(wall, w / k); r = Math.min(r, wall);
  if (S.crowd !== 'walk') for (const p of Visitors.walkers.slice(0, S.people)) { const x = p.x - c[0], z = p.z - c[2], R = Math.hypot(x, z), d = Math.abs(Math.atan2(Math.sin(Math.atan2(z, x) - tour.a), Math.cos(Math.atan2(z, x) - tour.a))); if (d * R < 1.8) r = Math.min(wall, Math.max(r, R + 1.6)); }
  r = Math.max(near, r); const ease = k => 1 - Math.exp(-t * k);
  tour.v += (tour.dir * .7 - tour.v) * ease(1.5); tour.r += Math.max(-1.2 * t, Math.min(1.2 * t, (r - tour.r) * ease(1.2))); tour.a += tour.v * t / Math.max(1, tour.r);
  cam.p[0] = c[0] + Math.cos(tour.a) * tour.r; cam.p[2] = c[2] + Math.sin(tour.a) * tour.r; clampCam();
  const x = c[0] - cam.p[0], y = c[1] - cam.p[1], z = c[2] - cam.p[2], turn = Math.atan2(x, -z) - cam.yaw; cam.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * ease(3); cam.pitch += (Math.atan2(y, Math.hypot(x, z)) - cam.pitch) * ease(3);
  clampCam(); touch(); saveCam();
}
const VIEWS = { Entrance: () => ({ p: [S.w * FT * .1, 1.65, S.d * FT * .44], yaw: -.16, pitch: .06 }), Corner: () => ({ p: [S.w * FT * .44, 1.65, S.d * FT * .44], yaw: -.8, pitch: .05 }), Close: () => ({ p: [.35, 1.65, S.form === 'flat' ? -S.d * FT / 2 + 2.6 : S.size * IN / 2 + 1.5], yaw: -.13, pitch: .12 }), Beneath: () => ({ p: [1.7, 1.65, 1.6], yaw: -.82, pitch: .75 }), Cutaway: () => ({ out: true, p: [0, 1.65, 0], dist: Math.max(S.w, S.d) * FT * 1.75, yaw: -.6, pitch: -.5 }) };
let camT; const saveCam = () => { clearTimeout(camT); camT = setTimeout(() => store.set('studio-cam', cam), 400); };
function setView(k) { tour = null; cam = { ...VIEWS[k](), view: k }; clampCam(); touch(); saveCam(); drawViews(); }
const drawViews = () => { $('#views').innerHTML = Object.keys(VIEWS).map(k => `<button data-v="${k}" aria-pressed="${cam.view === k}">${k}</button>`).join('') + `<button id="tour" aria-pressed="${!!tour}">${tour ? 'Stop walking' : 'Walk around the art'}</button><label>Walk distance<input type="range" id="away" min="50" max="200" step="5" value="${S.away}" aria-label="Distance of the walk from the art"><output>${away()}</output></label>`; $('#place').innerHTML = `<span>${tour ? 'Walking' : cam.view || 'Places'}<svg width="16" height="16" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10l8 8 8-8"/></svg></span>`; };
// How far back the walk goes, compared with the standard distance. It never goes through a wall, so in a small room the walls decide.
const away = () => S.away === 100 ? 'Standard' : S.away < 100 ? `${100 - S.away}% closer` : `${S.away - 100}% farther`;
function showAway() { const i = $('#away'); if (i) { i.value = S.away; $('#views output').textContent = away(); } }
$('#views').oninput = e => { if (e.target.id === 'away') { S.away = +e.target.value; showAway(); } };
$('#views').onchange = () => apply();
$('#views').onclick = e => { if (e.target.closest('#tour')) { tour ? endTour() : startTour(); menu(''); if (!phone) $('#tour').focus({ preventScroll: true }); return; } const b = e.target.closest('[data-v]'); if (b) { setView(b.dataset.v); menu(''); } };
{ const P = new Map(); let pinch = 0, from = [0, 0]; const ring = $('#stick');
  const mouse = e => e.pointerType === 'mouse', looking = e => !mouse(e) || e.buttons & 5;
  const aim = () => { ring.firstElementChild.style.transform = `rotate(${Math.atan2(stick.x, stick.z)}rad)`; };
  const steer = e => { // pressing a second mouse button arrives as a move, so every mouse event is checked here
    const on = mouse(e) && e.buttons & 2;
    if (on && !stick) { stick = { px: e.clientX, py: e.clientY, x: 0, z: 1, t: performance.now(), moved: false }; glide = 0; const r = $('#stage').getBoundingClientRect(); ring.style.left = e.clientX - r.left + 'px'; ring.style.top = e.clientY - r.top + 'px'; ring.hidden = false; aim(); }
    else if (!on && stick) { if (!stick.moved && performance.now() - stick.t < 220) glide = .3; stick = null; ring.hidden = true; }
    else if (on && !looking(e)) { const dx = e.clientX - stick.px, dy = e.clientY - stick.py, d = Math.hypot(dx, dy); if (d > 16) { stick.x = dx / d; stick.z = -dy / d; stick.moved = true; aim(); } } };
  const letGo = () => { stick = null; glide = 0; ring.hidden = true; };
  // Double-click walks forward a bit. Each further click keeps the walk going.
  cv.onclick = e => { if (e.detail > 1 && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8) glide = .5; };
  cv.oncontextmenu = e => e.preventDefault(); addEventListener('blur', letGo);
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); cv.focus({ preventScroll: true }); endTour(); from = [e.clientX, e.clientY]; steer(e); if (looking(e)) P.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; };
  cv.onpointermove = e => { steer(e); if (!looking(e)) { P.delete(e.pointerId); return; } const p = P.get(e.pointerId); if (!p) { if (mouse(e) && cv.hasPointerCapture(e.pointerId)) P.set(e.pointerId, [e.clientX, e.clientY]); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) go(0, (d - pinch) * .015); pinch = d; return; }
    const k = .0032 * (cam.out ? 1.6 : 1); cam.yaw += cam.out ? dx * k : -dx * k; cam.pitch += cam.out ? -dy * k : dy * k; cam.view && (cam.view = '', drawViews()); clampCam(); touch(); saveCam(); };
  // On a phone a tap puts away whatever is open, or hides and shows the buttons. Two taps walk forward.
  let tapT = 0, tapAt = 0, tapped = [0, 0], many = false, busy = false, since = 0;
  cv.addEventListener('pointerdown', e => { if (!phone) return; if (P.size > 1) many = true; else { many = false; since = performance.now(); } }); cv.addEventListener('pointerdown', () => { busy = !!tour; }, true);
  const tap = e => { const now = performance.now(); if (!phone || many || busy || now - since > 350 || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10) return; clearTimeout(tapT);
    if (now - tapAt < 320 && Math.hypot(e.clientX - tapped[0], e.clientY - tapped[1]) < 40) { glide = .5; return; } tapAt = now; tapped = [e.clientX, e.clientY]; tapT = setTimeout(tapArt, 330); };
  cv.onpointerup = e => { steer(e); tap(e); P.delete(e.pointerId); pinch = 0; }; cv.onpointercancel = e => { letGo(); P.delete(e.pointerId); pinch = 0; };
  cv.addEventListener('wheel', e => { e.preventDefault(); go(0, -Math.sign(e.deltaY) * .3); drawViews(); }, { passive: false });
  cv.onkeydown = e => { const k = KEY[e.key]; if (k && !e.ctrlKey && !e.metaKey) { e.preventDefault(); keys.add(k); drawViews(); } }; cv.onkeyup = e => keys.delete(KEY[e.key]); addEventListener('blur', () => keys.clear()); cv.onblur = () => keys.clear();
  for (const b of document.querySelectorAll('#pad [data-w]')) { b.onpointerdown = () => { keys.add(b.dataset.w); drawViews(); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => keys.delete(b.dataset.w); b.onclick = e => { if (!e.detail) go(...{ f: [0, .4], b: [0, -.4], l: [-.4, 0], r: [.4, 0] }[b.dataset.w]); }; } }

// ---------- Phone layout ----------
const page = document.body.classList, controls = () => page.contains('open'), MENUS = { views: 'place', foot: 'more', read: 'chip' };
function menu(k) { for (const m in MENUS) { const on = m === k && !page.contains('m-' + m); page.toggle('m-' + m, phone && on); $('#' + MENUS[m]).setAttribute('aria-expanded', on); } }
let slideT = 0;
function slide(open, tall = false) { if (!phone) return; menu(''); page.toggle('open', open); page.toggle('tall', open && tall); if (open) { page.remove('bare'); explain(false, true); } $('#grab').setAttribute('aria-expanded', open);
  clearTimeout(slideT); if (open) slideT = setTimeout(() => page.add('short'), 280); else page.remove('short'); } // the view gives way once the controls have covered that part
function tapArt() { if (Object.keys(MENUS).some(m => page.contains('m-' + m))) return menu(''); if (!$('#info').hidden) return explain(false); if (controls()) return slide(false); if (!exporting) page.toggle('bare'); }
for (const m in MENUS) $('#' + MENUS[m]).onclick = () => menu(m);
$('#kept').onclick = () => showTab('Versions'); $('#help2').onclick = () => showTab('Help'); $('#redo2').onclick = () => step(1); $('#busy').onclick = () => stopStill = true;
{ const g = $('#grab'); let y0 = null, d = 0;
  g.onpointerdown = e => { y0 = e.clientY; d = 0; g.setPointerCapture(e.pointerId); page.add('drag'); };
  g.onpointermove = e => { if (y0 === null) return; d = e.clientY - y0; document.body.style.setProperty('--y', Math.max(-30, d) + 'px'); };
  const end = keep => { if (y0 === null) return; y0 = null; page.remove('drag'); document.body.style.removeProperty('--y'); if (!keep) return; const tall = page.contains('tall'); if (d > 50) tall && d < innerHeight * .4 ? slide(true) : slide(false); else if (d < -25) slide(true, true); };
  g.onpointerup = () => end(true); g.onpointercancel = () => end(false); g.onclick = () => { if (Math.abs(d) < 6) slide(false); d = 0; }; }
{ const t = $('#thumb'), knob = t.firstElementChild, R = 30; // push farther to walk faster
  const move = e => { const r = t.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, k = Math.min(1, R / Math.max(1, Math.hypot(x, y))); knob.style.transform = `translate(${x * k}px,${y * k}px)`; thumb = Math.hypot(x, y) < 6 ? null : { x: x * k / R, z: -y * k / R }; };
  const stop = () => { thumb = null; knob.style.transform = ''; };
  t.onpointerdown = e => { t.setPointerCapture(e.pointerId); menu(''); endTour(); glide = 0; move(e); }; t.onpointermove = e => { if (t.hasPointerCapture(e.pointerId)) move(e); }; t.onpointerup = t.onpointercancel = stop; addEventListener('blur', stop); t.oncontextmenu = e => e.preventDefault();
  t.onkeydown = e => { const k = KEY[e.key]; if (k) { e.preventDefault(); keys.add(k); } }; t.onkeyup = e => keys.delete(KEY[e.key]); t.onblur = () => keys.clear(); }
function layout() { const typing = document.activeElement?.matches('input[type=number],input:not([type]),#boxname'); if (phone && small.matches && typing) return; // an on-screen keyboard is not a turned phone
  phone = small.matches; for (const q of ['#views', '#read', '#info', '#toast', '#box']) phone ? document.body.append($(q)) : $('#stage').insertBefore($(q), $('#wait')); // on a phone these lie over the controls too
  page.toggle('phone', phone); page.toggle('land', phone && innerWidth > innerHeight); if (!phone) for (const c of ['open', 'tall', 'short', 'bare', 'm-views', 'm-foot', 'm-read']) page.remove(c); $('#still').textContent = phone ? 'Save picture' : 'Save 4K still'; }
addEventListener('resize', layout); small.onchange = layout;

// ---------- Controls ----------
const R = (id, label, min, max, step, f) => `<label class="row"><span>${label}<output id="o-${id}">${f(S[id])}</output></span><input type="range" id="${id}" data-k="${id}" min="${min}" max="${max}" step="${step}" value="${S[id]}"></label>`;
const F = { size: inch, hang: inch, stand: inch, ldist: inch, spread: inch, frame: v => `${v} in`, turn: v => `${v}°`, tilt: v => `${v}°`, rep: v => v == 1 ? 'Once' : `${v} × ${v}`, src: v => `${(v / 25.4).toFixed(1)} in (${v} mm)`, kelvin: v => `${v} K`, dim: v => `${v}%`, lift: v => v == 0 ? 'Center' : v > 0 ? `${v}% up` : `${-v}% down`, ev: v => v == 0 ? 'Normal' : `${v > 0 ? '+' : ''}${v} stops`, w: v => `${v} ft`, d: v => `${v} ft`, h: v => `${v} ft`, gloss: v => v < 15 ? 'Matte' : v < 60 ? 'Satin' : 'Polished', fov: v => `${v}°`, lamps: v => v };
const r = (id, l, a, b, s) => R(id, l, a, b, s, F[id]);
// Colors: Copy on one row turns the button on every other row into Paste, until Done.
const SURF = { outer: 'Panel outside', inner: 'Panel inside', back: 'Far wall', left: 'Left wall', right: 'Right wall', front: 'Entry wall', floor: 'Floor', ceil: 'Ceiling' }, WALLS = ['back', 'left', 'right', 'front'];
let copied = null, copying = false; // copying: a phone shows its Copy buttons only when asked
const color = (k, l) => `<div class="hue"><label><input type="color" id="c-${k}" data-k="${k}" value="${S[k]}">${l}</label>${copied === k ? '<span>Copied</span>' : `<button id="p-${k}" data-${copied ? 'paste' : 'copy'}="${k}" aria-label="${copied ? `Paste onto ${l}` : `Copy ${l}`}">${copied ? 'Paste' : 'Copy'}</button>`}</div>`;
const copyBar = () => copied ? `<div id="copybar" role="status"><p><i style="background:${S[copied]}"></i>${SURF[copied]} is copied. Choose Paste on any other surface.</p><button data-many="walls">All walls</button><button data-many="all">Whole room</button><button id="copydone">Done</button></div>` : '';
function paste(keys) { for (const k of keys) S[k] = S[copied]; apply(); drawBody(true); }
const opt = (o, v) => Object.entries(o).map(([k, l]) => `<option value="${k}"${String(v) === k ? ' selected' : ''}>${l}</option>`).join('');
const rank = k => !PANELS[k] ? 2 : PANELS[k].form === S.form ? 0 : 1; // samples drawn for this form come first
const TABS = {
  Panel: () => `<div id="forms">${Object.entries(FORMS).map(([k, f]) => `<button data-form="${k}" aria-pressed="${S.form === k}"><svg viewBox="0 0 28 28" aria-hidden="true">${f[3]}</svg>${f[0]}</button>`).join('')}</div>
   <div class="row"><span class="lab">Pattern<output>${S.design === 'file' ? 'Your design' : esc(Design.names[S.design]) + ', sample'}</output></span><div class="pats">${Object.entries(Design.names).filter(([k]) => Design.fits(k, S.form)).sort(([a], [b]) => rank(a) - rank(b)).map(([k, n]) => `<button data-pat="${k}" aria-pressed="${S.design === k}" aria-label="${n}" title="${n}"></button>`).join('')}</div></div>
   <label class="file">Load your panel design<input type="file" id="file" accept=".svg,.dxf,.png,.jpg,.jpeg,.webp" style="position:absolute;width:1px;height:1px;opacity:0"></label>
   ${S.upload ? `<button data-pat="file" aria-pressed="${S.design === 'file'}">Use ${esc(S.upName || 'your design')}</button>` : '<p>One face of the piece, drawn flat: black is metal, white is cut away. SVG, DXF, PNG or JPG. Files stay in this browser.</p>'}
   ${S.design === 'file' ? `<label class="row"><span>How to read the file</span><select id="mode" data-k="mode">${opt({ auto: 'Detect automatically', dark: 'Dark areas are metal', light: 'Light areas are metal', lines: 'Thin cut lines' }, S.mode)}</select></label><label class="check"><input type="checkbox" id="swap" data-k="swap"${S.swap ? ' checked' : ''}>Swap metal and openings</label>` : ''}
   ${r('size', { cube: 'Cube size', flat: 'Panel size', house: 'House height' }[S.form] || 'Base width', 12, 120, 1)}${r('hang', 'Bottom edge above floor', 0, 120, 1)}
   ${S.form === 'flat' ? r('tilt', 'Rotation', 0, 90, 5) + r('stand', 'Distance from wall', 2, 60, 1) : r('turn', 'Turn', 0, 90, 1)}${r('rep', 'Pattern repeat', 1, 4, 1)}${r('frame', 'Solid border', 0, 6, .25)}<p id="warn"></p>`,
  Light: () => `<label class="row"><span>Bulb</span><select id="bulb" data-k="bulb">${opt(Object.fromEntries(Object.entries(BULBS).map(([k, b]) => [k, b[0]])), S.bulb)}</select></label>
   <div class="two"><label class="row"><span>Watts${S.form === 'flat' ? ' each' : ''}</span><input type="number" id="watts" data-k="watts" min="1" max="2000" value="${S.watts}"></label><label class="row"><span>Lumens${S.form === 'flat' ? ' each' : ''}</span><input type="number" id="lumens" data-k="lumens" min="10" max="100000" value="${S.lumens}"></label></div>
   <p>Lumens are estimated from watts and bulb type. If the box lists lumens, enter that figure.</p>
   ${r('src', 'Size of the glowing part', 2, 200, 1)}${r('kelvin', 'Color temperature', 1800, 6500, 50)}${r('dim', 'Dimmer', 1, 100, 1)}
   ${S.form === 'flat' ? r('lamps', 'Number of lamps', 1, 4, 1) + r('ldist', 'Lamps in front of panel', 24, 180, 1) + r('spread', 'Lamp spread', 0, 96, 1) : r('lift', 'Bulb height inside', -100, 100, 5)}
   ${r('ev', 'Camera exposure', -4, 6, .5)}<p>Exposure changes the picture, not the room. Leave it alone when comparing wattages.</p>`,
  Color: () => `<div id="pals">${PALS.map((p, i) => `<button data-pal="${i}"><i aria-hidden="true">${[1, 3, 5, 4, 7].map(j => `<b style="background:${p[j]}"></b>`).join('')}</i>${p[0]}</button>`).join('')}</div>
   ${copied ? copyBar() : `<div class="copyhead only-phone"><span>${copying ? 'Pick the color to copy' : 'Tap a color to change it'}</span><button id="copystart">${copying ? 'Cancel' : 'Copy a color'}</button></div>`}<div class="sw${copying || copied ? ' copying' : ''}">${Object.entries(SURF).map(([k, l]) => color(k, l)).join('')}</div>
   <label class="row"><span>Panel finish</span><select id="finish" data-k="finish">${opt({ 0: 'Matte', 1: 'Gloss lacquer', 2: 'Mirror steel' }, S.finish)}</select></label>
   <label class="row"><span>White balance</span><select id="wb" data-k="wb">${opt({ .6: 'Like your eyes adjusting', 0: 'Warm, no adjusting', 1: 'Fully matched to the bulb' }, S.wb)}</select></label><p>White balance changes the picture, not the light in the room.</p>`,
  Room: () => `${r('w', 'Width', 10, 80, 1)}${r('d', 'Depth', 10, 80, 1)}${r('h', 'Ceiling height', 8, 30, .5)}${r('gloss', 'Floor shine', 0, 100, 5)}<label class="row"><span>Visitors</span><select id="people" data-k="people">${opt({ 0: 'None', 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four' }, S.people)}</select></label><label class="row"><span>What visitors do</span><select id="crowd" data-k="crowd">${opt({ stand: 'Stand and look at the art', walk: 'Walk around and look at the art' }, S.crowd)}</select></label><p>The picture stays a little softer while visitors walk. Set them to stand for the sharpest view.</p>${r('fov', 'Lens width', 40, 100, 1)}`,
  Versions: () => `${versions.length ? `<div id="vers">${versions.map((v, i) => `<div><button class="pick" data-ver="${i}" aria-label="Open version ${i + 1}">${/^data:image\//.test(v.img) ? `<img src="${esc(v.img)}" alt="">` : '<span>Your design before you opened a link</span>'}</button><button class="del" data-del="${i}">Remove</button></div>`).join('')}</div>` : '<p>Keep a version to compare ideas. Opening one changes the design but leaves you standing in the same spot.</p>'}
   <div class="two"><button id="save">Save scene file</button><label class="file">Open scene<input type="file" id="open" accept=".json" style="position:absolute;width:1px;height:1px;opacity:0"></label></div><p>Versions are kept in this browser only. Save a scene file to move one to another computer or send it to someone.</p><button id="reset">Start over</button>`,
  Help: () => `<div id="help">${HELP.map(([t, h], i) => `<details data-h="${i}"${opened.has(i) ? ' open' : ''}><summary>${t}</summary>${h}</details>`).join('')}</div>`
};
const opened = new Set([0]); // help sections left open
$('#body').addEventListener('toggle', e => { const i = e.target.dataset?.h; if (i !== undefined) opened[e.target.open ? 'add' : 'delete'](+i); }, true);
// A sample as a file: one full face, border included, the same as the SVGs in panels/
function sampleFile(k) { const p = PANELS[k], cube = p.form === 'cube', B = 35.7, d = cube ? `M${-B} ${-B}H${1000 + B}V${1000 + B}H${-B}Z` + p.d.slice(p.d.indexOf('Z') + 1) : p.d;
  offer(p.name.toLowerCase().replace(/ /g, '-') + '.svg', new Blob([`<svg xmlns="http://www.w3.org/2000/svg" ${cube ? `width="60in" height="60in" viewBox="${-B} ${-B} ${1000 + 2 * B} ${1000 + 2 * B}"` : 'width="44in" height="39.7in" viewBox="-50 4.2 1100 991.5"'}><title>${p.name}</title><path fill="#000" fill-rule="evenodd" d="${d}"/></svg>`], { type: 'image/svg+xml' })); }
const ICONS = { Panel: 'M5 5h18v18H5zM14 5v18M5 14h18M14 9a5 5 0 1 0 0 10a5 5 0 1 0 0-10z', Light: 'M10.5 20h7M11.5 24h5M14 4a7 7 0 0 0-4 12.7V20h8v-3.3A7 7 0 0 0 14 4z', Color: 'M14 4c4.5 5.2 7 8.7 7 12a7 7 0 0 1-14 0c0-3.3 2.5-6.8 7-12zM14 19.5a3.5 3.5 0 0 0 3.5-3.5', Room: 'M4 5h20v18H4zM4 5l6 5h8l6-5M10 10v8M18 10v8M4 23l6-5h8l6 5' };
function drawTabs() { $('#tabs').innerHTML = Object.keys(TABS).map(t => `<button role="tab" id="t-${t}" aria-selected="${t === tab}" data-t="${t}">${ICONS[t] ? `<svg class="ti" viewBox="0 0 28 28" aria-hidden="true"><path d="${ICONS[t]}"/></svg>` : ''}${t}</button>`).join(''); }
const thumbs = {};
function drawBody(keep) { const b = $('#body'), y = b.scrollTop, a = document.activeElement?.id; b.innerHTML = `<section role="tabpanel" aria-labelledby="t-${tab}">${TABS[tab]()}</section>`; b.scrollTop = keep ? y : 0; if (keep && a) document.getElementById(a)?.focus({ preventScroll: true });
  for (const p of b.querySelectorAll('.pats [data-pat]')) { const k = p.dataset.pat; if (!thumbs[k]) { const c = document.createElement('canvas'); c.width = c.height = 200; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(Design.patternCanvas(k), 0, 0, 200, 200); const i = new Image(); i.alt = ''; i.src = c.toDataURL(); thumbs[k] = i; } p.append(thumbs[k]); } read(); }
$('#tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) phone && controls() && tab === b.dataset.t ? slide(false) : showTab(b.dataset.t); };
$('#tabs').onkeydown = e => { const k = Object.keys(TABS), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { tab = k[(k.indexOf(tab) + d + k.length) % k.length]; copied = null; drawTabs(); drawBody(); $('#t-' + tab).focus(); } };

function showTab(t) { tab = t; copied = null; copying = false; drawTabs(); drawBody(); slide(true); }

function read() {
  G = build(); const thin = info.line > 0, q = thin ? G.blur / G.shadow : G.blur / .15, word = q < .9 ? 'Crisp' : q < 2 ? 'Soft' : 'Haze', wall = S.form === 'flat' ? 'far wall' : 'nearest wall';
  $('#read').innerHTML = [[word, 'pattern edges'], [`${G.mag.toFixed(1)}×`, `pattern growth at the ${wall}`], [ftin(G.blur), thin ? `edge blur, on ${ftin(G.shadow)} lines` : 'edge blur'], [`${G.lux < 10 ? G.lux.toFixed(1) : Math.round(G.lux)} lux`, `direct light at the ${wall}`]].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('') + `<button id="ask" aria-expanded="${!$('#info').hidden}">What these mean</button>`;
  $('#chip').innerHTML = `<span>${word} edges, ${G.lux < 10 ? G.lux.toFixed(1) : Math.round(G.lux)} lux</span>`; $('#chip').setAttribute('aria-label', `${word} edges. Show the numbers`);
  const flat = S.form === 'flat', lamp = flat ? 'lamps' : 'bulb', pct = Math.round(q * 100);
  $('#means').innerHTML = [[`Pattern edges: ${word}`, `Compares the edge blur with ${thin ? 'the width of the thinnest lines in the shadow' : 'a 6 in reference width, because this design has no thin lines'}. Right now the blur is ${pct}% of that width. Below 90% reads Crisp, 90% to 200% reads Soft, and above 200% reads Haze.`],
    [`Pattern growth: ${G.mag.toFixed(1)}×`, `How much larger the shadow is on the ${wall} than on the panel. It is the distance from the ${lamp} to the wall, divided by the distance from the ${lamp} to the panel.`],
    [`Edge blur: ${ftin(G.blur)}`, `How wide the fade from light to dark is at the edge of a shadow. A smaller glowing part or a larger piece makes it sharper. Change the first under Light, Size of the glowing part.`],
    [`Direct light: ${G.lux < 10 ? G.lux.toFixed(1) : Math.round(G.lux)} lux`, `Brightness on the ${wall} where light passes straight through an opening${flat && S.lamps > 1 ? ', from one lamp' : ''}. Bounced light is not counted.`]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  const w = $('#warn'); if (w) { const m = []; if (thin && word === 'Haze') m.push(`The thinnest lines (about ${ftin(G.line)}) will wash out with this bulb. Use a smaller bulb or heavier lines.`); if (info.loose) m.push(`${info.loose} ${info.loose === 1 ? 'piece is' : 'pieces are'} not joined to the border and would fall out when cut.`); if (skipped.length) m.push(`Left out of your DXF: ${skipped.map(s => s.toLowerCase()).join(', ')}.`); w.textContent = m.join(' '); w.hidden = !m.length; }
}
let maskKey = '', job = 0;
async function design() { const key = S.design === 'file' ? S.upload.length + S.upload.slice(-60) + S.mode + S.swap : S.design; if (key === maskKey) return; const j = ++job; let m;
  if (S.design === 'file') { const c = await Design.fromURL(S.upload); if (j !== job) return; m = Design.toMask(c, S.mode, S.rect).mask; if (S.swap) { const [a, b, x, y] = S.rect || [0, 0, N, N]; for (let i = 0; i < m.length; i++) { const p = i % N, q = i / N | 0; if (p > a && q > b && p < x - 1 && q < y - 1) m[i] = 255 - m[i]; } } } else m = Design.toMask(Design.patternCanvas(S.design), 'dark').mask;
  maskKey = key; sendMask(m); touch(); read(); }
function apply(commit = true) { people(); showAway(); touch(); clampCam(); read(); if (commit) { const j = JSON.stringify(S); if (j !== hist[hi]) { hist = hist.slice(0, hi + 1).slice(-60); hist.push(j); hi = hist.length - 1; } store.set('studio', S); } $('#undo').disabled = !hi; $('#redo').disabled = $('#redo2').disabled = hi >= hist.length - 1; return design().catch(() => toast('The panel design could not be read.')); }
function step(d) { if (filming || !hist[hi + d]) return; hi += d; S = JSON.parse(hist[hi]); store.set('studio', S); apply(false); drawBody(true); }
$('#undo').onclick = () => step(-1); $('#redo').onclick = () => step(1);
function explain(open, quiet) { $('#info').hidden = !open; $('#ask')?.setAttribute('aria-expanded', open); if (quiet) return; (open ? $('#shut') : $('#ask'))?.focus({ preventScroll: true }); }
$('#read').onclick = e => { if (e.target.closest('#ask')) { explain($('#info').hidden); menu(''); } }; $('#shut').onclick = () => explain(false); $('#info').onkeydown = e => { if (e.key === 'Escape') explain(false); };
addEventListener('keydown', e => { if (e.key === 'Escape') { endTour(); if (filming) stopStill = true; } });
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && e.target.type !== 'number') { e.preventDefault(); step(e.shiftKey ? 1 : -1); } });
const NUM = new Set(['people', 'finish', 'wb']);
function change(e, commit) { const el = e.target, k = el.dataset.k; if (!k) return; let v = el.type === 'checkbox' ? el.checked : el.type === 'range' || NUM.has(k) ? +el.value : el.value;
  if (el.type === 'number') { v = +el.value; if (!(v > 0)) { if (commit) el.value = S[k]; return; } v = Math.min(+el.max, Math.max(+el.min, v)); if (commit) el.value = v; }
  S[k] = v; if (k === 'watts') { S.lumens = Math.round(v * BULBS[S.bulb][1]); $('#lumens').value = S.lumens; }
  if (k === 'bulb') { const b = BULBS[v]; S.src = b[2]; S.kelvin = b[3]; S.lumens = Math.round(S.watts * b[1]); drawBody(true); }
  const o = document.getElementById('o-' + k); if (o) o.textContent = F[k](v); apply(commit); }
$('#body').addEventListener('input', e => { if (e.target.type !== 'file' && e.target.tagName !== 'SELECT') change(e, false); });
$('#body').addEventListener('change', async e => { const f = e.target.files?.[0]; if (e.target.type !== 'file') return change(e, true); e.target.value = ''; if (!f) return;
  if (e.target.id === 'open') { try { const j = JSON.parse(await f.text()); if (!has(FORMS, j.form)) throw 0; S = clean(j); await apply(); drawBody(); toast('Scene opened.'); } catch { toast('That is not a scene file from this studio.'); } return; }
  try { if (f.size > 30e6) throw Error('That file is over 30 MB. Export a simpler version.'); const d = await Design.read(f); skipped = d.skipped; Object.assign(S, { design: 'file', upload: d.canvas.toDataURL('image/png'), rect: d.canvas.rect, upName: f.name.slice(0, 40), mode: d.mode, swap: false, frame: 0 }); await apply(); drawBody(true); toast('Design loaded on every face, edge to edge. Add a solid border if yours has none.'); } catch (x) { toast(x.message || 'That file could not be read.'); } });
// Lowest and highest value of each number, so a scene file or link made elsewhere can't ask for something the studio can't draw.
const LIMITS = { size: [12, 120], hang: [0, 120], turn: [0, 90], tilt: [0, 90], stand: [2, 60], rep: [1, 4], frame: [0, 6], wb: [0, 1], watts: [1, 2000], lumens: [10, 200000], src: [2, 200], kelvin: [1800, 6500], dim: [1, 100], lift: [-100, 100], lamps: [1, 4], spread: [0, 96], ldist: [24, 180], ev: [-4, 6], w: [10, 80], d: [10, 80], h: [8, 30], gloss: [0, 100], finish: [0, 2], people: [0, 4], fov: [40, 100], away: [50, 200] }, has = Object.hasOwn;
function clean(j) { j = straight(j); const s = { ...DEF }; for (const k in DEF) { const v = j[k]; if (k === 'rect') { if (Array.isArray(v) && v.length === 4 && v.every(Number.isFinite)) s.rect = v; } else if (typeof v === typeof DEF[k] && (typeof v !== 'number' || Number.isFinite(v))) s[k] = v; }
  for (const k of PK) if (!/^#[0-9a-f]{6}$/i.test(s[k])) s[k] = DEF[k]; for (const k in LIMITS) s[k] = Math.max(LIMITS[k][0], Math.min(LIMITS[k][1], s[k])); for (const k of ['rep', 'lamps', 'finish', 'people']) s[k] |= 0; if (!has(FORMS, s.form)) s.form = 'cube'; if (!has(BULBS, s.bulb)) s.bulb = 'halogen'; if (s.crowd !== 'walk') s.crowd = 'stand'; if (!['auto', 'dark', 'light', 'lines'].includes(s.mode)) s.mode = 'auto'; if (!/^data:image\/png;base64,/.test(s.upload)) s.upload = ''; if (s.design === 'file' ? !s.upload : !has(Design.names, s.design)) s.design = 'star'; if (!Design.fits(s.design, s.form)) s.design = 'c1'; return s; }
$('#body').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.sample) return sampleFile(d.sample);
  if (b.id === 'copystart') { copying = !copying; drawBody(true); return; }
  if (d.copy) { copying = false; copied = d.copy; drawBody(true); $('#copydone').focus({ preventScroll: true }); return; }
  if (d.paste) return paste([d.paste]);
  if (d.many) return paste(d.many === 'walls' ? WALLS : [...WALLS, 'floor', 'ceil']);
  if (b.id === 'copydone') { const k = copied; copied = null; drawBody(true); $('#p-' + k).focus({ preventScroll: true }); return; }
  if (d.form) { const f = FORMS[d.form], was = S.form === 'flat'; S.form = d.form; if (!Design.fits(S.design, S.form)) S.design = 'c1'; S.size = f[1]; S.hang = f[2]; if (d.form === 'flat') { S.watts = 20; S.lumens = 20 * BULBS[S.bulb][1]; S.ev = -2; } else if (was) { S.watts = 300; S.lumens = 300 * BULBS[S.bulb][1]; S.ev = 0; } apply(); drawBody(true); if (was !== (d.form === 'flat')) setView('Entrance'); }
  else if (d.pat) { if (d.pat !== 'file' && S.design === 'file') S.frame = 2; if (d.pat === 'file' && S.design !== 'file') S.frame = 0; S.design = d.pat; apply(); drawBody(true); } else if (d.pal) { PK.forEach((k, i) => S[k] = PALS[d.pal][i + 1]); apply(); drawBody(true); }
  else if (d.ver) { S = clean(versions[d.ver].s); apply(); toast(`Version ${+d.ver + 1}`); } else if (d.del) { versions.splice(d.del, 1); store.set('studio-versions', versions); drawBody(true); }
  else if (b.id === 'save') saveScene(); else if (b.id === 'reset') { S = { ...DEF }; apply(); setView('Entrance'); drawBody(); toast('Back to the starting scene. Undo brings yours back.'); } };
const saveScene = () => nameBox('Name your scene file.', 'scene', 'json', new Blob([JSON.stringify(S)], { type: 'application/json' }));
$('#keep').onclick = () => { const c = document.createElement('canvas'); c.width = 320; c.height = 200; const k = Math.max(320 / cv.width, 200 / cv.height); c.getContext('2d').drawImage(cv, (320 - cv.width * k) / 2, (200 - cv.height * k) / 2, cv.width * k, cv.height * k); versions.push({ s: { ...S }, img: c.toDataURL('image/jpeg', .8) }); const saved = store.set('studio-versions', versions); if (phone) menu(''); else tab = 'Versions'; drawTabs(); drawBody(); toast(saved ? `Version ${versions.length} kept.` : 'Kept until you close this page. Browser storage is full, so save a scene file.'); };
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 4500); }

// ---------- 4K still ----------
let downloads = null; try { window.claude?.use?.('downloads').then(d => downloads = d, () => { }); } catch { }
const canSave = () => downloads || !window.claude; // on an ordinary website the browser saves files itself
function browserSave(filename, data) { const a = document.createElement('a'), u = URL.createObjectURL(data); a.href = u; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); toast(`Saved ${filename} to your downloads.`); }
const NOSAVE = 'Saving files is not available in this view. Open the page on claude.ai and try again.';
// On a phone the share sheet can put a picture straight into Photos.
async function share(filename, data) { const files = [new File([data], filename, { type: data.type })]; if (!phone || !navigator.canShare?.({ files })) return; try { await navigator.share({ files }); return 'done'; } catch (e) { return e.name === 'AbortError' ? 'closed' : undefined; } }
async function offer(filename, data) { if (!canSave()) return toast(NOSAVE); if (!downloads) { const s = await share(filename, data); if (s) return s === 'done'; browserSave(filename, data); return true; } try { await downloads.save({ filename, data }); toast(`Saved ${filename}.`); return true; } catch { toast('Nothing was saved.'); } }
let stopStill = false;
async function still(w = 3840, h = 2160, n = 160) {
  const max = gl.getParameter(gl.MAX_TEXTURE_SIZE); if (max < w) { h = Math.round(h * max / w); w = max; } exporting = true; stopStill = false; const btn = $(phone ? '#busy' : '#still'), was = btn.textContent, T = target(w, h); if (phone) { btn.hidden = false; btn.textContent = 'Getting ready'; }
  try { prepare(); const wait = async () => { while (!idle()) { await new Promise(r => setTimeout(r, 2)); if (!ok) throw Error('stopped'); } }; while (lmAge < 200 && !stopStill) { await wait(); mark(bounceStep(px)); if (lmAge % 20 === 0) btn.textContent = 'Cancel, settling the light'; }    for (let i = 0; i < n;) { await wait(); if (stopStill) return null; const d = band(trace, T, px, 1, 2); mark(Math.abs(d)); if (d > 0) { i++; btn.textContent = `Cancel, ${Math.round(i / n * 100)}% done`; } }
    const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    present(T, f, w, h); const bytes = new Uint8ClampedArray(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, bytes); gl.deleteTexture(t); gl.deleteFramebuffer(f);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), line = w * 4; for (let y = 0; y < h; y++) g.putImageData(new ImageData(bytes.subarray((h - 1 - y) * line, (h - y) * line), w, 1), 0, y);
    return await new Promise(r => c.toBlob(r, 'image/png'));
  } finally { drop(T); exporting = false; btn.textContent = was; $('#busy').hidden = true; size(); touch(); }
}
$('#still').onclick = async () => { if (exporting) { stopStill = true; return; } if (!ok || !compiled) return; if (!canSave()) return toast(NOSAVE); $('#film').disabled = true; try { let wh = []; if (phone) { menu(''); slide(false); size(); const k = 2560 / Math.max(cv.width, cv.height); wh = [Math.round(cv.width * k), Math.round(cv.height * k)]; } const b = await still(...wh); if (b) nameBox(phone ? 'Your picture is ready.' : 'Your still is ready.', phone ? 'picture' : 'still', 'png', b); else toast('Still canceled.'); } catch { toast('The still could not be rendered on this device.'); } finally { $('#film').disabled = false; } };

// ---------- Share link ----------
// The whole scene and where you stand, packed into the part of the address after #. That part is never sent to the web server.
// Links always open the public website, because a copy on claude.ai or on your own computer may not open for anyone else.
const SITE = 'https://lycharp.github.io/art-light-installation-studio/', TAG = '#scene=';
const squeeze = async (data, how) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(how)).arrayBuffer());
async function makeLink() {
  const { upload, rect, upName, ...s } = S, c = JSON.parse(JSON.stringify(cam, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v));
  const z = await squeeze(JSON.stringify({ s, c }), new CompressionStream('deflate-raw')); return SITE + TAG + btoa(String.fromCharCode(...z)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function cleanCam(c) { const v = has(VIEWS, c?.view) ? c.view : '', n = x => Number.isFinite(x); if (!c || !Array.isArray(c.p) || c.p.length !== 3 || ![...c.p, c.yaw, c.pitch].every(n) || c.out && !n(c.dist)) return { ...VIEWS.Entrance(), view: 'Entrance' }; return { p: [...c.p], yaw: c.yaw, pitch: c.pitch, view: v, ...(c.out ? { out: true, dist: c.dist } : {}) }; }
async function openLink() {
  if (!location.hash.startsWith(TAG) || filming) return; const code = location.hash.slice(TAG.length); history.replaceState(null, '', location.pathname + location.search); // so reloading keeps later changes
  try {
    if (code.length > 8000) throw 0; const j = JSON.parse(new TextDecoder().decode(await squeeze(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0)), new DecompressionStream('deflate-raw'))));
    if (!has(FORMS, j.s.form)) throw 0; const next = clean({ ...j.s, upload: '', rect: null, upName: '' }), own = JSON.stringify(S), known = [next, DEF, ...versions.map(v => v.s)].some(v => JSON.stringify(clean(v)) === own);
    if (!known) { versions.push({ s: { ...S }, img: '' }); store.set('studio-versions', versions); } // the visitor's own work is kept
    tour = null; S = next; cam = cleanCam(j.c); await apply(); saveCam(); drawViews(); drawBody(); toast(known ? 'This design came from a link.' : 'This design came from a link. Yours is in the Versions tab.');
  } catch { toast('That link is damaged or incomplete, so your own design is showing.'); }
}
addEventListener('hashchange', openLink);
// One small window for the link and the finished video
let boxURL = ''; function box(html) { if (boxURL) URL.revokeObjectURL(boxURL); boxURL = ''; $('#box').innerHTML = html ? `${html}<button id="boxshut">Close</button>` : ''; $('#box').hidden = !html; if (html) { $('#boxshut').onclick = () => box(''); $('#box').querySelector(phone ? 'button' : 'input,button').focus({ preventScroll: true }); } }
// The name typed last is offered again for the next file, so a still, a video and a scene of one design can share it.
const fileName = (t, end) => (t.trim().replace(new RegExp(`\\.${end}$`, 'i'), '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 80).trim() || 'installation') + '.' + end;
function nameBox(words, kind, end, data, extra = '') {
  const last = store.get('studio-name'), was = `${typeof last === 'string' && last ? last : 'installation'} ${kind}`;
  box(`<p>${words}</p>${extra}<label for="boxname">File name</label><input id="boxname" maxlength="80" autocomplete="off" spellcheck="false" value="${esc(was)}"><button class="main" id="boxsave">Save file</button>`);
  const i = $('#boxname'), go = async () => { const n = fileName(i.value, end), base = n.slice(0, -end.length - 1).replace(new RegExp(` ${kind}$`), ''); store.set('studio-name', base); if (await offer(n, data) && !extra) box(''); };
  if (phone) $('#boxsave').focus({ preventScroll: true }); else { i.focus({ preventScroll: true }); i.select(); } i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; $('#boxsave').onclick = go;
}
$('#box').onkeydown = e => { if (e.key === 'Escape') box(''); };
$('#link').onclick = async () => {
  menu('');
  if (S.design === 'file') { box('<p>Your own panel drawing is too large to fit in a link. Send a scene file instead. The other person opens it from the Versions tab.</p><button class="main" id="boxsave">Save scene file</button>'); $('#boxsave').onclick = saveScene; return; }
  if (phone && window.ClipboardItem) try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': makeLink().then(t => new Blob([t], { type: 'text/plain' })) })]); return toast('Link copied. Paste it into an email or message.'); } catch { } // a phone lets go of the tap before the link is ready, unless it is promised like this
  let link; try { link = await makeLink(); } catch { return toast('This browser can\'t make a link. Save a scene file in the Versions tab instead.'); }
  let copied = false; try { await navigator.clipboard.writeText(link); copied = true; } catch { }
  box(`<p>${copied ? 'Link copied. Paste it into an email or message.' : phone ? 'Press and hold the link to copy it.' : 'Press Ctrl+C, or Command+C on a Mac, to copy this link.'} It opens this design on the website, seen from where you are standing now.</p><input readonly aria-label="Link to this design" value="${esc(link)}">`); $('#box input').select();
};

// ---------- Video of the walk ----------
// One full loop around the art, or one sweep there and back for a flat panel. The path is worked out first, so the video ends where it began.
function walkPath(n, longest) {
  const was = cam, step = 1 / 60, path = [], flat = S.form === 'flat'; if (cam.out) cam = { ...VIEWS.Entrance(), view: '' }; else cam = { ...cam, p: [...cam.p], view: '' };
  const c = artCenter(); tour = { a: Math.atan2(cam.p[2] - c[2], cam.p[0] - c[0]), dir: 1, r: Math.hypot(cam.p[0] - c[0], cam.p[2] - c[2]), v: 0 };
  const lap = keep => { let from = tour.a, turns = 0, dir = tour.dir; for (let i = 0; i < 60 * 400; i++) { stroll(step); if (keep) path.push({ p: [...cam.p], yaw: cam.yaw, pitch: cam.pitch }); if (flat ? tour.dir !== dir && (dir = tour.dir, ++turns === 2) : Math.abs(tour.a - from) >= 2 * Math.PI) return; } };
  lap(false); if (flat) lap(false); lap(true); tour = null; cam = was; saveCam(); drawViews();
  const seconds = Math.min(longest, path.length * step), frames = n || Math.round(seconds * FPS), at = i => { const x = i / frames * path.length, a = path[Math.floor(x)], b = path[Math.min(path.length - 1, Math.floor(x) + 1)], f = x % 1, mix = (p, q) => p + (q - p) * f, d = b.yaw - a.yaw; return { p: a.p.map((v, j) => mix(v, b.p[j])), yaw: a.yaw + Math.atan2(Math.sin(d), Math.cos(d)) * f, pitch: mix(a.pitch, b.pitch), view: '' }; };
  return Array.from({ length: frames }, (_, i) => at(i));
}
const FPS = 60, CODECS = [['avc1.64002a', 'avc'], ['avc1.4d002a', 'avc'], ['avc1.42e02a', 'avc'], ['vp09.00.41.08', 'vp9']];
// Each film picture gathers light over half the time to the next one, the usual setting for a film camera.
function smear(path, i) {
  const here = cam, look = j => { cam = path[Math.max(0, Math.min(path.length - 1, j))]; return camera(); }, a = look(i - 1), b = look(i + 1), k = .5 / (Math.min(path.length - 1, i + 1) - Math.max(0, i - 1) || 1); cam = here;
  for (const [n, q] of [['dP', 'p'], ['dR', 'r'], ['dU', 'u'], ['dF', 'f']]) gl.uniform3fv(trace.u(n), V.m(V.s(b[q], a[q]), k));
}
// Turns screen colors, stored bottom row first, into the kind every video player expects: brightness for each point, and color for each square of four.
function videoColors(rgb, out, w, h) {
  let o = 0, u = w * h, v = u * 5 / 4;
  for (let y = 0; y < h; y++) for (let p = (h - 1 - y) * w * 4, end = p + w * 4; p < end; p += 4) out[o++] = (11966 * rgb[p] + 40254 * rgb[p + 1] + 4064 * rgb[p + 2] + 1081344) >> 16;
  for (let y = 0; y < h; y += 2) { const line = w * 4; for (let p = (h - 1 - y) * line, end = p + line; p < end; p += 8) { const q = p - line, r = rgb[p] + rgb[p + 4] + rgb[q] + rgb[q + 4], g = rgb[p + 1] + rgb[p + 5] + rgb[q + 1] + rgb[q + 5], b = rgb[p + 2] + rgb[p + 6] + rgb[q + 2] + rgb[q + 6];
    out[u++] = (-6596 * r - 22189 * g + 28785 * b + 33685504) >> 18; out[v++] = (28785 * r - 26146 * g - 2639 * b + 33685504) >> 18; } }
}
async function film({ w = 1920, h = 1080, spp = 8, frames = 0, longest = 30, first = 0, still = false } = {}) {
  let codec, conf; for (const c of CODECS) { conf = { codec: c[0], width: w, height: h, bitrate: 18e6, framerate: FPS, ...(c[1] === 'avc' ? { avc: { format: 'avc' } } : {}) }; try { if ((await VideoEncoder.isConfigSupported(conf)).supported) { codec = c[1]; break; } } catch { } }
  if (!codec) throw Error('codec');
  const btn = $('#film'), rest = ['#pane header', '#tabs', '#body', '#keep', '#link', '#still', '#views', '#pad', '#view', '#read'].map(q => $(q)), own = cam; let T, enc, bad = null, t0 = 0;
  exporting = filming = true; stopStill = false; endTour(); explain(false); rest.forEach(e => e.inert = true); btn.textContent = 'Cancel, getting ready';
  const tick = () => new Promise(r => setTimeout(r, 2)), wait = async () => { while (!idle()) { await tick(); if (!ok) throw Error('stopped'); } if (bad) throw bad; };
  try {
    await wait(); cv.width = w; cv.height = h; prepare(); const path = walkPath(frames, longest).slice(0, first || undefined); T = target(w, h, [gl.RGBA16F, gl.HALF_FLOAT]); T.film = true;
    const shot = new Uint8Array(w * h * 4), yuv = new Uint8Array(w * h * 3 / 2);
    const mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec, width: w, height: h, frameRate: FPS }, fastStart: 'in-memory' });
    enc = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: e => bad = e }); enc.configure(conf);
    while (lmAge < 200 && !stopStill) { await wait(); mark(bounceStep(px)); }
    $('#wait').hidden = true; t0 = performance.now();
    for (let i = 0; i < path.length; i++) {
      await wait(); cam = path[still ? 0 : i]; if (strolling()) Visitors.step(1 / FPS, space(true), S.people); uniforms(trace); if (!still) smear(path, i); T.n = 0; T.row = 0; T.seed = 0;
      for (let d = 0; d <= 0;) { if (stopStill) return null; d = band(trace, T, px, spp, 4); mark(Math.abs(d)); await wait(); }
      present(T, null, w, h); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, shot); // reading the points back waits until the picture is complete. Handing over the canvas itself sometimes filmed it half drawn.
      videoColors(shot, yuv, w, h); const f = new VideoFrame(yuv, { format: 'I420', codedWidth: w, codedHeight: h, colorSpace: { primaries: 'bt709', transfer: 'iec61966-2-1', matrix: 'bt709', fullRange: false }, timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(f, { keyFrame: i % (FPS * 10) === 0 }); f.close();
      while (enc.encodeQueueSize > 3 && !bad) await tick();
      const left = (performance.now() - t0) / (i + 1) * (path.length - i - 1) / 60000; btn.textContent = `Cancel, ${Math.floor((i + 1) / path.length * 100)}%` + (i < 5 ? '' : left < 1 ? ', under a minute' : `, ${Math.ceil(left)} min left`);
    }
    await enc.flush(); if (bad) throw bad; mux.finalize(); return new Blob([mux.target.buffer], { type: 'video/mp4' });
  } finally { if (enc && enc.state !== 'closed') enc.close(); drop(T); if (lo) lo.row = lo.n = 0; cam = own; exporting = filming = false; rest.forEach(e => e.inert = false); btn.textContent = 'Save video'; saveCam(); size(); touch(); }
}
$('#film').onclick = async () => {
  if (exporting) { stopStill = true; return; } if (!ok || !compiled) return; if (!canSave()) return toast(NOSAVE); if (!window.VideoEncoder) return toast('This browser can\'t make videos. Try a current version of Chrome or Edge.');
  box(''); toast('Filming one walk around the art. Keep this page in front until it is done.');
  try { const b = await film(); if (!b) return toast('Video canceled.');
    nameBox(`Your video is ready (${Math.max(1, Math.round(b.size / 1e6))} MB).`, 'video', 'mp4', b, '<video controls loop muted playsinline></video>'); const v = $('#box video'); v.onerror = () => v.remove(); v.src = boxURL = URL.createObjectURL(b);
  } catch (e) { console.error(e); toast(e.message === 'codec' ? 'This browser can\'t make videos. Try a current version of Chrome or Edge.' : 'The video could not be made on this device.'); }
};

// ---------- Start ----------
S = clean(S);
if (!cam || !Array.isArray(cam.p)) cam = { ...VIEWS.Entrance(), view: 'Entrance' };
hist = [JSON.stringify(S)]; G = build();
try { if (!gl) throw Error('no webgl2'); setup(); } catch (e) { console.error(e); $('#wait').hidden = true; $('#nogl').hidden = false; }
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost(); }); cv.addEventListener('webglcontextrestored', () => { try { setup(); maskKey = ''; design(); } catch (e) { console.error(e); } });
layout(); clampCam(); drawViews(); drawTabs(); drawBody(); apply(false); openLink();
if (ok) { const ro = new ResizeObserver(size); ro.observe($('#stage')); size(); raf = requestAnimationFrame(frame); }
window.studio = { still, film, makeLink, walkPath, ready: () => compiled, perf: () => ({ lmAge, px, pxCap, lo: lo && [lo.w, lo.h, lo.n], hi: hiT && [hiT.w, hiT.h, hiT.n] }), scene: () => ({ faces: G.faces, L: G.L, I: G.I, lc: kelvin(G.K), W: G.W, D: G.D, H: G.H, cam: camera(), fov: S.fov, ex: exposure(), r: S.src / 2000, col: Object.fromEntries(PK.map(k => [k, lin(S[k])])), frame: S.frame * IN }), get state() { return S; }, get cam() { return cam; }, set cam(c) { cam = c; touch(); }, set(o) { Object.assign(S, o); return apply(); }, setView, startTour, stroll, artCenter, stop() { cancelAnimationFrame(raf); }, Design };
}
