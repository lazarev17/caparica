
const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let _s = 7; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = smooth(0, 1, x - i), g = smooth(0, 1, y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), f), lerp(hash(i, j + 1), hash(i + 1, j + 1), f), g); };


const seaPx = (px, py) => [(px - 666) * .981, (py - 478) * .981];


const STEP = 2, RT = [];
{
  const P = ROUTE.map(([x, n]) => [x, -n]), Q = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], [cx, cz] = P[i + 1], l1 = Math.hypot(bx - ax, bz - az), l2 = Math.hypot(cx - bx, cz - bz);
    if (l1 < .3 || l2 < .3) continue;
    const r1 = Math.min(9, l1 * .48), r2 = Math.min(9, l2 * .48), A = [bx - (bx - ax) / l1 * r1, bz - (bz - az) / l1 * r1], C = [bx + (cx - bx) / l2 * r2, bz + (cz - bz) / l2 * r2];
    for (let k = 0; k <= 4; k++) { const t = k / 4, u = 1 - t; Q.push([u * u * A[0] + 2 * u * t * bx + t * t * C[0], u * u * A[1] + 2 * u * t * bz + t * t * C[1]]); }
  }
  Q.push(P[P.length - 1]);
  let carry = 0;
  for (let i = 0; i < Q.length - 1; i++) {
    const [ax, az] = Q[i], [bx, bz] = Q[i + 1], l = Math.hypot(bx - ax, bz - az); let d = carry;
    while (d < l) { RT.push({ x: ax + (bx - ax) * d / l, z: az + (bz - az) * d / l }); d += STEP; }
    carry = d - l;
  }
}
const NR = RT.length, LEN = (NR - 1) * STEP, SK = LEN / 5467;
const PROFILE = [[0, 72], [160, 72], [300, 69], [520, 72], [800, 74], [1000, 70], [1150, 63], [1450, 41], [1750, 20], [1900, 12], [2260, 7.5], [3600, 6.5], [4800, 5.8], [5100, 5.4], [6000, 5.4]].map(p => [p[0] * SK, p[1]]);
const profH = s => { let i = 1; while (i < PROFILE.length - 1 && PROFILE[i][0] < s) i++; const a = PROFILE[i - 1], b = PROFILE[i]; return lerp(a[1], b[1], clamp((s - a[0]) / (b[0] - a[0]), 0, 1)); };
RT.forEach((p, i) => {
  const a = RT[Math.max(0, i - 1)], b = RT[Math.min(NR - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.h = Math.atan2(p.tz, p.tx); p.y = (profH(i * STEP - 30) + profH(i * STEP) + profH(i * STEP + 30)) / 3;
});
const near = (x, z) => {
  let bi = 0, bd = 1e12;
  for (let i = 0; i < NR; i += 4) { const p = RT[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; bi = i; } }
  for (let i = Math.max(0, bi - 3); i < Math.min(NR, bi + 4); i++) { const p = RT[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; bi = i; } }
  const p = RT[bi]; return { i: bi, s: bi * STEP, d: Math.sqrt(bd), lat: (x - p.x) * -p.tz + (z - p.z) * p.tx, p };
};
const at = s => { const f = clamp(s / STEP, 0, NR - 1.001), i = Math.floor(f), t = f - i, a = RT[i], b = RT[i + 1]; return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), y: lerp(a.y, b.y, t), h: a.h, tx: a.tx, tz: a.tz }; };




const cliffX = z => { const n = -z; return n < -2368 ? 2441 + (n + 2368) * -.41 : n < -1312 ? lerp(2441, 2009, (n + 2368) / 1056) : 2009 - (n + 1312) * .45; };
const WALL = [[395 - 420, 350 - 720], [395, 350], [500, 530], [560, 600], [640, 612], [705, 700], [790, 845]].map(p => seaPx(...p)).concat([[326, 807], [719, 1198], [1112, 1788], [1622, 2628], [2339, 3798]]);
const wallD = (x, z) => { 
  let bd = 1e12, sg = 1;
  for (let i = 0; i < WALL.length - 1; i++) {
    const [ax, az] = WALL[i], [bx, bz] = WALL[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), px = ax + dx * t - x, pz = az + dz * t - z, d = px * px + pz * pz;
    if (d < bd) { bd = d; sg = dx * (z - az) - dz * (x - ax) > 0 ? 1 : -1; }
  } return Math.sqrt(bd) * sg;
};
const beachY = w => w < 0 ? 5.3 : w < 9 ? lerp(5.3, 2.7, smooth(0, 9, w)) : w < 55 ? lerp(2.7, 0, (w - 9) / 46) : Math.max(-4, (55 - w) * .045);
const nat = (x, z, w) => {
  if (w === undefined) w = wallD(x, z);
  if (w > 0) return beachY(w);
  const e = x - cliffX(z) + (noise(x / 70, z / 70) - .5) * 60, up = smooth(-45, 55, e);
  return lerp(5.3 + smooth(-150, -400, w) * (.6 + noise(x / 90, z / 90) * 1.2), 73 + (noise(x / 130, z / 130) - .5) * 9, up);
};
const FLAT = [{ x: -6, z: 13, r: 62, y: 5.4 }];
const ground = (x, z, q) => {
  q = q || near(x, z);
  let y = q.d < 17 ? q.p.y : lerp(q.p.y, nat(x, z), smooth(17, 75, q.d));
  for (const f of FLAT) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.r + 30) y = lerp(f.y, y, smooth(f.r, f.r + 30, d)); }
  return y;
};


const scene = new THREE.Scene(), HAZE = 0xd9dfdc;

const camera = new THREE.PerspectiveCamera(62, 1, .15, 6000);
const SUN = new V3(-.78, .40, .36).normalize(); 
const canvasTex = (w, h, draw, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; };
const speck = (g, w, h, n, cols, s = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(rnd() * w, rnd() * h, rnd() * s + .5, rnd() * s + .5); } };
const Lam = o => new THREE.MeshStandardMaterial({ roughness: .93, metalness: 0, ...o });

const M = {
  road: Lam({ map: canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#77787a'; g.fillRect(0, 0, w, h); speck(g, w, h, 5000, ['#838485', '#68696c', '#8c8c8a']); g.fillStyle = 'rgba(40,40,44,.18)'; g.fillRect(46, 0, 26, h); g.fillRect(w - 72, 0, 26, h); g.fillStyle = '#e9e7dd'; g.fillRect(10, 0, 5, h); g.fillRect(w - 15, 0, 5, h); g.fillRect(w / 2 - 3, 0, 6, h * .45); }), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  tar: Lam({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#7d7e80'; g.fillRect(0, 0, w, h); speck(g, w, h, 1500, ['#888989', '#707174', '#929292']); }), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  walk: Lam({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9b2a2'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) g.strokeRect(i * 8 + (j % 2) * 4, j * 8, 8, 8); }) }),
  flat: Lam({ vertexColors: true, map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9d3c6'; g.fillRect(0, 120, w, 8); g.fillStyle = '#8a8f94'; g.fillRect(22, 28, 84, 84); g.fillStyle = '#3f5768'; g.fillRect(26, 32, 36, 78); g.fillRect(66, 32, 36, 78); g.fillStyle = 'rgba(255,226,170,.55)'; g.fillRect(26, 32, 36, 20); g.fillStyle = '#eee9de'; g.fillRect(66, 32, 36, 34); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(12, 84, 104, 3); g.fillStyle = 'rgba(70,90,105,.55)'; for (let x = 14; x < 114; x += 7) g.fillRect(x, 86, 2, 30); }) }),
  house: Lam({ vertexColors: true, map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#fffdf7'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9c2b4'; g.fillRect(0, 122, w, 6); g.fillStyle = '#e4ddcf'; g.fillRect(38, 32, 52, 60); g.fillStyle = '#48606c'; g.fillRect(42, 36, 21, 52); g.fillRect(65, 36, 21, 52); g.fillStyle = 'rgba(255,230,180,.4)'; g.fillRect(42, 36, 21, 18); }) }),
  shop: Lam({ vertexColors: true, map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#efe9dd'; g.fillRect(0, 0, w, h); g.fillStyle = '#2e4450'; g.fillRect(8, 40, 112, 80); g.fillStyle = 'rgba(255,215,140,.55)'; g.fillRect(14, 48, 46, 60); g.fillStyle = '#d8d2c4'; g.fillRect(64, 40, 4, 88); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#2a62ae'; g.fillRect(i * 16, 20, 16, 20); } }) }),
  roof: Lam({ vertexColors: true, map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(70,20,5,.28)'; for (let y = 0; y < 64; y += 8) g.fillRect(0, y, w, 2); for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 1.5, h); }) }),
  plain: Lam({ vertexColors: true, side: THREE.DoubleSide }),
  terr: Lam({ vertexColors: true, map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, ['#fff', '#cfcfcf', '#dcdcdc', '#bdbdbd'], 3); }) })
};


const SEG = 240, segs = {}, bufs = {};
const segGroup = k => segs[k] || (segs[k] = scene.add(new THREE.Group()).children[scene.children.length - 1]);
const buf = (seg, mat) => bufs[seg + '|' + mat] || (bufs[seg + '|' + mat] = { p: [], u: [], c: [], i: [] });
const col = new THREE.Color();
const quad = (b, a, c, d, e, uv, cl) => { const n = b.p.length / 3; b.p.push(...a, ...c, ...d, ...e); b.u.push(...(uv || [0, 0, 1, 0, 1, 1, 0, 1])); col.set(cl === undefined ? 0xffffff : cl); for (let k = 0; k < 4; k++) b.c.push(col.r, col.g, col.b); b.i.push(n, n + 1, n + 2, n, n + 2, n + 3); };
const tri = (b, a, c, d, cl) => { const n = b.p.length / 3; b.p.push(...a, ...c, ...d); b.u.push(0, 0, 2, 0, 1, 2); col.set(cl); for (let k = 0; k < 3; k++) b.c.push(col.r, col.g, col.b); b.i.push(n, n + 1, n + 2); };
const flush = () => { for (const k in bufs) { const [s, m] = k.split('|'), b = bufs[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); g.computeVertexNormals(); const o = new THREE.Mesh(g, M[m]); o.receiveShadow = true; o.castShadow = !['road', 'roadF', 'tar', 'walk'].includes(m); o.userData.mat = m; segGroup(s).add(o); delete bufs[k]; } };


const RECTS = [], OCC = [];
const wallsPoly = (seg, mat, pts, y0, floors, tint, fh = 3) => { 
  const b = buf(seg, mat); let ar = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar > 0) pts = pts.slice().reverse();
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 3.6));
    quad(b, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y0 + floors * fh, q[1]], [p[0], y0 + floors * fh, p[1]], [0, 0, n, 0, n, floors, 0, floors], tint); });
  return pts;
};
const flatRoof = (seg, pts, y, c) => { const b = buf(seg, 'plain'), v = pts.map(p => new THREE.Vector2(p[0], p[1])); THREE.ShapeUtils.triangulateShape(v, []).forEach(f => tri(b, [pts[f[0]][0], y, pts[f[0]][1]], [pts[f[1]][0], y, pts[f[1]][1]], [pts[f[2]][0], y, pts[f[2]][1]], c)); };
const box = (seg, mat, x, z, a, w, d, h, y, c) => { const ca = Math.cos(a), sa = Math.sin(a), P = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([i, j]) => [x + i * ca - j * sa, z + i * sa + j * ca]); const b = buf(seg, mat);
  P.forEach((p, i) => { const q = P[(i + 1) % 4]; quad(b, [q[0], y, q[1]], [p[0], y, p[1]], [p[0], y + h, p[1]], [q[0], y + h, q[1]], 0, c); }); quad(b, [P[3][0], y + h, P[3][1]], [P[2][0], y + h, P[2][1]], [P[1][0], y + h, P[1][1]], [P[0][0], y + h, P[0][1]], 0, c); return P; };
const WCOL = [0xffffff, 0xfff6e2, 0xf7e7c6, 0xf4d9bd, 0xffffff, 0xf3efe6, 0xe9c9a4, 0xfbe9b7, 0xdfe6ea];
const building = (s, x, z, a, w, d, floors, kind) => {
  const seg = Math.floor(s / SEG), y = ground(x, z) - 1.2, ca = Math.cos(a), sa = Math.sin(a), L = (i, j) => [x + i * ca - j * sa, z + i * sa + j * ca];
  const P = [L(-w / 2, -d / 2), L(w / 2, -d / 2), L(w / 2, d / 2), L(-w / 2, d / 2)], t = WCOL[Math.floor(rnd() * WCOL.length)], y1 = y + 1.2; RECTS.push({ x, z, a, w, d }); OCC.push({ x, z, r: Math.hypot(w, d) / 2 });
  wallsPoly(seg, 'plain', P, y, 1, 0xb9b0a0, 1.2);
  if (kind === 'villa') {
    wallsPoly(seg, 'house', P, y1, floors, t); const H = y1 + floors * 3, o = .55, E = [L(-w / 2 - o, -d / 2 - o), L(w / 2 + o, -d / 2 - o), L(w / 2 + o, d / 2 + o), L(-w / 2 - o, d / 2 + o)], r = Math.max(0, w / 2 - d / 2), R = [L(-r, 0), L(r, 0)], b = buf(seg, 'roof'), c = [0xc8643c, 0xb95632, 0xd37a4c][Math.floor(rnd() * 3)], Z = p => [p[0], H, p[1]], T = p => [p[0], H + d * .27, p[1]];
    quad(b, Z(E[1]), Z(E[0]), T(R[0]), T(R[1]), [0, 0, 5, 0, 4, 2, 1, 2], c); quad(b, Z(E[3]), Z(E[2]), T(R[1]), T(R[0]), [0, 0, 5, 0, 4, 2, 1, 2], c); tri(b, Z(E[2]), Z(E[1]), T(R[1]), c); tri(b, Z(E[0]), Z(E[3]), T(R[0]), c);
    box(seg, 'plain', ...L(w * .22, d * .12), a, .7, .7, 1.7, H + d * .08, 0xf2ece0);
  } else {
    const g = kind === 'shop' ? 1 : 0; if (g) wallsPoly(seg, 'shop', P, y1, 1, 0xffffff, 3.4);
    wallsPoly(seg, 'flat', P, y1 + g * 3.4, floors - g, t); balconies(seg, x, z, a, w, d, y1 + g * 3.4, floors - g, s); const H = y1 + g * 3.4 + (floors - g) * 3; flatRoof(seg, P, H, 0xb8a893); wallsPoly(seg, 'plain', P, H, 1, t, .7); box(seg, 'plain', ...L(0, 0), a, 4, 3.4, 2.4, H, 0xd9d2c4);
  }
};


const ribbon = (seg, mat, pts, h0, h1, lift, vs, cl) => { 
  const b = buf(seg, mat); let v = 0;
  for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], l = Math.hypot(q.x - p.x, q.z - p.z), e = (r, h) => [r.x - r.tz * h, r.y + lift, r.z + r.tx * h]; quad(b, e(p, h0), e(p, h1), e(q, h1), e(q, h0), [0, v, (mat.startsWith('road') ? 1 : (h1 - h0) / 3), v, (mat.startsWith('road') ? 1 : (h1 - h0) / 3), v + l / vs, 0, v + l / vs], cl); v += l / vs; }
};
const polyPts = (pts, st = 4, lift = 0) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / st)); for (let k = 0; k < n + (i === pts.length - 2 ? 1 : 0); k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n); o.push({ x, z, y: ground(x, z) + lift, tx: (bx - ax) / l, tz: (bz - az) / l }); } } o.forEach((p, i) => { const q = o[Math.min(o.length - 1, i + 1)], r = o[Math.max(0, i - 1)], l = Math.hypot(q.x - r.x, q.z - r.z) || 1; p.tx = (q.x - r.x) / l; p.tz = (q.z - r.z) / l; }); return o; };
const HW = 3.8, STUBS = [], urban = s => { s /= SK; return s < 1080 || s > 3560; };
const EXTRA = [
  [[545, 492], [590, 512], [700, 522], [755, 545], [792, 620], [830, 720], [860, 800], [930, 910]].map(p => seaPx(...p)),
  [[545, 490], [470, 370], [400, 235], [330, 100]].map(p => seaPx(...p))];
const roundabouts = [[-119, 12, 7]];
const mkRoads = () => {
  for (let i = NR - 361; i < NR - 1; i += 120) { const f = i * STEP / SK > 1000 && i * STEP / SK < 2260, w = f ? 2.9 : HW; ribbon(Math.floor(i * STEP / SEG), f ? 'roadF' : 'road', RT.slice(i, i + 121), -w, w, .05, f ? 6 : 12); }
  JUNC.forEach(([x, n, ...bs]) => bs.forEach(b => { const a = b * Math.PI / 180, dx = Math.sin(a), dz = -Math.cos(a), q = near(x, -n); if (q.d > 16) return; const L = urban(q.s) ? 62 : 80, w = b === 60 && x < 539 && n > 182 ? 6 : 2.9; let e = 6; while (e < L && near(x + dx * (e + 4), -n + dz * (e + 4)).d > e * .35) e += 4; if (e < 12) return; const pts = polyPts([[x + dx * 1, -n + dz * 1], [x + dx * e, -n + dz * e]]); ribbon(Math.floor(q.s / SEG), 'tar', pts, -w, w, .03, 3); STUBS.push({ x, z: -n, dx, dz, e, s: q.s, side: Math.sign(dx * -q.p.tz + dz * q.p.tx) }); }));
  EXTRA.forEach((p, i) => ribbon(i ? Math.floor((LEN - 5) / SEG) : 0, 'tar', polyPts(p), -3.4, 3.4, .03, 3));
  for (const sd of [-1, 1]) { let run = [], s0 = 0; const end = () => { if (run.length > 3) { ribbon(Math.floor(s0 / SEG), 'walk', run, ...(sd > 0 ? [HW, HW + 2.1] : [-HW - 2.1, -HW]), .17, 2); const k = run.map(p => p); const b = buf(Math.floor(s0 / SEG), 'plain'); for (let i = 0; i < k.length - 1; i++) { const e = (r, y) => [r.x - r.tz * HW * sd, r.y + y, r.z + r.tx * HW * sd]; quad(b, e(k[i], 0), e(k[i + 1], 0), e(k[i + 1], .17), e(k[i], .17), 0, 0xc9c3b5); } } run = []; };
    for (let i = NR - 340; i < NR - 20; i++) { const s = i * STEP, ok = urban(s) && !STUBS.some(j => Math.abs(j.s - s) < 6 && j.side === sd) && !(s < 46) && !roundabouts.some(r => Math.hypot(r[0] - RT[i].x, r[1] - RT[i].z) < r[2] + 11 && sd < 0); if (!ok) { end(); continue; } if (!run.length) s0 = s; run.push(RT[i]); if (run.length > 100) { end(); run = [RT[i]]; s0 = s; } } end(); }
  const disc = (seg, mat, x, z, y, r, c) => { const b = buf(seg, mat); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, e = (i + 1) / 28 * Math.PI * 2; tri(b, [x, y, z], [x + Math.cos(e) * r, y, z + Math.sin(e) * r], [x + Math.cos(a) * r, y, z + Math.sin(a) * r], c); } };
  roundabouts.forEach(([x, z, r]) => { const q = near(x, z), y = q.p.y, sg = Math.floor(q.s / SEG); disc(sg, 'tar', x, z, y + .035, r + 7, 0xffffff); disc(sg, 'plain', x, z, y + .2, r, 0x7f9a4a); const b = buf(sg, 'plain'); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, e = (i + 1) / 28 * 6.2832, p = t => [x + Math.cos(t) * r, z + Math.sin(t) * r]; quad(b, [p(e)[0], y, p(e)[1]], [p(a)[0], y, p(a)[1]], [p(a)[0], y + .2, p(a)[1]], [p(e)[0], y + .2, p(e)[1]], 0, 0xe8e2d4); } });
  
  const pad = (seg, pts, y) => { const b = buf(seg, 'tar'); quad(b, [pts[3][0], y, pts[3][1]], [pts[2][0], y, pts[2][1]], [pts[1][0], y, pts[1][1]], [pts[0][0], y, pts[0][1]], [0, 0, 9, 0, 9, 9, 0, 9]); };
  const last = Math.floor((LEN - 5) / SEG), S = [[596, 462], [742, 462], [752, 524], [596, 512]].map(p => seaPx(...p)); { const b = buf(last, 'walk'); quad(b, [S[3][0], 5.45, S[3][1]], [S[2][0], 5.45, S[2][1]], [S[1][0], 5.45, S[1][1]], [S[0][0], 5.45, S[0][1]], [0, 0, 60, 0, 60, 20, 0, 20], 0x8b8a86); };
  const line = (seg, x, z, a, l, y) => { const b = buf(seg, 'plain'), c = Math.cos(a) * l / 2, s = Math.sin(a) * l / 2, nx = -Math.sin(a) * .06, nz = Math.cos(a) * .06; quad(b, [x - c + nx, y, z - s + nz], [x + c + nx, y, z + s + nz], [x + c - nx, y, z + s - nz], [x - c - nx, y, z - s - nz], 0, 0xf4f1e8); };
  for (let i = 0; i < 14; i++) line(last, -37 + i * 2.9, -8, Math.PI / 2, 5, 5.48);
};


const TREES = { pine: [], bush: [], palm: [], round: [] };
const free = (x, z, r) => { for (const o of OCC) if ((o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + r) ** 2) return false; for (const j of STUBS) { const t = clamp((x - j.x) * j.dx + (z - j.z) * j.dz, 0, j.e); if ((j.x + j.dx * t - x) ** 2 + (j.z + j.dz * t - z) ** 2 < (3.6 + r) ** 2) return false; } return true; };
const tree = (k, s, x, z, sc) => TREES[k].push([Math.floor(s / SEG), x, ground(x, z) - .15, z, sc, rnd() * 6.28]);
const mergeG = list => { const p = [], c = [], n = []; for (const [g0, cl, mx] of list) { const g = g0.index ? g0.toNonIndexed() : g0; if (mx) g.applyMatrix4(mx); g.computeVertexNormals(); const a = g.attributes.position; col.set(cl); for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); n.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i)); const k = .86 + .28 * hash(Math.floor(i / 3), p.length % 97); c.push(col.r * k, col.g * k, col.b * k); } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return o; };
const mt = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
const jitter = (g, k) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), f = 1 + (hash(x * 9.1 + z * 3.3, y * 7.7) - .5) * k; a.setXYZ(i, x * f, y * f, z * f); } return g; };
const ico = (d = 1) => jitter(new THREE.IcosahedronGeometry(1, d), .35);
const mkTrees = () => {};

const mkTown = () => { 
  
  const zone = s => { s /= SK; return s < 200 ? 0 : s < 400 ? 1 : s < 700 ? 2 : s < 1080 ? 3 : s < 1230 ? 4 : s < 2010 ? 5 : s < 2300 ? 6 : s < 3560 ? 7 : s < 4020 ? 8 : 9; };
  for (const sd of [-1, 1]) for (let s = LEN - 640; s < LEN - 30;) {
    const z = zone(s), p = at(s); let w, d, f, k, set, gap;
    if (z === 1) { if (sd > 0 ? s < 300 : s < 330) { s += 10; continue; } w = 7; d = 10; f = 2; k = 'villa'; set = 9; gap = sd < 0 ? .1 : 12; }
    else if (z === 2 || z === 3) { if (z === 2 && sd > 0 && s < 520) { s += 10; continue; } w = rr(9, 13); d = rr(8, 10); f = rnd() < .75 ? 2 : 1; k = 'villa'; set = 10.5; gap = rr(3, 9); }
    else if (z === 4) { w = rr(9, 12); d = 9; f = 1; k = 'villa'; set = 13; gap = rr(20, 45); }
    else if (z === 5) { s += 40; continue; }
    else if (z === 6) { w = rr(6, 9); d = 7; f = 1; k = 'villa'; set = 15; gap = rr(30, 70); }
    else if (z === 7) { if (sd < 0) { s += 40; continue; } const dn = s / SK < 2750; w = rr(8, 12); d = 8; f = dn && rnd() < .4 ? 2 : 1; k = 'villa'; set = dn ? 13 : 18; gap = dn ? rr(8, 26) : rr(60, 170); }
    else if (z === 8) { if (sd < 0) { w = rr(9, 12); f = rnd() < .5 ? 1 : 2; k = 'villa'; gap = rr(4, 14); } else { w = rr(18, 26); f = 4; k = 'flat'; gap = rr(8, 16); } d = 11; set = 13; }
    else { if (sd < 0 && s / SK > 5130) { s += 20; continue; } w = rr(15, 26); d = 13; f = 3 + Math.floor(rnd() * 5); k = rnd() < .6 ? 'shop' : 'flat'; set = 9.5; gap = rnd() < .2 ? 9 : 1.2; }
    const q = at(s + w / 2), off = (set + d / 2) * sd, x = q.x - q.tz * off, zz = q.z + q.tx * off, rad = Math.min(w, d) / 2;
    const cs = Math.cos(q.h), sn = Math.sin(q.h), clear = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].every(([i, j]) => { const X = x + i * w / 2 * cs - j * d / 2 * sn, Z = zz + i * w / 2 * sn + j * d / 2 * cs; return near(X, Z).d > 7.4 && roundabouts.every(r => Math.hypot(r[0] - X, r[1] - Z) > r[2] + 9) && STUBS.every(J => { const t = clamp((X - J.x) * J.dx + (Z - J.z) * J.dz, 0, J.e); return Math.hypot(J.x + J.dx * t - X, J.z + J.dz * t - Z) > 4.3; }); });
    if (!clear || OCC.some(o => Math.hypot(o.x - x, o.z - zz) < Math.min(o.r, 11) + rad - .5)) { s += 4; continue; }
    building(s, x, zz, q.h, w, d, f, k); s += w + gap;
  }
  
  for (let i = 0; i < 90; i++) { const s = rr(LEN - 640, LEN - 40), z = zone(s); if (z === 5 || z === 7 || z === 6 || z === 4) continue; const p = at(s), sd = rnd() < .5 ? -1 : 1, off = rr(34, 95) * sd, x = p.x - p.tz * off, zz = p.z + p.tx * off, big = z === 9, w = big ? rr(16, 24) : rr(9, 13), d = big ? 13 : 9; if (near(x, zz).d < 26 || wallD(x, zz) > -45 || Math.hypot(x + 6, zz - 13) < 85 || !free(x, zz, w * .62)) continue; if (s / SK > 5130 && sd < 0) continue; building(s, x, zz, p.h, w, d, big ? 3 + Math.floor(rnd() * 5) : 2, big ? 'flat' : 'villa'); }
  
  for (let s = 1040; s < 0; s += 1.55) for (const sd of [-1, 1]) { const p = at(s), off = (8.5 + rnd() ** 1.7 * 85) * sd, x = p.x - p.tz * off, z = p.z + p.tx * off; if (near(x, z).d < 8 || !free(x, z, 2)) continue; if (rnd() < .3) tree('bush', s, x, z, rr(.8, 1.7)); else tree('pine', s, x, z, rr(.8, 1.45)); }
  for (let s = 2080; s < 0; s += 3) for (const sd of [-1, 1]) { const p = at(s), fr = sd < 0, off = (8 + rnd() ** 1.4 * (fr ? 80 : 60)) * sd, x = p.x - p.tz * off, z = p.z + p.tx * off; if (near(x, z).d < 7.5 || !free(x, z, 2)) continue; if (fr) tree(rnd() < .55 ? 'pine' : 'bush', s, x, z, rr(.6, 1.1)); else if (rnd() < .45) tree(rnd() < .8 ? 'bush' : 'round', s, x, z, rr(.7, 1.2)); }
  for (let s = LEN - 620; s < LEN - 30; s += 13) { const z = zone(s); if (z >= 4 && z <= 7) continue; for (const sd of [-1, 1]) { const p = at(s + rr(-2, 2)), off = 7.2 * sd, x = p.x - p.tz * off, zz = p.z + p.tx * off; if (sd > 0 && s < 60 || near(x, zz).d < 6.7 || !free(x, zz, -5) || roundabouts.some(r => Math.hypot(r[0] - x, r[1] - zz) < r[2] + 7)) continue; if (rnd() < .5) tree('round', s, x, zz, rr(.8, 1.15)); } }
  for (let i = 0; i < 0; i++) { const a = rnd() * 6.28, r = rr(50, 190), x = Math.cos(a) * r - 40, z = Math.sin(a) * r - 20; if (near(x, z).d > 9 && free(x, z, 3)) tree(x < -120 || z > 90 ? 'pine' : 'round', 30, x, z, rr(.8, 1.2)); }
  roundabouts.forEach(([x, z, r]) => { const q = near(x, z); for (let i = 0; i < (r > 5 ? 4 : 1); i++) tree('round', q.s, x + rr(-r, r) * .45, z + rr(-r, r) * .45, .9); });
  
  const L = LEN - 5; for (let i = 0; i < 16; i++) { const p = seaPx(612 + i * 9, 456 - i * 1.4); tree('round', L, p[0], p[1], rr(.85, 1.1)); }
  for (let i = 0; i < 15; i++) { const p = seaPx(600 + i * 11, 540 + (i % 3) * 5); if (i > 1 && i < 14) tree('round', L, p[0], p[1], rr(.7, 1)); }
  for (let i = 0; i < 60; i++) { const p = seaPx(rr(640, 760), rr(545, 640)); if (near(...p).d > 12 && wallD(...p) < -14) tree('bush', L, p[0], p[1], rr(.7, 1.3)); }
};


const terrCol = (...a) => { terrCol0(...a); col.convertSRGBToLinear(); };
const terrCol0 = (x, z, y, w, slope) => { const n = noise(x / 22, z / 22), m = noise(x / 5, z / 5), o = []; if (w > -2) { const wet = smooth(38, 54, w); col.setRGB(lerp(.93, .68, wet), lerp(.82, .57, wet), lerp(.6, .41, wet)); return; } const e = smooth(-60, 10, x - cliffX(z)); const u = smooth(-30, 30, e * 60 - 30); if (slope > .42 && y > 9 && Math.abs(x - cliffX(z)) < 110) { col.setRGB(.76 + m * .12, .56 + m * .1, .36); return; } col.setRGB(lerp(.60, .46, u) + n * .13, lerp(.55, .46, u) + n * .07 + m * .03, lerp(.34, .27, u) + n * .05); if (w > -40) { const k = smooth(-40, -8, w); col.lerp(new THREE.Color(.86, .77, .57), k * .75); } };
const mkTerrain = () => {
  const C = 8, K = 20, S = C * K, need = new Set();
  for (let i = NR - 330; i < NR; i += 15) { const p = RT[i]; for (let a = -250; a <= 250; a += 125) for (let b = -250; b <= 250; b += 125) if (a * a + b * b < 72000) need.add(Math.floor((p.x + a) / S) + ',' + Math.floor((p.z + b) / S)); }
  for (let u = -260; u <= 260; u += 60) for (let v = -80; v <= 200; v += 60) { const x = 4 + u * .594 - v * .8, z = 188 + u * .8 + v * .594; need.add(Math.floor(x / S) + ',' + Math.floor(z / S)); }
  const make = (x0, z0, c, k, dy, skip) => { const p = [], cl = [], uv = [], idx = [], ys = []; for (let j = 0; j <= k; j++) for (let i = 0; i <= k; i++) { const x = x0 + i * c, z = z0 + j * c, w = wallD(x, z), y = dy ? nat(x, z, w) + dy : ground(x, z); ys.push(y); p.push(x, y, z); uv.push(x / 9, z / 9); } for (let j = 0; j <= k; j++) for (let i = 0; i <= k; i++) { const n = j * (k + 1) + i, a = ys[n], b = ys[n + (i < k ? 1 : -1)], d = ys[n + (j < k ? k + 1 : -k - 1)], x = p[n * 3], z = p[n * 3 + 2]; terrCol(x, z, a, wallD(x, z), Math.max(Math.abs(a - b), Math.abs(a - d)) / c); cl.push(col.r, col.g, col.b); } for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { if (skip && skip(x0 + i * c, z0 + j * c)) continue; const n = j * (k + 1) + i; idx.push(n, n + k + 1, n + 1, n + 1, n + k + 1, n + k + 2); } if (!idx.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, M.terr); o.receiveShadow = true; scene.add(o); };
  need.forEach(k => { const [i, j] = k.split(',').map(Number); make(i * S, j * S, C, K, 0); });
  
  for (let i = -28; i < 5; i += 6) for (let j = -22; j < 9; j += 6) make(i * S, j * S, S / 2, 12, -1.5, (x, z) => need.has(Math.floor((x + 1) / S) + ',' + Math.floor((z + 1) / S)));
};


const SO = seaPx(680, 668), SEA = { x: -.804, z: .594 }, ALONG = { x: .594, z: .804 }; 
const uv2w = (u, v) => [SO[0] + SEA.x * (55 + v) + ALONG.x * u, SO[1] + SEA.z * (55 + v) + ALONG.z * u];
const w2uv = (x, z) => { const a = x - SO[0], b = z - SO[1]; return [a * ALONG.x + b * ALONG.z, a * SEA.x + b * SEA.z - 55]; };
const HUTS = [];
const mkBeach = () => {
  const seg = Math.floor((LEN - 5) / SEG), W = polyPts(WALL.slice(1, 8), 6); W.forEach(p => p.y = 5.3);
  seafront(seg, W);
  
  const [lx, lz] = uv2w(12, -20), ly = ground(lx, lz); box(seg, 'plain', lx, lz, .6, 2, 2, 1.6, ly + 1.7, 0xe34b34); [[-.8, -.8], [.8, -.8], [.8, .8], [-.8, .8]].forEach(([a, c]) => box(seg, 'plain', lx + a, lz + c, .6, .14, .14, 1.9, ly, 0xf5f0e4)); box(seg, 'plain', lx, lz, .6, 2.5, 2.5, .12, ly + 3.4, 0xffffff);
};
const GATE = [];

const buildWorld = async tick => { for (const [t, f] of [['Прокладываю дорогу', mkRoads], ['Строю Шарнеку', mkTown], ['Насыпаю пляж', mkBeach], ['Поднимаю обрыв', mkTerrain], ['Почти готово', flush]]) { tick(t); await new Promise(r => setTimeout(r, 16)); f(); } };
