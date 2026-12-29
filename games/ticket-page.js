/* /t/CODE: the ticket. When the phone belongs to the counter (signed in there), it can also be marked as used here. */
(function () {
  'use strict';
  var LG = window.LG, h = LG.h, t = LG.t, stage = document.getElementById('stage'), code = location.pathname.split('/').pop(), k = null, turn = 0;
  document.getElementById('title').textContent = '';
  function draw() {
    if (!k) return; var n = ++turn; LG.ticketBox(k, LG.base(k.base)).then(function (box) {
      if (n !== turn) return; var line = k.status === 'test' ? t('tTest') : k.status === 'good' ? t('tGood') : k.status === 'used' ? t('tUsed', LG.date(k.used, true)) : t('tLate');
      var give = k.staff && k.status === 'good' ? h('button.big.give', { onclick: function () { give.disabled = true; LG.api('/api/staff/use', { code: code }).then(function (r) { stage.replaceChildren(h('div.res.' + (r.result === 'done' ? 'good' : 'bad'), h('h1', r.result === 'done' ? '@sDone' : '@sUsed'), h('p', r.result === 'done' ? t('sGiven', LG.item(k.item)) : t('sWhen', LG.date(r.ticket.used, true))))); k = null; }, function (e) { give.disabled = false; alert2(LG.error(e)); }); } }, t('sGive', LG.item(k.item))) : null;
      stage.replaceChildren(h('h1' + (k.status === 'good' ? '.gold' : ''), line)); if (give) stage.append(give); stage.append(box, h('a.pk-a.on', { href: '/' }, '@site'));
    });
  }
  var alert2 = function (m) { stage.prepend(h('p.pk-e', { role: 'alert' }, m)); };
  function load() { LG.api('/api/play/tickets/' + code).then(function (j) { var was = k; k = j; if (!was || was.status !== j.status) draw(); }, function (e) { if (!k) stage.replaceChildren(h('h1', e.code === 'none' ? '@tNone' : LG.error(e)), h('a.big', { href: '/' }, '@site')); }); }
  LG.langs(draw); load(); document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
})();
