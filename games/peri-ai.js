/* The computer players think here, in the background, so the page never freezes. One message in, one answer out. */
if (!self.LCardsBrain) importScripts('/games/chess-mind.js', '/games/chess-brain.js', '/games/chess-peri.js', '/games/cards-brain.js');
(function () {
  var idle = 0, answer = function (d) { return d.view ? LCardsBrain.move(d.view, d.level, d.mem) : LChessPeri.answer(d); };
  self.onmessage = function (e) {
    var d = e.data, t = Date.now(), m; clearTimeout(idle); m = answer(d); postMessage({ id: d.id, move: m, ms: Date.now() - t }); if (d.view || d.level < 2) return;
    var line = d.moves.concat(m), left = 60, go = function () { if (left-- && LChessPeri.ponder(line, 60 + (60 - left) * 4)) idle = setTimeout(go, 15); }; idle = setTimeout(go, 200); // on the hard level she also thinks while the person thinks
  };
})();
