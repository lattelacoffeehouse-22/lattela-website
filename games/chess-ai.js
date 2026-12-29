/* The computer player thinks here, in the background, so the page never freezes. */
importScripts('/games/chess-engine.js');
onmessage = function (e) { var g = new LChess.Game(); e.data.moves.forEach(function (m) { g.play(m); }); var t = Date.now(), m = LChess.think(g, e.data.level); postMessage({ id: e.data.id, move: m, ms: Date.now() - t }); };
