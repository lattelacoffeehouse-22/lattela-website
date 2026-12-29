/* Last Sip, the Lattela card game: rules and computer players. Used by the page (games against Peri)
   and by the server (friend games, where every move is checked and nobody can see another hand).

   A match is several rounds. The winner of a round gets points for the cards left in the other hands,
   and the first player with 500 points wins the match.

   The state s:
     seats   [{ name, hand, safe (said "last sip"), out (went home), score, no (colour this player had to draw on), lies, truths }]
     dealer, dir (1 clockwise, -1 the other way), turn, color (null until the first player has chosen one), round
     step    play · drawn (may only play the card just taken) · color (the first card was a wild) · four (may challenge a +4) · over
     risk    a player with one card who forgot to say it, or -1
     winner  who won the round, match: who won the match, both -1 before that */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.LCards = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var COLORS = ['berry', 'matcha', 'caramel', 'blue'], HAND = 7, GOAL = 500; // red, green, yellow, blue
  function rand(n) { // fair random number below n
    var c = typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto : null; if (!c) return Math.floor(Math.random() * n);
    var a = new Uint32Array(1), top = Math.floor(4294967296 / n) * n; do c.getRandomValues(a); while (a[0] >= top); return a[0] % n;
  }
  function mix(a) { for (var i = a.length - 1; i > 0; i--) { var j = rand(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // 108 cards: v is 0 to 9, skip, turn (other direction), two, wild, four
  function deck() {
    var d = [], n = 0, add = function (c, v) { d.push({ id: ++n, c: c, v: v }); };
    COLORS.forEach(function (c) { add(c, '0'); for (var k = 0; k < 2; k++) { for (var i = 1; i < 10; i++) add(c, String(i)); add(c, 'skip'); add(c, 'turn'); add(c, 'two'); } });
    for (var i = 0; i < 4; i++) { add('any', 'wild'); add('any', 'four'); } return d;
  }
  var number = function (c) { return /^\d$/.test(c.v); };
  var points = function (c) { return number(c) ? +c.v : c.c === 'any' ? 50 : 20; };
  var top = function (s) { return s.pile[s.pile.length - 1]; };
  var alive = function (s) { return s.seats.filter(function (x) { return !x.out; }).length; };
  function next(s, from) { var n = s.seats.length, i = from; do i = (i + s.dir + n) % n; while (s.seats[i].out); return i; }

  function start(names) { // 2 to 6 players
    var s = { seats: names.map(function (n) { return { name: n, hand: [], safe: false, out: false, score: 0, no: null, lies: 0, truths: 0 }; }), goal: GOAL, dealer: rand(names.length), dir: 1, round: 0, n: 0, plays: 0, winner: -1, match: -1, ev: [] };
    deal(s); return s;
  }
  // a new round. The dealer moves on, the player after the dealer begins, and the first card on the table already counts
  function deal(s) {
    if (s.match >= 0 || (s.round && s.winner < 0)) return 'no';
    s.dir = 1; if (s.round) s.dealer = next(s, s.dealer);
    var d = mix(deck()), i, k, c; s.seats.forEach(function (p) { p.hand = []; p.safe = false; p.no = null; });
    for (k = 0; k < HAND; k++) for (i = 0; i < s.seats.length; i++) if (!s.seats[i].out) s.seats[i].hand.push(d.pop());
    while ((c = d.pop()).v === 'four') { d.push(c); mix(d); } // a +4 cannot be the first card: back into the pack
    s.pile = [c]; s.draw = d; s.color = c.c === 'any' ? null : c.c; s.step = 'play'; s.drawn = 0; s.risk = -1; s.winner = -1; s.four = null; s.result = null; s.round++; s.n++;
    var to = next(s, s.dealer), ev = [{ t: 'start' }];
    if (c.v === 'skip') { ev.push({ t: 'skip', seat: to }); to = next(s, to); }
    else if (c.v === 'turn') { s.dir = -1; ev.push({ t: 'turn' }); to = s.dealer; }
    else if (c.v === 'two') { ev.push({ t: 'draw', seat: to, cards: take(s, to, 2), hit: 1 }, { t: 'skip', seat: to }); to = next(s, to); }
    else if (c.v === 'wild') s.step = 'color';
    s.turn = to; s.ev = ev;
  }
  function fits(s, card) { return card.c === 'any' || card.c === s.color || card.v === top(s).v; }
  // a +4 is only honest without a card of the colour. Playing it anyway is a bluff, and the next player may challenge it
  function bluffs(s, seat, card) { return card.v === 'four' && s.seats[seat].hand.some(function (c) { return c.c === s.color; }); }
  function take(s, seat, k) { // when the pack is empty, the cards on the table (without the top one) are mixed and used again
    var got = [], p = s.seats[seat]; while (k--) { if (!s.draw.length) { var t = s.pile.pop(); s.draw = mix(s.pile); s.pile = [t]; } if (!s.draw.length) break; got.push(s.draw.pop()); }
    p.hand = p.hand.concat(got); p.no = null; if (p.hand.length > 1) { p.safe = false; if (s.risk === seat) s.risk = -1; } return got;
  }
  function pass(s, to) { s.turn = to; s.step = 'play'; s.drawn = 0; }
  function hit(s, seat, k, ev) { ev.push({ t: 'draw', seat: seat, cards: take(s, seat, k), hit: 1 }, { t: 'skip', seat: seat }); pass(s, next(s, seat)); }
  function done(s, seat, ev) { // somebody has no cards left: count the others
    var pts = s.seats.map(function (p) { return p.hand.reduce(function (a, c) { return a + points(c); }, 0); }), gain = pts.reduce(function (a, b) { return a + b; }, 0);
    s.result = { seat: seat, gain: gain, pts: pts, hands: s.seats.map(function (p) { return p.hand.slice(); }) };
    s.seats[seat].score += gain; s.winner = seat; s.step = 'over'; s.risk = -1; ev.push({ t: 'win', seat: seat }); if (s.seats[seat].score >= s.goal) s.match = seat;
  }
  /* one move. Returns an error word, or nothing when it worked. s.ev then says what happened, for the page to show.
     play {id, color} · draw · pass · say (last sip) · catch {seat} · color {color} (first card) · take or doubt (after a +4) */
  function act(s, seat, a) {
    var me = s.seats[seat], ev = [], mine = s.turn === seat; if (s.winner >= 0 || !me || me.out) return 'over';
    if (a.t === 'say') { // before playing the second last card, or right after it
      if (me.safe || !(me.hand.length === 1 || (me.hand.length === 2 && mine && (s.step === 'play' || s.step === 'drawn')))) return 'no'; me.safe = true; if (s.risk === seat) s.risk = -1; ev.push({ t: 'say', seat: seat });
    } else if (a.t === 'catch') {
      if (s.risk < 0 || s.risk === seat || a.seat !== s.risk) return 'late'; var r = s.risk; s.risk = -1; ev.push({ t: 'catch', seat: seat, on: r }, { t: 'draw', seat: r, cards: take(s, r, 2) });
    } else if (!mine) return 'turn';
    else if (s.step === 'color') {
      if (a.t !== 'color' || COLORS.indexOf(a.color) < 0) return 'color'; s.color = a.color; s.step = 'play'; ev.push({ t: 'color', seat: seat, color: a.color });
    } else if (s.step === 'four') {
      var f = s.four; if (a.t !== 'take' && a.t !== 'doubt') return 'four'; s.four = null;
      if (a.t === 'take') hit(s, seat, 4, ev);
      else { // the challenger sees the hand. A bluff: that player takes the 4 cards. No bluff: the challenger takes 6
        ev.push({ t: 'doubt', seat: seat, on: f.by, bluff: f.bluff, was: f.was, hand: f.hand }); s.seats[f.by][f.bluff ? 'lies' : 'truths']++;
        if (f.bluff) { ev.push({ t: 'draw', seat: f.by, cards: take(s, f.by, 4), hit: 1 }); pass(s, seat); } else hit(s, seat, 6, ev);
      }
    } else if (a.t === 'play') {
      var i = me.hand.findIndex(function (c) { return c.id === a.id; }), card = me.hand[i], was = s.color, to;
      if (!card) return 'card'; if (s.step === 'drawn' && card.id !== s.drawn) return 'drawn'; if (!fits(s, card)) return 'fit';
      if (card.c === 'any' && COLORS.indexOf(a.color) < 0) return 'color';
      var lie = bluffs(s, seat, card); s.risk = -1; me.hand.splice(i, 1); s.pile.push(card); s.color = card.c === 'any' ? a.color : card.c; s.plays++; ev.push({ t: 'play', seat: seat, card: card, color: s.color });
      if (me.hand.length === 1) { if (!me.safe) s.risk = seat; } else me.safe = false;
      to = next(s, seat);
      if (!me.hand.length) { // the last card still works: the next player takes the cards before the points are counted
        if (card.v === 'two' || card.v === 'four') ev.push({ t: 'draw', seat: to, cards: take(s, to, card.v === 'two' ? 2 : 4), hit: 1 }); done(s, seat, ev);
      } else if (card.v === 'two') hit(s, to, 2, ev);
      else if (card.v === 'four') { s.four = { by: seat, bluff: lie, was: was, hand: me.hand.slice() }; s.turn = to; s.step = 'four'; s.drawn = 0; }
      else {
        if (card.v === 'turn') { s.dir = -s.dir; ev.push({ t: 'turn' }); to = next(s, seat); }
        if (card.v === 'skip' || (card.v === 'turn' && alive(s) === 2)) { ev.push({ t: 'skip', seat: to }); to = next(s, to); }
        pass(s, to);
      }
    } else if (a.t === 'draw') { // also allowed when a card would fit
      if (s.step !== 'play') return 'drawn'; s.risk = -1; var g = take(s, seat, 1); me.no = s.color; ev.push({ t: 'draw', seat: seat, cards: g });
      if (g.length && fits(s, g[0])) { s.step = 'drawn'; s.drawn = g[0].id; } else pass(s, next(s, seat));
    } else if (a.t === 'pass') { if (s.step !== 'drawn') return 'no'; pass(s, next(s, seat)); } else return 'no';
    s.ev = ev; s.n++;
  }
  function leave(s, seat) { // a player goes home: the cards go back into the pack
    var me = s.seats[seat]; if (me.out || s.match >= 0) return; var live = s.winner < 0, on = s.turn === seat, to = on ? next(s, seat) : s.turn; me.out = true; s.ev = [{ t: 'left', seat: seat }]; s.n++;
    if (live) { s.draw = mix(s.draw.concat(me.hand)); me.hand = []; if (s.risk === seat) s.risk = -1; }
    if (alive(s) === 1) { s.match = s.seats.findIndex(function (x) { return !x.out; }); if (live) s.winner = s.match; s.step = 'over'; s.alone = true; s.ev.push({ t: 'win', seat: s.match }); }
    else if (live && s.four && (on || s.four.by === seat)) { s.four = null; pass(s, to); } // the +4 has no effect any more
    else if (live && on) { s.turn = to; s.drawn = 0; if (s.step !== 'color') s.step = 'play'; }
  }
  // what one player may see
  function view(s, seat) {
    var me = s.seats[seat], mine = me && s.turn === seat && s.winner < 0;
    return { n: s.n, me: seat, turn: s.turn, dir: s.dir, color: s.color, top: top(s), under: s.pile.slice(-4, -1), left: s.draw.length, step: s.step, drawn: mine ? s.drawn : 0, risk: s.risk, winner: s.winner, match: s.match, alone: !!s.alone, plays: s.plays, round: s.round, goal: s.goal,
      four: s.four ? { by: s.four.by, was: s.four.was } : null, result: s.result,
      seats: s.seats.map(function (p) { return { name: p.name, count: p.hand.length, safe: p.safe, out: p.out, score: p.score }; }), hand: me ? me.hand : [],
      can: mine && (s.step === 'play' || s.step === 'drawn') ? me.hand.filter(function (c) { return (s.step !== 'drawn' || c.id === s.drawn) && fits(s, c); }).map(function (c) { return c.id; }) : [],
      ev: s.ev.map(function (e) { return e.cards ? { t: e.t, seat: e.seat, hit: e.hit, k: e.cards.length, cards: e.seat === seat ? e.cards : undefined } : e.t === 'doubt' ? { t: e.t, seat: e.seat, on: e.on, bluff: e.bluff, was: e.was, hand: e.seat === seat ? e.hand : undefined } : e; }) };
  }
  // ----- computer players: level 0 easy, 1 medium, 2 hard. They only use what a player at the table can see -----
  function bestColor(hand, lacks) { var n = {}; COLORS.forEach(function (c) { n[c] = c === lacks ? 1.5 : 0; }); hand.forEach(function (c) { if (c.c !== 'any') n[c.c] += number(c) ? 1 : 1.4; }); return COLORS.slice().sort(function (a, b) { return n[b] - n[a]; })[0]; }
  // Luck decides most games, so the levels differ in how careful a player is: how often it overlooks a card that fits,
  // plays the first card that comes to mind, forgets to call, notices that somebody else forgot, or tries a bluff.
  var misses = [.2, .07, 0], hasty = [1, .4, 0], forgets = [.5, .18, .03], sees = [.25, .55, .9], tries = [.2, .1, .12];
  // is the +4 a bluff? The more cards that player still holds, the more likely one has the colour. Bluffs seen earlier in the match count too
  function smells(s, level) {
    var f = s.four, p = s.seats[f.by], has = 1 - Math.pow(.75, p.hand.length), lie = (1 + 2 * p.lies) / (6 + 2 * (p.lies + p.truths)); if (p.no === f.was) has *= .25;
    if (!level) return Math.random() < .2; return has * lie / (has * lie + (1 - has) * .6) + (Math.random() - .5) * (level === 1 ? .4 : .1) > .45;
  }
  function think(s, seat, level) {
    var hand = s.seats[seat].hand; if (s.step === 'color') return { t: 'color', color: level ? bestColor(hand) : COLORS[rand(4)] };
    if (s.step === 'four') return { t: smells(s, level) ? 'doubt' : 'take' };
    var can = hand.filter(function (c) { return (s.step !== 'drawn' || c.id === s.drawn) && fits(s, c) && (!bluffs(s, seat, c) || Math.random() < tries[level]); }), best, high = -1e9;
    if (!can.length || (s.step !== 'drawn' && Math.random() < misses[level])) return { t: s.step === 'drawn' ? 'pass' : 'draw' };
    var after = s.seats[next(s, seat)], pair = alive(s) === 2, near = after.hand.length, low = Math.min.apply(null, s.seats.filter(function (p, i) { return i !== seat && !p.out; }).map(function (p) { return p.hand.length; }));
    var before = s.seats[next({ seats: s.seats, dir: -s.dir }, seat)].hand.length; // the player who comes next after a change of direction
    if (Math.random() < hasty[level]) best = can[rand(can.length)];
    else can.forEach(function (c) { // stays with the colour it holds most of, stops a player who is nearly done, keeps wild cards for the end
      var v; if (c.c === 'any') { v = (c.v === 'four' ? -7 : -5) + (hand.length < 3 ? 6 : 0) - (bluffs(s, seat, c) ? 3 : 0); if (c.v === 'four' && near < 3) v += 9; else if (low < 3) v += 2; }
      else {
        v = hand.filter(function (x) { return x !== c && x.c === c.c; }).length * 1.5 + points(c) / 20; if (after.no === c.c) v += 1.5;
        if (!number(c)) { var danger = near < 3 ? 8 : near < 5 ? 3 : 0; if (pair) v += 2 + danger; else if (c.v === 'turn') v += before > near ? danger * .7 : before < near ? -4 : 0; else v += danger; }
      }
      v += Math.random() * .3; if (v > high) { high = v; best = c; }
    });
    return { t: 'play', id: best.id, color: best.c === 'any' ? (level ? bestColor(hand, level > 1 && after.no) : COLORS[rand(4)]) : undefined };
  }
  return { COLORS: COLORS, HAND: HAND, GOAL: GOAL, start: start, deal: deal, act: act, view: view, fits: fits, bluffs: bluffs, points: points, think: think, leave: leave, next: next, deck: deck, rand: rand, mix: mix, forgets: forgets, sees: sees };
});
