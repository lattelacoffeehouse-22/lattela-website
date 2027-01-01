/* Lattela support chat, the page /support (support.html).
   Talks to the Lattela support system (lattela-support.netlify.app) through /api/web/* on this
   site; vercel.json forwards those calls. Menu names: support-menu.js. Recommendations: support-brain.js. */
(function () {
  'use strict';
  var API = '/api/web/';
  var PHONE = '+9647707456060';
  var LINKS = { map: 'https://maps.app.goo.gl/hEnaUBjoh6w58guR9', insta: 'https://www.instagram.com/lattela.cafe/', full: 'https://menu.mynu.to/q/lattela/8187?printed=798173038946', call: 'tel:' + PHONE };
  var TYPING = 1000; // how long the typing dots show at least, in milliseconds
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  var T = {
    en: {
      home: 'Back to the website', support: 'Support',
      qMenu: 'What is on the menu?', qHours: 'When are you open, and where are you?', rMenu: 'Here is our menu:', rFrom: '{c}, from {p}', rAsk: 'Name a section or a drink and I will give you the prices.', rAlso: 'Our opening hours:', rTo: '{a} to {b}', delS: 'For smaller orders, call us and we will tell you the fee.',
      lang: 'Language',
      openTill: 'Open now, until {t}', opensAt: 'Closed now, opens at {t}', opensOn: 'Closed now, opens {d} at {t}',
      hello: 'Hi, what can we get you?', lead: 'Ask us anything in English, Kurdish or Arabic.',
      hi: 'Hello, I\'m Peri, Lattela Coffee House\'s AI, ask me anything.',
      who: 'I\'m Peri, the AI assistant of Lattela Coffee House. Ask me about drinks, prices, opening hours or delivery. To talk to our team, press "Ask for a person".',
      tMenu: 'See the menu and prices', tHours: 'Opening hours and location', tDel: 'How does delivery work?', tPick: 'Help me choose a drink',
      qDel: 'Do you deliver, and how much does it cost?', qPick: 'Can you help me choose a drink? What do you recommend?',
      ph: 'Write a message', send: 'Send message', ai: 'Peri (AI)', team: 'Lattela team', aiNote: 'Peri is an AI assistant',
      teamNote: 'You are chatting with our team', human: 'Ask for a person', fresh: 'New chat', sure: 'Clear this chat?', typing: 'Writing a reply',
      pending: 'We got your message. Someone from our team will answer here.', today: 'Today',
      fail: 'Not sent.', retry: 'Try again', busy: 'Too many messages right now. Wait a minute, or call us.', hfail: 'We could not reach the team. Try again, or call us.',
      call: 'Call us', map: 'Directions', insta: 'Instagram', full: 'See the menu',
      addr: 'Ri3aya, Slemani, near Italia Ice Cream. Free parking.',
      delT: 'We deliver in Slemani. Order by phone or on Instagram.', delF: 'Free delivery for orders over 15,000 IQD.',
      payT: 'Cash, card or wallet.', iqd: 'IQD', days: DAYS
    },
    ku: {
      home: 'گەڕانەوە بۆ ماڵپەڕ', support: 'پاڵپشتی',
      qMenu: 'مینیوەکەتان چی تێدایە؟', qHours: 'کەی کراوەن و لە کوێن؟', rMenu: 'ئەمە مینیوەکەمانە:', rFrom: '{c}، لە {p}ەوە', rAsk: 'ناوی بەشێک یان خواردنەوەیەک بنووسە، نرخەکانت پێ دەڵێم.', rAlso: 'کاتەکانی کارکردنمان:', rTo: '{a} تا {b}', delS: 'بۆ داواکاری کەمتر، تەلەفۆنمان بۆ بکە تا نرخی گەیاندنت پێ بڵێین.',
      lang: 'زمان',
      openTill: 'ئێستا کراوەیە تا {t}', opensAt: 'ئێستا داخراوە، {t} دەکرێتەوە', opensOn: 'ئێستا داخراوە، {d} {t} دەکرێتەوە',
      hello: 'سڵاو، چیت بۆ ئامادە بکەین؟', lead: 'بە کوردی، عەرەبی یان ئینگلیزی هەرچیت دەوێت بپرسە.',
      hi: 'سڵاو، من پەریم، یاریدەدەری AI لە کافێی لاتێلا، هەرچیت دەوێت لێم بپرسە.',
      who: 'من پەریم، یاریدەدەری AI لە کافێی لاتێلا. دەربارەی خواردنەوە، نرخ، کاتی کارکردن یان گەیاندن لێم بپرسە. بۆ قسەکردن لەگەڵ تیمەکەمان، «قسە لەگەڵ کارمەند» دابگرە.',
      tMenu: 'مینیو و نرخەکان ببینە', tHours: 'کاتی کارکردن و ناونیشان', tDel: 'گەیاندن چۆنە؟', tPick: 'یارمەتیم بدە خواردنەوەیەک هەڵبژێرم',
      qDel: 'گەیاندنتان هەیە و نرخەکەی چەندە؟', qPick: 'دەتوانیت یارمەتیم بدەیت خواردنەوەیەک هەڵبژێرم؟ چی پێشنیار دەکەیت؟',
      ph: 'نامەیەک بنووسە', send: 'ناردنی نامە', ai: 'پەری (AI)', team: 'تیمی لاتێلا', aiNote: 'پەری، یاریدەدەری AI، وەڵام دەداتەوە',
      teamNote: 'لەگەڵ تیمەکەمان قسە دەکەیت', human: 'قسە لەگەڵ کارمەند', fresh: 'چاتی نوێ', sure: 'ئەم چاتە بسڕدرێتەوە؟', typing: 'وەڵام دەنووسێت',
      pending: 'نامەکەتمان پێگەیشت. کەسێک لە تیمەکەمان لێرە وەڵامت دەداتەوە.', today: 'ئەمڕۆ',
      fail: 'نەنێردرا.', retry: 'دووبارە هەوڵ بدە', busy: 'ئێستا نامەی زۆر نێردراوە. خولەکێک چاوەڕێ بکە، یان پەیوەندیمان پێوە بکە.', hfail: 'نەمانتوانی پەیوەندی بە تیمەکەوە بکەین. دووبارە هەوڵ بدە، یان تەلەفۆنمان بۆ بکە.',
      call: 'تەلەفۆن بکە', map: 'ڕێگا', insta: 'ئینستاگرام', full: 'مینیو ببینە',
      addr: 'ڕیعایە، سلێمانی، نزیک ئایس کرێمی ئیتاڵیا. پارکینگ بەخۆڕاییە.',
      delT: 'لەناو سلێمانی دەگەیەنین. بە تەلەفۆن یان لە ئینستاگرام داوا بکە.', delF: 'گەیاندن بەخۆڕاییە بۆ داواکاری سەروو 15,000 دینار.',
      payT: 'کاش، کارت یان واڵێت.', iqd: 'دینار', days: ['یەکشەممە', 'دووشەممە', 'سێشەممە', 'چوارشەممە', 'پێنجشەممە', 'هەینی', 'شەممە']
    },
    ar: {
      home: 'العودة إلى الموقع', support: 'الدعم',
      qMenu: 'ماذا يوجد في القائمة؟', qHours: 'متى تفتحون وأين موقعكم؟', rMenu: 'هذه قائمتنا:', rFrom: '{c}، من {p}', rAsk: 'اكتب اسم قسم أو مشروب وسأعطيك الأسعار.', rAlso: 'أوقات العمل:', rTo: '{a} إلى {b}', delS: 'للطلبات الأقل، اتصل بنا لنخبرك بسعر التوصيل.',
      lang: 'اللغة',
      openTill: 'مفتوح الآن حتى {t}', opensAt: 'مغلق الآن، نفتح {t}', opensOn: 'مغلق الآن، نفتح {d} {t}',
      hello: 'أهلاً، ماذا نحضّر لك؟', lead: 'اسألنا ما تشاء بالعربية أو الكردية أو الإنجليزية.',
      hi: 'مرحباً، أنا بيري، الذكاء الاصطناعي لمقهى لاتيلا، اسألني عن أي شيء.',
      who: 'أنا بيري، الذكاء الاصطناعي لمقهى لاتيلا. اسألني عن المشروبات أو الأسعار أو أوقات العمل أو التوصيل. للتحدث مع فريقنا، اضغط «تحدث مع موظف».',
      tMenu: 'القائمة والأسعار', tHours: 'أوقات العمل والموقع', tDel: 'كيف يعمل التوصيل؟', tPick: 'ساعدني في اختيار مشروب',
      qDel: 'هل لديكم توصيل وكم سعره؟', qPick: 'هل يمكنك مساعدتي في اختيار مشروب؟ بماذا تنصحني؟',
      ph: 'اكتب رسالة', send: 'إرسال الرسالة', ai: 'بيري (AI)', team: 'فريق لاتيلا', aiNote: 'بيري مساعد ذكاء اصطناعي',
      teamNote: 'أنت تتحدث مع فريقنا', human: 'تحدث مع موظف', fresh: 'محادثة جديدة', sure: 'حذف هذه المحادثة؟', typing: 'يكتب رداً',
      pending: 'وصلتنا رسالتك. سيرد عليك أحد أعضاء فريقنا هنا.', today: 'اليوم',
      fail: 'لم تُرسل.', retry: 'حاول مجدداً', busy: 'رسائل كثيرة الآن. انتظر دقيقة أو اتصل بنا.', hfail: 'تعذر الوصول إلى الفريق. حاول مجدداً أو اتصل بنا.',
      call: 'اتصل بنا', map: 'الاتجاهات', insta: 'إنستغرام', full: 'شاهد القائمة',
      addr: 'الرعاية، السليمانية، قرب آيس كريم إيطاليا. موقف سيارات مجاني.',
      delT: 'نوصل داخل السليمانية. اطلب بالهاتف أو عبر إنستغرام.', delF: 'توصيل مجاني للطلبات فوق 15,000 دينار.',
      payT: 'نقداً أو بالبطاقة أو بالمحفظة.', iqd: 'دينار', days: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
    }
  };
  var IC = {
    go: '<path d="M9 5l7 7-7 7"/>', send: '<path d="M4 12l16-7-5 15-3.5-6.5z"/><path d="M11.5 13.5L20 5"/>',
    menu: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v2.5M12 3v2.5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/>',
    star: '<path d="M12 3.5l2 6.5 6.5 2-6.5 2-2 6.5-2-6.5-6.5-2 6.5-2z"/>', pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    insta: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.6 7.4h.01"/>'
  };

  var html = document.documentElement;
  var box = document.getElementById('chatBox');
  if (!box) return;

  /* ---------- small helpers ---------- */
  var lang = function () { return html.lang === 'ckb' ? 'ku' : html.lang === 'ar' ? 'ar' : 'en'; };
  var t = function (k, v, l) { var s = T[l || lang()][k]; if (v) Object.keys(v).forEach(function (n) { s = s.replace('{' + n + '}', function () { return v[n]; }); }); return s; };
  var svg = function (n, cls) { return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + '>' + IC[n] + '</svg>'; };
  function el(tag, cls, kids) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (tag === 'button') e.type = 'button';
    [].concat(kids == null ? [] : kids).forEach(function (k) { e.append(k); });
    return e;
  }
  function icon(n, cls) { var d = document.createElement('div'); d.innerHTML = svg(n, cls); return d.firstChild; }
  // the chat keeps nothing between visits; these are left from earlier versions
  try { ['lattela_visitor_token', 'lattela_chat_shown'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
  var store = { get: function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  /* ---------- state ---------- */
  var S = { msgs: [], mode: 'ai', sending: false, pending: false, note: '', loaded: false, catalog: null, clear: false, handing: false, gen: 0, last: null };
  var token = '', bg = Promise.resolve(), bgBusy = 0;
  var shown = {}; // instant answers by message id

  function call(path, body) {
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 45000);
    var h = {};
    if (body) h['Content-Type'] = 'application/json';
    if (token) h['x-visitor-token'] = token;
    // no cookies: the support system puts the visitor in one, and the next visit would continue the old chat.
    // Inside one visit the token in the header is enough.
    return fetch(API + path, { method: body ? 'POST' : 'GET', headers: h, cache: 'no-store', credentials: 'omit', signal: ctl.signal, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var e = new Error('http'); e.status = r.status; throw e; }
          if (j.visitorToken) { token = j.visitorToken; }
          return j;
        });
      }).finally(function () { clearTimeout(timer); });
  }

  /* ---------- frame ---------- */
  box.innerHTML =
    '<div class="sc-head"><div class="sc-bar"><a class="sc-logo" href="/"><img src="/logo-light.png" alt="Lattela Coffee House" width="121" height="48"></a>' +
    '<div class="sc-langs" role="group"><button type="button" data-l="en" lang="en">EN</button><button type="button" data-l="ku" lang="ckb">کوردی</button><button type="button" data-l="ar" lang="ar">عربي</button></div>' +
    '</div>' +
    '</div>' +
    '<div class="sc-pane"><div class="sc-scroll"><div class="sc-log" role="log" aria-live="polite"></div></div>' +
    '<div class="sc-foot"><form class="sc-form"><textarea rows="1" maxlength="1000" dir="auto" enterkeyhint="send"></textarea><button type="submit" class="sc-send" disabled>' + svg('send', 'sc-flip') + '</button></form>' +
    '<div class="sc-under"><span></span><div><button type="button" data-human></button><button type="button" data-fresh></button></div></div></div></div>';
  var $ = function (s) { return box.querySelector(s); }, $$ = function (s) { return [].slice.call(box.querySelectorAll(s)); };
  var log = $('.sc-log'), chatScroll = $('.sc-scroll'), form = $('.sc-form'), field = $('textarea'), send = $('.sc-send');
  var human = $('[data-human]'), fresh = $('[data-fresh]');

  /* ---------- opening hours (Slemani time, UTC+3 all year) ---------- */
  function week() {
    var w = S.catalog && S.catalog.hours && S.catalog.hours.weekly, out = {};
    if (!w) return null;
    w.forEach(function (line) {
      var d = DAYS.indexOf(line.split(':')[0]), m = line.match(/\((\d\d):(\d\d)\).*\((\d\d):(\d\d)\)/);
      if (d >= 0) out[d] = m ? { from: m[1] + ':' + m[2], to: m[3] + ':' + m[4], a: +m[1] * 60 + +m[2], b: +m[3] * 60 + +m[4] } : null;
    });
    return out;
  }
  function now() { var d = new Date(Date.now() + 108e5); return { day: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; }
  function state(l) {
    var w = week(), n = now(), h, i;
    if (!w) return null;
    h = w[n.day];
    if (h && n.min >= h.a && n.min < h.b) return { open: true, text: t('openTill', { t: h.to }, l) };
    if (h && n.min < h.a) return { open: false, text: t('opensAt', { t: h.from }, l) };
    for (i = 1; i < 8; i++) { h = w[(n.day + i) % 7]; if (h) return { open: false, text: t('opensOn', { d: t('days', null, l)[(n.day + i) % 7], t: h.from }, l) }; }
    return null;
  }

  /* ---------- messages ---------- */
  // The support system repeats a greeting and an "I'm an AI" line in the text. The chat shows
  // both in fixed places (welcome, and the AI label above and below the messages).
  var BOILER = [/^hi, thank you for contacting us!?$/i, /^سڵاو، سوپاس بۆ پەیوەندیکردنت بە ئێمەوە!?$/, /^مرحباً، شكراً لتواصلك معنا!?$/,
    /^i['’]m an ai assistant\. a human team member is available if you need one\.?$/i, /^من یاریدەدەرێکی زیرەکی دەستکردم\. ئەگەر پێویستت بوو، یەکێک لە تیمەکەمان ئامادەیە\.?$/, /^أنا مساعد ذكاء اصطناعي، ويمكنك التحدث مع أحد أعضاء فريقنا متى احتجت\.?$/];
  function clean(m) {
    if (m.sender !== 'ai') return m.body;
    if (shown[m.id]) return shown[m.id];
    var s = m.body.split(/\n{2,}/).filter(function (p) { p = p.trim(); return p && !BOILER.some(function (r) { return r.test(p); }); }).join('\n\n');
    return s || m.body;
  }
  var RICH = /(https?:\/\/[^\s<>()،]+[^\s<>()،.,!?؟])|(@lattela(?:\.\w+)+)|(\b0770[ -]?745[ -]?6060\b)|([\w.+-]+@[\w-]+\.[a-z]{2,})|((?:\d{1,3}(?:,\d{3})*|[٠-٩]{1,3}(?:[,٬،][٠-٩]{3})+)\s*(?:IQD|دینار(?:ەوە|ە|ی)?|دينار))/gi;
  function rich(text) {
    var f = document.createDocumentFragment(), i = 0;
    text.replace(RICH, function (all, url, at, phone, mail, price, pos) {
      f.append(text.slice(i, pos)); i = pos + all.length;
      if (price) { f.append(el('b', '', all)); return all; }
      var a = el('a', '', el('bdi', '', url ? all.replace(/^https?:\/\/(www\.)?/, '').split(/[?]/)[0].replace(/\/$/, '') : all));
      a.href = url ? all : phone ? LINKS.call : mail ? 'mailto:' + all : /coffee/i.test(all) ? 'https://www.tiktok.com/@lattela.coffee.house' : LINKS.insta;
      if (!phone && !mail) { a.target = '_blank'; a.rel = 'noopener'; }
      f.append(a);
      return all;
    });
    f.append(text.slice(i));
    return f;
  }
  // a list of dishes: one row each, the description small below it
  function rows(text) { return text.split('\n').map(function (x) { return el('div', x.charAt(0) === '\u200b' ? 'sc-why' : x ? 'sc-row' : 'sc-gap', rich(x.replace('\u200b', ''))); }); }
  function act(k, label, fn) {
    var a = el(fn ? 'button' : 'a', 'sc-act', [icon(k === 'full' ? 'menu' : k === 'map' ? 'pin' : k), label || t(k)]);
    if (fn) a.addEventListener('click', fn); else { a.href = LINKS[k]; if (k !== 'call') { a.target = '_blank'; a.rel = 'noopener'; } }
    return a;
  }
  function actions(text) {
    var out = [];
    if (/ri3aya|maps\.app|ڕیعایە|الرعاية/i.test(text)) out.push(act('map'));
    if (/0770|by phone|تەلەفۆن|بالهاتف/i.test(text)) out.push(act('call'));
    if (/@lattela\.cafe|instagram|ئینستاگرام|إنستغرام/i.test(text)) out.push(act('insta'));
    if (!out.length && /\d,\d{3}|[٠-٩][,٬،][٠-٩]{3}|mynu\.to/.test(text)) out.push(act('full'));
    return out;
  }
  function time(iso) { var d = new Date(iso), p = function (n) { return (n < 10 ? '0' : '') + n; }; return isNaN(d) ? '' : p(d.getHours()) + ':' + p(d.getMinutes()); }
  function dayName(iso) {
    var d = new Date(iso);
    if (d.toDateString() === new Date().toDateString()) return t('today');
    return t('days')[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
  }
  var kind = function (m) { return m.direction === 'in' ? 'me' : m.sender === 'staff' ? 'team' : m.sender === 'system' ? 'sys' : 'ai'; };

  // the AI's hello: above the questions, then the first message of every chat
  function hi() { var p = el('span', 'sc-peri', [1, 2, 3, 4, 5, 6].map(function () { return el('i'); })); p.setAttribute('aria-hidden', 'true'); return el('div', 'sc-m ai first last sc-hi', [p, el('div', 'sc-b', t('hi'))]); }
  function welcome() {
    var topic = function (ic, k, fn) { var b = el('button', 'sc-topic', [icon(ic), el('span', '', t(k)), icon('go', 'sc-flip')]); b.addEventListener('click', fn); return b; };
    var cups = el('div', 'sc-cups');
    ['shake-strawberry', 'cat-hot-coffee', 'cat-dessert', 'shake-pistachio'].forEach(function (n) { var i = el('i'); i.style.backgroundImage = 'url(/xmas/' + n + '.webp)'; cups.append(i); });
    cups.setAttribute('aria-hidden', 'true');
    log.append(el('div', 'sc-photo', [cups, el('h1', '', t('hello')), el('p', '', t('lead'))]), el('div', 'sc-topics', [hi(),
      topic('menu', 'tMenu', function () { say(t('qMenu')); }), topic('star', 'tPick', function () { say(t('qPick')); }),
      topic('bag', 'tDel', function () { say(t('qDel')); }), topic('clock', 'tHours', function () { say(t('qHours')); })]));
  }
  // buttons under Peri's own answers: tap instead of typing
  function chips(m) { return m.chips.map(function (c) { var b = el('button', 'sc-chip', c); b.addEventListener('click', function () { say(c, m.lang); }); return b; }); }
  function person() { return [act('star', t('human'), function () { human.click(); }), act('call')]; }
  var drawn = {};
  function toEnd() { // show the newest message; when it is longer than the view, start at the question
    var mine = log.querySelectorAll('.sc-m.me'), m = mine[mine.length - 1], end = chatScroll.scrollHeight - chatScroll.clientHeight;
    chatScroll.scrollTop = m ? Math.min(end, m.offsetTop - log.offsetTop - 12) : end;
    if (S.mode === 'human' || S.sending) chatScroll.scrollTop = end;
  }
  function draw(stay) {
    var near = chatScroll.scrollHeight - chatScroll.scrollTop - chatScroll.clientHeight < 90;
    log.textContent = '';
    box.classList.toggle('start', !S.msgs.length && !S.sending);
    if (!S.msgs.length && !S.sending) welcome();
    var lastOut = -1, day = '';
    S.msgs.forEach(function (m, i) { if (m.direction !== 'in') lastOut = i; });
    S.msgs.forEach(function (m, i) {
      var k = kind(m), prev = S.msgs[i - 1], next = S.msgs[i + 1], d = dayName(m.created_at), newDay = d !== day;
      if (newDay) { log.append(el('div', 'sc-day', d)); day = d; }
      if (!i) log.append(hi());
      var first = newDay || !prev || kind(prev) !== k, last = !next || kind(next) !== k, text = clean(m);
      var row = el('div', 'sc-m ' + k + (first ? ' first' : '') + (last ? ' last' : ''));
      if (!drawn[m.id]) { drawn[m.id] = 1; if (S.loaded) row.classList.add('sc-new'); }
      if (first && k !== 'me') row.append(el('div', 'sc-who ' + k, t(k === 'ai' ? 'ai' : 'team')));
      row.append(el('div', 'sc-b', m.chips ? rows(text) : rich(text)));
      if (m.failed) {
        var r = el('button', '', t('retry')); r.addEventListener('click', function () { S.msgs = S.msgs.filter(function (x) { return x !== m; }); say(m.body); });
        row.append(el('div', 'sc-fail', [m.failed === 429 ? t('busy') : t('fail'), ' ', r]));
      } else if (last) row.append(el('div', 'sc-t', time(m.created_at)));
      if (i === lastOut && i === S.msgs.length - 1) { var a = m.chips ? chips(m) : m.person ? person() : actions(text); if (a.length) row.append(el('div', 'sc-acts', a)); }
      log.append(row);
    });
    if (S.sending) {
      var dots = el('div', 'sc-dots', [el('i'), el('i'), el('i')]), wait = el('div', 'sc-m ai first last', [el('div', 'sc-who', t(S.mode === 'human' ? 'team' : 'ai')), el('div', 'sc-b', dots)]);
      dots.setAttribute('role', 'img'); dots.setAttribute('aria-label', t('typing'));
      if (S.mode !== 'human') log.append(wait);
    }
    if (S.pending) log.append(el('div', 'sc-note', t('pending')));
    if (S.note) log.append(el('div', 'sc-note', [t(S.note), el('div', 'sc-acts', act('call'))]));
    $('.sc-under span').textContent = t(S.mode === 'human' ? 'teamNote' : 'aiNote');
    human.hidden = S.mode === 'human'; human.disabled = S.handing;
    fresh.hidden = !S.msgs.length || S.sending;
    fresh.textContent = t(S.clear ? 'sure' : 'fresh');
    if (!S.msgs.length && !S.sending) chatScroll.scrollTop = 0;
    else if (!stay || near) toEnd();
  }

  function add(sender, id, body) { var m = { id: id, direction: 'out', sender: sender, body: body, created_at: new Date().toISOString() }; S.msgs.push(m); return m; }
  function done(gen) {
    if (gen !== S.gen) return;
    S.sending = false; grow(); draw();
  }
  function say(text, l) {
    text = (text || '').trim();
    if (!text || S.sending) return;
    var gen = S.gen, m = { id: 'me-' + Date.now(), direction: 'in', sender: 'customer', body: text, created_at: new Date().toISOString() };
    S.msgs.push(m); S.sending = true; S.pending = false; S.note = ''; S.clear = false; S.loaded = true;
    grow(); draw();
    var post = function () { return call('chat', { businessSlug: 'lattela', message: text }); };
    // Hours, address, delivery, payment, menu and prices are answered here at once from the live data.
    // The question still goes to the support system, so the team inbox and the AI know the conversation.
    // Who Peri is needs no data. The rest waits for the menu data a little: that is quicker than asking the AI.
    var who = WHO.test(text) && text.length < 60, after = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    // the typing dots show for a moment before every answer, also when the answer is ready at once
    Promise.all([Promise.race([who || loadCatalog(), after(4000)]), after(TYPING)]).then(function () {
      if (gen !== S.gen) return;
      l = l || tongue(text);
      var mine = S.mode === 'ai' && (who || S.catalog) ? answer(text, l) || think(text, l) : null;
      if (mine) {
        var ans = mine.text || mine, a = add('ai', 'now-' + Date.now(), ans);
        a.chips = mine.chips; a.person = mine.person; a.lang = l;
        if (mine.last) S.last = mine.last;
        done(gen); bgBusy++;
        bg = bg.then(post).catch(post).then(function (j) {
          if (gen !== S.gen) return;
          S.mode = j.mode === 'human' ? 'human' : 'ai'; S.pending = !!j.pendingHuman;
          if (j.messageId) {
            a.id = j.messageId; shown[a.id] = ans; drawn[a.id] = 1;
          }
          if (S.mode === 'human' || S.pending) draw(true);
        }).catch(function () {}).then(function () { bgBusy--; });
        return;
      }
      return bg.then(function () { if (gen === S.gen) return post(); }).then(function (j) {
        if (gen !== S.gen) return;
        S.mode = j.mode === 'human' ? 'human' : 'ai';
        S.last = null;
        if (j.reply) add('ai', j.messageId || 'ai-' + Date.now(), j.reply);
        else if (j.pendingHuman) S.pending = true;
        else if (S.mode === 'ai') add('ai', 'lost-' + Date.now(), BRAIN.lost(l)).person = true; // the AI sometimes returns nothing
      }).catch(function (e) { m.failed = e.status || 1; }).then(function () { done(gen); });
    });
  }
  function sync() {
    if (S.sending || S.handing || bgBusy || !token) return Promise.resolve();
    var gen = S.gen, before = S.msgs.length;
    return call('chat?business=lattela').then(function (j) {
      // skip the answer if something was sent or cleared while it was on its way
      if (gen !== S.gen || S.sending || S.handing || bgBusy || S.msgs.length !== before || S.msgs.some(function (m) { return m.failed; })) return;
      var list = j.messages || [], last = list[list.length - 1], mine = S.msgs[S.msgs.length - 1];
      S.mode = j.mode === 'human' ? 'human' : 'ai';
      if (list.length === S.msgs.length && (!last || last.id === mine.id)) return;
      if (last && last.direction === 'out') S.pending = false;
      S.msgs = list;
      draw(S.loaded);
    }).catch(function () {});
  }
  human.addEventListener('click', function () {
    if (S.handing || S.mode === 'human' || S.sending) return;
    S.handing = true; S.note = ''; human.disabled = true;
    bg.then(function () { return call('handoff', { businessSlug: 'lattela', lang: { en: 'en', ku: 'ckb', ar: 'ar' }[lang()] }); }).then(function (j) {
      S.mode = 'human'; S.loaded = true;
      if (j.reply) S.msgs.push({ id: j.messageId || 'sys-' + Date.now(), direction: 'out', sender: 'system', body: j.reply, created_at: new Date().toISOString() });
    }).catch(function () { S.note = 'hfail'; }).finally(function () { S.handing = false; draw(); });
  });
  var clearT;
  fresh.addEventListener('click', function () {
    clearTimeout(clearT);
    if (!S.clear) { S.clear = true; fresh.textContent = t('sure'); clearT = setTimeout(function () { S.clear = false; fresh.textContent = t('fresh'); }, 4000); return; }
    S.gen++; S.msgs = []; S.mode = 'ai'; S.pending = S.clear = false; S.note = ''; S.last = null;
    bg = bg.then(function () { return call('reset', { businessSlug: 'lattela' }); }).catch(function () {}).then(function () { token = ''; });
    draw(); field.focus();
  });
  function grow() { field.style.height = ''; if (field.value) field.style.height = Math.min(120, field.scrollHeight) + 'px'; send.disabled = S.sending || !field.value.trim(); }
  field.addEventListener('input', grow);
  field.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', function (e) { e.preventDefault(); var v = field.value; if (S.sending || !v.trim()) return; field.value = ''; say(v); });

  /* ---------- instant answers ---------- */
  var M = window.LATTELA_MENU || { cats: [], items: {} };
  var norm = function (x) { return ' ' + x.toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' '; };
  var words = function (x) { var o = {}; norm(x).trim().split(' ').forEach(function (w) { o[w] = 1; }); return o; };
  // the only words allowed around a dish or section name; anything else is left to the AI
  var PLAIN = words('how much is are an a the price prices of for what whats s which do does you your have got cost costs and or please hi hello hey kind kinds type types show me list all see there any ' +
    'نرخی نرخ نرخەکانی نرخەکان نرخەکەی چەندە چەند بە و یان تکایە سڵاو چی چیتان هەیە هەیەتان کێکی جۆری کام پیشان بدە لیستی ' +
    'سعر أسعار السعر بكم كم و أو من فضلك مرحبا هلو شنو ما هي هو ماذا عندكم لديكم يوجد ثمن أنواع اعرض لي');
  var SECTIONS = [
    [['Milkshakes'], 'milkshakes?|ميلك شەيك\\S*|ميلك شيك'], [['Sandwiches', 'Cold Sandwiches'], 'sandwich(?:es)?|ساندويچ\\S*|(?:ال)?ساندوي[تش]ش?\\S*'],
    [['Cakes'], 'cakes?|desserts?|pastry|pastries|sweets|كێك\\S*|شيريني\\S*|(?:ال)?كيك|(?:ال)?حلويات'], [['Pizza Slices'], 'pizzas?|پيتزا\\S*|(?:ال)?بيتزا'],
    [['Mocktails'], 'mocktails?|مۆكتێل\\S*|(?:ال)?موكتيل'], [['Ice Teas'], 'iced? teas?|چاي سارد\\S*|(?:ال)?شاي (?:ال)?مثلج'],
    [['Lattela Snacks'], 'snacks?|سناك\\S*'], [['Coffee Section', 'Signature Lattes'], 'coffees?|قاوە\\S*|(?:ال)?قهوه']
  ];
  var MENU = '(?:the )?menu|مينيو\\S*|(?:ال)?منيو|(?:ال)?قائمه|في القائمه';
  // questions that need a real answer, not a fact card
  var DEEP = /\b(my|order(ed|s)?|late|job|jobs|work|hire|hiring|position|recommend|suggest|best|book|booking|reserve|event|wifi|holiday|christmas|new year|eid|ramadan|refund|problem|wrong|why|kuber|can i|could)\b|كار دە|وەزيفە|داواكاريي?ەكەم|جەژن|سەري سال|حجز|وظيف|طلبي|عيد|رمضان|راس السنه|مشكله|تنصح|پێشنيار|كێشە/;
  var FACTS = [
    ['loc', /\b(where (are|is|r)|located|location|address|directions?|parking)\b|لە كوێ|كوێيە|شوێن|ناونيشان|پاركينگ| وين | اين | واين |موقعكم|عنوان|مكانكم|موقف سيارات/],
    ['hours', /\b(open|opening|close|closing|hours)\b|كراوە|دەكرێنەوە|دادەخ|كاتي كار|تفتحون|مفتوح|تغلق|تسكرون|ساعات العمل|اوقات العمل|دوام/],
    ['del', /\bdeliver(y|ies)?\b|گەياندن|توصيل|توصلون/],
    ['pay', /\b(payment|pay (by|with)|accept cards?|cash)\b|پارەدان|كارتي بانك| الدفع|بطاقه/]
  ];
  var price = function (p, l) { return Number(p).toLocaleString('en-US') + ' ' + t('iqd', null, l); };
  function only(q, l) { return q.trim().split(/\s+/).every(function (w) { return !w || PLAIN[w]; }); }
  function dishes(l) {
    var L = { en: 0, ku: 1, ar: 2 }[l];
    return S.catalog.items.filter(function (i) { return (i.kind === 'menu_item' || i.kind === 'product') && i.price != null && !/Available:\s*No/i.test(i.content); }).map(function (i) {
      var c = M.items[i.title], raw = (i.content.match(/Names:\s*([^\n]+)/) || [])[1] || '';
      // milkshakes and pizza are saved as "Vanilla", "Chicken": too short to match on their own
      var names = [i.title].concat(/ - /.test(i.title) ? [] : raw.split('|'), c ? c.slice(0, 3) : [], (M.also || {})[i.title] || []).map(function (x) { return norm(x).trim(); }).filter(function (x) { return x.length > 1; });
      return { title: i.title, en: c ? c[0] : i.title, desc: c && c[L + 3] || '', enDesc: c && c[3] || '', name: c ? c[L] : i.title, price: i.price, cat: ((i.content.match(/Category:\s*([^\n/]+)/) || [])[1] || '').trim(), names: names };
    });
  }
  function hoursText(l) {
    var w = week(), d = t('days', null, l), runs = [], st = state(l);
    if (!w) return '';
    [6, 0, 1, 2, 3, 4, 5].forEach(function (k) {
      if (!w[k]) return;
      var r = runs[runs.length - 1], h = '\u2066' + w[k].from + '\u00a0–\u00a0' + w[k].to + '\u2069';
      if (r && r.h === h) r.b = k; else runs.push({ a: k, b: k, h: h });
    });
    return (st ? st.text + '.\n' : '') + runs.map(function (r) { return (r.a === r.b ? d[r.a] : t('rTo', { a: d[r.a], b: d[r.b] }, l)) + ': ' + r.h; }).join('\n');
  }
  // "who are you?", "what is your name?", "are you a real person?"
  var WHO = /\b(who (are|r) (you|u)|what('?s| is) (your|ur) name|are (you|u) (an? )?(ai|bot|robot|human|real|person)|who is peri)\b|ناوت چی|تۆ کێی|ڕۆبۆتی|اسمك|من [أا]نت|هل [أا]نت (روبوت|إنسان|انسان)/i;
  // the language of a message; Kurdish words without a Kurdish letter follow the language of the page
  function tongue(x) { return !/[\u0600-\u06ff]/.test(x) ? 'en' : /[ەێۆڕڵیکڤگپچژ]/.test(x) || (lang() === 'ku' && !/[ةإأآىذضظ]|(^|\s)ال/.test(x)) ? 'ku' : 'ar'; }
  var BRAIN = window.LATTELA_BRAIN || Object.assign(function () { return null; }, { fix: function (x) { return x; }, lost: function (l) { return t('fail', null, l); } });
  // recommendations, pairings and budgets
  function think(text, l) { return BRAIN(BRAIN.fix(text), l, { dishes: dishes(l), items: S.catalog.items, last: S.last }); }
  function answer(text, l) {
    if (text.length < 60 && WHO.test(text)) return t('who', null, l);
    var q = norm(BRAIN.fix(text)), all = dishes(l), i;
    if (text.length > 90 || DEEP.test(q)) return '';
    // a dish: "How much is an iced latte?"
    var hits = [], rest = q, names = [];
    all.forEach(function (d) { d.names.forEach(function (n) { names.push([n, d]); }); });
    names.sort(function (a, b) { return b[0].length - a[0].length || (norm(b[1].name).trim() === b[0]) - (norm(a[1].name).trim() === a[0]); }).forEach(function (n) {
      var r = new RegExp(' (?:و?بال|وال|ال|و)?' + n[0] + (/[a-z]/.test(n[0]) ? 's?' : '') + '(?= )');
      if (r.test(rest)) { rest = rest.replace(r, ' '); n[1].hit = 1; hits.push(n[1]); }
    });
    if (hits.length && hits.length < 6 && only(rest)) {
      var twice = hits.some(function (h) { return all.some(function (d) { return d !== h && d.name === h.name && d.price !== h.price; }); });
      if (twice) return '';
      return hits.map(function (h) { return h.name + ': ' + price(h.price, l); }).join('\n');
    }
    var is = function (words) { var r = new RegExp(' (?:' + words + ')(?= )', 'g'); return r.test(q) && only(q.replace(r, ' ').replace(/ (on|in|ي|چي تێدايە|تێدايە) /g, ' ')); };
    // the menu, or one section of it
    if (is(MENU)) {
      i = { en: 1, ku: 2, ar: 3 }[l];
      return t('rMenu', null, l) + '\n' + M.cats.map(function (c) {
        var p = all.filter(function (d) { return d.cat === c[0]; }).map(function (d) { return d.price; });
        return p.length ? t('rFrom', { c: c[i], p: price(Math.min.apply(null, p), l) }, l) : '';
      }).filter(Boolean).join('\n') + '\n\n' + t('rAsk', null, l);
    }
    for (i = 0; i < SECTIONS.length; i++) if (is(SECTIONS[i][1])) {
      var list = all.filter(function (d) { return SECTIONS[i][0].indexOf(d.cat) >= 0; });
      if (list.length) return list.map(function (d) { return d.name + ': ' + price(d.price, l); }).join('\n');
    }
    // hours, address, delivery, payment
    var f = FACTS.filter(function (x) { return x[1].test(q); }).map(function (x) { return x[0]; });
    if (!f.length || f.length > 2) return '';
    var out = f.map(function (k) { return k === 'loc' ? t('addr', null, l) : k === 'hours' ? hoursText(l) : k === 'pay' ? t('payT', null, l) : t('delT', null, l) + ' ' + t('delF', null, l) + ' ' + t('delS', null, l); });
    return out.every(Boolean) ? out.join('\n\n') : '';
  }
  var loading;
  function loadCatalog() {
    var early = window.LATTELA_CATALOG; window.LATTELA_CATALOG = null;
    return loading = loading || (early || call('catalog?business=lattela')).then(function (j) { S.catalog = j; }).catch(function () { loading = null; });
  }


  /* ---------- language ---------- */
  $$('.sc-langs button').forEach(function (b) { b.addEventListener('click', function () { store.set('lattela-lang', b.dataset.l); html.dir = b.dataset.l === 'en' ? 'ltr' : 'rtl'; html.lang = b.dataset.l === 'ku' ? 'ckb' : b.dataset.l; }); });
  function relabel() {
    $$('.sc-langs button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.l === lang()); });
    $('.sc-langs').setAttribute('aria-label', t('lang')); $('.sc-logo').setAttribute('aria-label', 'Lattela, ' + t('home'));
    field.placeholder = t('ph'); field.setAttribute('aria-label', t('ph')); send.setAttribute('aria-label', t('send'));
    human.textContent = t('human');
    document.title = t('support') + ' · Lattela Coffee House';
    draw(true);
  }

  /* ---------- the page ---------- */
  function watch() { // look for answers from the team
    setTimeout(function () {
      if (document.visibilityState === 'visible' && (S.mode === 'human' || S.pending)) sync().then(watch, watch); else watch();
    }, 4000);
  }
  function fit() { // phones: keep the message field above the keyboard
    var v = window.visualViewport; if (!v) return;
    box.style.setProperty('--chat-h', v.height + 'px'); box.style.setProperty('--chat-top', v.offsetTop + 'px');
    if (S.msgs.length) toEnd();
  }
  if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
  $('.sc-logo').addEventListener('click', function (e) { // back to where the visitor was on the website
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (history.length > 1 && document.referrer.indexOf(location.origin + '/') === 0) history.back(); else location.href = '/';
  });
  new MutationObserver(relabel).observe(html, { attributes: true, attributeFilter: ['lang'] });

  relabel(); fit(); loadCatalog(); watch();
  // the website links to /support#menu, #hours and #delivery: ask that question at once
  function asked() {
    var k = { '#menu': 'qMenu', '#hours': 'qHours', '#delivery': 'qDel' }[location.hash];
    if (k) { history.replaceState(null, '', location.pathname); say(t(k)); }
  }
  S.loaded = true; asked(); addEventListener('hashchange', asked);
  addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
  chatScroll.addEventListener('scroll', function () { box.classList.toggle('scrolled', chatScroll.scrollTop > 4); }, { passive: true });
  // no focus on touch screens, so the keyboard does not cover the welcome
  if (matchMedia('(hover:hover)').matches) field.focus({ preventScroll: true });
})();
