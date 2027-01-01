/* Peri's chess brain: how she looks ahead (search) and what she thinks of a position (evaluate).
   The numbers she judges with are in chess-mind.js; they were trained with games against herself (tools/train-chess.js).
   Moves are the same numbers as in chess-engine.js: from | to << 7 | promotion piece << 14, squares on a 0x88 board. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./chess-mind.js')); else root.LBrain = make(root.LMind); })(typeof self !== 'undefined' ? self : this, function (MIND) {
  'use strict';
  var P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, NAMES = ' pnbrqk';
  var KN = new Int32Array([31, 33, 14, 18, -31, -33, -14, -18]), ALL = new Int32Array([15, 17, -15, -17, 1, -1, 16, -16]);
  var START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
  var MASK = new Uint8Array(128).fill(15); MASK[0] = 13; MASK[7] = 14; MASK[4] = 12; MASK[112] = 7; MASK[119] = 11; MASK[116] = 3;
  var seed = 92821, rnd = function () { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; }, i, j;
  var ZA = new Int32Array(13 * 128), ZB = new Int32Array(13 * 128), CA = new Int32Array(16), CB = new Int32Array(16), EA = new Int32Array(128), EB = new Int32Array(128), TA = rnd(), TB = rnd();
  for (i = 0; i < ZA.length; i++) { ZA[i] = rnd(); ZB[i] = rnd(); } for (i = 0; i < 16; i++) { CA[i] = rnd(); CB[i] = rnd(); } for (i = 0; i < 128; i++) { EA[i] = rnd(); EB[i] = rnd(); }

  // ----- what the trained numbers are about. 6 x 64 squares first (with the value of the piece), then: -----
  var F = { PASS: 384, LINK: 392, ISO: 400, DBL: 401, MOBN: 402, MOBB: 411, MOBR: 425, MOBQ: 440, KATT: 454, SH1: 470, SH2: 471, KOPEN: 472, KOPEN2: 473, ROPEN: 474, RSEMI: 475, R7: 476, PAIR: 477, PBLK: 478, PKING: 479, THRP: 480, THRM: 481, OUT: 482, TEMPO: 483, PSUP: 484, N: 485 };
  var WM = new Int32Array(F.N), WE = new Int32Array(F.N), PM = new Int32Array(13 * 128), PE = new Int32Array(13 * 128), PHASE = [0, 0, 1, 1, 2, 4, 0], VAL = [0, 100, 320, 335, 500, 980, 20000];
  function learn(mind) { // takes over a set of numbers
    for (var i = 0; i < F.N; i++) { WM[i] = mind.mg[i]; WE[i] = mind.eg[i]; }
    for (var p = 1; p < 7; p++) for (var s = 0; s < 120; s++) if (!(s & 0x88)) { var w = (p - 1) * 64 + (7 - (s >> 4)) * 8 + (s & 7), k = (p - 1) * 64 + (s >> 4) * 8 + (s & 7); PM[(p + 6) << 7 | s] = WM[w]; PE[(p + 6) << 7 | s] = WE[w]; PM[(6 - p) << 7 | s] = -WM[k]; PE[(6 - p) << 7 | s] = -WE[k]; }
    pawnKey.fill(0); pawnKey[0] = 1; evK.fill(0);
  }
  var PS = 1 << 14, pawnKey = new Int32Array(PS), pawnA = new Int32Array(PS), pawnE = new Int32Array(PS), pawnW = new Int32Array(PS), pawnB = new Int32Array(PS), pawnWR = new Int32Array(PS), pawnBR = new Int32Array(PS);

  // ----- the board -----
  var MAX = 100, b = new Int8Array(128), side = 1, cr = 0, ep = -1, half = 0, hA = 0, hB = 0, pk = 0, mg = 0, eg = 0, ph = 0, kw = 0, kb = 0, sp = 0, DEEP = 1500;
  var uM = new Int32Array(DEEP), uC = new Int8Array(DEEP), uCr = new Int8Array(DEEP), uEp = new Int16Array(DEEP), uH = new Int16Array(DEEP), uA = new Int32Array(DEEP), uB = new Int32Array(DEEP), uP = new Int32Array(DEEP), uG = new Int32Array(DEEP), uE = new Int32Array(DEEP), uF = new Int8Array(DEEP), uX = new Int8Array(DEEP), RA = new Int32Array(DEEP), RB = new Int32Array(DEEP);
  function add(s, p) { var z = (p + 6) << 7 | s; b[s] = p; hA ^= ZA[z]; hB ^= ZB[z]; mg += PM[z]; eg += PE[z]; ph += PHASE[p < 0 ? -p : p]; if (p === 1 || p === -1) pk ^= ZA[z]; }
  function rem(s, p) { var z = (p + 6) << 7 | s; b[s] = 0; hA ^= ZA[z]; hB ^= ZB[z]; mg -= PM[z]; eg -= PE[z]; ph -= PHASE[p < 0 ? -p : p]; if (p === 1 || p === -1) pk ^= ZA[z]; }
  function keyA() { return hA ^ CA[cr] ^ (ep < 0 ? 0 : EA[ep]) ^ (side > 0 ? 0 : TA); }
  function keyB() { return hB ^ CB[cr] ^ (ep < 0 ? 0 : EB[ep]) ^ (side > 0 ? 0 : TB); }
  function load(fen) {
    var f = (fen || START).trim().split(/\s+/), r = 7, c = 0, i, ch; b.fill(0); hA = hB = pk = mg = eg = ph = sp = cr = 0;
    for (i = 0; i < f[0].length; i++) { ch = f[0][i]; if (ch === '/') { r--; c = 0; } else if (ch > '0' && ch < '9') c += +ch; else { var p = NAMES.indexOf(ch.toLowerCase()), s = r * 16 + c++; if (ch === ch.toLowerCase()) p = -p; add(s, p); if (p === K) kw = s; if (p === -K) kb = s; } }
    side = f[1] === 'b' ? -1 : 1; for (i = 0; i < 4; i++) if ((f[2] || '').indexOf('KQkq'[i]) >= 0) cr |= 1 << i; half = +f[4] || 0; ep = -1;
    if (f[3] && f[3] !== '-') { s = f[3].charCodeAt(0) - 97 + (f[3].charCodeAt(1) - 49) * 16; i = s - side * 16; if ((!((i - 1) & 0x88) && b[i - 1] === side) || (!((i + 1) & 0x88) && b[i + 1] === side)) ep = s; }
    RA[0] = keyA(); RB[0] = keyB();
  }
  // is square s attacked by the side "by"?
  function hit(s, by) {
    var i, t, d, p; t = s - by * 15; if (!(t & 0x88) && b[t] === by) return true; t = s - by * 17; if (!(t & 0x88) && b[t] === by) return true;
    p = N * by; for (i = 0; i < 8; i++) { t = s + KN[i]; if (!(t & 0x88) && b[t] === p) return true; }
    for (i = 0; i < 8; i++) { d = ALL[i]; t = s + d; if (t & 0x88) continue; if (b[t] === K * by) return true;
      while (!(t & 0x88)) { p = b[t]; if (p) { p *= by; if (p === Q || p === (i < 4 ? B : R)) return true; break; } t += d; } }
    return false;
  }
  function make(m) { // false (and nothing changed) when it leaves the own king in check
    var f = m & 127, t = m >> 7 & 127, pr = m >> 14, p = b[f], c = b[t], a = p * side, i = sp++;
    uM[i] = m; uC[i] = c; uCr[i] = cr; uEp[i] = ep; uH[i] = half; uA[i] = hA; uB[i] = hB; uP[i] = pk; uG[i] = mg; uE[i] = eg; uF[i] = ph; uX[i] = 0;
    if (c) rem(t, c); rem(f, p); add(t, pr ? pr * side : p); var e = -1;
    if (a === P) { if (t === ep && !c && (f & 7) !== (t & 7)) { rem(t - 16 * side, -side); uX[i] = 1; } else if (t - f === 32 || f - t === 32) { if ((!((t - 1) & 0x88) && b[t - 1] === -side) || (!((t + 1) & 0x88) && b[t + 1] === -side)) e = (f + t) >> 1; } }
    else if (a === K) { if (side > 0) kw = t; else kb = t; if (t - f === 2) { rem(t + 1, R * side); add(t - 1, R * side); } else if (f - t === 2) { rem(t - 2, R * side); add(t + 1, R * side); } }
    ep = e; cr &= MASK[f] & MASK[t]; half = a === P || c ? 0 : half + 1; side = -side;
    if (hit(side > 0 ? kb : kw, side)) { undo(); return false; }
    RA[sp] = keyA(); RB[sp] = keyB(); return true;
  }
  function undo() {
    var i = --sp, m = uM[i], f = m & 127, t = m >> 7 & 127, p = b[t]; side = -side; if (m >> 14) p = side;
    b[f] = p; b[t] = uC[i]; if (uX[i]) b[t - 16 * side] = -side;
    if (p === K * side) { if (side > 0) kw = f; else kb = f; if (t - f === 2) { b[t + 1] = R * side; b[t - 1] = 0; } else if (f - t === 2) { b[t - 2] = R * side; b[t + 1] = 0; } }
    cr = uCr[i]; ep = uEp[i]; half = uH[i]; hA = uA[i]; hB = uB[i]; pk = uP[i]; mg = uG[i]; eg = uE[i]; ph = uF[i];
  }
  // moves of one ply lie in ML from ply * 256; MS holds how promising they look
  var ML = new Int32Array((MAX + 60) * 256), MS = new Int32Array((MAX + 60) * 256);
  function gen(o, caps) { // writes the moves from place o, returns the place after the last
    var me = side, s, t, i, d, p, r, z;
    for (s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } p = b[s] * me; if (p <= 0) continue;
      if (p === P) { r = s >> 4; z = r === (me > 0 ? 6 : 1); t = s + 16 * me;
        if (!b[t]) { if (z) { ML[o++] = s | t << 7 | Q << 14; if (!caps) { ML[o++] = s | t << 7 | N << 14; ML[o++] = s | t << 7 | R << 14; ML[o++] = s | t << 7 | B << 14; } } else if (!caps) { ML[o++] = s | t << 7; if (r === (me > 0 ? 1 : 6) && !b[t + 16 * me]) ML[o++] = s | (t + 16 * me) << 7; } }
        for (i = -1; i < 2; i += 2) { t = s + 16 * me + i; if (!(t & 0x88) && (b[t] * me < 0 || (t === ep && !b[t]))) { if (z) { ML[o++] = s | t << 7 | Q << 14; if (!caps) { ML[o++] = s | t << 7 | N << 14; ML[o++] = s | t << 7 | R << 14; ML[o++] = s | t << 7 | B << 14; } } else ML[o++] = s | t << 7; } }
      } else if (p === N) { for (i = 0; i < 8; i++) { t = s + KN[i]; if (!(t & 0x88) && (caps ? b[t] * me < 0 : b[t] * me <= 0)) ML[o++] = s | t << 7; } }
      else if (p === K) { for (i = 0; i < 8; i++) { t = s + ALL[i]; if (!(t & 0x88) && (caps ? b[t] * me < 0 : b[t] * me <= 0)) ML[o++] = s | t << 7; }
        if (!caps) { r = me > 0 ? cr & 3 : cr >> 2; if (r && !hit(s, -me)) { if (r & 1 && !b[s + 1] && !b[s + 2] && !hit(s + 1, -me)) ML[o++] = s | (s + 2) << 7; if (r & 2 && !b[s - 1] && !b[s - 2] && !b[s - 3] && !hit(s - 1, -me)) ML[o++] = s | (s - 2) << 7; } } }
      else for (i = p === R ? 4 : 0, z = p === B ? 4 : 8; i < z; i++) { d = ALL[i]; for (t = s + d; !(t & 0x88); t += d) { if (b[t]) { if (b[t] * me < 0) ML[o++] = s | t << 7; break; } if (!caps) ML[o++] = s | t << 7; } }
    }
    return o;
  }
  // who wins material when everybody takes on that square? In hundredths of a pawn, for the side that moves
  var GAIN = new Int32Array(40), offS = new Int32Array(40), offP = new Int8Array(40);
  function cheapest(s, by) {
    var i, t, d, p, best = 9, at = -1; t = s - by * 15; if (!(t & 0x88) && b[t] === by) return t; t = s - by * 17; if (!(t & 0x88) && b[t] === by) return t;
    for (i = 0; i < 8; i++) { t = s + KN[i]; if (!(t & 0x88) && b[t] === N * by) return t; }
    for (i = 0; i < 8; i++) { d = ALL[i]; t = s + d; if (t & 0x88) continue; if (b[t] === K * by) { if (best > K) { best = K; at = t; } continue; }
      while (!(t & 0x88)) { p = b[t]; if (p) { p *= by; if (p < best && (p === Q || p === (i < 4 ? B : R))) { best = p; at = t; if (p === B) return t; } break; } t += d; } }
    return at;
  }
  function see(m) {
    var f = m & 127, t = m >> 7 & 127, p = b[f], c = b[t], by = p > 0 ? -1 : 1, n = 0, d = 0, worth = VAL[p < 0 ? -p : p], x;
    GAIN[0] = c ? VAL[c < 0 ? -c : c] : (p === 1 || p === -1) && (f & 7) !== (t & 7) ? 100 : 0; if (m >> 14) { GAIN[0] += VAL[m >> 14] - 100; worth = VAL[m >> 14]; }
    offS[n] = f; offP[n++] = p; b[f] = 0;
    while ((x = cheapest(t, by)) >= 0 && d < 30) { d++; GAIN[d] = worth - GAIN[d - 1]; p = b[x]; worth = VAL[p < 0 ? -p : p]; offS[n] = x; offP[n++] = p; b[x] = 0; by = -by; }
    while (n--) b[offS[n]] = offP[n]; while (d > 0) { if (GAIN[d] > -GAIN[d - 1]) GAIN[d - 1] = -GAIN[d]; d--; } return GAIN[0];
  }

  // ----- what a position is worth -----
  var NEAR = new Uint8Array(256); [0, 1, -1, 15, 16, 17, -15, -16, -17].forEach(function (d) { NEAR[d + 128] = 1; });
  var DIST = new Uint8Array(256); for (i = 0; i < 120; i++) for (j = 0; j < 120; j++) if (!(i & 0x88) && !(j & 0x88)) DIST[i - j + 128] = Math.max(Math.abs((i & 7) - (j & 7)), Math.abs((i >> 4) - (j >> 4)));
  var wHi = new Int8Array(10), wLo = new Int8Array(10), bHi = new Int8Array(10), bLo = new Int8Array(10); // most and least advanced pawn on each file (1 to 8)
  var ES = 1 << 16, evK = new Int32Array(ES), evV = new Int16Array(ES); // positions she has judged already
  function evaluate() { // in hundredths of a pawn, for the side to move
    var ek = RA[sp], ei = RB[sp] & (ES - 1); if (evK[ei] === ek && half < 41) return evV[ei];
    var a = mg, e = eg, s, t, i, d, p, f, r, n, h, w, wp = 0, bp = 0, wr = 0, br = 0, x = pk & (PS - 1), bw = 0, bb = 0, dark = 0;
    for (f = 0; f < 10; f++) { wHi[f] = -1; bHi[f] = -1; wLo[f] = 9; bLo[f] = 9; }
    for (s = 16; s < 104; s++) { if (s & 0x88) { s += 7; continue; } p = b[s]; if (p !== 1 && p !== -1) continue; f = (s & 7) + 1; r = s >> 4; if (p > 0) { if (wHi[f] < r) wHi[f] = r; if (wLo[f] > r) wLo[f] = r; } else { if (bHi[f] < r) bHi[f] = r; if (bLo[f] > r) bLo[f] = r; } }
    if (pawnKey[x] === pk) { a += pawnA[x]; e += pawnE[x]; wp = pawnW[x]; bp = pawnB[x]; }
    else {
      var a0 = a, e0 = e;
      for (s = 16; s < 104; s++) { if (s & 0x88) { s += 7; continue; } p = b[s]; if (p !== 1 && p !== -1) continue; f = (s & 7) + 1; r = s >> 4;
        if (p > 0) {
          if (bHi[f] <= r && bHi[f - 1] <= r && bHi[f + 1] <= r && wHi[f] === r) wp |= 1 << f;
          if (wHi[f - 1] < 0 && wHi[f + 1] < 0) { a += 1 * WM[F.ISO]; e += 1 * WE[F.ISO]; } if (wHi[f] !== r) { a += 1 * WM[F.DBL]; e += 1 * WE[F.DBL]; }
          if ((!((s - 15) & 0x88) && b[s - 15] === 1) || (!((s - 17) & 0x88) && b[s - 17] === 1) || (!((s + 1) & 0x88) && b[s + 1] === 1) || (!((s - 1) & 0x88) && b[s - 1] === 1)) { a += 1 * WM[F.LINK + r]; e += 1 * WE[F.LINK + r]; }
        } else {
          if (wLo[f] >= r && wLo[f - 1] >= r && wLo[f + 1] >= r && bLo[f] === r) bp |= 1 << f;
          if (bHi[f - 1] < 0 && bHi[f + 1] < 0) { a += -1 * WM[F.ISO]; e += -1 * WE[F.ISO]; } if (bLo[f] !== r) { a += -1 * WM[F.DBL]; e += -1 * WE[F.DBL]; }
          if ((!((s + 15) & 0x88) && b[s + 15] === -1) || (!((s + 17) & 0x88) && b[s + 17] === -1) || (!((s + 1) & 0x88) && b[s + 1] === -1) || (!((s - 1) & 0x88) && b[s - 1] === -1)) { a += -1 * WM[F.LINK + 7 - r]; e += -1 * WE[F.LINK + 7 - r]; }
        } }
      pawnKey[x] = pk; pawnA[x] = a - a0; pawnE[x] = e - e0; pawnW[x] = wp; pawnB[x] = bp;
    }
    for (f = 1; f < 9; f++) { // pawns nobody can stop any more with a pawn
      if (wp >> f & 1) { r = wHi[f]; s = r * 16 + f - 1; a += 1 * WM[F.PASS + r]; e += 1 * WE[F.PASS + r]; if (b[s + 16]) { a += 1 * WM[F.PBLK]; e += 1 * WE[F.PBLK]; } if ((!((s - 15) & 0x88) && b[s - 15] === 1) || (!((s - 17) & 0x88) && b[s - 17] === 1)) { a += 1 * WM[F.PSUP]; e += 1 * WE[F.PSUP]; } if (r > 2) { d = (DIST[kb - s - 16 + 128] - DIST[kw - s - 16 + 128]) * (r - 2); a += d * WM[F.PKING]; e += d * WE[F.PKING]; } }
      if (bp >> f & 1) { r = 7 - bLo[f]; s = bLo[f] * 16 + f - 1; a += -1 * WM[F.PASS + r]; e += -1 * WE[F.PASS + r]; if (b[s - 16]) { a += -1 * WM[F.PBLK]; e += -1 * WE[F.PBLK]; } if ((!((s + 15) & 0x88) && b[s + 15] === -1) || (!((s + 17) & 0x88) && b[s + 17] === -1)) { a += -1 * WM[F.PSUP]; e += -1 * WE[F.PSUP]; } if (r > 2) { d = (DIST[kb - s + 16 + 128] - DIST[kw - s + 16 + 128]) * (r - 2); a += d * WM[F.PKING]; e += d * WE[F.PKING]; } }
    }
    var wn = 0, wu = 0, bn = 0, bu = 0, heavyW = 0, heavyB = 0, minW = 0, minB = 0;
    for (s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } p = b[s]; if (!p) continue; w = p > 0 ? 1 : -1; p *= w;
      if (p === P) { t = s + 15 * w; if (!(t & 0x88) && b[t] * w < -1 && b[t] * w > -K) { a += w * WM[F.THRP]; e += w * WE[F.THRP]; } t = s + 17 * w; if (!(t & 0x88) && b[t] * w < -1 && b[t] * w > -K) { a += w * WM[F.THRP]; e += w * WE[F.THRP]; } continue; }
      if (p === K) continue; var kx = 128 - (w > 0 ? kb : kw); n = 0; h = 0;
      if (p === N) {
        if (w > 0) minW++; else minB++;
        for (i = 0; i < 8; i++) { t = s + KN[i]; if (t & 0x88) continue; h += NEAR[t + kx]; d = b[t] * w; if (d <= 0) { if (!(((t + 15 * w) & 0x88) === 0 && b[t + 15 * w] === -w) && !(((t + 17 * w) & 0x88) === 0 && b[t + 17 * w] === -w)) n++; if (d === -R || d === -Q) { a += w * WM[F.THRM]; e += w * WE[F.THRM]; } } }
        a += w * WM[F.MOBN + n]; e += w * WE[F.MOBN + n]; f = (s & 7) + 1; r = w > 0 ? s >> 4 : 7 - (s >> 4);
        if (r > 2 && r < 6 && ((((s - 15 * w) & 0x88) === 0 && b[s - 15 * w] === w) || (((s - 17 * w) & 0x88) === 0 && b[s - 17 * w] === w)) && (w > 0 ? bHi[f - 1] <= r && bHi[f + 1] <= r : wLo[f - 1] >= 7 - r && wLo[f + 1] >= 7 - r)) { a += w * WM[F.OUT]; e += w * WE[F.OUT]; }
      } else {
        for (i = p === R ? 4 : 0, f = p === B ? 4 : 8; i < f; i++) { d = ALL[i]; for (t = s + d; !(t & 0x88); t += d) { h += NEAR[t + kx]; r = b[t] * w; if (r > 0) break; n++; if (r) { if (p === B && (r === -R || r === -Q)) { a += w * WM[F.THRM]; e += w * WE[F.THRM]; } break; } } }
        if (p === B) { a += w * WM[F.MOBB + n]; e += w * WE[F.MOBB + n]; if (w > 0) { bw++; minW++; dark += (s + (s >> 4)) & 1 ? 1 : 0; } else { bb++; minB++; dark += (s + (s >> 4)) & 1 ? 0 : 1; } }
        else if (p === R) { if (w > 0) heavyW++; else heavyB++; a += w * WM[F.MOBR + n]; e += w * WE[F.MOBR + n]; f = (s & 7) + 1;
          if ((w > 0 ? wHi[f] : bHi[f]) < 0) { i = (w > 0 ? bHi[f] : wHi[f]) < 0 ? F.ROPEN : F.RSEMI; a += w * WM[i]; e += w * WE[i]; } if ((w > 0 ? s >> 4 : 7 - (s >> 4)) === 6) { a += w * WM[F.R7]; e += w * WE[F.R7]; } }
        else { if (w > 0) heavyW += 2; else heavyB += 2; a += w * WM[F.MOBQ + (n >> 1)]; e += w * WE[F.MOBQ + (n >> 1)]; }
      }
      if (h) { h = (p === Q ? 4 : p === R ? 3 : 2) + (h > 1 ? 1 : 0); if (w > 0) { wn++; wu += h; } else { bn++; bu += h; } }
    }
    if (bw > 1) { a += 1 * WM[F.PAIR]; e += 1 * WE[F.PAIR]; } if (bb > 1) { a += -1 * WM[F.PAIR]; e += -1 * WE[F.PAIR]; }
    i = wn > 1 ? wu > 15 ? 15 : wu : 0; a += 1 * WM[F.KATT + i]; e += 1 * WE[F.KATT + i]; i = bn > 1 ? bu > 15 ? 15 : bu : 0; a += -1 * WM[F.KATT + i]; e += -1 * WE[F.KATT + i];
    for (i = -1; i < 2; i++) { // pawns in front of the kings
      f = (kw & 7) + 1 + i; if (f > 0 && f < 9) { r = kw >> 4; t = kw + i + 16; if (r < 7 && b[t] === 1) { a += 1 * WM[F.SH1]; e += 1 * WE[F.SH1]; } else if (r < 6 && b[t + 16] === 1) { a += 1 * WM[F.SH2]; e += 1 * WE[F.SH2]; } else if (wHi[f] < 0) { d = bHi[f] < 0 ? F.KOPEN2 : F.KOPEN; a += 1 * WM[d]; e += 1 * WE[d]; } }
      f = (kb & 7) + 1 + i; if (f > 0 && f < 9) { r = kb >> 4; t = kb + i - 16; if (r > 0 && b[t] === -1) { a += -1 * WM[F.SH1]; e += -1 * WE[F.SH1]; } else if (r > 1 && b[t - 16] === -1) { a += -1 * WM[F.SH2]; e += -1 * WE[F.SH2]; } else if (bHi[f] < 0) { d = wHi[f] < 0 ? F.KOPEN2 : F.KOPEN; a += -1 * WM[d]; e += -1 * WE[d]; } }
    }
    a += side * WM[F.TEMPO]; e += side * WE[F.TEMPO];
    n = ph > 24 ? 24 : ph; var v = (a * n + e * (24 - n)) / 24 | 0;
    // endings: what is hard to win counts less, and a won one needs the other king at the edge
    for (f = 1, wp = 0, bp = 0; f < 9; f++) { if (wHi[f] >= 0) wp++; if (bHi[f] >= 0) bp++; }
    if (v > 0 ? !wp : !bp) { r = v > 0 ? minW * 3 + heavyW * 5 : minB * 3 + heavyB * 5; i = v > 0 ? minB * 3 + heavyB * 5 : minW * 3 + heavyW * 5; if (r - i < 4) v = v / 8 | 0; else if (!wp && !bp || i < 4) { s = v > 0 ? kb : kw; d = Math.max(Math.abs((s & 7) * 2 - 7), Math.abs((s >> 4) * 2 - 7)) * 10 - DIST[kw - kb + 128] * 8; v += v > 0 ? d + 60 : -d - 60; } }
    else if (!heavyW && !heavyB && minW === 1 && minB === 1 && bw && bb && dark !== 1) v = v / 2 | 0; // bishops that never meet
    if (side < 0) v = -v; if (half > 40) return v * (140 - half) / 100 | 0;
    evK[ei] = ek; evV[ei] = v; return v;
  }

  // does this move attack the other king directly? Such moves are never skipped
  function gives(m) {
    var k = side > 0 ? kb : kw, f = m & 127, t = m >> 7 & 127, p = b[f] * side, d = k - t, i, x; if (p === P) return d === 15 * side || d === 17 * side;
    if (p === N) { for (i = 0; i < 8; i++) if (KN[i] === d) return true; return false; } if (p === K) return false;
    for (i = p === R ? 4 : 0; i < (p === B ? 4 : 8); i++) { x = ALL[i]; if (d * x > 0 && d % x === 0) { for (x = t + ALL[i]; !(x & 0x88); x += ALL[i]) { if (x === k) return true; if (b[x] && x !== f) break; } } } return false;
  }

  // ----- looking ahead -----
  var MATE = 30000, INF = 32000, TT = 1 << 19, ttA = new Int32Array(TT), ttM = new Int32Array(TT), ttV = new Int16Array(TT), ttD = new Int8Array(TT), ttF = new Uint8Array(TT), nodes = 0, out = false, stop = 0, limit = 0, DRAW = 0, me0 = 1;
  var kill = new Int32Array((MAX + 60) * 2), his = new Int32Array(2 << 14), counter = new Int32Array(13 << 7), LMR = new Uint8Array(64 * 64); for (i = 1; i < 64; i++) for (j = 1; j < 64; j++) LMR[i << 6 | j] = Math.max(0, .6 + Math.log(i) * Math.log(j) / 2.1 | 0);
  function drawn() { if (half >= 100) return true; var a = RA[sp], c = RB[sp]; for (var i = sp - 4, z = Math.max(0, sp - half); i >= z; i -= 2) if (RA[i] === a && RB[i] === c) return true; return false; }
  function even() { return side === me0 ? DRAW : -DRAW; } // Peri does not like a draw against a person
  function tick() { if (!(++nodes & 1023) && Date.now() > stop || nodes > limit) out = true; return out; }
  function pick(i, n) { var x = i, v = MS[i], m; for (var k = i + 1; k < n; k++) if (MS[k] > v) { v = MS[k]; x = k; } if (x !== i) { m = ML[x]; ML[x] = ML[i]; ML[i] = m; MS[x] = MS[i]; MS[i] = v; } return ML[i]; }
  function quiet(al, be, ply) { // only captures, until the position is calm
    if (tick()) return 0; var ch = hit(side > 0 ? kw : kb, -side), o = ply << 8, n, i, m, v, st = -INF, c, top; if (ply > MAX + 50) return evaluate();
    if (!ch) { st = evaluate(); if (st >= be) return st; if (st > al) al = st; } top = st;
    n = gen(o, !ch); for (i = o; i < n; i++) { m = ML[i]; c = b[m >> 7 & 127]; MS[i] = (c ? VAL[c < 0 ? -c : c] * 16 - VAL[b[m & 127] * side] / 16 : 0) + (m >> 14 === Q ? 9000 : 0) | 0; }
    var seen = 0; for (i = o; i < n; i++) { m = pick(i, n); if (!ch) { c = b[m >> 7 & 127]; c = c ? VAL[c < 0 ? -c : c] : 100; if (!(m >> 14) && st + c + 180 <= al) { if (st + c + 180 > top) top = st + c + 180; continue; } if (see(m) < 0) continue; }
      if (!make(m)) continue; seen++; v = -quiet(-be, -al, ply + 1); undo(); if (out) return 0; if (v > top) { top = v; if (v > al) { al = v; if (v >= be) break; } } }
    return ch && !seen ? ply - MATE : top;
  }
  function search(d, al, be, ply, nul) {
    if (tick()) return 0; if (drawn()) return even(); var pv = be - al > 1, ch = hit(side > 0 ? kw : kb, -side); if (ch) d++; if (d <= 0 || ply >= MAX) { nodes--; return quiet(al, be, ply); }
    if (al < ply - MATE) al = ply - MATE; if (be > MATE - ply - 1) be = MATE - ply - 1; if (al >= be) return al;
    var a = RA[sp], x = (RB[sp] & (TT - 1)), best = 0, v, st = 0, i, m, c, o = ply << 8, n, a0 = al;
    if (ttA[x] === a) { best = ttM[x]; if (!pv && ttD[x] >= d) { v = ttV[x]; if (v > MATE - 300) v -= ply; else if (v < 300 - MATE) v += ply; if (ttF[x] === 0 || (ttF[x] === 1 && v >= be) || (ttF[x] === 2 && v <= al)) return v; } }
    if (!best && d > 4) d--;
    if (!ch) st = evaluate();
    if (!pv && !ch && be > 300 - MATE && be < MATE - 300) {
      if (d < 7 && st - 85 * d >= be) return st; // far ahead: good enough
      if (nul && d > 2 && st >= be) { // even doing nothing is good enough
        for (i = 0, c = 0; i < 120 && !c; i++) if (!(i & 0x88) && b[i] * side > P && b[i] * side < K) c = 1;
        if (c) { var e0 = ep; uM[sp] = 0; ep = -1; side = -side; sp++; RA[sp] = keyA(); RB[sp] = keyB(); var h0 = half; half = 0; v = -search(d - (d < 7 ? 3 : 3 + (d >> 2)), -be, -be + 1, ply + 1, false); half = h0; sp--; side = -side; ep = e0; if (out) return 0; if (v >= be) return v > MATE - 300 ? be : v; }
      }
    }
    n = gen(o, false); var last = sp ? uM[sp - 1] : 0, lt = last >> 7 & 127, cm = last ? counter[(b[lt] + 6) << 7 | lt] : 0, k1 = kill[ply << 1], k2 = kill[ply << 1 | 1], hs = side > 0 ? 0 : 16384;
    for (i = o; i < n; i++) { m = ML[i]; if (m === best) { MS[i] = 1e9; continue; } c = b[m >> 7 & 127]; if (c || m >> 14 === Q) { v = (c ? VAL[c < 0 ? -c : c] : 0) + (m >> 14 ? 900 : 0); MS[i] = (v >= VAL[b[m & 127] * side] || see(m) >= 0 ? 2e7 : -2e7) + v * 16 - b[m & 127] * side; } else MS[i] = m === k1 ? 1e7 : m === k2 ? 9e6 : m === cm ? 8e6 : his[hs | m & 16383]; }
    var top = -INF, bm = 0, seen = 0, q = 0, r, calm, less = !pv && !ch;
    for (i = o; i < n; i++) { m = pick(i, n); c = b[m >> 7 & 127]; calm = !c && !(m >> 14);
      if (less && top > 300 - MATE && seen) { if (calm) { if (d < 6 && (d < 5 && q > 3 + d * d || st + 90 + 80 * d <= al) && !gives(m)) { q++; continue; } } else if (d < 5 && MS[i] < 0 && see(m) < -90 * d && !gives(m)) continue; }
      if (!make(m)) continue; seen++; if (calm) q++;
      if (seen === 1) v = -search(d - 1, -be, -al, ply + 1, true);
      else { r = 0; if (d > 2 && seen > 3 && calm) { r = LMR[(d > 63 ? 63 : d) << 6 | (seen > 63 ? 63 : seen)]; if (pv && r) r--; if (ch && r) r--; if (MS[i] >= 8e6 && r) r--; if (r > d - 2) r = d - 2; }
        v = -search(d - 1 - r, -al - 1, -al, ply + 1, true); if (r && v > al && !out) v = -search(d - 1, -al - 1, -al, ply + 1, true); if (v > al && v < be && !out) v = -search(d - 1, -be, -al, ply + 1, true); }
      undo(); if (out) return 0;
      if (v > top) { top = v; if (v > al) { bm = m; al = v; if (v >= be) { if (calm) { if (k1 !== m) { kill[ply << 1 | 1] = k1; kill[ply << 1] = m; } if (last) counter[(b[lt] + 6) << 7 | lt] = m; c = d * d; if (c > 400) c = 400; r = hs | m & 16383; his[r] += c * 16 - (his[r] * c >> 9); for (r = o; r < i; r++) { m = ML[r]; if (!b[m >> 7 & 127] && !(m >> 14)) { m = hs | m & 16383; his[m] -= c * 16 + (his[m] * c >> 9); } } } break; } } }
    }
    if (!seen) return ch ? ply - MATE : even();
    v = top > MATE - 300 ? top + ply : top < 300 - MATE ? top - ply : top; if (ttA[x] !== a || d >= ttD[x] - 3 || top >= be) { ttA[x] = a; ttM[x] = bm || best; ttV[x] = v; ttD[x] = d; ttF[x] = top >= be ? 1 : top <= a0 ? 2 : 0; }
    return top;
  }

  var txt = function (m) { var s = function (i) { return String.fromCharCode(97 + (i & 7), 49 + (i >> 4)); }; return s(m & 127) + s(m >> 7 & 127) + (m >> 14 ? NAMES[m >> 14] : ''); };
  function legal() { var n = gen(0, false), l = [], i; for (i = 0; i < n; i++) l.push(ML[i]); return l.filter(function (m) { if (!make(m)) return false; undo(); return true; }); }
  function play(u) { var m = legal().filter(function (x) { return txt(x) === u; })[0]; if (m === undefined) throw new Error('move ' + u); make(m); }
  function set(moves, fen) { load(fen); (moves || []).forEach(function (u) { var g = u.charCodeAt(0) - 97 + (u.charCodeAt(1) - 49) * 16 | (u.charCodeAt(2) - 97 + (u.charCodeAt(3) - 49) * 16) << 7 | (u[4] ? NAMES.indexOf(u[4]) << 14 : 0); if (!make(g)) throw new Error('move ' + u); }); }
  /* o: moves (from the start), fen, ms (time), nodes (at most), depth (at most), skip (moves not to play), draw (how much Peri dislikes a draw)
     gives back { move, score, depth, nodes } */
  function best(o) {
    set(o.moves, o.fen); var list = legal(), i, d, v, al, be, w; if (o.skip) { var l = list.filter(function (m) { return o.skip.indexOf(txt(m)) < 0; }); if (l.length) list = l; } if (!list.length) return null;
    var t0 = Date.now(), res = { move: txt(list[0]), score: 0, depth: 0, nodes: 0 }; stop = t0 + (o.ms || 1000); limit = o.nodes || Infinity; nodes = 0; out = false; me0 = side; DRAW = -(o.draw || 0); kill.fill(0); for (i = 0; i < his.length; i++) his[i] >>= 3;
    if (list.length === 1) return res; var last = 0, hard = 0;
    for (d = 1; d <= (o.depth || 60); d++) {
      for (w = 25; ; w *= 4) { al = d > 4 ? last - w : -INF; be = d > 4 ? last + w : INF; if (w > 700) { al = -INF; be = INF; } var a = al, top = 0, tv = -INF;
        for (i = 0; i < list.length; i++) { if (!make(list[i])) continue; if (!i) v = -search(d - 1, -be, -a, 1, true); else { v = -search(d - 1 - (d > 3 && i > 5 && !uC[sp - 1] ? 1 : 0), -a - 1, -a, 1, true); if (v > a && !out) v = -search(d - 1, -be, -a, 1, true); } undo(); if (out) break; if (v > tv) { tv = v; if (v > a) { a = v; top = i; } if (v >= be) break; } }
        if (tv > al && (top || !out)) { v = list[top]; if (top && a > al) { list.splice(top, 1); list.unshift(v); hard = d; } res.move = txt(v); res.score = a; } if (out || (tv > al && tv < be)) break; if (w > 700) break; if (tv <= al) hard = d; }
      if (out) break; last = res.score; res.depth = d; if (Math.abs(last) > MATE - 300 && d > 2 * (MATE - Math.abs(last))) break; if (Date.now() - t0 > (o.ms || 1000) * (hard > d - 2 ? .75 : .45)) break;
    }
    res.nodes = nodes; return res;
  }
  // every move with its value, looked at equally deep; what is more than "span" worse than the best only gets a rough value
  function rate(o) {
    set(o.moves, o.fen); stop = Date.now() + (o.ms || 1000); limit = Infinity; nodes = 0; out = false; me0 = side; DRAW = 0; kill.fill(0); var list = legal(), l = list.map(function (m) { return { m: m, move: txt(m), v: 0 }; }), d, i, high;
    for (d = 1; d <= o.depth; d++) { high = -INF; for (i = 0; i < l.length; i++) { make(l[i].m); var x = high > -INF ? high - o.span : -INF, v = -search(d - 1, -INF, -x, 1, true); undo(); if (out) break; l[i].v = v; if (v > high) high = v; } if (out) break; l.sort(function (x, y) { return y.v - x.v; }); }
    return l;
  }
  function perft(d, ply) { if (!d) return 1; var o = ply << 8, n = gen(o, false), c = 0; for (var i = o; i < n; i++) if (make(ML[i])) { c += perft(d - 1, ply + 1); undo(); } return c; }
  learn(MIND);
  return { best: best, rate: rate, set: set, legal: function () { return legal().map(txt); }, evaluate: function (fen, moves) { set(moves, fen); return evaluate(); }, see: function (fen, u) { set([], fen); return see(legal().filter(function (m) { return txt(m) === u; })[0]); }, perft: function (fen, d) { load(fen); return perft(d, 0); }, state: function () { return [hA, hB, pk, mg, eg, ph, kw, kb, side, cr, ep, half]; }, learn: learn, F: F, forget: function () { ttA.fill(0); ttM.fill(0); ttD.fill(0); his.fill(0); counter.fill(0); }, MATE: MATE };
});
