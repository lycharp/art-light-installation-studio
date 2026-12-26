// Panel artwork: built-in placeholder patterns, image / SVG / DXF import, and checks on the cut design.
// A mask is N×N bytes, 255 = metal, 0 = opening.
const Design = (() => {
  const N = 1024;
  const canvas = () => { const c = Object.assign(document.createElement('canvas'), { width: N, height: N }); c.getContext('2d', { willReadFrequently: true }); return c; }; // kept off the graphics chip
  const T = Math.PI * 2;

  // Placeholder patterns, drawn in black (metal) on white (opening)
  const draw = {
    star(g) {
      const n = 3, c = N / n, R = c / 2 / Math.cos(T / 16);
      g.lineWidth = 12;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = c * (i + .5), y = c * (j + .5), P = k => [x + R * Math.cos(T / 16 + k * T / 8), y + R * Math.sin(T / 16 + k * T / 8)];
        g.beginPath();
        for (let k = 0; k < 8; k++) { g.moveTo(...P(k)); g.lineTo(...P(k + 3)); g.moveTo(...P(k)); g.lineTo(...P(k + 1)); }
        g.stroke();
        g.beginPath(); g.arc(x, y, R * .33, 0, T); g.stroke();
        for (let k = 0; k < 8; k++) { g.save(); g.translate(x, y); g.rotate(k * T / 8); g.beginPath(); g.ellipse(R * .17, 0, R * .17, R * .075, 0, 0, T); g.stroke(); g.restore(); }
      }
      const r = c * .16;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const x = c * i, y = c * j;
        g.beginPath(); g.moveTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.lineTo(x, y - r); g.closePath();
        g.moveTo(x - c / 2, y); g.lineTo(x + c / 2, y); g.moveTo(x, y - c / 2); g.lineTo(x, y + c / 2); g.stroke();
      }
    },
    vine(g) {
      g.lineCap = 'round';
      const leaf = (x, y, a, l) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .25, -l * .42, l * .7, -l * .34, l, 0); g.bezierCurveTo(l * .7, l * .3, l * .25, l * .3, 0, 0); g.fill(); g.restore(); };
      const flower = (x, y, r) => { for (let k = 0; k < 7; k++) { g.save(); g.translate(x, y); g.rotate(k * T / 7); g.beginPath(); g.ellipse(r * .58, 0, r * .46, r * .21, 0, 0, T); g.fill(); g.restore(); } g.beginPath(); g.arc(x, y, r * .3, 0, T); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, r * .13, 0, T); g.fill(); g.globalCompositeOperation = 'source-over'; };
      const quarter = () => {
        const stem = (p, w) => { // cubic with leaves either side
          g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.bezierCurveTo(...p.slice(2)); g.stroke();
          for (let i = 1; i < 9; i++) {
            const t = i / 9, u = 1 - t, B = k => u ** 3 * p[k] + 3 * u * u * t * p[k + 2] + 3 * u * t * t * p[k + 4] + t ** 3 * p[k + 6], D = k => 3 * u * u * (p[k + 2] - p[k]) + 6 * u * t * (p[k + 4] - p[k + 2]) + 3 * t * t * (p[k + 6] - p[k + 4]);
            leaf(B(0), B(1), Math.atan2(D(1), D(0)) + (i % 2 ? .95 : -.95), 66 - i * 2);
          }
        };
        stem([0, 0, 60, 260, 330, 120, 300, 390], 13); stem([300, 390, 290, 520, 420, 470, 512, 512], 13);
        stem([110, 130, 300, -40, 420, 90, 512, 20], 11); stem([120, 135, -30, 300, 110, 430, 10, 512], 11);
        stem([300, 260, 420, 240, 440, 330, 512, 250], 10); stem([285, 330, 180, 400, 270, 470, 235, 512], 10);
        flower(300, 345, 92); flower(420, 118, 66); flower(100, 390, 66);
      };
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.save(); g.translate(512, 512); g.scale(a, b); g.translate(-512, -512); quarter(); g.restore(); }
    },
    rosette(g) {
      g.translate(512, 512);
      const rings = [70, 150, 240, 340, 450, 560, 730];
      for (const r of rings) { g.lineWidth = 11; g.beginPath(); g.arc(0, 0, r, 0, T); g.stroke(); }
      rings.slice(1).forEach((r, i) => { const a = rings[i], n = [12, 20, 28, 36, 44, 52][i]; g.lineWidth = 8;
        for (let k = 0; k < n; k++) { g.save(); g.rotate((k + (i % 2) / 2) * T / n); g.beginPath(); const w = Math.PI * (a + r) / 2 / n; g.moveTo(a, 0); g.quadraticCurveTo((a + r) / 2, w * 1.5, r, 0); g.quadraticCurveTo((a + r) / 2, -w * 1.5, a, 0); g.stroke(); g.restore(); } });
      g.lineWidth = 9; for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * T / 6); g.beginPath(); g.ellipse(35, 0, 35, 15, 0, 0, T); g.stroke(); g.restore(); }
    },
    jali(g) {
      g.lineWidth = 14; const s = 128;
      for (let i = -1; i < 9; i++) for (let j = -1; j < 9; j++) { const x = s * (i + .5), y = s * (j + .5); g.beginPath(); g.arc(x, y, s * .5, 0, T); g.stroke();
        g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * T / 6 + ((i + j) & 1 ? T / 12 : 0); g.moveTo(x + Math.cos(a) * s * .5, y + Math.sin(a) * s * .5); g.lineTo(x - Math.cos(a) * s * .5, y - Math.sin(a) * s * .5); } g.lineWidth = 9; g.stroke(); g.lineWidth = 14; }
    }
  };
  // Sample designs from panels.js
  for (const [k, p] of Object.entries(PANELS)) draw[k] = g => { g.scale(N / 1000, N / 1000); g.fill(new Path2D(p.d), 'evenodd'); };
  const names = { star: 'Star lattice', vine: 'Flowering vine', rosette: 'Rosette', jali: 'Fine screen', ...Object.fromEntries(Object.entries(PANELS).map(([k, p]) => [k, p.name])) };
  const fits = (k, form) => !PANELS[k] || PANELS[k].form !== 'octa' || form === 'octa'; // triangular designs only fit the diamond

  function patternCanvas(id) {
    const ink = canvas(), g = ink.getContext('2d'); g.save(); draw[id](g); g.restore();
    const c = canvas(), h = c.getContext('2d'); h.fillStyle = '#fff'; h.fillRect(0, 0, N, N); h.drawImage(ink, 0, 0); return c;
  }
  const grey = c => { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, N, N).data, m = new Uint8Array(N * N); for (let i = 0; i < m.length; i++) m[i] = 255 - (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11); return m; };

  // Cut-line drawings: count how many outlines enclose each area; odd = metal, even = opening.
  function fillLines(ink) {
    const depth = new Int16Array(N * N).fill(-1); let front = [];
    for (let i = 0; i < N; i++) front.push(i, (N - 1) * N + i, i * N, i * N + N - 1);
    let area = front.filter(p => ink[p] < 90), lines = front.filter(p => ink[p] >= 90), d = 0;
    const near = (p, f) => { const x = p % N; if (x) f(p - 1); if (x < N - 1) f(p + 1); if (p >= N) f(p - N); if (p < N * N - N) f(p + N); };
    while (area.length || lines.length) {
      for (const p of area) if (depth[p] < 0) depth[p] = d; else continue;
      for (let i = 0; i < area.length; i++) near(area[i], q => { if (depth[q] < 0) { if (ink[q] < 90) { depth[q] = d; area.push(q); } else lines.push(q); } });
      const next = [];
      for (const p of lines) if (depth[p] < 0) depth[p] = 999;
      for (let i = 0; i < lines.length; i++) near(lines[i], q => { if (depth[q] < 0) { if (ink[q] >= 90) { depth[q] = 999; lines.push(q); } else next.push(q); } });
      area = next; lines = []; d++;
    }
    // Is there an outer outline right round the sheet? If not, the sheet itself is the metal.
    let edge = 0; for (let i = 0; i < N; i++) for (const p of [12 * N + i, (N - 13) * N + i, i * N + 12, i * N + N - 13]) if (depth[p] > 0) edge++;
    const odd = edge > N * 3 ? 1 : 0, m = new Uint8Array(N * N);
    for (let i = 0; i < m.length; i++) m[i] = depth[i] === 999 || (depth[i] & 1) === odd ? 255 : 0;
    return m;
  }

  function toMask(c, mode, rect) {
    const r = maskOf(c, mode); // anything outside an imported drawing is solid sheet
    if (rect) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x <= rect[0] || y <= rect[1] || x >= rect[2] - 1 || y >= rect[3] - 1) r.mask[y * N + x] = 255;
    return r;
  }
  function maskOf(c, mode) {
    const ink = grey(c); let dark = 0; for (const v of ink) if (v > 127) dark++;
    if (mode === 'auto') mode = dark / ink.length < .1 ? 'lines' : 'dark';
    if (mode === 'lines') return { mask: fillLines(ink), mode };
    if (mode === 'light') for (let i = 0; i < ink.length; i++) ink[i] = 255 - ink[i];
    return { mask: ink, mode };
  }

  // Thinnest metal line (as a share of panel width), open area, and pieces not joined to the frame
  function check(mask) {
    const M = 512, a = new Uint8Array(M * M); let open = 0;
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const v = mask[y * 2 * N + x * 2] > 127; a[y * M + x] = v; if (!v) open++; }
    const f = new Float32Array(M * M).fill(1e3), at = (x, y) => x < 0 || y < 0 || x >= M || y >= M ? 1e3 : f[y * M + x];
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const i = y * M + x; f[i] = a[i] ? Math.min(at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.41, at(x + 1, y - 1) + 1.41) : 0; }
    const ridge = [];
    for (let y = M - 1; y >= 0; y--) for (let x = M - 1; x >= 0; x--) { const i = y * M + x; if (a[i]) f[i] = Math.min(f[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.41, at(x - 1, y + 1) + 1.41); }
    for (let y = 1; y < M - 1; y++) for (let x = 1; x < M - 1; x++) { const v = f[y * M + x]; if (v > 0 && v < 1e3 && [-M - 1, -M, 1 - M, -1, 1, M - 1, M, M + 1].every(k => v >= f[y * M + x + k])) ridge.push(v); }
    ridge.sort((p, q) => p - q);
    const line = ridge.length ? Math.max(1, 2 * ridge[ridge.length * .25 | 0] - 1) / M : 0;
    const seen = new Uint8Array(M * M), walk = q => { let n = 0; while (q.length) { const p = q.pop(); if (seen[p] || !a[p]) continue; seen[p] = 1; n++; const x = p % M; if (x) q.push(p - 1); if (x < M - 1) q.push(p + 1); if (p >= M) q.push(p - M); if (p < M * M - M) q.push(p + M); } return n; };
    const e = []; for (let i = 0; i < M; i++) e.push(i, (M - 1) * M + i, i * M, i * M + M - 1); walk(e);
    let loose = 0; for (let i = 0; i < a.length; i++) if (a[i] && !seen[i] && walk([i]) > 12) loose++;
    return { line, open: open / a.length, loose };
  }

  function place(w, h, pad, paint) { // fit inside, centred
    const c = canvas(), g = c.getContext('2d'), k = (N - pad * 2) / Math.max(w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.translate((N - w * k) / 2, (N - h * k) / 2); paint(g, k); c.rect = [(N - w * k) / 2, (N - h * k) / 2, (N + w * k) / 2, (N + h * k) / 2].map(Math.round); return c;
  }

  function dxf(text) {
    const L = text.split(/\r?\n/), ents = []; let e = null, on = false;
    for (let i = 0; i + 1 < L.length; i += 2) {
      const code = +L[i], v = L[i + 1].trim();
      if (code === 0) { if (v === 'ENDSEC') on = false; e = { type: v, c: [] }; if (on) ents.push(e); }
      else if (code === 2 && e && e.type === 'SECTION') { on = v === 'ENTITIES'; } else if (e) e.c.push([code, code === 8 ? v : +v]);
    }
    const paths = [], arc = (x, y, r, a, b) => { const p = [], n = Math.max(6, Math.ceil(Math.abs(b - a) / T * 96)); for (let i = 0; i <= n; i++) p.push([x + r * Math.cos(a + (b - a) * i / n), y + r * Math.sin(a + (b - a) * i / n)]); return p; };
    const bulge = (p, q, b) => { if (!b) return [p, q]; const a = 4 * Math.atan(b), dx = q[0] - p[0], dy = q[1] - p[1], k = 1 / Math.tan(a / 2) / 2, x = (p[0] + q[0]) / 2 - dy * k, y = (p[1] + q[1]) / 2 + dx * k, s = Math.atan2(p[1] - y, p[0] - x); return arc(x, y, Math.hypot(p[0] - x, p[1] - y), s, s + a); };
    const poly = (v, closed) => { const n = v.length, out = []; for (let i = 0; i < (closed ? n : n - 1); i++) out.push(...bulge(v[i], v[(i + 1) % n], v[i][2])); if (out.length) paths.push(out); };
    const skipped = new Set(); let pl = null;
    for (const { type, c } of ents) {
      const g = k => c.find(q => q[0] === k)?.[1] ?? 0, all = k => c.filter(q => q[0] === k).map(q => q[1]);
      if (type === 'LINE') paths.push([[g(10), g(20)], [g(11), g(21)]]);
      else if (type === 'CIRCLE') paths.push(arc(g(10), g(20), g(40), 0, T));
      else if (type === 'ARC') { const a = g(50) * T / 360; let b = g(51) * T / 360; if (b < a) b += T; paths.push(arc(g(10), g(20), g(40), a, b)); }
      else if (type === 'ELLIPSE') { const mx = g(11), my = g(21), r = g(40), a = g(41), b = g(42) || T, p = []; for (let i = 0; i <= 96; i++) { const t = a + (b - a) * i / 96; p.push([g(10) + mx * Math.cos(t) - my * r * Math.sin(t), g(20) + my * Math.cos(t) + mx * r * Math.sin(t)]); } paths.push(p); }
      else if (type === 'LWPOLYLINE') { const v = []; for (const [k, x] of c) { if (k === 10) v.push([x, 0, 0]); else if (v.length && k === 20) v.at(-1)[1] = x; else if (v.length && k === 42) v.at(-1)[2] = x; } poly(v, g(70) & 1); }
      else if (type === 'POLYLINE') pl = { v: [], closed: g(70) & 1 };
      else if (type === 'VERTEX' && pl) pl.v.push([g(10), g(20), g(42)]);
      else if (type === 'SEQEND' && pl) { poly(pl.v, pl.closed); pl = null; }
      else if (type === 'SPLINE') {
        const d = g(71) || 3, U = all(40), W = all(41), X = all(10), Y = all(20), P = X.map((x, i) => { const w = W[i] ?? 1; return [x * w, Y[i] * w, w]; }), n = P.length;
        if (n <= d || U.length < n + d + 1) { skipped.add(type); continue; }
        const p = [], S = Math.min(400, n * 12);
        for (let i = 0; i <= S; i++) { const u = U[d] + (U[n] - U[d]) * i / S; let k = d; while (k < n - 1 && u >= U[k + 1]) k++; const q = []; for (let j = 0; j <= d; j++) q[j] = P[k - d + j].slice();
          for (let r = 1; r <= d; r++) for (let j = d; j >= r; j--) { const lo = U[k - d + j], a = (u - lo) / ((U[j + 1 + k - r] - lo) || 1); for (let z = 0; z < 3; z++) q[j][z] = (1 - a) * q[j - 1][z] + a * q[j][z]; } p.push([q[d][0] / q[d][2], q[d][1] / q[d][2]]); }
        paths.push(p);
      } else if (!['ENDSEC', 'SEQEND', 'VERTEX', 'POINT'].includes(type)) skipped.add(type);
    }
    if (!paths.length) throw Error('No lines, curves or shapes found in this DXF. If it uses blocks, explode them and export again.');
    let x0 = 1 / 0, y0 = 1 / 0, x1 = -1 / 0, y1 = -1 / 0; for (const p of paths) for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const c = place(x1 - x0, y1 - y0, 4, (g, k) => { g.lineWidth = 2; g.lineCap = 'square'; for (const p of paths) { g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x - x0) * k, (y1 - y) * k)); g.stroke(); } });
    return { canvas: c, mode: 'lines', skipped: [...skipped] };
  }

  const loadImage = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('That file could not be read as an image.')); i.src = url; });
  async function read(file) {
    if (/\.dxf$/i.test(file.name)) return dxf(await file.text());
    let blob = file;
    if (/\.svg$/i.test(file.name)) { // give size-less SVGs a size so every browser draws them
      const doc = new DOMParser().parseFromString(await file.text(), 'image/svg+xml'), s = doc.documentElement;
      if (s.nodeName.toLowerCase() !== 'svg') throw Error('That SVG could not be read.');
      const vb = (s.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number), w = vb[2] || parseFloat(s.getAttribute('width')) || 1000, h = vb[3] || parseFloat(s.getAttribute('height')) || 1000, k = 2000 / Math.max(w, h);
      if (!vb[2]) s.setAttribute('viewBox', `0 0 ${w} ${h}`);
      s.setAttribute('width', w * k); s.setAttribute('height', h * k); blob = new Blob([new XMLSerializer().serializeToString(doc)], { type: 'image/svg+xml' });
    }
    const url = URL.createObjectURL(blob);
    try { const i = await loadImage(url); return { canvas: place(i.naturalWidth, i.naturalHeight, 4, (g, k) => g.drawImage(i, 0, 0, i.naturalWidth * k, i.naturalHeight * k)), mode: 'auto', skipped: [] }; } finally { URL.revokeObjectURL(url); }
  }
  async function fromURL(u) { const i = await loadImage(u), c = canvas(); c.getContext('2d').drawImage(i, 0, 0, N, N); return c; }
  return { N, names, fits, patternCanvas, toMask, check, read, fromURL };
})();
