/* The /play page: opens a game against Peri or a room with friends, and shows the end of a game. */
(function () {
  'use strict';
  var LG = window.LG, h = LG.h, t = LG.t, stage = document.getElementById('stage'), title = document.getElementById('title'), tools = document.getElementById('tools'), cur = null, demo = LG.local;
  // ----- small sounds, made here, no files -----
  var ac = null, mute = LG.keep('sound') === 'off';
  var tone = function (f, at, len, vol, type, to) { var o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at; o.type = type || 'sine'; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + len); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + len); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + len + .02); };
  var hiss = function (at, len, vol, f) { var n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), i; for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.4); var s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .8; g.gain.value = vol; s.connect(q).connect(g).connect(ac.destination); s.start(ac.currentTime + at); };
  var S = { card: function () { hiss(0, .09, .5, 2600); }, deal: function () { for (var i = 0; i < 7; i++) hiss(i * .065, .07, .35, 2400 + i * 90); }, knock: function () { hiss(0, .05, .7, 900); tone(210, 0, .09, .22, 'triangle', 120); }, take: function () { hiss(0, .06, .9, 1300); tone(260, 0, .08, .25, 'triangle', 110); hiss(.07, .06, .5, 800); }, check: function () { S.knock(); tone(660, .06, .2, .1); tone(880, .15, .26, .09); }, mine: function () { tone(587, 0, .16, .08); tone(784, .1, .22, .08); }, no: function () { tone(170, 0, .14, .12, 'triangle', 120); }, hit: function () { tone(330, 0, .16, .13, 'triangle', 200); tone(220, .12, .22, .13, 'triangle', 130); }, turn: function () { tone(420, 0, .2, .07, 'sine', 840); }, color: function () { [523, 659, 784].forEach(function (f, i) { tone(f, i * .06, .18, .06); }); }, sip: function () { tone(784, 0, .14, .12); tone(1047, .1, .3, .12); }, join: function () { tone(523, 0, .14, .1); tone(784, .11, .26, .1); }, win: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * .11, .42, .11); }); }, lose: function () { [494, 440, 370].forEach(function (f, i) { tone(f, i * .17, .34, .08, 'triangle'); }); } };
  LG.sound = function (n) { if (mute || !ac || ac.state !== 'running' || document.hidden) return; try { S[n](); } catch (e) {} };
  addEventListener('pointerdown', function () { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } } if (ac.state === 'suspended') ac.resume(); }, { passive: true });
  // ----- top bar -----
  var snd = h('button.tl.snd', { label: 'sound', 'aria-pressed': String(!mute), onclick: function () { mute = !mute; LG.keep('sound', mute ? 'off' : 'on'); snd.setAttribute('aria-pressed', String(!mute)); } }, h('span.ic', { html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor"/><path class="w" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="m" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>' }));
  var rule = h('button.tl', { label: 'rules', hidden: true, onclick: rules }, h('b', '?')), lang = h('div.lg', { role: 'group', 'aria-label': 'Language' }, [['en', 'EN'], ['ckb', 'کوردی'], ['ar', 'عربي']].map(function (l) { return h('button', { lang: l[0], 'aria-pressed': String(LG.lang() === l[0]), onclick: function () { document.documentElement.lang = l[0]; document.documentElement.dir = l[0] === 'en' ? 'ltr' : 'rtl'; LG.keep('lang', l[0] === 'ckb' ? 'ku' : l[0]); lang.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.lang === l[0])); }); LG.relabel(); name(); if (cur && cur.draw) cur.draw(); } }, l[1]); }));
  tools.append(rule, snd, lang);
  var game = null, name = function () { title.textContent = game ? t(game) : ''; document.title = (game ? t(game) : t('hK')) + ' · Lattela Coffee House'; }, set = function (g) { game = g; name(); rule.hidden = g !== 'cards'; document.body.dataset.g = g || ''; };
  function sheet() { var d = h('dialog.pk.sheet', h('div.pk-in', [].slice.call(arguments))); d.addEventListener('close', function () { d.remove(); }); d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); document.body.append(d); d.showModal(); d.scrollTop = 0; return d; }
  function rules() { var row = function (c, k) { return h('li', c ? LG.card(c) : null, h('span', '@' + k)); }, d = sheet(h('h2', '@rules'), h('ul.rules', row({ c: 'berry', v: '7' }, 'r1'), h('li', LG.back(), h('span', '@r2')), row({ c: 'matcha', v: 'skip' }, 'r3'), row({ c: 'caramel', v: 'turn' }, 'r4'), row({ c: 'blue', v: 'two' }, 'r5'), row({ c: 'any', v: 'wild' }, 'rw'), row({ c: 'any', v: 'four' }, 'r6'), h('li', h('span.sip.hot', '@sip'), h('span', '@r7')), h('li', h('b.r500', '500'), h('span', '@r8'))), h('button.pk-go', { onclick: function () { d.close(); } }, '@ok')); }
  function ask(k, yes) { var d = sheet(h('h2', '@' + k), h('div.yn', h('button.big.soft', { onclick: function () { d.close(); } }, '@no'), h('button.big', { onclick: function () { d.close(); yes(); } }, '@yes'))); d.classList.add('ask'); }
  function confetti() { if (LG.calm) return; var b = h('div.conf', { 'aria-hidden': 'true' }), C = ['#e2bd6a', '#fffaf0', '#c8323f', '#7fae58', '#5f9fd4'], i; for (i = 0; i < 70; i++) { var e = h('i' + (i % 4 ? '' : '.bn'), { style: 'left:' + Math.random() * 100 + '%;background:' + C[i % 5] }); b.append(e); e.animate([{ transform: 'translateY(-12vh) rotate(0)' }, { transform: 'translate(' + (Math.random() * 30 - 15) + 'vw,112vh) rotate(' + (Math.random() * 1400 - 700) + 'deg)' }], { duration: 2400 + Math.random() * 2200, delay: Math.random() * 900, easing: 'cubic-bezier(.2,.3,.6,1)', fill: 'both' }); } document.body.append(b); setTimeout(function () { b.remove(); }, 5800); }
  // ----- the end of a game -----
  var endBox = null, tick = 0; function closeEnd() { clearInterval(tick); if (endBox) { endBox.remove(); endBox = null; } }
  function finish(o) { // win, head, text, extra (elements), again(). mid: only a round is over, the match goes on
    closeEnd(); var b = h('button.big', { onclick: function () { b.disabled = true; o.again(b); } }, o.mid ? '@nextR' : '@again');
    endBox = h('div.end' + (o.win ? '.won' : '') + (o.mid ? '.mid' : ''), { role: 'dialog', 'aria-modal': 'true' }, h('div.end-in', h('img.end-l', { src: '/logo-light.png', alt: 'Lattela' }), h('h2', o.head), o.text ? h('p', o.text) : null, o.extra || null, h('div.end-a', b, o.mid ? null : h('a.big.soft', { href: '/play' }, '@other')), o.mid ? null : h('a.pk-a', { href: '/#games' }, '@site'))); document.body.append(endBox); b.focus({ preventScroll: true }); if (o.win && !o.mid) confetti(); LG.sound(o.win ? 'win' : 'lose'); return { b: b, box: endBox };
  }
  var clean = function () { closeEnd(); if (cur && cur.end) cur.end(); cur = null; }, peri = function () { return LG.face(); }, myName = function () { var n = LG.keep('name') || t('you'); return n.charAt(0).toUpperCase() + n.slice(1); };

  // ----- against Peri: cards -----
  function cardsAI(level) {
    clean(); set('cards'); var C = window.LCards, names = [myName(), LG.lang() === 'en' ? 'Peri' : LG.lang() === 'ckb' ? 'پەری' : 'بيري', 'Mocha', 'Latte'].map(function (n, i) { return i > 1 && LG.lang() !== 'en' ? { ckb: ['مۆکا', 'لاتێ'], ar: ['موكا', 'لاتيه'] }[LG.lang()][i - 2] : n; }), s = C.start(names), timers = [], end = false, later = function (f, ms) { timers.push(setTimeout(function () { if (!end) f(); }, ms)); };
    var pic = function (u) { return h('span.ph', { style: 'background-image:url(' + u + ')' }); };
    var tb = LG.Table(stage, { act: function (a) { var e = C.act(s, 0, a); if (e) throw new Error(e); out(); }, face: function (i) { return i === 1 ? peri() : pic(i === 2 ? '/xmas/shake-chocolate.webp' : '/xmas/cat-hot-coffee.webp'); }, after: next }), speed = [1000, 850, 700][level];
    function out() { tb.show(C.view(s, 0)); }
    function next() { // when the table is still: the next computer move
      if (end || tb.busy) return; timers.forEach(clearTimeout); timers = []; if (s.winner >= 0) return over();
      if (s.risk >= 0) { var r = s.risk; [1, 2, 3].forEach(function (i) { if (i !== r && Math.random() < C.sees[level] / (r ? 2.4 : 1.7)) later(function () { if (s.risk === r && !C.act(s, i, { t: 'catch', seat: r })) out(); }, 1500 + Math.random() * 1300); }); }
      if (s.turn) later(turn, (s.risk === 0 ? 2300 : speed) + Math.random() * 500);
    }
    function turn() { var i = s.turn, a = C.think(s, i, level); if (!i || s.winner >= 0) return; if (a.t === 'play' && s.seats[i].hand.length === 2 && !s.seats[i].safe && Math.random() > C.forgets[level]) { C.act(s, i, { t: 'say' }); return out(); } C.act(s, i, a); out(); }
    function over() {
      var w = s.winner, all = s.match >= 0, v = C.view(s, 0); end = all; setTimeout(function () { if (cur !== me) return; // the points first, then the next round or the end of the match
        finish({ mid: !all, win: w === 0, head: all ? (w === 0 ? t('win') : t('lose', names[w])) : w === 0 ? t('roundY') : t('roundW', names[w]), extra: LG.scores(v), again: function () { if (all) return cardsAI(level); closeEnd(); C.deal(s); out(); } }); }, 700);
    }
    var me = cur = { draw: tb.draw, end: function () { end = true; timers.forEach(clearTimeout); tb.end(); } }; window.LG_TEST = { s: s, tb: tb }; out();
  }

  // ----- against Peri: chess -----
  function chessAI(level, side) {
    clean(); set('chess'); side = side || 1; var w = new Worker('/games/chess-ai.js'), n = 0, end = false, moves = [], you = myName(), P = LG.lang() === 'en' ? 'Peri' : LG.lang() === 'ckb' ? 'پەری' : 'بيري', names = {}, faces = {}; names[side] = you; names[-side] = P; faces[-side] = peri();
    var b = LG.Board(stage, { side: side, names: names, faces: faces, move: function (u) { moves.push(u); after(); } }), g = b.game;
    b.acts.append(h('button.mini', { onclick: function () { if (!end) ask('resignQ', function () { over({ by: 'resign', win: -side }); }); } }, '@resign'));
    function think() { b.hold(); var id = ++n, t0 = Date.now(); w.onmessage = function (e) { if (end || e.data.id !== n) return; setTimeout(function () { if (end || id !== n) return; moves.push(e.data.move); b.play(e.data.move); after(); }, Math.max(0, 650 - (Date.now() - t0))); }; w.postMessage({ id: id, moves: moves, level: level }); }
    function after() { var o = g.over(); if (o) return over(o); if (g.side !== side) think(); else b.free(); }
    function over(o) { end = true; b.over(); setTimeout(function () { if (cur === me) finish({ win: o.win === side, head: o.win ? (o.win === side ? t('win') : t('lose', P)) : t('draw'), text: o.by === 'resign' ? t('resigned', you) : t(o.by), again: function () { chessAI(level, -side); } }); }, 800); }
    var me = cur = { draw: b.draw, end: function () { end = true; w.terminate(); b.end(); } }; window.LG_TEST = { g: g, b: b, moves: moves }; after();
  }

  // ----- with friends -----
  function room(code) {
    clean(); code = code.toUpperCase(); var token = LG.keep('seat-' + code), es = null, v = null, tb = null, round = 0, tries = 0, dead = false, base = location.origin, off = h('div.offline', { role: 'status', hidden: true }, '@offline'), shown = 0, seen = 0, lost = null; document.body.append(off);
    var act = function (a) { var go = function () { return LG.api('/api/play/rooms/' + code + '/act', { s: token, a: a }); }; return go().catch(function (e) { if (e.code !== 'busy') throw e; return new Promise(function (r) { setTimeout(r, 1500); }).then(go); }); }, quit = function () { act({ t: 'leave' }).catch(function () {}).then(function () { LG.keep('seat-' + code, null); location.href = '/play'; }); };
    LG.api('/api/play/rooms/' + code).then(function (i) { base = LG.base(i.base); set(i.game); if (token) return listen(); welcome(i); }, function (e) { if (e.code === 'gone') sorry(e); else { off.hidden = false; setTimeout(function () { location.reload(); }, 3000); } });
    function sorry(e) { set(null); stage.replaceChildren(h('div.card-box', h('h2', LG.error(e)), h('a.big', { href: '/play' }, '@other'))); }
    function welcome(i) { // came in through the barcode
      if (i.status !== 'lobby' || i.full) return sorry({ code: i.full && i.status === 'lobby' ? 'full' : 'started' }); var msg = h('p.pk-e', { role: 'alert' }), n = h('input', { id: 'wn', value: LG.keep('name') || '', maxlength: 16, placeholder: t('nameP'), autocomplete: 'nickname' }), b = h('button.pk-go', '@join');
      stage.replaceChildren(h('div.card-box', h('p.inv', t('invited', i.names[0] || 'Lattela')), h('h2', '@' + i.game), i.prize ? LG.prize(i.prize) : h('p.pk-p', '@' + i.game + 'D'), h('form', { novalidate: true, onsubmit: function (e) { e.preventDefault(); if (!n.value.trim()) { LG.say(msg, 'needName'); return n.focus(); } LG.keep('name', n.value.trim()); b.disabled = true; LG.enter(code, n.value.trim()).then(function (j) { token = j.token; listen(); }, function (e) { b.disabled = false; msg.textContent = LG.error(e); }); } }, h('label', { 'for': 'wn' }, '@name'), n, msg, b))); if (!matchMedia('(pointer:coarse)').matches) n.focus();
    }
    function listen() {
      // asks "anything new?" again and again; the server answers when something happens, after 25 seconds at the latest
      if (dead) return; if (es) es.close(); var id = '', n = 0, stop = null, me = es = { at: 0, close: function () { me.shut = true; if (stop) stop.abort(); } };
      var news = function (nv) { var old = v; v = nv; if (old && nv.status === 'lobby' && nv.seats.length > old.seats.length) LG.sound('join'); show(); };
      (function next() {
        stop = new AbortController(); me.at = Date.now(); var c = stop, late = setTimeout(function () { c.abort(); }, 35000);
        fetch('/api/play/rooms/' + code + '/live?s=' + encodeURIComponent(token) + '&b=' + id + '&n=' + n, { signal: c.signal, cache: 'no-store' }).then(function (r) { if (!r.ok) throw r; return r.json(); }).then(function (j) {
          clearTimeout(late); if (me.shut) return; id = j.id; n = j.n; tries = 0; off.hidden = true; j.m.forEach(function (x) { try { news(x); } catch (e) { setTimeout(function () { throw e; }); } });
          if (me.shut) return; if (j.end === 'sleep') asleep(); else if (j.end) broken(); else next();
        }, function () { clearTimeout(late); if (!me.shut) broken(); });
      })();
      // nobody touched the game for a long time: the server paused it
      function asleep() { me.close(); if (dead) return; off.hidden = true; var d = sheet(h('h2', '@asleep'), h('button.pk-go', { onclick: function () { d.close(); } }, '@wake')); d.classList.add('ask'); d.addEventListener('close', listen); }
      function broken() { me.close(); if (dead) return; if (tries++ > 0) off.hidden = false; LG.api('/api/play/rooms/' + code, null, { 'x-seat': token }).then(function (i) { if (i.seat === false) { LG.keep('seat-' + code, null); token = null; dead = true; welcome(i); } else setTimeout(listen, Math.min(4000, 700 * tries)); }, function (e) { if (e.code === 'gone') { LG.keep('seat-' + code, null); dead = true; off.hidden = true; clean0(); sorry(e); } else setTimeout(listen, 1500); }); }
    }
    // back from another app or a locked screen: do not wait for an old question that may never be answered
    var awake = function () { if (document.visibilityState === 'visible' && es && !es.shut && Date.now() - es.at > 5000) listen(); }; document.addEventListener('visibilitychange', awake);
    var clean0 = function () { closeEnd(); if (tb) { tb.end(); tb = null; } };
    function show() { if (v.status === 'lobby') return lobby(); if (v.round !== round) { round = v.round; clean0(); shown = 0; (v.game === 'cards' ? table : board)(); } if (v.game === 'cards') cardsNow(); else chessNow(); }
    // the room: barcode, players, prize
    var qr = null; function lobby() {
      var url = base + '/play/' + code, host = v.me === v.host; if (!qr) { qr = LG.qr(url, 640); qr.className = 'qr'; qr.setAttribute('role', 'img'); qr.setAttribute('aria-label', 'QR ' + url); }
      var copy = h('button.mini', { onclick: function () { var ok = function () { LG.say(copy, 'copied'); setTimeout(function () { copy.replaceChildren(t('copy')); }, 1600); }; if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(url).then(ok); else { var i = h('input', { value: url, style: 'position:fixed;opacity:0' }); document.body.append(i); i.select(); document.execCommand('copy'); i.remove(); ok(); } } }, '@copy');
      var go = h('button.big', { disabled: v.seats.length < 2, onclick: function () { go.disabled = true; LG.api('/api/play/rooms/' + code + '/start', { s: token }).catch(function () { go.disabled = false; }); } }, h('span', '@start'), v.seats.length > 1 ? h('i.many', { dir: 'ltr' }, String(v.seats.length)) : null), seats = []; for (var i = 0; i < v.max; i++) seats.push(v.seats[i] ? h('li' + (v.seats[i].on ? '' : '.off'), h('span.av', { style: '--hue:' + [12, 42, 95, 205, 280, 335][i % 6] }, h('b', v.seats[i].name[0].toUpperCase())), h('b', v.seats[i].name), i === v.me ? h('small', '@you') : null) : h('li.free', h('span.av'), h('span', '@free')));
      stage.replaceChildren(h('div.lobby', v.prize ? LG.prize(v.prize) : null, h('div.lob' + (host ? '' : '.guest'), h('section.lq', h('h2', '@scan'), h('p', '@scanD'), h('div.qrw', qr), h('p.lc-code', { dir: 'ltr' }, code), h('div.acts', copy, navigator.share ? h('button.mini', { onclick: function () { navigator.share({ title: 'Lattela', text: t(v.game), url: url }).catch(function () {}); } }, '@share') : null), demo ? h('p.small', '@wifi') : null), h('section.lp', h('h2', '@players'), v.game === 'cards' ? h('p', '@upto') : null, v.game === 'cards' ? (host ? h('div.seg', { role: 'group', 'aria-label': t('gLen') }, v.goals.map(function (g) { return h('button', { 'aria-pressed': String(v.goal === g), onclick: function () { act({ t: 'goal', goal: g }).catch(function () {}); } }, t(g > 300 ? 'gFull' : 'gShort', g)); })) : h('p.gold', t('goal', v.goal))) : null, h('ul.seats' + (v.max > 2 ? '.six' : ''), seats), v.game === 'cards' && host ? go : null, h('p.wait', h('span.dots', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), v.seats.length < 2 ? t('wait1') : host ? '' : t('waitH', v.seats[v.host].name)), h('button.pk-a', { onclick: function () { ask('leaveQ', quit); } }, '@back')))));
      if (v.seats.length > 1 && host) stage.querySelector('.wait').remove();
    }
    function table() { tb = LG.Table(stage, { act: act, time: function () { return Math.max(0, v.time - (Date.now() - seen)); }, all: function () { return v.turnTime; }, on: function (i) { return v.seats[v.order[i]].on; }, after: ended }); if (v.prize) tb.top.prepend(LG.prize(v.prize, true)); }
    function cardsNow() { seen = Date.now(); var g = v.g, now = tb.view; if (g.winner < 0) closeEnd(); if (now && now.n === g.n) { tb.draw(); ended(); } else tb.show(g); }
    function ended() {
      if (!tb || tb.busy) return; if (v.status === 'play' && v.g.winner >= 0) return points(); if (v.status !== 'over') return; if (shown === v.round) return votes(); shown = v.round; var won = v.winner && v.winner.seat === v.me, extra = h('div.prz'), n = v.winner ? v.seats[v.winner.seat].name : '';
      var tk = won && v.won.ticket; lost = finish({ win: won, head: won ? t('win') : t('lose', n), text: won && v.won.why && LG.has('why_' + v.won.why) ? t('why_' + v.won.why, v.won.people) : !won && v.winner.ticket ? t('wonP', n, LG.item(v.prize.item)) : '', extra: extra, again: function () { act({ t: 'again' }).catch(function () {}); } });
      if (tk) { LG.keep('ticket', tk.code); LG.ticketBox(tk, base).then(function (b) { extra.append(h('p.gold', t('freeI', LG.item(tk.item))), b, h('a.pk-a', { href: '/t/' + tk.code }, '@openT')); }); } lost.box.querySelector('.prz').after(LG.scores(v.g)); votes();
    }
    // between two rounds: the points, and everybody presses "next round" (or it starts by itself)
    var rest = 0; function points() {
      var g = v.g, w = g.winner; if (rest !== g.round || !endBox) { rest = g.round; var left = h('p.small'); lost = finish({ mid: true, win: w === g.me, head: w === g.me ? t('roundY') : t('roundW', g.seats[w].name), extra: [LG.scores(g), left], again: function () { act({ t: 'ready' }).catch(function () {}); } }); var say = function () { LG.say(left, 'auto', Math.max(0, Math.ceil((v.time - (Date.now() - seen)) / 1000))); }; say(); tick = setInterval(say, 500); }
      if (v.ready && v.ready.indexOf(v.me) >= 0) { lost.b.disabled = true; LG.say(lost.b, 'others'); lost.b.append(' ' + v.ready.length + '/' + v.seats.filter(function (s) { return !s.gone; }).length); }
    }
    function votes() { if (!lost || !endBox) return; var here = v.seats.filter(function (s) { return !s.gone; }), yes = here.filter(function (s) { return s.again; }).length; if (here.length < 2) lost.b.hidden = true; else if (v.seats[v.me].again) { lost.b.disabled = true; LG.say(lost.b, 'others'); lost.b.append(' ' + yes + '/' + here.length); } }
    function board() { var side = v.g.white === v.me ? 1 : -1, names = {}; names[side] = v.seats[v.me].name; names[-side] = v.seats[1 - v.me].name; tb = LG.Board(stage, { side: side, names: names, faces: {}, move: function (u) { act({ t: 'move', u: u }).catch(function () { tb.sync(v.g.moves); }); } }); tb.side = side; tb.names = names; tb.acts.append(h('button.mini.cl', { hidden: true, onclick: function () { act({ t: 'claim' }).catch(function () {}); } }, '@claim'), h('button.mini', { onclick: function () { if (v.status === 'play') ask('resignQ', function () { act({ t: 'resign' }); }); } }, '@resign')); }
    function chessNow() {
      if (v.g.moves.length >= tb.game.line.length) tb.sync(v.g.moves); var o = v.end, c = stage.querySelector('.cl'), you = v.seats[v.me].name, he = v.seats[1 - v.me]; if (c) c.hidden = !v.away; if (v.status === 'play' && !he.on) LG.say(tb.state, 'away', he.name); if (v.status !== 'over') return; if (shown === v.round) return votes(); shown = v.round; tb.over();
      setTimeout(function () { var side = tb.side; lost = finish({ win: o.win === side, head: o.win ? (o.win === side ? t('win') : t('lose', he.name)) : t('draw'), text: o.by === 'resign' ? t('resigned', o.win === side ? he.name : you) : o.by === 'left' ? t('left', o.win === side ? he.name : you) : t(o.by), again: function () { act({ t: 'again' }).catch(function () {}); } }); votes(); }, 700);
    }
    cur = { draw: function () { if (!v) return; if (v.status === 'lobby') lobby(); else if (tb) tb.draw(); }, end: function () { dead = true; if (es) es.close(); off.remove(); clean0(); } };
  }

  // ----- which screen -----
  var q = new URLSearchParams(location.search), m = /^\/play\/([A-Za-z0-9]{5})\/?$/.exec(location.pathname), g = q.get('g'), l = Math.max(0, Math.min(2, +q.get('l') || 0));
  function menu() { set(null); stage.replaceChildren(h('div.menu', h('h1', '@pick'), h('div.mg', ['cards', 'chess'].map(function (k) { return h('button.gm.' + k, { onclick: function () { LG.choose(k); } }, h('img', { src: '/games/' + k + '.webp', alt: '' }), h('span.gm-t', h('b', '@' + k), h('small', '@' + k + 'D')), h('span.gm-b', '@play')); })), h('button.big.soft.havec', { onclick: function () { LG.choose('cards', { code: true }); } }, '@have'))); if (LG.local) LG.api('/api/play/info').then(function (j) { if (j.prize) stage.querySelector('.mg').after(LG.prize(j.prize)); }, function () {}); }
  if (m) room(m[1]); else if (g === 'cards' && q.has('l')) cardsAI(l); else if (g === 'chess' && q.has('l')) chessAI(l); else { menu(); if (g === 'cards' || g === 'chess') LG.choose(g); }
})();
