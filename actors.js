
const PAINTS = [['Серебро', 0xb9bfc4], ['Белый', 0xf2f3f1], ['Графит', 0x4b5157], ['Чёрный', 0x17191c], ['Синий', 0x20457e], ['Красный', 0x9e1f22]];
const tint = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .36, metalness: .78, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.1 });
const GLASS = new THREE.MeshPhysicalMaterial({ color: 0x0b1114, roughness: .03, metalness: 0, transparent: true, opacity: .62, envMapIntensity: 1.6 }), DARK = Lam({ color: 0x1a1b1d }), CHROME = new THREE.MeshStandardMaterial({ color: 0xb9bec2, roughness: .28, metalness: .9 });
const RED = new THREE.MeshLambertMaterial({ color: 0xa8141a, emissive: 0x3a0000 }), LAMP = new THREE.MeshLambertMaterial({ color: 0xf4f8ff, emissive: 0x555a60 }), RUB = Lam({ color: 0x202123 });
const B = (w, h, d, m, x, y, z, p) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };


const mkCar = (paint, lite) => {
  const g = new THREE.Group(), top = [[2.27, .66], [2.2, .75], [1.9, .87], [1.4, .95], [1.02, 1.0], [.62, 1.23], [.2, 1.42], [-.2, 1.475], [-.38, 1.48], [-.48, 1.48], [-1, 1.475], [-1.3, 1.468], [-1.4, 1.465], [-1.72, 1.45], [-1.96, 1.42], [-2.2, 1.0], [-2.27, .72]];
  const sec = ([x, t]) => { const f = 1 - .13 * Math.pow(Math.abs(x) / 2.28, 5), cab = clamp((t - .98) / .45, 0, 1), belt = Math.min(t - .03, .97), low = .24 + .08 * Math.pow(Math.abs(x) / 2.28, 6); return [[.8 * f, low], [.885 * f, .42], [.9 * f, .68], [.865 * f, belt], [lerp(.80, .615, cab) * f, t - .035], [lerp(.6, .48, cab) * f, t + .005], [0, t + .025]].map(([z, y]) => new V3(x, y, z)); };
  const S = top.map(sec), parts = { b: [], g: [], tb: [], tg: [], db: [], dg: [] }, put = (k, a, b, c, d, dr) => { parts[k].push(a, b, c, a, c, d); const m = v => new V3(v.x, v.y, -v.z), k2 = dr ? 'd' + k : k; parts[k2].push(m(a), m(c), m(b), m(a), m(d), m(c)); };
  for (let i = 0; i < S.length - 1; i++) { const tail = i >= 14, xm = (top[i][0] + top[i + 1][0]) / 2; for (let j = 0; j < 6; j++) { let k = 'b'; if (j === 3 && xm < .62 && xm > -1.96 && i !== 8 && i !== 11) k = 'g'; if (j >= 4 && (i === 4 || i === 5)) k = 'g'; if (i === 14 && j >= 4) k = 'g'; put((tail && j > 2 ? 't' : '') + k, S[i][j], S[i][j + 1], S[i + 1][j + 1], S[i + 1][j], !lite && i >= 5 && i <= 7 && j >= 1 && j <= 3); } }
  const cap = (s, k, flip) => { for (let j = 0; j < 6; j++) { const c0 = new V3(s[0].x, s[j].y, 0), c1 = new V3(s[0].x, s[j + 1].y, 0); if (flip) put(k, s[j], c0, c1, s[j + 1]); else put(k, s[j], s[j + 1], c1, c0); } };
  cap(S[0], 'b', false); cap(S[S.length - 1], 'tb', true);
  const mesh = (v, m, par) => { const q = CREASE(new THREE.BufferGeometry().setFromPoints(v)); const o = new THREE.Mesh(q, m); o.castShadow = true; par.add(o); return o; };
  mesh(parts.b, paint, g); mesh(parts.g, GLASS, g);
  const tg = new THREE.Group(); tg.position.set(-1.96, 1.42, 0); g.add(tg); [mesh(parts.tb, paint, tg), mesh(parts.tg, GLASS, tg)].forEach(o => o.position.set(1.96, -1.42, 0)); g.tail = tg;
  paint.side = GLASS.side = THREE.DoubleSide; const dr = new THREE.Group(); dr.position.set(.62, 0, -.88); g.add(dr); if (!lite) [mesh(parts.db, paint, dr), mesh(parts.dg, GLASS, dr)].forEach(o => o.position.set(-.62, 0, .88)); g.door = dr; interior(g, lite);
  B(.5, .24, 1.42, paint, 2.03, .35, 0, g); B(.06, .13, .98, DARK, 2.272, .37, 0, g); B(.05, .075, .82, DARK, 2.262, .665, 0, g); B(.055, .012, .82, CHROME, 2.264, .665, 0, g); B(.52, .05, 1.46, DARK, 2.03, .225, 0, g); B(.12, .22, 1.52, paint, -2.24, .5, 0, g); B(.06, .1, 1.3, DARK, -2.3, .34, 0, g);
  B(1.5, .02, 1.3, DARK, -1.35, .62, 0, g); B(3.4, .16, 1.62, DARK, 0, .26, 0, g);
  for (const s of [-1, 1]) {
    { const hl = B(.16, .12, .33, DARK, 2.165, .655, s * .6, g); hl.rotation.y = -s * .3; for (const k of [0, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 10), LAMP); e.scale.set(.3, .55, 1.35); e.position.set(2.262 - k * .04, .655, s * (.52 + k * .13)); g.add(e); } } B(.13, .15, .12, RED, -2.2, .85, s * .74, g); B(.03, .13, .26, RED, -.272, -.57, s * .53, tg); B(.06, .07, .2, DARK, 2.262, .4, s * .63, g);
    { const mr = new THREE.Mesh(new THREE.SphereGeometry(.1, 18, 12), paint); mr.scale.set(.62, .62, 1.12); mr.position.set(.6, 1.0, s * .99); mr.castShadow = true; g.add(mr); } B(1.95, .022, .026, CHROME, -.85, 1.497, s * .5, g); for (const x of [.1, -.85, -1.8]) B(.05, .05, .03, CHROME, x, 1.475, s * .5, g);
    B(.16, .03, .03, paint, -.12, .86, s * .895, g); B(.16, .03, .03, paint, -1.12, .86, s * .89, g); if (!lite) { B(.012, .6, .012, DARK, .62, .68, s * .892, g); B(.012, .62, .012, DARK, -.4, .68, s * .895, g); B(.012, .5, .012, DARK, -1.32, .74, s * .888, g); }
  }
  const pl = canvasTex(128, 28, (c, w, h) => { c.fillStyle = '#f6f6f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d4aa8'; c.fillRect(0, 0, 14, h); c.fillStyle = '#111'; c.font = 'bold 21px Arial'; c.textAlign = 'center'; c.fillText('7'+"'"+'4-SU-RF', 71, 22); }, false), pm = new THREE.MeshLambertMaterial({ map: pl });
  for (const [x, r] of [[2.3, Math.PI / 2], [-2.312, -Math.PI / 2]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(.52, .115), pm); o.position.set(x, x > 0 ? .44 : .52, 0); o.rotation.y = r; g.add(o); }
  g.wheels = [];
  const tyre = new THREE.CylinderGeometry(.316, .316, .21, 22).rotateX(Math.PI / 2), arch = new THREE.CylinderGeometry(.352, .352, .03, 32).rotateX(Math.PI / 2), rim = new THREE.CylinderGeometry(.215, .215, .216, 20).rotateX(Math.PI / 2);
  for (const x of [1.38, -1.25]) for (const s of [-1, 1]) { const a = new THREE.Mesh(arch, DARK); a.position.set(x, .36, s * .888); g.add(a); const st = new THREE.Group(), w = new THREE.Group(); st.position.set(x, .316, s * .815); st.add(w); const t = new THREE.Mesh(tyre, RUB); t.castShadow = true; w.add(t); w.add(new THREE.Mesh(rim, DARK)); { const lip = new THREE.Mesh(new THREE.TorusGeometry(.212, .012, 8, 36), CHROME); lip.position.z = s * .108; w.add(lip); } for (let i = 0; i < 10; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.034, .42, .226), CHROME); sp.rotation.z = (Math.floor(i / 2) + (i % 2 ? .22 : -.22) * .7) / 5 * Math.PI * 2; sp.scale.y = .52; sp.position.set(-Math.sin(sp.rotation.z) * .1, Math.cos(sp.rotation.z) * .1, 0); w.add(sp); } g.add(st); g.wheels.push([st, w, x > 0]); }
  return g;
};


const mkBoard = () => {
  const L = 2.24, N = 36, out = x => { const t = x / L + .5, tail = Math.min(1, .5 + 2.4 * Math.sqrt(Math.max(0, t) * .1) + t * .35); return .28 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t - .47) / .53, 2.7)), .55) * (t < .47 ? Math.max(tail, .62) : 1); }, rock = x => .11 * Math.pow(Math.max(0, x / 1.12), 3) + .035 * Math.pow(Math.max(0, -x / 1.12), 3);
  const p = [], c = [], id = [], W = 8, blue = new THREE.Color(0x1f7fd0), white = new THREE.Color(0xfbfcfb), sky = new THREE.Color(0x7cc4ee);
  for (let i = 0; i <= N; i++) { const x = -L / 2 + L * i / N, w = i === 0 ? .15 : Math.max(.004, out(x)); for (let j = 0; j < W * 2; j++) { const up = j < W, f = up ? 1 - 2 * j / (W - 1) : -1 + 2 * (j - W) / (W - 1), y = (up ? 1 : -1) * .038 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(f), 3)), .6) * (.45 + .55 * Math.min(1, w / .2)); p.push(x, rock(x) + y, f * w); const nose = x > .62 + Math.abs(f) * .16, r = Math.abs(f) > .7; const k = up ? (nose ? blue : r ? sky : white) : (r ? sky : Math.abs(f) < .15 ? white : blue); c.push(k.r, k.g, k.b); } }
  const R = W * 2; for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; id.push(a, b, a + R, b, b + R, a + R); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals();
  const o = new THREE.Group(), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .25, side: THREE.DoubleSide })); m.castShadow = true; o.add(m);
  B(1.9, .004, .012, Lam({ color: 0x1b2a44 }), -.1, .042, 0, o); B(.3, .012, .26, Lam({ color: 0x22303c }), -.82, .045, 0, o);
  for (const [x, z] of [[-.95, 0], [-.72, .17], [-.72, -.17]]) { const f = B(.12, .13, .012, Lam({ color: 0x14202c }), x, -.08, z, o); f.rotation.z = .35; }
  return o;
};


const WAVES = [], WC = 4.9, BRK = 84;
const wEnv = p => p > 84 ? lerp(1, .22, smooth(84, 126, p)) : p > 48 ? 1 : p > 0 ? lerp(.3, 1, smooth(0, 48, p)) : .3 * smooth(-9, 0, p);
/* pr / pl: how many metres the lip runs along the crest per metre travelled, to the surfer's right (+u) and left; co: the depth where the whole wall shuts at once */
const wHalf = (p, w, sg = 1) => { let h = Math.max(0, BRK - p) * (w ? (sg > 0 ? w.pr ?? .6 : w.pl ?? .6) : .6); if (w && w.co && p < w.co) h += (w.co - p) * 9; return h; };
const wLead = (w, u) => { const s = u >= w.pk ? 1 : -1; return Math.abs(u - w.pk) - wHalf(w.p, w, s); }; // metres of green wall left between the rider and the foam
const brokenAt = (w, u) => w.p > BRK ? 0 : w.pr === undefined ? smooth(-1, 5, -wLead(w, u)) : smooth(-.4, 2.6, -wLead(w, u));
const waveH = (u, v, t) => { let h = .05 * Math.sin(u * .35 + t * 1.1) + .05 * Math.sin(v * .5 - u * .12 + t * 1.4) + .1; const e = window.WIDE ? smooth(128, 112, v) : smooth(76, 60, Math.abs(u)) * smooth(128, 112, v); for (const w of WAVES) { const d = v - w.p; if (d < -13 || d > 26) continue; const nw = w.pr !== undefined, L = d < 0 ? lerp(4.2, nw ? 3.3 : 2.1, smooth(108, 80, w.p)) : 6.5, s = 1 / Math.cosh(d / L); let A = w.A * wEnv(w.p); if (nw) { const l = wLead(w, u); A *= 1 + .16 * smooth(BRK + 8, BRK - 6, w.p) * smooth(14, 1, l) * smooth(-3, 1, l) - .16 * smooth(16, 42, l); } h += A * s * s * (1 - .42 * brokenAt(w, u)); } return .03 + h * e; };
const waveFoam = (u, v, t) => { let f = 0; for (const w of WAVES) { const d = v - w.p; if (d < -5 || d > 30) continue; const b = brokenAt(w, u); if (b <= 0) continue; const n = noise(u * .9, v * .9 + w.id * 9), n2 = noise(u * .3 + w.id, v * .45); const front = -1.3 - n * 1.6; f = Math.max(f, d < 1.4 ? b * smooth(front - .7, front + .5, d) * (.86 + n * .2) : b * lerp(.80, .1, smooth(1.4, 20, d)) * (.55 + .75 * (n2 * .55 + n * .45))); } const sw = 2.5 + Math.sin(t * .7 + u * .1) * 1.6 + noise(u * .4, t * .2) * 2; if (v < sw + 7) f = Math.max(f, v < sw ? smooth(sw - 1.6, sw, v) * .72 : .62 * smooth(sw + 7, sw, v)); return f; };
const curl = h => .55 * Math.max(0, h - .75) ** 1.6; // гребень наклоняется к берегу
