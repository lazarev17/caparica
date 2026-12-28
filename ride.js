/* Riding physics, shared by the game and the film.
   u: along the beach (+ = surfer's right), v: metres from the shore, a: heading (0 = straight to the beach, + = right).
   f = metres in front of the crest. The wave runs shoreward at WC, so the board holds its height on the wall while cos(a) * speed = (1 - carry) * WC. */
const RIDE = {
  g: 15, turn: 2.5, carry: .5, start(w, u, f, sp = 6.2) { return { w, u, v: w.p - f, a: 0, sp, t: 0, st: 0, side: 0, ev: [], hist: [], cd: {}, pump: 0, lastSign: 0, lastFlip: -9, low: -9, ext: [], extDir: 0, extF: f, foamT: 0, stall: 0, trim: 0, air: 0, cut: null, top: -9, turnRate: 0, f }; },
  slope(R, t) { const e = .45, s = Math.sin(R.a), c = Math.cos(R.a); return (waveH(R.u + s * e, R.v - c * e, t) - waveH(R.u - s * e, R.v + c * e, t)) / (2 * e); },
  /* steer -1..1, hard 0/1; returns null or a reason to fall / leave the wave */
  step(R, steer, hard, dt, t, o = {}) {
    const w = R.w; R.t += dt; const f = w.p - R.v, lead = wLead(w, R.u), br = brokenAt(w, R.u), emit = (k, x) => { if ((R.cd[k] || -9) > R.t - (x || 1.4)) return; R.cd[k] = R.t; R.ev.push(k); };
    if (!R.side && Math.abs(R.a) > .3) R.side = Math.sign(R.a); const sd = R.side || 1;
    /* rail */
    R.st += (steer - R.st) * Math.min(1, 9 * dt); const grip = clamp((R.sp - 1.6) / 4.2, .12, 1), rate = R.st * this.turn * (hard ? 1.45 : 1) * grip; R.turnRate = rate; R.a += rate * dt;
    /* hands off: the board settles into trim along the open wall */
    if (Math.abs(steer) < .1 && o.assist !== 0) { const want = R.side ? R.side * clamp(Math.acos(clamp(WC * (1 - this.carry) / Math.max(R.sp, 2.6), -.2, .999)) + clamp((f - 2.0) * .32 + (R.df || 0) * .16, -.6, .45), .1, 1.35) : 0; R.a += clamp(want - R.a, -1, 1) * 1.5 * (o.assist ?? 1) * dt; }
    R.a = clamp(R.a, -2.05, 2.05);
    /* gravity along the board, drag, rail scrub */
    const sl = this.slope(R, t), wet = br * smooth(-.8, .6, f), k = sl < 0 ? 1.18 : .86; let acc = -this.g * sl / (1 + sl * sl) * k - .026 * R.sp * R.sp - .28 - wet * R.sp * .42 - Math.abs(rate) * R.sp * .018;
    const sg = Math.abs(steer) > .3 ? Math.sign(steer) : 0; if (sg && R.lastSign && sg !== R.lastSign) { const gap = R.t - R.lastFlip; if (gap > .22 && gap < 1.15 && br < .4) { R.pump = 1; R.sp += .55; } R.lastFlip = R.t; } if (sg) { if (!R.lastSign) R.lastFlip = R.t; R.lastSign = sg; } R.pump *= 1 - 2 * dt;
    R.sp = clamp(R.sp + acc * dt, .4, 13.5); R.u += Math.sin(R.a) * R.sp * dt; const carry = this.carry * smooth(-1.6, -.3, f) * smooth(8, 4.5, f); R.v -= (Math.cos(R.a) * R.sp + WC * carry) * dt; const f2 = w.p - R.v, df = (f2 - f) / Math.max(dt, 1e-4) - WC; R.f = f2; R.lead = lead; R.br = br; R.sl = sl; R.df = df;
    /* manoeuvres */
    const as = R.a * sd, H = R.hist; H.push([R.t, as, f2, R.sp]); while (H.length && H[0][0] < R.t - 2.4) H.shift(); const ago = (s, fn) => { for (let i = H.length - 1; i >= 0 && H[i][0] > R.t - s; i--) if (fn(H[i])) return true; return false; };
    if (f2 > 2.5 && as < .55) R.low = R.t; if (as > 1.0 && R.t - R.low < 1.15 && f2 < 3.4 && R.sp > 5.8) { emit('bottom', 2.2); R.low = -9; }
    if (f2 < 1.2 && as > .95) R.top = R.t; if (R.t - R.top < .85 && as < .42 && R.sp > 3.6) { emit(lead < 7 ? 'snap' : 'top', 1.4); R.top = -9; }
    if (!R.cut && as < -.42 && ago(2.1, h => h[1] > .62) && f2 < 5) { emit('cutback', 2.2); R.cut = R.t; }
    if (R.cut) { if (R.t - R.cut > 4) R.cut = null; else if (as > .35 && (lead < 3.2)) { emit('roundhouse', 3); R.cut = null; } else if (as > .5) R.cut = null; }
    if (br > .45 && f2 < 1.0 && f2 > -.9 && R.sp > 4.6) { R.air += dt; if (R.air > .55) emit('floater', 3); } else R.air = Math.max(0, R.air - dt * 2);
    { const dir = Math.sign(f2 - R.extF); if (R.extDir === 0) { if (Math.abs(f2 - R.extF) > .35) { R.extDir = dir; R.extF = f2; } } else if (dir === R.extDir) R.extF = f2; else if (Math.abs(f2 - R.extF) > .42) { R.ext.push(R.t); R.extDir = -R.extDir; R.extF = f2; while (R.ext.length && R.ext[0] < R.t - 5) R.ext.shift(); if (R.ext.length >= 4 && lead > -1) { emit('snake', 3); R.ext.splice(0, 3); } } }
    if (Math.abs(steer) < .1 && lead > 0 && lead < 11 && f2 > .5 && f2 < 4) { R.trim += dt; if (R.trim > 2.6) { emit('trim', 6); R.trim = 0; } } else R.trim = Math.max(0, R.trim - dt);
    /* how it goes wrong */
    const shut = w.co && w.p < w.co; if (br > .82 && f2 > -.4 && f2 < 2.9) { R.foamT += dt * (shut ? 2.2 : 1) * (R.sp > 6 && f2 < .9 ? .45 : 1); } else R.foamT = Math.max(0, R.foamT - dt * .8);
    if (R.foamT > (o.tough ?? 1.15)) return shut ? 'closeout' : R.side && w[R.side > 0 ? 'pr' : 'pl'] > 2 ? 'wrongway' : 'lip';
    if (R.sp < 2.1 && Math.abs(R.a) > .5 && f2 < 4) { R.stall += dt; if (R.stall > .8) return 'stall'; } else R.stall = 0;
    if (f2 < -1.5) return R.a * sd > .9 && R.sp > 3 ? 'kickout' : 'behind';
    if (f2 > 9.5) return 'flat'; if (R.w.p < (o.end ?? 12)) return 'shore';
    return null;
  },
  /* a good surfer: runs a list of moves, one after another. Used in the film, the demo and the tests */
  pro(R, moves) {
    const P = R.pro || (R.pro = { i: 0, s: 0, t0: R.t }), m = moves[P.i % moves.length], sd = R.side || (m === 'left' ? -1 : 1), next = () => { P.i++; P.s = 0; P.t0 = R.t; }, el = R.t - P.t0, as = R.a * sd, go = (x, k = 4) => [clamp((x - as) * k, -1, 1) * sd, Math.abs(x - as) > .9 ? 1 : 0], line = () => go(clamp(Math.acos(clamp(WC * (1 - this.carry) / Math.max(R.sp, 2.6), -.2, .999)) + (R.f - 1.9) * .32 + (R.df || 0) * .16, .2, 1.3), 3);
    if (m === 'left' || m === 'right') { R.side = m === 'left' ? -1 : 1; next(); return [0, 0]; }
    if (m === 'line') { if (el > 1.1) next(); return line(); }
    if (m === 'pump') { if (el > 3.4) next(); return go(R.f < 2.6 && P.s % 2 === 0 ? .55 : 1.4, 5).concat(P.s = P.s % 2 ? (R.f < 1.9 ? 2 : 1) : (R.f > 3.0 ? 1 : 0)).slice(0, 2); }
    if (m === 'snap') { if (P.s === 0) { if (R.f > 3.7) P.s = 1; return go(.35); } if (P.s === 1) { if (R.f < 1.15) P.s = 2; return go(1.85); } if (R.f > 2.2) next(); return go(.05, 6); }
    if (m === 'cut') { if (P.s === 0) { if (R.f < 1.7 && R.lead > 4.5) P.s = 1; return R.lead < 4.5 ? line() : go(1.45); } if (P.s === 1) { if (R.lead < 4.6 || el > 6) P.s = 2; return go(as > -.6 ? -1.1 : -1.1, 5); } if (as > .8) next(); return go(1.25, 6); }
    return line();
  }
};
