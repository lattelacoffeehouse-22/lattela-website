/* The computer players of Last Sip (rules: cards-engine.js).
   Before a move they imagine many ways the hidden cards could lie, play each one to the end of the round, and take
   the move that wins the match most often. They never look at hidden cards: sees() below is all they get.
   HABITS are the trained numbers for quick decisions (tools/train-cards.js), used inside the imagined rounds. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.LCardsBrain = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var COLORS = ['berry', 'matcha', 'caramel', 'blue'], SKIP = 10, TURN = 11, TWO = 12, WILD = 52, FOUR = 53, VALS = { skip: 10, turn: 11, two: 12 };
  // a card as one number: colour * 13 + value, 52 wild, 53 the +4
  var num = function (c) { return c.v === 'wild' ? WILD : c.v === 'four' ? FOUR : COLORS.indexOf(c.c) * 13 + (c.v in VALS ? VALS[c.v] : +c.v); };
  var PTS = new Int32Array(54), COL = new Int8Array(54), VAL = new Int8Array(54), ALLCARDS = [], i, j;
  for (i = 0; i < 54; i++) { COL[i] = i < 52 ? i / 13 | 0 : 4; VAL[i] = i < 52 ? i % 13 : i - 39; PTS[i] = i > 51 ? 50 : i % 13 > 9 ? 20 : i % 13; for (j = i > 51 ? 4 : i % 13 ? 2 : 1; j--;) ALLCARDS.push(i); }
  var HABITS = [1.95, 2.199, 2.4, 7.698, 4.073, -0.278, 0.964, 7.62, -8.755, -12.596, -0.569, 11.156, 1.577, -5.317, 2.427, 2.168, 0.678, -0.039, -0.494, -0.008, 1.185, -1.066, -0.384, -0.113];
  var KEEN = .9; // how much 100 points are worth on the way to winning the match

  // what this player may know, taken from the full state on the page. Nothing else reaches think()
  function sees(s, seat) {
    return { seat: seat, hand: s.seats[seat].hand.map(function (c) { return { id: c.id, n: num(c) }; }), pile: s.pile.map(num), left: s.draw.length, color: s.color ? COLORS.indexOf(s.color) : -1, dir: s.dir, step: s.step, drawn: s.drawn, goal: s.goal,
      four: s.four ? { by: s.four.by, was: COLORS.indexOf(s.four.was) } : null,
      seats: s.seats.map(function (p) { return { count: p.hand.length, out: p.out, score: p.score, no: p.no ? COLORS.indexOf(p.no) : -1, lies: p.lies, truths: p.truths }; }) };
  }

  // ----- one imagined round -----
  var sd = (Date.now() ^ 0x5bd1e995) | 1, rnd = function () { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return (sd >>> 0) / 4294967296; };
  var H = new Uint8Array(6 * 128), HN = new Int32Array(6), CC = new Int32Array(6 * 5), NO = new Int8Array(6), OUT = new Uint8Array(6), DECK = new Uint8Array(128), DN = 0, PILE = new Uint8Array(128), PN = 0, n = 4, dir = 1, col = 0, topv = 0, LIE = new Float64Array(6), DOUBT = new Float64Array(6), TH = [], EV = new Int32Array(1);
  function next(p) { do p = (p + dir + n) % n; while (OUT[p]); return p; }
  function draw(p, k) { while (k--) { if (!DN) { if (PN < 2) return; for (var i = 0; i < PN - 1; i++) DECK[i] = PILE[i]; DN = PN - 1; PILE[0] = PILE[PN - 1]; PN = 1; for (i = DN - 1; i > 0; i--) { var j = rnd() * (i + 1) | 0, t = DECK[i]; DECK[i] = DECK[j]; DECK[j] = t; } } var c = DECK[--DN]; H[p * 128 + HN[p]++] = c; CC[p * 5 + COL[c]]++; } NO[p] = -1; }
  function alive() { var a = 0; for (var i = 0; i < n; i++) if (!OUT[i]) a++; return a; }
  function color(p, t) { // the colour to name after a wild card
    var a = [0, 0, 0, 0], q = next(p), i, c, b = 0; for (i = p * 128; i < p * 128 + HN[p]; i++) { c = H[i]; if (c < 52) a[COL[c]] += (VAL[c] > 9 ? t[15] : t[14]) + PTS[c] * t[17]; } if (NO[q] >= 0) a[NO[q]] += t[16];
    for (i = 1; i < 4; i++) if (a[i] > a[b] || (a[i] === a[b] && rnd() < .5)) b = i; return b;
  }
  // how good a card looks at first sight
  function look(p, c, t, near, before, low, two) {
    var v, x = VAL[c], k = HN[p]; if (c > 51) { v = (c === FOUR ? t[9] : t[8]) + (k < 3 ? t[10] : 0) + (low < 3 ? t[12] : 0) + (k > 6 ? t[21] : 0); if (c === FOUR) { if (near < 3) v += t[11]; if (col < 4 && CC[p * 5 + col]) v += t[13]; } return v; }
    v = (CC[p * 5 + COL[c]] - 1) * t[0] + PTS[c] / 20 * (low < 3 ? t[1] + t[18] : t[1]); if (NO[next(p)] === COL[c]) v += t[2]; if (COL[c] !== col) v += t[19];
    if (x > 9) { var d = near < 3 ? t[3] : near < 5 ? t[4] : t[5]; if (two) v += 2 + d; else if (x === TURN) v += before > near ? d * t[6] : before < near ? -t[7] : 0; else v += d + (x === TWO ? t[20] : 0); } else if (near < 2) v += t[22] * (x < 10 ? 1 : 0);
    return v;
  }
  function choose(p, t, noise) { // the place in the hand of the card to play, -1 for none
    var o = p * 128, best = -1, high = -1e9, q = next(p), near = HN[q], low = 99, i, c, v; dir = -dir; var before = HN[next(p)]; dir = -dir; for (i = 0; i < n; i++) if (i !== p && !OUT[i] && HN[i] < low) low = HN[i]; var two = alive() === 2;
    for (i = 0; i < HN[p]; i++) { c = H[o + i]; if (c < 52 && COL[c] !== col && VAL[c] !== topv) continue; v = look(p, c, t, near, before, low, two) + rnd() * noise; if (v > high) { high = v; best = i; } }
    return best;
  }
  // does the next player believe a +4? The fuller the hand behind it, the more likely it is a bluff
  function fishy(by) { var has = 1 - Math.pow(.76, HN[by]); return has * LIE[by] / (has * LIE[by] + (1 - has) * .6); }
  function lay(p, at, c4) { // plays the card at that place; returns the next player, or -1 when the round is over
    var o = p * 128, c = H[o + at], q, was = col; H[o + at] = H[o + --HN[p]]; CC[p * 5 + COL[c]]--; PILE[PN++] = c; topv = VAL[c]; col = c < 52 ? COL[c] : c4 >= 0 ? c4 : color(p, TH[p]); q = next(p);
    if (!HN[p]) { if (topv === TWO) draw(q, 2); else if (c === FOUR) draw(q, 4); return -1; }
    if (topv === TWO) { draw(q, 2); return next(q); } if (c === FOUR) { var lie = was < 4 && CC[p * 5 + was] > 0, d = DOUBT[q] >= 0 ? DOUBT[q] * (.5 + fishy(p)) : fishy(p) > .45 ? .85 : .1; if (rnd() < d) { if (lie) { draw(p, 4); return q; } draw(q, 6); return next(q); } draw(q, 4); return next(q); }
    if (topv === TURN && c < 52) { dir = -dir; if (alive() === 2) return p; return next(p); } if (topv === SKIP && c < 52) return next(q); return q;
  }
  function turn(p) { // one quick turn
    var t = TH[p], i = choose(p, t, .3), was; if (i >= 0) return lay(p, i, -1); was = col; draw(p, 1); NO[p] = was; var c = H[p * 128 + HN[p] - 1]; if (c > 51 ? HN[p] < 4 || rnd() < t[23] : COL[c] === col || VAL[c] === topv) return lay(p, HN[p] - 1, -1); return next(p);
  }
  var gain = 0; function finish(p) { var k = 0, w = -1; while (p >= 0 && k++ < 500) { w = p; p = turn(p); } if (p >= 0) return -1; return count(w); }
  function count(w) { gain = 0; for (var q = 0; q < n; q++) if (q !== w && !OUT[q]) for (var i = q * 128; i < q * 128 + HN[q]; i++) gain += PTS[H[i]]; return w; }

  // the chance to win the match with these points
  function hope(score, me, w, g, goal) { var a = 0, m = 0, i, x; for (i = 0; i < n; i++) { if (OUT[i]) continue; x = score[i] + (i === w ? g : 0); if (x >= goal) return i === me ? 1 : 0; x = Math.exp(KEEN * x / 100); a += x; if (i === me) m = x; } return m / a; }

  // ----- the decision -----
  /* v: what sees() gave, o: { deals (at most), ms (at most), mem (what she learned about the person at seat 0), habits (for the training) }
     gives back a move for cards-engine.js */
  function think(v, o) {
    var me = v.seat, T0 = Date.now(), th = o.habits || HABITS, i, k, q, c, own = v.hand.map(function (x) { return x.n; }), left = new Int8Array(54), mem = o.mem || {}; n = v.seats.length; ALLCARDS.forEach(function (x) { left[x]++; }); own.concat(v.pile).forEach(function (x) { left[x]--; });
    var pool = []; for (i = 0; i < 54; i++) for (k = left[i]; k-- > 0;) pool.push(i); var score = v.seats.map(function (p) { return p.score; }), top = v.pile[v.pile.length - 1], bluff = [];
    for (i = 0; i < n; i++) { q = v.seats[i]; OUT[i] = q.out ? 1 : 0; var l = q.lies, r = q.truths; if (!i && me && mem.lies >= 0) { l = mem.lies; r = mem.truths; } bluff[i] = (1 + 2 * l) / (6 + 2 * (l + r)); }
    // the moves worth thinking about: [place in the hand, colour] · or a word
    var moves = [], seen = {}, fit = function (x) { return x > 51 || COL[x] === v.color || VAL[x] === VAL[top]; };
    if (v.step === 'color') moves = [0, 1, 2, 3].map(function (x) { return { t: 'color', c: x }; });
    else if (v.step === 'four') moves = [{ t: 'take' }, { t: 'doubt' }];
    else { own.forEach(function (x, at) { if (seen[x] || !fit(x) || (v.step === 'drawn' && v.hand[at].id !== v.drawn)) return; seen[x] = 1; if (x < 52) moves.push({ t: 'play', at: at, c: -1 }); else { var a = [0, 0, 0, 0], any = 0; own.forEach(function (y) { if (y < 52) a[COL[y]]++; }); for (k = 0; k < 4; k++) if (a[k] || own.length < 3) { any = 1; moves.push({ t: 'play', at: at, c: k }); } if (!any) moves.push({ t: 'play', at: at, c: 0 }); } }); moves.push({ t: v.step === 'drawn' ? 'pass' : 'draw' }); }
    var give = function (m) { return m.t === 'play' ? { t: 'play', id: v.hand[m.at].id, color: own[m.at] > 51 ? COLORS[m.c] : undefined } : m.t === 'color' ? { t: 'color', color: COLORS[m.c] } : { t: m.t }; }; if (moves.length === 1) return give(moves[0]);
    var first = quick(v, 0, th), usual = Math.max(0, moves.findIndex(function (m) { var g = give(m); return g.t === first.t && g.id === first.id && g.color === first.color; })), M = moves.length, sum = new Float64Array(M), sq = new Float64Array(M), on = moves.map(function () { return true; }), deals = 0, res = new Float64Array(M), alone = M, H0 = new Uint8Array(H.length), HN0 = new Int32Array(6), CC0 = new Int32Array(30), D0 = new Uint8Array(128), dn0 = 0, w, tries = 0;
    for (i = 0; i < 6; i++) TH[i] = th; while (deals < o.deals && alone > 1) { if (!(deals & 15) && Date.now() - T0 > (o.ms || 400)) break;
      for (i = pool.length - 1; i > 0; i--) { k = rnd() * (i + 1) | 0; c = pool[i]; pool[i] = pool[k]; pool[k] = c; }
      // deal the hidden cards. A player who had to draw lately has no card of that colour, and most likely no wild card
      HN0.fill(0); CC0.fill(0); var used = new Uint8Array(pool.length), at = 0; for (q = 0; q < n; q++) { if (OUT[q]) continue; if (q === me) { for (i = 0; i < own.length; i++) { H0[q * 128 + i] = own[i]; CC0[q * 5 + COL[own[i]]]++; } HN0[q] = own.length; continue; } var need = v.seats[q].count, no = v.seats[q].no;
        for (i = 0; i < pool.length && need; i++) { if (used[i]) continue; c = pool[i]; if (no >= 0 && (COL[c] === no || c > 51) && rnd() < .93) continue; used[i] = 1; H0[q * 128 + HN0[q]++] = c; CC0[q * 5 + COL[c]]++; need--; } for (i = 0; i < pool.length && need; i++) if (!used[i]) { used[i] = 1; c = pool[i]; H0[q * 128 + HN0[q]++] = c; CC0[q * 5 + COL[c]]++; need--; } }
      if (v.step === 'four' && tries++ < 4e4) { i = CC0[v.four.by * 5 + v.four.was] > 0 ? bluff[v.four.by] : .6; if (rnd() > i / .7) continue; } // a bluff is as likely as this player is known to bluff
      for (dn0 = 0, i = 0; i < pool.length; i++) if (!used[i]) D0[dn0++] = pool[i]; deals++; w = sd;
      for (var m = 0; m < M; m++) { if (!on[m]) continue; sd = w; H.set(H0); HN.set(HN0); CC.set(CC0); DECK.set(D0); DN = dn0; PN = v.pile.length; for (i = 0; i < PN; i++) PILE[i] = v.pile[i]; dir = v.dir; col = v.color < 0 ? 4 : v.color; topv = VAL[top]; for (i = 0; i < n; i++) { NO[i] = v.seats[i].no; LIE[i] = bluff[i]; DOUBT[i] = !i && me && mem.asked > 1 ? (1 + mem.doubts) / (3 + mem.asked) : -1; }
        var mv = moves[m], p, win; if (mv.t === 'play') p = lay(me, mv.at, mv.c); else if (mv.t === 'color') { col = mv.c; p = me; } else if (mv.t === 'pass') p = next(me); else if (mv.t === 'take') { draw(me, 4); p = next(me); } else if (mv.t === 'doubt') { if (CC[v.four.by * 5 + v.four.was]) { draw(v.four.by, 4); p = me; } else { draw(me, 6); p = next(me); } }
        else { k = col; draw(me, 1); NO[me] = k; c = H[me * 128 + HN[me] - 1]; p = c > 51 || COL[c] === col || VAL[c] === topv ? lay(me, HN[me] - 1, -1) : next(me); }
        win = p < 0 ? count(me) : finish(p); res[m] = win < 0 ? hope(score, me, -1, 0, v.goal) : hope(score, me, win, gain, v.goal); sum[m] += res[m]; }
      for (i = -1, m = 0; m < M; m++) if (on[m] && (i < 0 || sum[m] > sum[i])) i = m; for (m = 0; m < M; m++) if (on[m]) { c = res[m] - res[i]; sq[m] += c * c; }
      if (deals > 50 && !(deals % 25)) for (m = 0; m < M; m++) if (on[m] && m !== i) { c = (sum[i] - sum[m]) / deals; if (c > 2.8 * Math.sqrt(sq[m] / deals / deals) + 1e-6) { on[m] = false; alone--; } } // clearly worse: stop thinking about it
    }
    for (i = -1, k = 0; k < M; k++) if (on[k] && (i < 0 || sum[k] > sum[i])) i = k; if (on[usual] && i !== usual && (sum[i] - sum[usual]) / deals < Math.sqrt(sq[usual]) / deals) i = usual; // too close to call: trust the habit
    think.deals = deals; think.table = moves.map(function (x, y) { return [JSON.stringify(give(x)), +(sum[y] / deals).toFixed(4), on[y]]; }); return give(moves[i]);
  }
  // a quick decision by habit only: noise 0 is careful, more is careless
  function quick(v, noise, habits) {
    var me = v.seat, th = habits || HABITS, i, q, own = v.hand.map(function (x) { return x.n; }), top = v.pile[v.pile.length - 1]; n = v.seats.length; for (i = 0; i < n; i++) { q = v.seats[i]; OUT[i] = q.out ? 1 : 0; HN[i] = q.count; NO[i] = q.no; LIE[i] = (1 + 2 * q.lies) / (6 + 2 * (q.lies + q.truths)); } CC.fill(0); own.forEach(function (c, i) { H[me * 128 + i] = c; CC[me * 5 + COL[c]]++; }); dir = v.dir; col = v.color < 0 ? 4 : v.color; topv = VAL[top];
    if (v.step === 'color') return { t: 'color', color: COLORS[color(me, th)] }; if (v.step === 'four') return { t: fishy(v.four.by) + (rnd() - .5) * noise * .1 > .45 ? 'doubt' : 'take' };
    if (v.step === 'drawn') { i = v.hand.findIndex(function (c) { return c.id === v.drawn; }); return own[i] > 51 && own.length > 4 && rnd() > th[23] ? { t: 'pass' } : { t: 'play', id: v.drawn, color: own[i] > 51 ? COLORS[color(me, th)] : undefined }; }
    i = choose(me, th, .3 + noise); if (i < 0) return { t: 'draw' }; if (own[i] === FOUR && CC[me * 5 + col] && noise) { own[i] = 0; q = i; HN[me]--; H[me * 128 + i] = H[me * 128 + HN[me]]; i = choose(me, th, .3 + noise); if (i < 0) i = q; else if (i === q) i = HN[me]; } return { t: 'play', id: v.hand[i].id, color: v.hand[i].n > 51 ? COLORS[color(me, th)] : undefined };
  }
  // for the training: whole rounds in a row, one player with the habits a, the others with b. Gives back how often a won, how much hope it gained
  function trial(rounds, a, b, players) {
    var won = 0, good = 0, zero = [0, 0, 0, 0, 0, 0]; n = players; for (var r = 0; r < rounds; r++) { var me = r % n, i, k, d = ALLCARDS.slice(); for (i = d.length - 1; i > 0; i--) { k = rnd() * (i + 1) | 0; var c = d[i]; d[i] = d[k]; d[k] = c; } HN.fill(0); CC.fill(0); DN = d.length; for (i = 0; i < DN; i++) DECK[i] = d[i]; for (i = 0; i < n; i++) { OUT[i] = 0; TH[i] = i === me ? a : b; LIE[i] = 1 / 6; DOUBT[i] = -1; draw(i, 7); } dir = 1; PN = 1; do { PILE[0] = DECK[--DN]; } while (PILE[0] > 51 && DN); col = COL[PILE[0]]; topv = VAL[PILE[0]]; i = finish(rnd() * n | 0); if (i === me) won++; if (i >= 0) good += hope(zero, me, i, gain, 500) - 1 / n; } return [won / rounds, good / rounds];
  }
  /* the three levels: 0 easy plays by habit and is careless, 1 medium by habit too, but carefully, 2 hard imagines as many deals as it can.
     forgets: how often the last sip is not called. notices: how often she sees that somebody else forgot it */
  var forgets = [.35, .1, 0], notices = [.35, .65, .95];
  function move(v, level, mem) { return level > 1 ? think(v, { deals: 2500, ms: 400, mem: mem }) : quick(v, level ? 1.5 : 6); }
  return { sees: sees, think: think, quick: quick, move: move, trial: trial, HABITS: HABITS, forgets: forgets, notices: notices };
});
