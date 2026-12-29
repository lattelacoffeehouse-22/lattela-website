/* The Lattela chess board. Shows a game (a list of moves), lets one side move by tapping or dragging. */
(function () {
  'use strict';
  var LG = window.LG, h = LG.h, t = LG.t, K = ' pnbrqk';
  var img = function (p) { return '/games/' + (p > 0 ? 'w' : 'b') + K[Math.abs(p)] + '.webp'; };
  /* o: side (1 white, -1 black, seen from below), names {1, -1}, faces {1, -1}, move(uci) */
  LG.Board = function (stage, o) {
    var g = new window.LChess.Game(), side = o.side, sel = null, ok = [], men = {}, drag = null, lock = false, dead = false, ended = false;
    var layer = h('div.men', { 'aria-hidden': 'true' }), grid = h('div.sqs', { role: 'grid' }), files = h('div.fl', { 'aria-hidden': 'true' }), ranks = h('div.rk', { 'aria-hidden': 'true' }), promo = h('div.promo', { role: 'dialog' });
    var bar = function (s) { return h('div.who' + (s === side ? '.low' : '.up'), h('span.av', o.faces[s] || h('b', o.names[s][0].toUpperCase())), h('span.wn', h('b', o.names[s]), h('small', s > 0 ? '@milk' : '@espresso')), h('span.took'), h('span.dots', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'))); }, up = bar(-side), low = bar(side);
    var state = h('p.note', { role: 'status', 'aria-live': 'polite' }), acts = h('div.acts'), wrap = h('div.cb', h('img.cb-b', { src: '/games/board.webp', alt: 'Lattela', draggable: 'false' }), h('div.cb-a', grid, layer, files, ranks)), log = h('div.log', { dir: 'ltr' });
    stage.replaceChildren(h('div.chess', h('div.cmain', up, wrap, low), h('div.cside', state, acts, log), promo));
    var name = function (c, r) { return String.fromCharCode(97 + (side > 0 ? c : 7 - c)) + (side > 0 ? 8 - r : r + 1); }, pos = function (s) { var c = s.charCodeAt(0) - 97, r = +s[1] - 1; return side > 0 ? [c, 7 - r] : [7 - c, r]; };
    var cells = {}, r, c; for (r = 0; r < 8; r++) { var row = h('div.sr', { role: 'row' }); for (c = 0; c < 8; c++) { var s = name(c, r), b = h('button.sq', { 'data-s': s, role: 'gridcell' }); cells[s] = b; row.append(b); } grid.append(row); files.append(h('i', name(r, 7)[0])); ranks.append(h('i', name(0, r)[1])); }
    var put = function (e, s) { var p = pos(s); e.style.setProperty('--c', p[0]); e.style.setProperty('--r', p[1]); e.style.zIndex = 10 + p[1]; e.dataset.s = s; };
    var man = function (p, s) { var e = h('img', { src: img(p), alt: '', draggable: 'false' }); put(e, s); men[s] = e; layer.append(e); return e; };
    var mine = function () { return !lock && !dead && !ended && g.side === side; };
    function set() { layer.replaceChildren(); men = {}; Object.keys(cells).forEach(function (s) { var p = g.at(s); if (p) man(p, s); }); marks(); }
    function marks() {
      var last = g.line[g.line.length - 1], chk = g.inCheck() ? g.king(g.side) : ''; Object.keys(cells).forEach(function (s) { var m = ok.filter(function (u) { return u.slice(2, 4) === s; })[0], p = g.at(s), k = 'sq'; if (sel === s) k += ' sel'; if (m) k += p ? ' hit' : ' can'; if (last && (last.from === s || last.to === s)) k += ' last'; if (chk === s) k += ' chk'; if (cells[s].className !== k) cells[s].className = k; cells[s].setAttribute('aria-label', s + (p ? ' ' + t('p' + Math.abs(p)) + ', ' + t(p > 0 ? 'milk' : 'espresso') : '')); });
      Object.keys(men).forEach(function (s) { men[s].classList.toggle('up', s === sel); });
      up.classList.toggle('on', !ended && g.side === -side); low.classList.toggle('on', !ended && g.side === side);
      // taken pieces and who is ahead
      var lost = { 1: [], '-1': [] }, sum = 0; g.line.forEach(function (d) { if (d.taken) lost[d.taken > 0 ? 1 : -1].push(Math.abs(d.taken)); if (d.promo) sum += (d.piece > 0 ? 1 : -1) * ([0, 1, 3, 3, 5, 9][d.promo] - 1); });
      [1, -1].forEach(function (w) { lost[w].forEach(function (p) { sum -= w * [0, 1, 3, 3, 5, 9][p]; }); }); [[up, -side], [low, side]].forEach(function (x) { var l = lost[-x[1]].sort(), e = x[0].querySelector('.took'); e.replaceChildren.apply(e, l.map(function (p) { return h('img', { src: img(-x[1] * p), alt: '' }); })); if (sum * x[1] > 0) e.append(h('b', { dir: 'ltr' }, '+' + sum * x[1])); });
      log.replaceChildren(); for (var i = 0; i < g.line.length; i += 2) log.append(h('span', h('i', i / 2 + 1 + '.'), h('b', g.line[i].san), g.line[i + 1] ? h('b', g.line[i + 1].san) : null)); log.scrollTop = log.scrollHeight; log.scrollLeft = log.scrollWidth;
      if (!ended) { if (g.side === side) { LG.say(state, 'move'); if (chk) state.prepend(h('b', t('check')), ' '); } else LG.say(state, 'thinks', o.names[-side]); state.classList.toggle('me', g.side === side); }
    }
    function pick(s) { sel = s; ok = s ? g.moves().filter(function (u) { return u.slice(0, 2) === s; }) : []; marks(); }
    function own(s) { var p = s && g.at(s); return p && p * side > 0; }
    function under(s) { var p = pos(s); return p[1] < 7 ? name(p[0], p[1] + 1) : null; } // the square in front: tall pieces reach over the one behind
    function send(u) { sel = null; ok = []; lock = true; step(u); o.move(u); }
    function go(to) { // tries to move the chosen piece there
      var l = ok.filter(function (u) { return u.slice(2, 4) === to; }); if (!l.length) return false; if (l.length === 1) { send(l[0]); return true; }
      promo.replaceChildren(h('p', '@promo'), h('div', ['q', 'r', 'b', 'n'].map(function (k) { var u = l.filter(function (x) { return x[4] === k; })[0]; return h('button', { 'aria-label': t('p' + K.indexOf(k)), onclick: function () { promo.classList.remove('on'); send(u); } }, h('img', { src: img(side * K.indexOf(k)), alt: '' })); }))); promo.classList.add('on'); return true;
    }
    // where a tap really points: the head of a tall piece lies over the square behind it
    function aim(s, y) { var b = cells[s].getBoundingClientRect(), low = under(s), p = low && Math.abs(g.at(low)); return !own(s) && low && own(low) && (b.bottom - y) / b.height < [0, .12, .42, .62, .4, .8, .95][p] ? low : s; }
    grid.addEventListener('pointerdown', function (e) {
      skip = false; var q = e.target.closest('.sq'); if (!q || !mine() || e.button) return; var s = q.dataset.s; if (sel && ok.some(function (u) { return u.slice(2, 4) === s; })) return; s = aim(s, e.clientY); if (!own(s)) return;
      drag = { s: s, x: e.clientX, y: e.clientY, was: sel === s, on: false, id: e.pointerId }; pick(s); e.preventDefault();
    });
    addEventListener('pointermove', move); addEventListener('pointerup', drop); addEventListener('pointercancel', function () { if (drag && men[drag.s]) { men[drag.s].classList.remove('drag'); men[drag.s].style.translate = ''; } drag = null; });
    function move(e) { if (!drag || e.pointerId !== drag.id) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y, m = men[drag.s]; if (!m) return; if (!drag.on && Math.hypot(dx, dy) < 7) return; drag.on = true; m.classList.add('drag'); m.style.translate = dx + 'px ' + dy + 'px'; }
    function drop(e) { if (!drag || e.pointerId !== drag.id) return; var d = drag, m = men[d.s]; drag = null; if (m) { m.classList.remove('drag'); m.style.translate = ''; } if (d.on) { var q = document.elementsFromPoint(e.clientX, e.clientY).filter(function (x) { return x.classList && x.classList.contains('sq'); })[0]; if (q && q.dataset.s !== d.s && !go(q.dataset.s)) LG.sound('no'); } else if (d.was) pick(null); skip = true; }
    var skip = false; // the click that follows a press already handled above
    grid.addEventListener('click', function (e) { var q = e.target.closest('.sq'); if (skip) { skip = false; return; } if (!q || !mine()) return; var s = q.dataset.s; if (sel && go(s)) return; if (!e.detail && own(s)) return pick(sel === s ? null : s); if (sel) pick(null); }); // e.detail is 0 for the keyboard
    // plays one move on the screen
    function step(u, quick) {
      var d = g.play(u); if (!d) { console.error('move refused', u); set(); return; } var m = men[d.from], x = d.taken ? men[d.takenAt] : null; if (x) { delete men[d.takenAt]; x.classList.add('gone'); setTimeout(function () { x.remove(); }, LG.calm || quick ? 0 : 240); }
      delete men[d.from]; if (m) { put(m, d.to); men[d.to] = m; m.classList.add('go'); setTimeout(function () { m.classList.remove('go'); if (d.promo) m.src = img(d.piece > 0 ? d.promo : -d.promo); }, 330); } if (d.rook) { var k = men[d.rook[0]]; delete men[d.rook[0]]; put(k, d.rook[1]); men[d.rook[1]] = k; }
      sel = null; ok = []; marks(); if (!quick) LG.sound(d.check ? 'check' : d.taken ? 'take' : 'knock');
    }
    set();
    return {
      game: g, acts: acts, state: state,
      sync: function (list) { var have = g.line.map(function (d) { return d.uci; }), i = 0; while (i < have.length && have[i] === list[i]) i++; if (i < have.length) { while (g.line.length > i) g.back(); list.slice(i).forEach(function (u) { g.play(u); }); sel = null; ok = []; set(); } else if (list.length - i > 1) { list.slice(i).forEach(function (u) { g.play(u); }); set(); } else if (list.length > i) step(list[i]); lock = false; marks(); },
      play: step, free: function () { lock = false; marks(); }, hold: function () { lock = true; },
      over: function () { ended = true; pick(null); state.textContent = ''; }, draw: marks, end: function () { dead = true; removeEventListener('pointermove', move); removeEventListener('pointerup', drop); }
    };
  };
})();
