/* Chess rules and the computer player. Used by the page, by the worker that thinks, and by the server
   (which checks every move of a friend game). No dependencies. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.LChess = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // squares: 0x88 board, a1 = 0, h8 = 119. Pieces: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king; black is negative
  var P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, NAMES = ' pnbrqk';
  var KN = [31, 33, 14, 18, -31, -33, -14, -18], DI = [15, 17, -15, -17], ST = [1, -1, 16, -16], ALL = DI.concat(ST);
  var START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  var sq = function (s) { return s.charCodeAt(0) - 97 + (s.charCodeAt(1) - 49) * 16; };
  var nm = function (i) { return String.fromCharCode(97 + (i & 7), 49 + (i >> 4)); };
  // castling rights lost when a piece leaves or lands on these squares: 1 K, 2 Q, 4 k, 8 q
  var MASK = new Uint8Array(128).fill(15); MASK[0] = 13; MASK[7] = 14; MASK[4] = 12; MASK[112] = 7; MASK[119] = 11; MASK[116] = 3;
  // random numbers for the position key
  var seed = 7919, rnd = function () { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; };
  var Z1 = new Uint32Array(13 * 128), Z2 = new Uint32Array(13 * 128), C1 = new Uint32Array(16), C2 = new Uint32Array(16), E1 = new Uint32Array(128), E2 = new Uint32Array(128), T1 = rnd(), T2 = rnd();
  for (var i = 0; i < Z1.length; i++) { Z1[i] = rnd(); Z2[i] = rnd(); }
  for (i = 0; i < 16; i++) { C1[i] = rnd(); C2[i] = rnd(); } for (i = 0; i < 128; i++) { E1[i] = rnd(); E2[i] = rnd(); }

  function Game(fen) { this.load(fen || START); }
  Game.prototype.load = function (fen) {
    var f = fen.trim().split(/\s+/), b = this.b = new Int8Array(128), r = 7, c = 0, i, ch;
    this.k = [0, 0]; // king squares: white, black
    for (i = 0; i < f[0].length; i++) { ch = f[0][i];
      if (ch === '/') { r--; c = 0; } else if (ch > '0' && ch < '9') c += +ch;
      else { var p = NAMES.indexOf(ch.toLowerCase()), s = r * 16 + c++; b[s] = ch === ch.toLowerCase() ? -p : p; if (p === K) this.k[b[s] > 0 ? 0 : 1] = s; } }
    this.side = f[1] === 'b' ? -1 : 1; this.cr = 0;
    var cr = f[2] || '-'; for (i = 0; i < 4; i++) if (cr.indexOf('KQkq'[i]) >= 0) this.cr |= 1 << i;
    this.ep = f[3] && f[3] !== '-' ? sq(f[3]) : -1; this.half = +f[4] || 0; this.full = +f[5] || 1;
    this.hist = []; this.line = []; this.hash(); this.keys = [this.key()];
  };
  Game.prototype.hash = function () { var a = 0, d = 0; for (var s = 0; s < 120; s++) if (!(s & 0x88) && this.b[s]) { var z = (this.b[s] + 6) * 128 + s; a ^= Z1[z]; d ^= Z2[z]; } this.h1 = a; this.h2 = d; };
  // the en passant square only counts when a pawn can really take there (needed for the threefold rule)
  Game.prototype.epReal = function () { if (this.ep < 0) return -1; var f = this.ep - this.side * 16; return (!((f - 1) & 0x88) && this.b[f - 1] === this.side) || (!((f + 1) & 0x88) && this.b[f + 1] === this.side) ? this.ep : -1; };
  Game.prototype.k1 = function () { var e = this.epReal(); return (this.h1 ^ C1[this.cr] ^ (e < 0 ? 0 : E1[e]) ^ (this.side > 0 ? 0 : T1)) >>> 0; };
  Game.prototype.k2 = function () { var e = this.epReal(); return (this.h2 ^ C2[this.cr] ^ (e < 0 ? 0 : E2[e]) ^ (this.side > 0 ? 0 : T2)) >>> 0; };
  Game.prototype.key = function () { return this.k1() * 1048576 + (this.k2() & 1048575); };
  Game.prototype.fen = function () {
    var o = '', r, c, e, p; for (r = 7; r >= 0; r--) { e = 0; for (c = 0; c < 8; c++) { p = this.b[r * 16 + c]; if (!p) { e++; continue; } if (e) { o += e; e = 0; } o += p > 0 ? NAMES[p].toUpperCase() : NAMES[-p]; } if (e) o += e; if (r) o += '/'; }
    var cr = ''; for (r = 0; r < 4; r++) if (this.cr & 1 << r) cr += 'KQkq'[r];
    return o + (this.side > 0 ? ' w ' : ' b ') + (cr || '-') + ' ' + (this.ep < 0 ? '-' : nm(this.ep)) + ' ' + this.half + ' ' + this.full;
  };
  // is square s attacked by the side "by" (1 or -1)?
  Game.prototype.hit = function (s, by) {
    var b = this.b, i, t, d, p;
    t = s - by * 15; if (!(t & 0x88) && b[t] === by) return true; t = s - by * 17; if (!(t & 0x88) && b[t] === by) return true;
    for (i = 0; i < 8; i++) { t = s + KN[i]; if (!(t & 0x88) && b[t] === N * by) return true; }
    for (i = 0; i < 8; i++) { d = ALL[i]; t = s + d; if (t & 0x88) continue; if (b[t] === K * by) return true;
      while (!(t & 0x88)) { p = b[t]; if (p) { p *= by; if (p === Q || p === (i < 4 ? B : R)) return true; break; } t += d; } }
    return false;
  };
  Game.prototype.inCheck = function () { return this.hit(this.k[this.side > 0 ? 0 : 1], -this.side); };
  // a move is one number: from | to << 7 | promotion piece << 14
  Game.prototype.gen = function (caps) {
    var b = this.b, me = this.side, out = [], s, t, i, d, p, a;
    var pawn = function (s, t) { var r = t >> 4; if (r === 0 || r === 7) { out.push(s | t << 7 | Q << 14); if (!caps) out.push(s | t << 7 | N << 14, s | t << 7 | R << 14, s | t << 7 | B << 14); } else out.push(s | t << 7); };
    for (s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } p = b[s] * me; if (p <= 0) continue;
      if (p === P) {
        t = s + 16 * me; if (!b[t]) { if (!caps || t >> 4 === 0 || t >> 4 === 7) pawn(s, t); if (!caps && s >> 4 === (me > 0 ? 1 : 6) && !b[t + 16 * me]) out.push(s | (t + 16 * me) << 7); }
        for (i = -1; i < 2; i += 2) { t = s + 16 * me + i; if (!(t & 0x88) && (b[t] * me < 0 || (t === this.ep && !b[t]))) pawn(s, t); }
      } else if (p === N || p === K) {
        a = p === N ? KN : ALL; for (i = 0; i < 8; i++) { t = s + a[i]; if (!(t & 0x88) && (caps ? b[t] * me < 0 : b[t] * me <= 0)) out.push(s | t << 7); }
        if (p === K && !caps) { var w = me > 0 ? this.cr & 3 : this.cr >> 2;
          if (w && !this.hit(s, -me)) {
            if (w & 1 && !b[s + 1] && !b[s + 2] && !this.hit(s + 1, -me)) out.push(s | (s + 2) << 7);
            if (w & 2 && !b[s - 1] && !b[s - 2] && !b[s - 3] && !this.hit(s - 1, -me)) out.push(s | (s - 2) << 7); } }
      } else { for (i = p === R ? 4 : 0; i < (p === B ? 4 : 8); i++) { d = ALL[i]; for (t = s + d; !(t & 0x88); t += d) { if (b[t]) { if (b[t] * me < 0) out.push(s | t << 7); break; } if (!caps) out.push(s | t << 7); } } }
    }
    return out;
  };
  Game.prototype.put = function (s, p) { var o = this.b[s], z; if (o) { z = (o + 6) * 128 + s; this.h1 ^= Z1[z]; this.h2 ^= Z2[z]; } this.b[s] = p; if (p) { z = (p + 6) * 128 + s; this.h1 ^= Z1[z]; this.h2 ^= Z2[z]; } };
  // plays a move; returns false (and changes nothing) when it leaves the own king in check
  Game.prototype.make = function (m) {
    var b = this.b, me = this.side, f = m & 127, t = m >> 7 & 127, pr = m >> 14, p = b[f], c = b[t], a = p * me, u = { m: m, c: c, cr: this.cr, ep: this.ep, half: this.half, h1: this.h1, h2: this.h2 };
    this.put(f, 0); this.put(t, pr ? pr * me : p);
    if (a === P) { if (t === this.ep && !c) { this.put(t - 16 * me, 0); u.e = 1; } }
    else if (a === K) { this.k[me > 0 ? 0 : 1] = t; if (t - f === 2) { this.put(t + 1, 0); this.put(t - 1, R * me); } else if (f - t === 2) { this.put(t - 2, 0); this.put(t + 1, R * me); } }
    this.ep = a === P && Math.abs(t - f) === 32 ? (f + t) / 2 : -1; this.cr &= MASK[f] & MASK[t]; this.half = a === P || c ? 0 : this.half + 1; if (me < 0) this.full++;
    this.side = -me; this.hist.push(u);
    if (this.hit(this.k[me > 0 ? 0 : 1], -me)) { this.undo(); return false; }
    return true;
  };
  Game.prototype.undo = function () {
    var u = this.hist.pop(), b = this.b, me = this.side = -this.side, f = u.m & 127, t = u.m >> 7 & 127, p = b[t];
    if (me < 0) this.full--;
    b[f] = u.m >> 14 ? P * me : p; b[t] = u.c;
    if (u.e) b[t - 16 * me] = -me;
    if (p * me === K) { this.k[me > 0 ? 0 : 1] = f; if (t - f === 2) { b[t + 1] = R * me; b[t - 1] = 0; } else if (f - t === 2) { b[t - 2] = R * me; b[t + 1] = 0; } }
    this.cr = u.cr; this.ep = u.ep; this.half = u.half; this.h1 = u.h1; this.h2 = u.h2;
  };
  Game.prototype.legal = function () { var g = this.gen(), o = []; for (var i = 0; i < g.length; i++) if (this.make(g[i])) { this.undo(); o.push(g[i]); } return o; };

  // ----- for the page and the server: moves as text, "e2e4" or "e7e8q" -----
  var txt = function (m) { return nm(m & 127) + nm(m >> 7 & 127) + (m >> 14 ? NAMES[m >> 14] : ''); };
  Game.prototype.moves = function () { return this.legal().map(txt); };
  Game.prototype.san = function (m) {
    var b = this.b, f = m & 127, t = m >> 7 & 127, a = Math.abs(b[f]), cap = b[t] || (a === P && (f & 7) !== (t & 7)), s;
    if (a === K && Math.abs(t - f) === 2) s = t > f ? 'O-O' : 'O-O-O';
    else { s = a === P ? (cap ? nm(f)[0] : '') : NAMES[a].toUpperCase();
      if (a !== P && a !== K) { var file = 0, rank = 0, other = 0; this.legal().forEach(function (o) { var g = o & 127; if (g !== f && (o >> 7 & 127) === t && b[g] === b[f]) { other = 1; if ((g & 7) === (f & 7)) file = 1; if (g >> 4 === f >> 4) rank = 1; } }); if (other) s += !file ? nm(f)[0] : !rank ? nm(f)[1] : nm(f); }
      s += (cap ? 'x' : '') + nm(t) + (m >> 14 ? '=' + NAMES[m >> 14].toUpperCase() : ''); }
    this.make(m); var c = this.inCheck(), none = !this.legal().length; this.undo(); return s + (c ? (none ? '#' : '+') : '');
  };
  // plays a move given as text. Returns null when it is not allowed, otherwise what happened
  Game.prototype.play = function (u) {
    var self = this, m = this.legal().filter(function (x) { return txt(x) === u; })[0]; if (m === undefined) return null;
    var f = m & 127, t = m >> 7 & 127, p = this.b[f], a = Math.abs(p), ep = a === P && !this.b[t] && (f & 7) !== (t & 7), d = { uci: u, san: self.san(m), from: nm(f), to: nm(t), piece: p, taken: ep ? -p : this.b[t], takenAt: ep ? nm(t - 16 * this.side) : nm(t), promo: m >> 14 };
    if (a === K && Math.abs(t - f) === 2) d.rook = t > f ? [nm(t + 1), nm(t - 1)] : [nm(t - 2), nm(t + 1)];
    this.make(m); this.line.push(d); this.keys.push(this.key()); d.check = this.inCheck(); return d;
  };
  Game.prototype.back = function () { if (!this.line.length) return false; this.undo(); this.keys.pop(); return this.line.pop(); };
  // null while the game goes on, otherwise { by, win } with win 1 white, -1 black, 0 draw
  Game.prototype.over = function () {
    if (!this.legal().length) return this.inCheck() ? { by: 'mate', win: -this.side } : { by: 'stalemate', win: 0 };
    if (this.half >= 100) return { by: 'fifty', win: 0 };
    var k = this.keys[this.keys.length - 1]; if (this.keys.filter(function (x) { return x === k; }).length >= 3) return { by: 'threefold', win: 0 };
    var minor = [], heavy = 0; for (var s = 0; s < 120; s++) if (!(s & 0x88) && this.b[s]) { var a = Math.abs(this.b[s]); if (a === P || a >= R && a !== K) heavy = 1; else if (a !== K) minor.push([a, (s + (s >> 4)) & 1]); }
    if (!heavy && (minor.length < 2 || minor.every(function (x) { return x[0] === B && x[1] === minor[0][1]; }))) return { by: 'material', win: 0 };
    return null;
  };
  Game.prototype.at = function (s) { return this.b[typeof s === 'string' ? sq(s) : s]; };
  Game.prototype.king = function (side) { return nm(this.k[side > 0 ? 0 : 1]); };

  // ----- the computer player -----
  var VAL = [0, 100, 320, 330, 500, 900, 0];
  var T = { // where each piece likes to stand, seen from white, rank 8 first
    1: [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
    2: [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
    3: [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
    4: [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
    5: [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
    6: [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
    7: [-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50] };
  Game.prototype.score = function () { // from the side to move, in hundredths of a pawn
    var b = this.b, v = 0, s, p, a, w, i, wm = 0, bm = 0, pf = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], bi = 0;
    for (s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } p = b[s]; if (!p) continue; a = p < 0 ? -p : p; w = p > 0 ? 1 : -1;
      if (a === K) continue; i = w > 0 ? (7 - (s >> 4)) * 8 + (s & 7) : (s >> 4) * 8 + (s & 7); v += w * (VAL[a] + T[a][i]);
      if (a === P) { var f = (s & 7) + (w > 0 ? 0 : 8); if (pf[f]++) v -= w * 12; } else { if (w > 0) wm += VAL[a]; else bm += VAL[a]; if (a === B) bi += w > 0 ? 1 : 16; } }
    if ((bi & 15) > 1) v += 30; if (bi >> 4 > 1) v -= 30;
    var end = wm + bm < 2700 ? 7 : 6; s = this.k[0]; v += T[end][(7 - (s >> 4)) * 8 + (s & 7)]; s = this.k[1]; v -= T[end][(s >> 4) * 8 + (s & 7)];
    if (end === 7 && Math.abs(v) > 300) { // winning: push the other king to the edge and come closer
      var l = v > 0 ? this.k[1] : this.k[0], g = v > 0 ? this.k[0] : this.k[1], e = Math.max(Math.abs((l & 7) - 3.5), Math.abs((l >> 4) - 3.5)) * 12 - (Math.abs((l & 7) - (g & 7)) + Math.abs((l >> 4) - (g >> 4))) * 4; v += v > 0 ? e : -e; }
    return v * this.side;
  };
  function think(game, level) { // level 0 easy, 1 medium, 2 hard. Returns a move as text
    var root = game.legal(); if (!root.length) return null; if (root.length === 1) return txt(root[0]);
    var stop = Date.now() + [120, 450, 1500][level], max = [1, 3, 30][level], nodes = 0, out = false, tt = new Map(), kill = [], his = new Int32Array(1 << 14), MATE = 30000;
    var rank = function (list, ply, best) { var b = game.b, sc = list.map(function (m) { if (m === best) return 1e9; var c = Math.abs(b[m >> 7 & 127]); if (c || m >> 14) return 1e7 + c * 1000 + (m >> 14) * 900 - Math.abs(b[m & 127]); var k = kill[ply]; if (k && (k[0] === m || k[1] === m)) return 9e6; return his[m & 16383]; }); return list.map(function (m, i) { return i; }).sort(function (x, y) { return sc[y] - sc[x]; }).map(function (i) { return list[i]; }); };
    var quiet = function (al, be, ply) { if (!(++nodes & 1023) && Date.now() > stop) out = true; if (out) return 0; var st = game.score(); if (st >= be) return st; if (st > al) al = st; var l = rank(game.gen(true), ply), i, v;
      for (i = 0; i < l.length; i++) { if (st + VAL[Math.abs(game.b[l[i] >> 7 & 127])] + (l[i] >> 14 ? 800 : 0) + 200 < al) continue; if (!game.make(l[i])) continue; v = -quiet(-be, -al, ply + 1); game.undo(); if (out) return 0; if (v > al) { al = v; if (v >= be) return v; } } return al; };
    var path = game.keys.slice();
    var search = function (d, al, be, ply, nul) {
      if (!(++nodes & 1023) && Date.now() > stop) out = true; if (out) return 0;
      var key = game.key(), i, n; if (game.half >= 100) return 0; for (n = path.length - 2, i = Math.max(0, path.length - 1 - game.half); n >= i; n--) if (path[n] === key) return 0;
      var ch = game.inCheck(); if (ch) d++; if (d <= 0) return quiet(al, be, ply);
      var e = tt.get(key), best = 0; if (e) { best = e.m; if (e.d >= d) { if (e.f === 0 || (e.f === 1 && e.v >= be) || (e.f === 2 && e.v <= al)) return e.v; } }
      if (nul && !ch && d > 2 && be < MATE - 200 && game.score() >= be) { var ep = game.ep; game.side = -game.side; game.ep = -1; path.push(game.key()); var z = -search(d - 3, -be, -be + 1, ply + 1, false); path.pop(); game.side = -game.side; game.ep = ep; if (out) return 0; if (z >= be) { var big = 0; for (i = 0; i < 120 && !big; i++) if (!(i & 0x88) && game.b[i] * game.side > P && game.b[i] * game.side < K) big = 1; if (big) return z; } }
      var l = rank(game.gen(), ply, best), a0 = al, top = -1e9, bm = 0, v, c, seen = 0;
      for (i = 0; i < l.length; i++) { c = game.b[l[i] >> 7 & 127]; if (!game.make(l[i])) continue; path.push(game.key()); seen++;
        if (seen > 4 && d > 2 && !c && !ch && !(l[i] >> 14)) { v = -search(d - 2, -al - 1, -al, ply + 1, true); if (v > al) v = -search(d - 1, -be, -al, ply + 1, true); }
        else v = -search(d - 1, -be, -al, ply + 1, true);
        path.pop(); game.undo(); if (out) return 0;
        if (v > top) { top = v; bm = l[i]; if (v > al) { al = v; if (v >= be) { if (!c) { kill[ply] = [l[i], (kill[ply] || [])[0]]; his[l[i] & 16383] += d * d; } break; } } } }
      if (!seen) return ch ? ply - MATE : 0;
      if (tt.size > 4e5) tt.clear(); tt.set(key, { d: d, v: top, m: bm, f: top >= be ? 1 : top <= a0 ? 2 : 0 }); return top;
    };
    var order = rank(root, 0), val = {}, best = order[0], i, d, v;
    if (level < 2) { // a friendly player: looks only a little ahead and is not always exact
      var noise = level ? 26 : 110, got = -1e9; order.forEach(function (m) { game.make(m); path.push(game.key()); v = -search(level ? 2 : 1, -1e6, 1e6, 1, false); path.pop(); game.undo(); if (out) v = -game.score(); v += (Math.random() - .5) * 2 * noise; if (v > got) { got = v; best = m; } });
      if (!level && Math.random() < .16) best = order[Math.floor(Math.random() * order.length)]; return txt(best);
    }
    for (d = 1; d <= max; d++) { var al = -1e6, b1 = 0; for (i = 0; i < order.length; i++) { game.make(order[i]); path.push(game.key()); v = -search(d - 1, -1e6, -al, 1, true); path.pop(); game.undo(); if (out) break; if (v > al) { al = v; b1 = order[i]; } }
      if (b1) { best = b1; order = [b1].concat(order.filter(function (m) { return m !== b1; })); } if (out || Math.abs(al) > MATE - 200) break; }
    think.depth = d; think.nodes = nodes; return txt(best);
  }
  Game.prototype.perft = function (d) { if (!d) return 1; var g = this.gen(), n = 0; for (var i = 0; i < g.length; i++) if (this.make(g[i])) { n += this.perft(d - 1); this.undo(); } return n; };
  return { Game: Game, think: think, START: START, square: nm };
});
