/* Changes made in the Lattela admin panel. This file is written by the panel. */
window.LATTELA_EDITS={};
/* Applies the changes above to the page. Loaded at the end of <body>, so it runs
   after the page is parsed and before the page's own start-up code. */
(function () {
  var E = window.LATTELA_EDITS || {};
  var each = function (o, f) { if (o) Object.keys(o).forEach(function (k) { f(k, o[k]); }); };

  try {
    each(E.i18n, function (l, map) { if (I18N[l]) each(map, function (k, v) { I18N[l][k] = v; }); });
    each(E.contact, function (k, v) { CONTACT[k] = v; });
  } catch (e) {}

  (E.added || []).forEach(function (a) {
    var host = document.querySelector(a.parent);
    if (!host) return;
    var el = document.createElement('le-add');
    el.setAttribute('data-le', a.id);
    el.style.display = 'block';
    if (a.cls) el.className = a.cls;
    el.innerHTML = a.html;
    var after = a.after && document.querySelector(a.after);
    if (after && after.parentNode === host) host.insertBefore(el, after.nextSibling);
    else host.appendChild(el);
  });

  var q = function (s) { try { return document.querySelector(s); } catch (e) { return null; } };
  each(E.text, function (s, v) {
    var el = q(s);
    if (!el) return;
    el.innerHTML = v;
    if (el.dataset && el.dataset.count) {
      var n = parseFloat(el.textContent);
      if (!isNaN(n)) el.dataset.count = n;
    }
  });
  each(E.images, function (s, v) {
    var el = q(s);
    if (!el) return;
    el.removeAttribute('data-fb');
    if (v.src) { el.src = v.src; el.removeAttribute('srcset'); }
    if (v.alt != null) el.alt = v.alt;
  });
  each(E.links, function (s, v) { var el = q(s); if (el) el.setAttribute('href', v); });

  var rules = function (map) {
    var css = '';
    each(map, function (s, v) {
      var d = '';
      if (v.x || v.y) d += 'translate:' + (v.x || 0) + 'px ' + (v.y || 0) + 'px!important;';
      if (v.s && v.s !== 1) d += 'scale:' + v.s + '!important;';
      if (v.hide) d += window.LATTELA_EDITOR ? 'opacity:.28!important;outline:2px dashed #b4552d!important;' : 'display:none!important;';
      if (d) css += s + '{' + d + '}\n';
    });
    return css;
  };
  var layout = E.layout || {};
  var style = document.createElement('style');
  style.id = 'lattela-edits-style';
  style.textContent = '@media(min-width:761px){' + rules(layout.desktop) + '}\n@media(max-width:760px){' + rules(layout.phone) + '}';
  document.head.appendChild(style);
  window.LATTELA_LAYOUT_CSS = rules;
})();
