/* The Last Sip table: draws what one player sees and plays the movements. It does not know the rules;
   games against Peri and friend games both send it a view (see view() in cards-engine.js). */
(function () {
  'use strict';
  var LG = window.LG, h = LG.h, t = LG.t;
  var PIP = { berry: '<path d="M12 21c-5 0-8-3.6-8-8C4 7 8 3 13 3c4 0 7 3 7 7 0 6-4 11-8 11Z"/><path d="M17 5.5c-3 2-4 5-6 7s-4 3-5.5 5.5" fill="none" stroke="var(--c2)" stroke-width="2.2"/>', matcha: '<path d="M20.5 3.5C10 3 4 8 4 14.5c0 1.7.5 3.2 1.2 4.3L3.5 21 5 22l1.9-2.2c1.3.8 3 1.2 4.6 1.2C18 21 21 13 20.5 3.5Z"/><path d="M7 19C9 14 12.5 10.5 17 8" fill="none" stroke="var(--c2)" stroke-width="1.8"/>', caramel: '<path d="M12 2.5c3.6 5 6.8 8.4 6.8 12A6.8 6.8 0 0 1 12 21.5a6.8 6.8 0 0 1-6.8-7c0-3.6 3.2-7 6.8-12Z"/>', blue: '<path d="M12 2l2.9 6.7 7.1.7-5.4 4.8 1.6 7.1L12 17.6l-6.2 3.7 1.6-7.1L2 9.4l7.1-.7Z"/>' };
  var SIGN = { skip: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M6.2 17.8 17.8 6.2"/></g></svg>', turn: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 13.5V12A5.5 5.5 0 0 1 10 6.5h8.5M15.5 3l3.5 3.5L15.5 10"/><path d="M19.5 10.5V12a5.5 5.5 0 0 1-5.5 5.5H5.5M8.5 21 5 17.5 8.5 14"/></g></svg>' };
  var pip = function (c) { return '<svg class="pip" viewBox="0 0 24 24" fill="currentColor">' + PIP[c] + '</svg>'; }, logo = function (c) { return '<img class="lc-logo" src="/logo-' + (c === 'caramel' ? 'dark' : 'light') + '.png" alt="" draggable="false">'; };
  function face(c) {
    var v = c.v, s = SIGN[v] || (v === 'two' ? '+2' : v === 'four' ? '+4' : v === 'wild' ? '' : v), corner = c.c === 'any' ? (v === 'four' ? '<b>+4</b>' : '<i class="mix"></i>') : (SIGN[v] ? '<span class="sg">' + SIGN[v] + '</span>' : '<b>' + s + '</b>') + pip(c.c);
    return '<span class="lc-f"><span class="lc-k">' + corner + '</span>' + (c.c === 'any' ? '<span class="lc-burst"></span><img class="lc-cups" src="/games/cups.webp" alt="" draggable="false">' + (v === 'four' ? '<b class="lc-four">+4</b>' : '') : '<span class="lc-cup"><span class="lc-in' + (v === '6' || v === '9' ? ' ln' : '') + '">' + s + '</span></span>') + logo(c.c) + '<span class="lc-k two">' + corner + '</span></span>';
  }
  var ltr = function (x) { return LG.lang() === 'en' ? x : '\u2066' + x + '\u2069'; }, word = function (v) { return v === 'skip' ? t('vSkip') : v === 'turn' ? t('vTurn') : v === 'wild' ? t('vWild') : v === 'two' ? ltr('+2') : v === 'four' ? ltr('+4') : v; };
  var cardName = function (c) { return c.c === 'any' ? word(c.v) : t(c.c) + ' ' + word(c.v); };
  LG.card = function (c, tag) { return h((tag || 'span') + '.lc.c-' + c.c + '.v-' + c.v, { html: face(c), 'data-id': c.id }); };
  LG.back = function () { return h('span.lc.back', { html: '<span class="lc-f"><img class="lc-big" src="/logo-light.png" alt="" draggable="false"></span>' }); };
  LG.pip = function (c) { return h('span.pw.c-' + c, { html: pip(c) }); };
  var order = { berry: 0, matcha: 1, caramel: 2, blue: 3, any: 4 }, val = function (v) { return /^\d$/.test(v) ? +v : { skip: 10, turn: 11, two: 12, wild: 13, four: 14 }[v]; };

  var You = function () { var y = t('you'); return y[0].toUpperCase() + y.slice(1); };
  // the points after a round: the cards everybody still holds, what they count, and the way to 500
  LG.scores = function (v) {
    var r = v.result; return h('div.sc', r ? h('div.sc-h', h('span'), h('span', '@cardsL'), h('span', '@points'), h('span', '@total')) : null, v.seats.map(function (s, i) { return i; }).sort(function (a, b) { return v.seats[b].score - v.seats[a].score; }).map(function (i) {
      var s = v.seats[i], win = r && r.seat === i;
      return h('div.sc-r' + (win ? '.win' : '') + (s.out ? '.out' : ''), h('b.sc-n', i === v.me ? You() : s.name), h('span.sc-c', { dir: 'ltr' }, r ? r.hands[i].map(function (c) { return LG.card(c); }) : null), h('span.sc-g', { dir: 'ltr' }, r ? (win ? '+' + r.gain : String(r.pts[i])) : ''), h('b.sc-t', String(s.score)), h('i.sc-b', { 'aria-hidden': 'true', style: '--p:' + Math.min(1, s.score / v.goal) }));
    }));
  };

  /* o: act(move) sends a move, faces[seat] gives a picture or null, names come from the view */
  LG.Table = function (stage, o) {
    var v = null, busy = false, line = [], me = 0, fx = h('div.fx', { 'aria-hidden': 'true' }), picking = null, sent = false, dead = false, clock = 0;
    var foes = h('div.foes'), pack = h('button.pack', { label: 'take', onclick: tapPack }, LG.back(), LG.back(), LG.back()), pile = h('div.pile'), left = h('span.left'), chip = h('div.chip'), dir = h('div.dir', { 'aria-hidden': 'true', html: '<svg viewBox="0 0 200 200"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 72A84 84 0 0 1 128 21M116 13l13 8-8 13"/><path d="M178 128A84 84 0 0 1 72 179M84 187l-13-8 8-13"/></g></svg>' });
    var note = h('p.note', { role: 'status', 'aria-live': 'polite' }), hand = h('div.hand', { dir: 'ltr' }), sip = h('button.sip', { onclick: function () { sip.hidden = true; LG.sound('sip'); move({ t: 'say' }, true); } }, '@sip'), keep = h('button.mini', { onclick: function () { move({ t: 'pass' }); } }, '@keep'), grab = h('button.grab', { onclick: function () { grab.hidden = true; if (v && v.risk >= 0) move({ t: 'catch', seat: v.risk }, true); } }), bubble = h('div.bubble'), warn = h('p.why', { role: 'alert' }), quiz = h('div.quiz', { role: 'dialog' }), peek = h('div.quiz.peek', { role: 'status' }), info = h('div.mt'), head = h('div.tb-top', info);
    var ask = h('p', '@color'), risky = h('p.cwn'), back = h('button.mini', { onclick: function () { shut(); draw(); } }, '@back');
    var colors = h('div.colors', { role: 'dialog' }, ask, risky, h('div.cw', window.LCards.COLORS.map(function (c) { return h('button.c-' + c, { onclick: function () { var id = picking; shut(); move(id === 'first' ? { t: 'color', color: c } : { t: 'play', id: id, color: c }); } }, LG.pip(c), h('b', '@' + c)); })), back);
    var root = h('div.table', h('div.felt', { 'aria-hidden': 'true' }, h('img', { src: '/logo-light.png', alt: '' }), h('span', '@cards')), head, foes, h('div.mid', { dir: 'ltr' }, dir, pack, h('div.pilew', pile, chip), left), bubble, h('div.low', note, warn, h('div.acts', keep, grab, sip), hand), quiz, peek, colors);
    stage.replaceChildren(root); document.body.append(fx);

    function move(a, free) { if (!v || (sent && !free) || (busy && !free)) return; if (!free) sent = true; new Promise(function (ok) { ok(o.act(a)); }).then(function () { if (!free) sent = false; }, function () { sent = false; draw(); }); }
    function tap(c, e) {
      if (busy || sent || !v || v.winner >= 0 || v.step === 'four' || v.step === 'color' && v.turn === me) return;
      if (v.can.indexOf(c.id) < 0) { e.classList.remove('no'); e.offsetWidth; e.classList.add('no'); if (v.turn !== me) why('noTurn', v.seats[v.turn].name); else if (v.step === 'drawn') why('noDrawn'); else if (v.top.c === 'any') why('noFitC', cardName(c), t(v.color)); else why('noFit', cardName(c), t(v.color), /^\d$/.test(v.top.v) ? t('num', v.top.v) : word(v.top.v)); return; }
      if (c.c === 'any') { choose(c); draw(); } else move({ t: 'play', id: c.id });
    }
    function tapPack() { if (busy || sent || !v || v.winner >= 0) return; if (v.turn !== me) why('noTurn', v.seats[v.turn].name); else if (v.step === 'drawn') why('noTake'); else if (v.step === 'play') move({ t: 'draw' }); }
    function why() { warn.textContent = t.apply(null, arguments); warn.classList.remove('on'); warn.offsetWidth; warn.classList.add('on'); LG.sound('no'); } // the reason why a card cannot be played now
    function choose(c) { // the colour for a wild card of the hand, or (without c) for the first card of a round
      picking = c ? c.id : 'first'; ask.dataset.t = c ? 'color' : 'firstC'; ask.textContent = t(ask.dataset.t); var lie = c && c.v === 'four' && v.hand.some(function (x) { return x.c === v.color; });
      risky.hidden = !lie; if (lie) LG.say(risky, 'risky', t(v.color), v.seats[window.LCards.next(v, me)].name); back.hidden = !c; colors.classList.add('on'); colors.querySelector('.cw button').focus({ preventScroll: true });
    }
    function shut() { picking = null; colors.classList.remove('on'); }
    function answer() { // somebody played +4 on this player
      var on = v.step === 'four' && v.turn === me && v.winner < 0; quiz.classList.toggle('on', on); if (!on) return; var p = v.seats[v.four.by], was = t(v.four.was);
      quiz.replaceChildren(h('b', t('h4', p.name)), h('p', p.count === 1 ? t('h4O', p.name, was) : t('h4D', p.name, p.count, was)), h('div', h('button.big.soft', { onclick: function () { move({ t: 'take' }); } }, t('take4')), h('button.big', { onclick: function () { move({ t: 'doubt' }); } }, t('doubt'))));
    }
    function who(k, i) { return i === me ? t.apply(null, [k + 'Y'].concat([].slice.call(arguments, 2))) : t.apply(null, [k, v.seats[i].name].concat([].slice.call(arguments, 2))); }
    function seatEl(i) { return i === v.me ? hand : foes.querySelector('[data-s="' + i + '"] .ff') || foes; }
    // ----- the still picture -----
    function draw() {
      if (!v) return; var n = v.seats.length, k, i, l = []; me = v.me; var mine = v.turn === me && v.winner < 0;
      for (k = 1; k < n; k++) l.push((me + k) % n); if (LG.lang() !== 'en') l.reverse(); // around the table
      foes.className = 'foes n' + l.length;
      foes.replaceChildren.apply(foes, l.map(function (i) { var s = v.seats[i], c = Math.min(s.count, 9), fan = h('span.ff', { style: '--n:' + c }); for (var j = 0; j < c; j++) { var b = LG.back(); b.style.setProperty('--i', j); fan.append(b); } var f = o.face && o.face(i);
        return h('div.foe' + (v.turn === i && v.winner < 0 ? '.on' : '') + (s.out ? '.out' : '') + (o.on && !o.on(i) ? '.off' : '') + (v.turn === i && o.time ? '.timed' : ''), { 'data-s': i }, h('span.av', { style: '--hue:' + [12, 42, 95, 205, 280, 335][i % 6] }, f || h('b', (s.name[0] || '?').toUpperCase()), h('span.cnt', String(s.count))), h('span.nm', s.name), h('span.pt', s.score + ' ' + t('points')), fan, s.count === 1 && !s.out ? h('span.one', '@sip') : null); }));
      pile.replaceChildren.apply(pile, v.under.concat(v.top).map(function (c, i, a) { var e = LG.card(c); e.style.setProperty('--r', ((c.id * 37) % 23) - 11 + 'deg'); if (i === a.length - 1) e.classList.add('tc'); return e; }));
      root.dataset.c = v.color || ''; chip.hidden = !v.color; if (v.color) { chip.replaceChildren(LG.pip(v.color), h('span', t(v.color))); chip.className = 'chip c-' + v.color; } info.replaceChildren(h('b', t('round', v.round)), h('span', You() + ': ' + v.seats[me].score), h('span', t('goal', v.goal))); dir.classList.toggle('rev', v.dir < 0); left.textContent = v.left;
      var cards = v.hand.slice().sort(function (a, b) { return order[a.c] - order[b.c] || val(a.v) - val(b.v); }), w = stage.clientWidth, cw = root.querySelector('.pack').offsetWidth || 90, room = Math.min(w - 20, 900), rows = cards.length > Math.floor((room - cw) / 30) + 1 && w < 700 ? 2 : 1, per = Math.ceil(cards.length / rows);
      hand.classList.toggle('two', rows > 1); hand.replaceChildren(); for (k = 0; k < rows; k++) { var part = cards.slice(k * per, (k + 1) * per), gap = part.length > 1 ? Math.min(cw * .74, (room - cw) / (part.length - 1)) : 0;
        hand.append(h('div.hr', { style: '--gap:' + (gap - cw) + 'px' }, part.map(function (c, j) { var ok = v.can.indexOf(c.id) >= 0, e = LG.card(c, 'button'); e.setAttribute('aria-label', cardName(c)); e.style.setProperty('--a', rows > 1 ? '0deg' : (j - (part.length - 1) / 2) * Math.min(3, 26 / part.length) + 'deg'); e.style.setProperty('--y', rows > 1 ? '0px' : Math.pow(Math.abs(j - (part.length - 1) / 2), 1.7) * Math.min(1.7, cw * .16 / Math.pow(Math.max(1, (part.length - 1) / 2), 1.7)) + 'px'); if (mine) e.classList.add(ok ? 'can' : 'cant'); if (picking === c.id) e.classList.add('sel'); e.addEventListener('click', function () { tap(c, e); }); return e; }))); }
      root.classList.toggle('mine', mine); root.classList.toggle('must', mine && v.step === 'play' && !v.can.length); keep.hidden = !(mine && v.step === 'drawn'); pack.classList.toggle('ready', mine && v.step === 'play'); answer(); if (mine && v.step === 'color' && !picking && !busy) choose();
      var my = v.seats[me]; sip.hidden = my.safe || v.winner >= 0 || !(my.count === 1 || (my.count === 2 && mine && v.can.length)); sip.classList.toggle('hot', !sip.hidden);
      grab.hidden = !(v.risk >= 0 && v.risk !== me); if (!grab.hidden) LG.say(grab, 'forgot', v.seats[v.risk].name);
      if (v.winner >= 0) note.textContent = ''; else if (v.step === 'four') LG.say(note, mine ? 'h4' : 'decide', v.seats[mine ? v.four.by : v.turn].name); else if (v.step === 'color') mine ? LG.say(note, 'firstC') : LG.say(note, 'picks', v.seats[v.turn].name); else if (mine) LG.say(note, v.step === 'drawn' ? 'drew' : v.can.length ? 'fit' : 'nofit'); else LG.say(note, 'theirs', v.seats[v.turn].name);
      note.classList.toggle('me', mine); if (mine && !note.querySelector('b')) note.prepend(h('b', t('yours') + '.'), ' ');
      clearInterval(clock); if (o.time) { var end = Date.now() + o.time(), all = o.all(); var tick = function () { root.style.setProperty('--left', Math.max(0, Math.min(1, (end - Date.now()) / all))); }; tick(); if (v.winner < 0) clock = setInterval(tick, 250); root.classList.add('clock'); }
    }
    // ----- movements -----
    function fly(card, from, to, ms, wait, spin) {
      if (LG.calm) return Promise.resolve(); var e = card, w = parseFloat(getComputedStyle(root).getPropertyValue('--cw')) || 90, H = w * 1.46; e.classList.add('flying'); e.style.setProperty('--w', w + 'px'); fx.append(e);
      var c = function (r) { return [r.left + r.width / 2 - w / 2, r.top + r.height / 2 - H / 2]; }, a = c(from), b = c(to), s0 = Math.min(1, from.height / H) || .6, s1 = Math.min(1.02, to.height / H) || .6;
      var at = function (x, y, z, r) { return { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + z + ') rotate(' + r + 'deg)', opacity: 1 }; }; spin = spin || 0;
      var an = e.animate([at(a[0], a[1], s0, 0), at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 40, (s0 + s1) / 2 * 1.1, spin / 2), at(b[0], b[1], s1, spin)], { duration: ms, delay: wait || 0, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'both' });
      return an.finished.then(function () { e.remove(); }, function () { e.remove(); });
    }
    function pop(txt, slow) { bubble.textContent = txt; bubble.className = 'bubble'; bubble.offsetWidth; bubble.className = 'bubble on' + (slow ? ' slow' : ''); }
    function show(ev, nv) { // one thing that happened
      var top = pile.querySelector('.tc') || pile;
      if (ev.t === 'play') { var from = ev.seat === me ? hand.querySelector('[data-id="' + ev.card.id + '"]') || hand : seatEl(ev.seat), r = from.getBoundingClientRect(); if (ev.seat === me && from !== hand) from.style.visibility = 'hidden'; if (document.hidden) return; LG.sound('card'); return fly(LG.card(ev.card), r, top.getBoundingClientRect(), 340, 0, ((ev.card.id * 37) % 23) - 11).then(function () { var e = LG.card(ev.card); e.style.setProperty('--r', ((ev.card.id * 37) % 23) - 11 + 'deg'); pile.append(e); if (ev.card.c === 'any') { root.dataset.c = ev.color; pop(t('eColor', t(ev.color))); LG.sound('color'); return wait(550); } }); }
      if (ev.t === 'draw') { var l = [], n = ev.k, to = seatEl(ev.seat).getBoundingClientRect(), pr = pack.getBoundingClientRect(); if (ev.hit) { pop(who('eTake', ev.seat, n)); LG.sound('hit'); } if (document.hidden) return; for (var i = 0; i < n; i++) { l.push(fly(ev.cards ? LG.card(ev.cards[i]) : LG.back(), pr, to.width > 300 ? { left: to.left + to.width / 2 - 40, top: to.top, width: 80, height: 117 } : to, 300, i * 110)); setTimeout(LG.sound, i * 110, 'card'); } return Promise.all(l).then(function () { return ev.hit ? wait(300) : 0; }); }
      if (ev.t === 'skip') { pop(who('eSkip', ev.seat)); return wait(520); }
      if (ev.t === 'turn') { pop(t('eTurn')); dir.classList.toggle('rev', nv.dir < 0); LG.sound('turn'); return wait(480); }
      if (ev.t === 'color') { root.dataset.c = ev.color; pop(t('eColor', t(ev.color))); LG.sound('color'); return wait(650); }
      if (ev.t === 'doubt') { // the challenger sees the other hand for a moment, everybody else only the answer
        var was = t(ev.was), say = ev.on === me ? t(ev.bluff ? 'bluffY' : 'honestY', was) : t(ev.bluff ? 'bluff' : 'honest', v.seats[ev.on].name, was); quiz.classList.remove('on'); pop(who('eDoubt', ev.seat)); LG.sound('hit');
        return wait(1150).then(function () { if (!ev.hand) { pop(say, true); return wait(2100); } peek.replaceChildren(h('b', say), h('div.pk-c', { dir: 'ltr' }, ev.hand.map(function (c) { var e = LG.card(c); if (c.c === ev.was) e.classList.add('hot'); return e; }))); peek.classList.add('on'); LG.sound(ev.bluff ? 'sip' : 'no'); return wait(LG.calm ? 4800 : 2900).then(function () { peek.classList.remove('on'); }); });
      }
      if (ev.t === 'say') { pop(v.seats[ev.seat].name + ': ' + t('sip')); if (ev.seat !== me) LG.sound('sip'); return wait(520); }
      if (ev.t === 'catch') { pop(who('eCaught', ev.on)); return wait(480); }
      if (ev.t === 'left') { pop(t('eLeft', v.seats[ev.seat].name)); return wait(500); }
    }
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, LG.calm ? ms / 2 : ms); }); };
    function run() {
      if (busy || dead || !line.length) return; var nv = line.shift(), old = v, fresh = !old || nv.round !== old.round;
      if (fresh || nv.n !== old.n + 1 || !nv.ev.length) {
        if (fresh || nv.n !== old.n) shut(); v = nv; var begin = fresh && nv.ev[0] && nv.ev[0].t === 'start'; busy = begin; draw(); if (fresh) deal(); if (!begin) { done(nv); return run(); }
        // a new round: say what the first card does
        return nv.ev.reduce(function (p, e) { return p.then(function () { if (dead) return; pop(e.t === 'start' ? t('round', nv.round) : e.t === 'turn' ? t('eTurn') : e.t === 'draw' ? who('eTake', e.seat, e.k) : who('eSkip', e.seat)); return wait(e.t === 'start' ? 1000 : 1150); }); }, Promise.resolve()).then(function () { busy = false; if (dead) return; draw(); if (nv.turn === nv.me) LG.sound('mine'); done(nv); run(); });
      }
      busy = true; if (nv.turn !== old.turn || nv.step !== old.step) { shut(); quiz.classList.remove('on'); } nv.ev.reduce(function (p, e) { return p.then(function () { if (!dead) return show(e, nv); }); }, Promise.resolve()).catch(function (e) { console.error(e); }).then(function () { busy = false; if (dead) return; var was = v; v = nv; draw(); if (nv.turn === nv.me && nv.winner < 0 && was.turn !== nv.me) LG.sound('mine'); done(nv); run(); });
    }
    function deal() { if (LG.calm) return; LG.sound('deal'); [].forEach.call(hand.querySelectorAll('.lc'), function (e, i) { var r = e.getBoundingClientRect(), p = pack.getBoundingClientRect(); e.animate([{ transform: 'translate(' + (p.left - r.left) + 'px,' + (p.top - r.top) + 'px) rotate(-160deg) scale(.7)', opacity: 0 }, { opacity: 1, offset: .3 }, {}], { duration: 460, delay: i * 65, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); }); }
    function done(nv) { if (o.after) o.after(nv); }
    var fit = function () { if (!busy) draw(); }; addEventListener('resize', fit);
    return { top: head, show: function (nv) { if (v && nv.n < v.n && nv.plays >= v.plays) return; line.push(nv); run(); }, draw: function () { if (!busy) draw(); }, get busy() { return busy || line.length > 0; }, get view() { return v; }, pop: pop, end: function () { dead = true; clearInterval(clock); removeEventListener('resize', fit); fx.remove(); } };
  };
})();
