/* The winner's ticket: one picture, like a cinema ticket, with the one-time barcode. Used in the game and on /t/CODE. */
(function () {
  'use strict';
  var LG = window.LG, t = LG.t;
  // a barcode (QR) on a canvas with the Lattela bean in the middle; the strong error correction keeps it readable
  LG.qr = function (text, size, dark) {
    var q = window.qrcode(0, 'H'); q.addData(text); q.make(); var n = q.getModuleCount(), c = document.createElement('canvas'), px = Math.max(4, Math.floor(size / (n + 8))), S = px * (n + 8), g = c.getContext('2d'), r, k, o = px * 4; c.width = c.height = S; g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); g.fillStyle = dark || '#3a0912';
    for (r = 0; r < n; r++) for (k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(o + k * px, o + r * px, px, px);
    var m = S / 2, R = n * px * .115; g.fillStyle = '#fff'; g.beginPath(); g.arc(m, m, R * 1.25, 0, 7); g.fill(); g.fillStyle = '#7a1626'; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill(); g.save(); g.translate(m, m); g.rotate(.6); g.fillStyle = '#f0cf8c'; g.beginPath(); g.ellipse(0, 0, R * .42, R * .64, 0, 0, 7); g.fill(); g.strokeStyle = '#7a1626'; g.lineWidth = R * .13; g.beginPath(); g.moveTo(-R * .04, -R * .66); g.bezierCurveTo(R * .3, -R * .2, -R * .3, R * .2, R * .04, R * .66); g.stroke(); g.restore(); return c;
  };
  var load = function (u) { return new Promise(function (r) { var i = new Image(); i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = u; }); };
  LG.code = function (c) { return c.slice(0, 5) + ' ' + c.slice(5); };
  LG.ticket = async function (k, base) { // k: ticket from the server. Gives back a canvas
    var W = 900, H = 1640, c = document.createElement('canvas'), g = c.getContext('2d'), rtl = LG.lang() !== 'en', D = rtl ? 'Vazirmatn' : 'Fraunces', U = rtl ? 'Vazirmatn' : '"Inter Tight"', item = LG.item(k.item); c.width = W; c.height = H;
    try { await Promise.all(['800 100px ' + D, '600 40px ' + D, '600 32px ' + U, '700 32px ' + U, '700 44px "Inter Tight"'].map(function (f) { return document.fonts.load(f, item + ' Aa'); })); } catch (e) {}
    var pics = await Promise.all([load('/logo-light.png'), load(k.item.img)]), logo = pics[0], pic = pics[1], cut = 1010, x = W / 2;
    var body = new Path2D(), r = 46, nr = 34; body.moveTo(r, 0); body.lineTo(W - r, 0); body.arcTo(W, 0, W, r, r); body.lineTo(W, cut - nr); body.arc(W, cut, nr, -Math.PI / 2, Math.PI / 2, true); body.lineTo(W, H - r); body.arcTo(W, H, W - r, H, r); body.lineTo(r, H); body.arcTo(0, H, 0, H - r, r); body.lineTo(0, cut + nr); body.arc(0, cut, nr, Math.PI / 2, -Math.PI / 2, true); body.lineTo(0, r); body.arcTo(0, 0, r, 0, r); body.closePath();
    g.save(); g.clip(body); var bg = g.createLinearGradient(0, 0, W, cut); bg.addColorStop(0, '#8c1f2f'); bg.addColorStop(1, '#4a0d18'); g.fillStyle = bg; g.fillRect(0, 0, W, cut); g.fillStyle = '#fffaf0'; g.fillRect(0, cut, W, H - cut);
    g.strokeStyle = 'rgba(240,207,140,.14)'; g.lineWidth = 3; for (var i = 0; i < 26; i++) { g.save(); g.translate((i * 197) % W, (i * 311) % cut); g.rotate(i); g.beginPath(); g.ellipse(0, 0, 20, 30, 0, 0, 7); g.moveTo(-2, -30); g.bezierCurveTo(13, -9, -13, 9, 2, 30); g.stroke(); g.restore(); }
    if (logo) g.drawImage(logo, x - 210, 54, 420, 420 * logo.height / logo.width);
    if (pic) { g.save(); g.beginPath(); g.arc(x, 432, 172, 0, 7); g.fillStyle = '#fffaf0'; g.fill(); g.clip(); var z = Math.max(344 / pic.width, 344 / pic.height); g.drawImage(pic, x - pic.width * z / 2, 432 - pic.height * z / 2, pic.width * z, pic.height * z); g.restore(); g.strokeStyle = '#e2bd6a'; g.lineWidth = 9; g.beginPath(); g.arc(x, 432, 172, 0, 7); g.stroke(); }
    g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = 'center'; var fit = function (s, y, size, w, f, col, max) { do g.font = w + ' ' + size + 'px ' + f; while (g.measureText(s).width > (max || W - 110) && (size -= 3) > 16); g.fillStyle = col; g.fillText(s, x, y); };
    fit(t('freeW'), rtl ? 718 : 740, rtl ? 100 : 124, 800, D, '#f0cf8c'); fit(item, rtl ? 830 : 822, 62, 600, D, '#fffaf0'); fit(t('winner') + ': ' + (/[A-Za-z]/.test(k.name) && rtl ? '\u2068' + k.name + '\u2069' : k.name), 906, 38, 600, U, 'rgba(255,250,240,.86)'); fit(t('until') + ' \u2066' + LG.date(k.until) + '\u2069', 958, 34, 600, U, 'rgba(255,250,240,.72)');
    g.setLineDash([4, 18]); g.lineCap = 'round'; g.strokeStyle = 'rgba(90,15,27,.5)'; g.lineWidth = 6; g.beginPath(); g.moveTo(nr + 26, cut); g.lineTo(W - nr - 26, cut); g.stroke(); g.setLineDash([]);
    var q = LG.qr(base + '/t/' + k.code, 400); g.imageSmoothingEnabled = false; g.drawImage(q, x - 205, cut + 30, 410, 410); g.imageSmoothingEnabled = true; g.direction = 'ltr'; fit(LG.code(k.code), cut + 486, 48, 700, '"Inter Tight"', '#2a1810'); g.direction = rtl ? 'rtl' : 'ltr'; fit(t(k.status === 'test' ? 'sTest' : 'once'), cut + 542, 36, 700, U, '#8c1f2f'); fit(t('showIt'), cut + 588, 30, 600, U, '#6b5347');
    if (k.status === 'test') { g.save(); g.translate(W - 118, 118); g.rotate(.78); g.fillStyle = '#e2bd6a'; g.fillRect(-300, -34, 600, 68); g.direction = rtl ? 'rtl' : 'ltr'; g.fillStyle = '#4a0d18'; g.font = '800 34px ' + U; g.fillText(rtl ? (LG.lang() === 'ar' ? 'تجربة' : 'تاقیکردنەوە') : 'TEST', 0, 12); g.restore(); } else if (k.status !== 'good') { g.fillStyle = 'rgba(255,250,240,.78)'; g.fillRect(0, cut + nr, W, H); g.save(); g.translate(x, cut + 250); g.rotate(-.2); g.strokeStyle = '#8c1f2f'; g.lineWidth = 12; g.strokeRect(-330, -90, 660, 180); g.direction = rtl ? 'rtl' : 'ltr'; g.font = '800 82px ' + U; while (g.measureText(t(k.status === 'used' ? 'sUsed' : 'sLate')).width > 600) g.font = '800 ' + (parseInt(g.font.slice(4)) - 4) + 'px ' + U; g.fillStyle = '#8c1f2f'; g.fillText(t(k.status === 'used' ? 'sUsed' : 'sLate'), 0, 28); g.restore(); }
    g.restore(); return c;
  };
  // the ticket with its buttons
  LG.ticketBox = async function (k, base) {
    var h = LG.h, c = await LG.ticket(k, base), blob = await new Promise(function (r) { c.toBlob(r, 'image/png'); }), url = URL.createObjectURL(blob), n = 'Lattela-' + k.code + '.png', file = null; try { file = new File([blob], n, { type: 'image/png' }); } catch (e) {}
    var can = file && navigator.canShare && navigator.canShare({ files: [file] }), good = k.status === 'good' || k.status === 'test';
    return h('div.tk', h('img.tk-i', { src: url, alt: t('freeI', LG.item(k.item)) + ', ' + k.code }), good ? h('div.tk-a', h('a.big', { href: url, download: n }, '@save'), can ? h('button.big.soft', { onclick: function () { navigator.share({ files: [file] }).catch(function () {}); } }, '@share') : null) : null, good ? h('p.small', '@hold') : null);
  };
})();
