// The people in the room. people.js holds their shapes, clothes and movements. This file poses them, walks them around the art,
// and hands them to the shader as triangles sorted into a tree of boxes, so a ray only checks the few triangles near it.
const Visitors = (() => {
  const WIDE = 1024, LEAF = 5, MAX = 4; // WIDE is the width of the data textures. LEAF matches order() in people/make_people.py.
  let cast = null, loading = null, rows = null, gl = null, tex = null, walkers = [];
  const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;

  function load() { return loading ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'people.js'; s.onload = () => unpack().then(ok, no); s.onerror = no; document.head.append(s); }); }
  async function unpack() {
    cast = await Promise.all(VISITORS.map(async v => {
      const scale = (a, [lo, hi]) => Float32Array.from(a, x => lo + x / 65535 * (hi - lo)), pic = new Image(); pic.src = v.pic; await pic.decode();
      const o = { nv: v.nv, nt: v.nt, nb: v.nb, speed: v.speed, walk: v.walk, idle: v.idle, pic, pos: scale(new Uint16Array(raw(v.pos)), v.p), nor: Float32Array.from(new Int8Array(raw(v.nor)), x => x / 127), uv: Float32Array.from(new Uint16Array(raw(v.uv)), x => x / 65535),
        bi: new Uint8Array(raw(v.bi)), bw: Float32Array.from(new Uint8Array(raw(v.bw)), x => x / 255), tri: new Uint16Array(raw(v.tri)), hair: new Uint8Array(raw(v.hair)), rot: Float32Array.from(new Int16Array(raw(v.rot)), x => x / 32767), at: scale(new Uint16Array(raw(v.at)), v.t) };
      // The tree: halving the sorted list gives each box its two parts. Boxes are stored parent first, each with the number of the box after its whole branch.
      const first = [], count = [], skip = []; const grow = (a, n) => { const i = first.length; first.push(a); count.push(n > LEAF ? 0 : n); skip.push(0); if (n > LEAF) { const h = n >> 1; grow(a, h); grow(a + h, n - h); } skip[i] = first.length; }; grow(0, v.nt);
      Object.assign(o, { first, count, skip }); return o;
    }));
    rows = { v: Math.max(...cast.map(c => Math.ceil(c.nv / WIDE))), n: Math.max(...cast.map(c => Math.ceil(c.first.length * 2 / WIDE))), t: Math.max(...cast.map(c => Math.ceil(c.nt / WIDE))) };
    for (const c of cast) { c.V = new Float32Array(rows.v * WIDE * 4); c.B = new Float32Array(rows.n * WIDE * 4); c.M = new Float32Array(c.nb * 12); }
  }

  // ---------- Posing ----------
  const q = new Float32Array(8), p = new Float32Array(6);
  function sample(c, base, n, f, b, k) { // bone b of a clip at frame f, blended between two stored poses
    const i = Math.floor(f) % n, j = (i + 1) % n, t = f - Math.floor(f), A = ((base + i) * c.nb + b) * 4, B = ((base + j) * c.nb + b) * 4, R = c.rot; let d = 0; for (let x = 0; x < 4; x++) d += R[A + x] * R[B + x]; d = d < 0 ? -t : t;
    for (let x = 0; x < 4; x++) q[k * 4 + x] = R[A + x] * (1 - t) + R[B + x] * d; const P = ((base + i) * c.nb + b) * 3, Q = ((base + j) * c.nb + b) * 3; for (let x = 0; x < 3; x++) p[k * 3 + x] = c.at[P + x] * (1 - t) + c.at[Q + x] * t;
  }
  function pose(k, w) {
    const c = cast[k], M = c.M, sy = Math.sin(w.yaw), cy = Math.cos(w.yaw), s = w.w * w.w * (3 - 2 * w.w);
    for (let b = 0; b < c.nb; b++) {
      if (s < 1) sample(c, c.walk[0], c.idle[0], w.idle * c.idle[0], b, 0); if (s > 0) sample(c, 0, c.walk[0], w.phase * c.walk[0], b, 1);
      if (s >= 1) { q.copyWithin(0, 4, 8); p.copyWithin(0, 3, 6); } else if (s > 0) { const d = q[0] * q[4] + q[1] * q[5] + q[2] * q[6] + q[3] * q[7] < 0 ? -s : s; for (let x = 0; x < 4; x++) q[x] = q[x] * (1 - s) + q[4 + x] * d; for (let x = 0; x < 3; x++) p[x] = p[x] * (1 - s) + p[3 + x] * s; }
      const l = 1 / Math.hypot(q[0], q[1], q[2], q[3]), W = q[0] * l, X = q[1] * l, Y = q[2] * l, Z = q[3] * l, o = b * 12;
      const r = [1 - 2 * (Y * Y + Z * Z), 2 * (X * Y - W * Z), 2 * (X * Z + W * Y), 2 * (X * Y + W * Z), 1 - 2 * (X * X + Z * Z), 2 * (Y * Z - W * X), 2 * (X * Z - W * Y), 2 * (Y * Z + W * X), 1 - 2 * (X * X + Y * Y)];
      for (let x = 0; x < 3; x++) { M[o + x] = cy * r[x] + sy * r[6 + x]; M[o + 4 + x] = r[3 + x]; M[o + 8 + x] = cy * r[6 + x] - sy * r[x]; } // turned to face the way they look
      M[o + 3] = cy * p[0] + sy * p[2] + w.x; M[o + 7] = p[1]; M[o + 11] = cy * p[2] - sy * p[0] + w.z;
    }
    const { V, B, pos, nor, bi, bw, tri, first, count, skip } = c, m = new Float32Array(12);
    for (let i = 0; i < c.nv; i++) {
      m.fill(0); for (let j = i * 4; j < i * 4 + 4; j++) { const g = bw[j]; if (g) { const o = bi[j] * 12; for (let x = 0; x < 12; x++) m[x] += g * M[o + x]; } }
      const e = i * 3, x = pos[e], y = pos[e + 1], z = pos[e + 2], a = nor[e], b = nor[e + 1], d = nor[e + 2], u = i * 4; V[u] = m[0] * x + m[1] * y + m[2] * z + m[3]; V[u + 1] = m[4] * x + m[5] * y + m[6] * z + m[7]; V[u + 2] = m[8] * x + m[9] * y + m[10] * z + m[11];
      let nx = m[0] * a + m[1] * b + m[2] * d, ny = m[4] * a + m[5] * b + m[6] * d, nz = m[8] * a + m[9] * b + m[10] * d; const l = 1 / (Math.hypot(nx, ny, nz) || 1); V[u + 3] = Math.round((nx * l * .5 + .5) * 1023) + 1024 * Math.round((ny * l * .5 + .5) * 1023) + (nz < 0 ? 1048576 : 0); // the direction it faces, packed into one number
    }
    for (let i = first.length - 1; i >= 0; i--) { // boxes from the smallest up
      let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const u = i * 8;
      if (count[i]) for (let t = first[i] * 3, e = t + count[i] * 3; t < e; t++) { const v = tri[t] * 4, x = V[v], y = V[v + 1], z = V[v + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      else for (const j of [i + 1, skip[i + 1]]) { const v = j * 8; x0 = Math.min(x0, B[v]); y0 = Math.min(y0, B[v + 1]); z0 = Math.min(z0, B[v + 2]); x1 = Math.max(x1, B[v + 4]); y1 = Math.max(y1, B[v + 5]); z1 = Math.max(z1, B[v + 6]); }
      B[u] = x0; B[u + 1] = y0; B[u + 2] = z0; B[u + 3] = skip[i]; B[u + 4] = x1; B[u + 5] = y1; B[u + 6] = z1; B[u + 7] = first[i] * 8 + count[i];
    }
  }

  // ---------- Graphics ----------
  function lose() { tex = null; }
  function setup(g) {
    gl = g; const make = (kind = gl.TEXTURE_2D) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(kind, t); for (const k of ['MIN', 'MAG']) gl.texParameteri(kind, gl[`TEXTURE_${k}_FILTER`], gl.NEAREST); return t; };
    const n = cast.length, T = WIDE * rows.t, tri = new Uint16Array(T * n * 4), uv = new Float32Array(WIDE * rows.v * n * 2);
    cast.forEach((c, k) => { for (let i = 0; i < c.nt; i++) { const o = (k * T + i) * 4; tri[o] = c.tri[i * 3]; tri[o + 1] = c.tri[i * 3 + 1]; tri[o + 2] = c.tri[i * 3 + 2]; tri[o + 3] = c.hair[i >> 3] >> (i & 7) & 1; } uv.set(c.uv, k * WIDE * rows.v * 2); c.shown = ''; });
    tex = { v: make() }; gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, WIDE, rows.v * n); tex.b = make(); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, WIDE, rows.n * n);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); tex.t = make(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16UI, WIDE, rows.t * n, 0, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, tri); tex.u = make(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, WIDE, rows.v * n, 0, gl.RG, gl.FLOAT, uv);
    tex.p = make(gl.TEXTURE_2D_ARRAY); const w = cast[0].pic.naturalWidth, h = cast[0].pic.naturalHeight; gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.SRGB8_ALPHA8, w, h, n);
    cast.forEach((c, k) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, c.pic)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }
  // Poses whoever moved and sends them to the graphics chip. Call only between pictures.
  function send(g, u, count, eye) { // someone right in front of the camera is left out of the picture, but still casts a shadow
    const n = cast ? Math.min(count, walkers.length) : 0; g.uniform1i(u('people'), n); ['pv', 'pb', 'pt', 'pu', 'pic'].forEach((k, i) => g.uniform1i(u(k), 3 + i)); if (!n) return;
    if (!tex) setup(g); g.uniform3i(u('prow'), rows.v, rows.n, rows.t); g.uniform3fv(u('pp'), new Float32Array(walkers.slice(0, n).flatMap(w => [w.x, eye && Math.hypot(w.x - eye[0], w.z - eye[1]) < eye[2] ? 1 : 0, w.z]).concat(Array(12).fill(0)).slice(0, 12)));
    walkers.slice(0, n).forEach((w, k) => { const c = cast[k], key = [w.x, w.z, w.yaw, w.w, w.phase, w.idle].join(); if (key === c.shown) return; c.shown = key; pose(k, w); g.activeTexture(g.TEXTURE7); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
      g.bindTexture(g.TEXTURE_2D, tex.v); g.texSubImage2D(g.TEXTURE_2D, 0, 0, k * rows.v, WIDE, rows.v, g.RGBA, g.FLOAT, c.V); g.bindTexture(g.TEXTURE_2D, tex.b); g.texSubImage2D(g.TEXTURE_2D, 0, 0, k * rows.n, WIDE, rows.n, g.RGBA, g.FLOAT, c.B); });
  }
  function bind(g) { if (!tex) return; [tex.v, tex.b, tex.t, tex.u].forEach((t, i) => { g.activeTexture(g.TEXTURE3 + i); g.bindTexture(g.TEXTURE_2D, t); }); g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, null); g.bindTexture(g.TEXTURE_2D_ARRAY, tex.p); }

  // ---------- Where they go ----------
  // room: { W, D, art: [x, z], round: radius to keep clear of the art, flat, eye: [x, z] or null }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function keepIn(o, R) {
    const hx = R.W / 2 - .4, hz = R.D / 2 - .4, [cx, cz] = R.art; if (R.flat) o.z = Math.max(o.z, cz + .9); else { const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz) || 1; if (d < R.round) { o.x = cx + dx / d * R.round; o.z = cz + dz / d * R.round; } }
    o.x = Math.max(-hx, Math.min(hx, o.x)); o.z = Math.max(-hz, Math.min(hz, o.z)); return o;
  }
  const free = (o, R) => Math.abs(o.x) <= R.W / 2 - .4 && Math.abs(o.z) <= R.D / 2 - .4 && (R.flat ? o.z >= R.art[1] + .9 : Math.hypot(o.x - R.art[0], o.z - R.art[1]) >= R.round);
  const facing = (o, R) => Math.atan2(R.art[0] - o.x, R.art[1] - o.z);
  function stand(R) { // set places for a still scene, each in a different moment of standing
    walkers = [[-.27, -.16, .1], [.3, -.27, .45], [.34, .14, .7], [-.33, .2, .3]].map(([x, z, idle]) => { const o = { x: R.W * x, z: R.D * z + (R.flat ? 1 : 0) }, far = Math.hypot(o.x - R.art[0], o.z - R.art[1]), k = Math.min(1, (R.round + (R.flat ? 1.2 : .3) + idle) / far); o.x = R.art[0] + (o.x - R.art[0]) * k; o.z = R.art[1] + (o.z - R.art[1]) * k; keepIn(o, R); // near the art, so the walk around it passes behind them
      return { ...o, yaw: facing(o, R), w: 0, phase: 0, idle, wait: 1 + idle * 6, goal: null, tired: 0 }; });
  }
  function pick(me, R) { // a free spot with a view of the art
    for (let i = 0; i < 30; i++) {
      const g = R.flat ? { x: R.art[0] + (Math.random() - .5) * 2 * (R.round + 1), z: R.art[1] + 1.5 + Math.random() * 3 } : (a => { const d = R.round + .3 + Math.random() * 1.3; return { x: R.art[0] + Math.cos(a) * d, z: R.art[1] + Math.sin(a) * d }; })(Math.random() * 6.283);
      if (free(g, R) && near(g, me) > 1.2 && walkers.every(o => o === me || near(g, o.goal || o) > 1.2) && (!R.eye || Math.hypot(g.x - R.eye[0], g.z - R.eye[1]) > 1.5)) return g;
    } return null;
  }
  function step(dt, R, count) {
    walkers.slice(0, count).forEach((me, k) => {
      const c = cast[k]; me.idle = (me.idle + dt / c.idle[1]) % 1; let want = null, pace = 0;
      if (!me.goal) { me.wait -= dt; if (me.wait <= 0) { me.goal = pick(me, R); me.tired = 0; if (!me.goal) me.wait = 2; } }
      if (me.goal) {
        me.tired += dt; let tx = me.goal.x, tz = me.goal.z; const [cx, cz] = R.art;
        if (Math.hypot(tx - me.x, tz - me.z) < .25 || me.tired > 30) { me.goal = null; me.wait = 5 + Math.random() * 8; }
        else {
          if (!R.flat) { // go around the art, not through it
            const a = Math.atan2(me.z - cz, me.x - cx), turn = wrap(Math.atan2(tz - cz, tx - cx) - a), lx = tx - me.x, lz = tz - me.z, s = Math.max(0, Math.min(1, ((cx - me.x) * lx + (cz - me.z) * lz) / (lx * lx + lz * lz)));
            if (Math.hypot(me.x + lx * s - cx, me.z + lz * s - cz) < R.round - .02) { const d = Math.max(R.round + .3, Math.min(R.round + 1.2, Math.hypot(me.x - cx, me.z - cz))), b = a + Math.sign(turn) * Math.min(.6, Math.abs(turn)); tx = cx + Math.cos(b) * d; tz = cz + Math.sin(b) * d; } }
          let vx = tx - me.x, vz = tz - me.z; const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l; pace = 1;
          for (const o of [...walkers.slice(0, count), ...(R.eye ? [{ x: R.eye[0], z: R.eye[1] }] : [])]) { if (o === me) continue; const dx = me.x - o.x, dz = me.z - o.z, d = Math.hypot(dx, dz) || .01; if (d < 1.3) { const f = (1.3 - d) / d * 1.6; vx += (dx - dz * .7) * f; vz += (dz + dx * .7) * f; if (d < .75 && (dx * Math.sin(me.yaw) + dz * Math.cos(me.yaw)) < 0) pace = .3; } } // step around other people
          want = Math.atan2(vx, vz);
        }
      }
      const look = want === null ? facing(me, R) : want, off = wrap(look - me.yaw), shuffle = want === null && Math.abs(off) > .35; me.yaw += Math.sign(off) * Math.min(Math.abs(off), dt * (want === null ? 1.3 : 2) * Math.min(1, Math.abs(off) * 2.5 + .05));
      const goalW = want === null ? shuffle ? .5 : 0 : 1; me.w += Math.max(-dt * 2, Math.min(dt * 2, goalW - me.w)); const go = want === null ? 0 : pace * Math.max(.3, Math.cos(off)) * me.w;
      me.phase = (me.phase + dt / c.walk[1] * (want === null ? shuffle ? .5 : me.w * .5 : go)) % 1; me.x += Math.sin(me.yaw) * c.speed * go * dt; me.z += Math.cos(me.yaw) * c.speed * go * dt;
      for (const o of walkers.slice(0, count)) { const d = near(o, me); if (o !== me && d < .65) { const f = (.65 - d) / (d || 1) * Math.min(1, dt * 8); me.x += (me.x - o.x || .01) * f; me.z += (me.z - o.z) * f; } } // never through each other
      keepIn(me, R);
    });
  }
  return { load, lose, send, bind, stand, step, MAX, get ready() { return !!cast; }, get walkers() { return walkers; } };
})();
