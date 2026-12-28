/* What Peri can work out by herself: recommendations, pairings, budgets, "what is it" and small talk.
   Dishes, prices and availability come live from the support system. This file only adds the taste of each dish.
   She answers only when she understands every word; anything else goes to the AI and the team.

   LATTELA_BRAIN(text, lang, ctx) returns null or { text, chips, ask, person }.
   ctx: { dishes, items, last } where dishes = [{ title, name, en, price, cat, names, desc }]. */
(function (root) {
  'use strict';

  /* ---------- the taste of each dish ----------
     D drink, F savoury food, S cake or pastry, N snack
     h hot, c cold, x coffee, w sweet, b strong, r creamy, o chocolate, u fruity, e fresh, n surely no caffeine
     The number is how readily Peri suggests it (0 = only when asked for by name or flavour).
     A dish with no line here is never suggested, so a new dish cannot get a wrong description. */
  var TASTE = {
    'Affogato': 'Dcxwr2', 'American Style Iced Coffee': 'Dcxwr3', 'Americano': 'Dhxb2', 'Arabic coffee': 'Dhxb2', 'Banana milk': 'Dcwrun2',
    'Brazilian Lemonade': 'Dcwuen3', 'Cappuccino': 'Dhxr3', 'Cherry velvet': 'D0', 'CherryColada': 'Dcwu2', 'Chicken curry sandwich': 'F2',
    'Chicken steak sandwich': 'F3', 'Chill bite': 'F2', 'CocaCola': 'Dcwe1', 'Coffee Dalgona': 'Dxwr2', 'Coke Zero': 'Dce1', 'Cold brew': 'Dcxb3',
    'Crispy Grilled cheese': 'F2', 'Croissant': 'S2', 'Croissant Club': 'F2', 'Crunchy Club': 'F2', 'Dark Spark': 'Dcxbe2', 'Decaf': 'Dx0',
    'Double Espresso': 'Dhxb3', 'Espresso': 'Dhxb2', 'Flora': 'D0', 'Fondant Cake': 'Sw2', 'German Cake': 'Sw2', 'Hazelnut latte': 'Dxwr3',
    'Honey lavender': 'D0', 'Hot chocolate': 'Dhowr3', 'Iced Americano': 'Dcxbe2', 'Iced latte': 'Dcxr3', 'iced matcha latte(your choice of milk)': 'Dcr3',
    'Iced Mocha': 'Dcxowr3', 'Iced Spanish Latte': 'Dcxwr3', 'Latte': 'Dhxr3', 'Latte almond milk': 'Dxr1', 'Latte coconut milk': 'Dxr1',
    'Lattela Sandwich': 'F3', 'lemon mint': 'Dcuen2', 'Lemonade': 'Dcuen2', 'Lollipop': 'Dcwu2', 'MidNight Blueberry': 'Dcwu3',
    'Milkshake - Chocolate': 'Dcwro3', 'Milkshake - Pistachio': 'Dcwr3', 'Milkshake - Strawberry': 'Dcwrun3', 'Milkshake - Vanilla': 'Dcwrn2',
    'Mixed Nuts': 'N2', 'Mocha': 'Dhxowr3', 'Orange juice': 'Dcuen2', 'Passion fruit iced tea': 'Dcue2', 'Peach Iced Tea': 'Dcue2', 'Peach Tea': 'Dhu2',
    'Peachy Punch': 'Dcwu2', 'Pizza Slice - Chicken': 'F2', 'Pizza Slice - Pepperoni': 'F2', 'Popcorn': 'N2', 'Qazwan coffee': 'D0', 'Raspberry iced tea': 'Dcue2',
    'RedBull': 'Dc0', 'Salted caramel latte': 'Dxwr3', 'San Sebastian': 'Swr3', 'Spanish latte': 'Dhxwr3', 'Stprite': 'Dcwen1',
    'Strawberry dalgona': 'Dwru2', 'Strawberry iced tea': 'Dcue2', 'Sugar Free Red Bull': 'Dc0', 'Turkish coffee': 'Dhxb3', 'Water': 'Dcn0'
  };
  // the owner's best sellers, by title. Empty: Peri says she has no list and gives her own choice.
  var BEST = [];

  var W = {
    en: {
      h: 'hot', c: 'cold', w: 'sweet', b: 'strong', r: 'creamy', o: 'chocolate', u: 'fruity', e: 'refreshing', nox: 'no coffee', sep: ', ', iqd: 'IQD',
      pick: 'I would pick one of these:', near: 'We do not have exactly that. These are the closest:', cheaper: 'These cost less:', cheapest: 'These are the lowest prices that fit:',
      more: 'Here are some others:', noMore: 'That is everything that fits. My first choices again:', pair: 'These go well with {x}:', wow: 'Try this one:', tell: 'Tell me your taste and I will choose better.',
      budget: 'With {b} you can have:', each: 'For {n} people that is {p} each. Each person can have:', sum: 'Together: {x}', none: 'Nothing that fits costs {b} or less. The lowest prices are:',
      offer: 'Our offer: a sandwich and a drink for {a} instead of {b}.', offer1: 'Our offer: a sandwich and a drink for {a}.',
      best: 'I do not have a best-seller list, but this is what I would choose:', top: 'Our best sellers:', not: 'I do not see {x} on our menu. These are the closest:',
      milk: 'You can choose your milk:', free: 'no extra charge', sugar: 'Sugar-free on our menu: {x}. For sugar in the other drinks, please ask our team.',
      safe: 'I cannot promise what is in a drink or dish. For allergies, diet or health, please ask our team before you order.',
      hi: 'Hi! What are you in the mood for?', thanks: 'You are welcome. See you at Lattela!', bye: 'Goodbye, see you at Lattela!',
      order: 'To order, call 0770 745 6060 or message @lattela.cafe on Instagram.', lost: 'Sorry, I did not understand that. Please ask it another way, or press "Ask for a person".'
    },
    ku: {
      h: 'گەرم', c: 'سارد', w: 'شیرین', b: 'بەهێز', r: 'کرێمی', o: 'چۆکلێت', u: 'میوەیی', e: 'فێنک', nox: 'بێ قاوە', sep: '، ', iqd: 'دینار',
      pick: 'من یەکێک لەمانەت بۆ پێشنیار دەکەم:', near: 'ڕێک ئەوەمان نییە. نزیکترینیان ئەمانەن:', cheaper: 'ئەمانە هەرزانترن:', cheapest: 'هەرزانترینەکان ئەمانەن:',
      more: 'ئەمانەش هەن:', noMore: 'هەموو ئەوانە بوون کە دەگونجێن. دیسان یەکەم هەڵبژاردنەکانم:', pair: 'لەگەڵ {x} ئەمانە خۆشن:', wow: 'ئەمە تاقی بکەرەوە:', tell: 'پێم بڵێ حەزت لە چییە، تا باشتر هەڵبژێرم.',
      budget: 'بە {b} دەتوانیت ئەمانە بکڕیت:', each: 'بۆ {n} کەس، هەر کەسێک {p}. هەر کەسێک دەتوانێت ئەمانە بکڕێت:', sum: 'هەردووکیان پێکەوە: {x}', none: 'هیچ شتێک بە {b} یان کەمتر نییە کە بگونجێت. هەرزانترینەکان:',
      offer: 'ئۆفەرەکەمان: ساندویچ لەگەڵ خواردنەوە بە {a} لەبری {b}.', offer1: 'ئۆفەرەکەمان: ساندویچ لەگەڵ خواردنەوە بە {a}.',
      best: 'لیستی پڕفرۆشترینم نییە، بەڵام من ئەمانە هەڵدەبژێرم:', top: 'پڕفرۆشترینەکانمان:', not: '{x} لە مینیوەکەماندا نابینم. نزیکترینیان ئەمانەن:',
      milk: 'دەتوانیت شیرەکەت هەڵبژێریت:', free: 'بێ پارەی زیادە', sugar: 'بێ شەکر لە مینیوەکەمان: {x}. دەربارەی شەکری خواردنەوەکانی تر، تکایە لە تیمەکەمان بپرسە.',
      safe: 'ناتوانم دڵنیات بکەمەوە لە پێکهاتەی خواردن و خواردنەوەکان. بۆ هەستیاری، ڕجیم یان تەندروستی، تکایە پێش داواکردن لە تیمەکەمان بپرسە.',
      hi: 'سڵاو! ئێستا حەزت لە چییە؟', thanks: 'شایەنی نییە. لە لاتێلا چاوەڕێتین!', bye: 'خوات لەگەڵ، لە لاتێلا چاوەڕێتین!',
      order: 'بۆ داواکردن، تەلەفۆن بکە بۆ 0770 745 6060 یان لە ئینستاگرام نامە بنێرە بۆ @lattela.cafe.', lost: 'ببورە، تێنەگەیشتم. تکایە بە شێوەیەکی تر بیپرسە، یان «قسە لەگەڵ کارمەند» دابگرە.'
    },
    ar: {
      h: 'ساخن', c: 'بارد', w: 'حلو', b: 'قوي', r: 'كريمي', o: 'شوكولاتة', u: 'بطعم الفواكه', e: 'منعش', nox: 'بدون قهوة', sep: '، ', iqd: 'دينار',
      pick: 'أنصحك بواحد من هذه:', near: 'ليس لدينا هذا بالضبط. هذه هي الأقرب:', cheaper: 'هذه أرخص:', cheapest: 'هذه أقل الأسعار المناسبة:',
      more: 'هذه خيارات أخرى:', noMore: 'هذا كل ما يناسب طلبك. خياراتي الأولى مرة أخرى:', pair: 'هذه تناسب {x}:', wow: 'جرّب هذا:', tell: 'أخبرني بذوقك لأختار لك أفضل.',
      budget: 'بمبلغ {b} يمكنك أن تأخذ:', each: 'عدد الأشخاص: {n}. لكل شخص {p}، ويمكنه أن يأخذ:', sum: 'المجموع: {x}', none: 'لا يوجد ما يناسب بسعر {b} أو أقل. أقل الأسعار:',
      offer: 'عرضنا: ساندويتش مع مشروب بسعر {a} بدلاً من {b}.', offer1: 'عرضنا: ساندويتش مع مشروب بسعر {a}.',
      best: 'ليست لدي قائمة بالأكثر مبيعاً، لكن هذا ما أختاره:', top: 'الأكثر مبيعاً لدينا:', not: 'لا أرى {x} في قائمتنا. هذه هي الأقرب:',
      milk: 'يمكنك اختيار الحليب:', free: 'بدون زيادة', sugar: 'بدون سكر في قائمتنا: {x}. لمعرفة السكر في المشروبات الأخرى، اسأل فريقنا من فضلك.',
      safe: 'لا أستطيع أن أضمن مكونات المشروبات والأطعمة. للحساسية أو الحمية أو الصحة، اسأل فريقنا من فضلك قبل الطلب.',
      hi: 'أهلاً! ماذا تشتهي الآن؟', thanks: 'على الرحب والسعة. نراك في لاتيلا!', bye: 'مع السلامة، نراك في لاتيلا!',
      order: 'للطلب، اتصل على 0770 745 6060 أو راسلنا على إنستغرام @lattela.cafe.', lost: 'عذراً، لم أفهم. اسأل بطريقة أخرى من فضلك، أو اضغط «تحدث مع موظف».'
    }
  };
  // the buttons under an answer. The label is also what is sent, so each one has a fixed meaning.
  var CHIPS = {
    sweet: { is: { w: 1 }, en: 'Something sweet', ku: 'شتێکی شیرین', ar: 'شيء حلو' },
    strong: { is: { b: 1, x: 1 }, en: 'Strong coffee', ku: 'قاوەی بەهێز', ar: 'قهوة قوية' },
    fresh: { is: { c: 1, e: 1 }, en: 'Cold and fresh', ku: 'سارد و فێنک', ar: 'بارد ومنعش' },
    nox: { is: { nox: 1 }, en: 'Without coffee', ku: 'بێ قاوە', ar: 'بدون قهوة' },
    eat: { is: { F: 1 }, en: 'Something to eat', ku: 'شتێک بۆ خواردن', ar: 'شيء للأكل' },
    wow: { is: { wow: 1 }, en: 'Surprise me', ku: 'تۆ بۆم هەڵبژێرە', ar: 'اختر لي أنت' },
    hot: { add: { h: 1 }, en: 'Hot', ku: 'گەرم', ar: 'ساخن' },
    cold: { add: { c: 1 }, en: 'Cold', ku: 'سارد', ar: 'بارد' },
    cheaper: { add: { cheaper: 1 }, en: 'Something cheaper', ku: 'شتێکی هەرزانتر', ar: 'شيء أرخص' },
    more: { add: { more: 1 }, en: 'Show me others', ku: 'هی تر پیشان بدە', ar: 'اعرض غيرها' },
    pair: { add: { pair: 1 }, en: 'What goes well with it?', ku: 'چی لەگەڵی خۆشە؟', ar: 'ماذا يناسبه؟' }
  };
  var START = ['sweet', 'strong', 'fresh', 'nox', 'eat', 'wow'];

  /* ---------- understanding ---------- */
  function norm(x) {
    return ' ' + x.toLowerCase().replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; })
      .replace(/(\d)[,٬،.](?=\d{3}\b)/g, '$1').replace(/['’]/g, '').replace(/[\u064b-\u0652\u0640\u200c]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك').replace(/ھ/g, 'ه').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
  }
  // a list of words or phrases, written normally, as one search. A * means "any ending".
  var KNOWN = {}; // every English word used below or in a dish name: never "corrected"
  function learn(x) { (x.toLowerCase().match(/[a-z]+/g) || []).forEach(function (w) { KNOWN[w] = 1; }); }
  Object.keys(TASTE).forEach(learn);
  function find(list) {
    learn(list);
    var p = list.split('|').map(function (w) { return norm(w.replace(/\*/g, 'qqq')).trim().replace(/ ?qqq/g, '\\S*'); }).filter(Boolean);
    p.sort(function (a, b) { return b.length - a.length; });
    return new RegExp(' (?:' + p.join('|') + ')(?= )', 'g');
  }
  // the order matters: longer meanings such as "without coffee" are taken out before "coffee"
  var SENSE = [
    ['nox', 'no coffee|non coffee|not coffee|without coffee|without any coffee|dont like coffee|dont drink coffee|do not like coffee|do not drink coffee|dont want coffee|hate coffee|but not coffee|coffee free|isnt coffee|بێ قاوە|بەبێ قاوە|قاوە نەبێت|قاوەی تێدا نەبێت|حەزم لە قاوە نییە|قاوە ناخۆمەوە|بدون قهوة|بلا قهوة|من غير قهوة|بدون القهوة|لا أحب القهوة|ما أحب القهوة|لا أشرب القهوة|ما أشرب قهوة'],
    ['nj', 'no caffeine|without caffeine|caffeine free|decaffeinated|بێ کافاین|بێ کافیین|بدون كافيين|بلا كافيين|kids|kid|child|children|my son|my daughter|منداڵ*|مناڵ*|أطفال|الأطفال|للأطفال|طفل|طفلي|لطفلي|ولدي|بنتي'],
    ['now', 'not too sweet|not very sweet|not so sweet|not sweet|not that sweet|less sweet|isnt sweet|isnt too sweet|زۆر شیرین نەبێت|شیرین نەبێت|کەم شیرین|غير حلو|ليس حلوا|مو حلو|مو حلوة|مش حلو|قليل الحلاوة|ليس حلوا جدا'],
    ['black', 'without milk|no milk|black coffee|black|بێ شیر|بەبێ شیر|قاوەی ڕەش|بدون حليب|بلا حليب|قهوة سوداء|سادة'],
    ['cheaper', 'cheaper|less expensive|lower price|هەرزانتر*|أرخص|ارخص منه'],
    ['cheapest', 'cheapest|lowest price|cheap|affordable|هەرزانترین*|هەرزان|الأرخص|أرخص شيء|رخيص*|أقل سعر*'],
    ['pair', 'what goes well with|what goes with|goes well with|goes with|go with|pair with|pairs with|pairs well with|best with|good with|to eat with|to drink with|eat with|drink with|with it|with that|with my|alongside|لەگەڵ|لەگەڵی|لەگەڵیدا|يناسب*|مع|معه|معها|وياه|ويا'],
    ['more', 'another one|another|others|other|something else|anything else|what else|else|more|different|هی تر|ئەوانی تر|تر|دیکە|زیاتر|جیاواز|غيره|غيرها|شيء آخر|شي ثاني|أخرى|آخر|المزيد'],
    ['wow', 'surprise me|you choose|you pick|choose for me|pick for me|pick one for me|anything|whatever|تۆ بۆم هەڵبژێرە|سەرسامم بکە|فاجئني|اختر لي أنت|اختر لي|أي شيء'],
    ['pop', 'best seller|best sellers|bestseller|bestsellers|best selling|most popular|popular|most ordered|famous|everyone orders|پڕفرۆشترین*|بەناوبانگ*|الأكثر مبيعا|الأكثر طلبا|الأشهر|المشهور*|أشهر'],
    ['S', 'cake|cakes|dessert|desserts|pastry|pastries|something sweet to eat|sweet to eat|sweet food|کێک*|شیرینی|شیرینیەک|كيك|الكيك|حلويات|الحلويات|حلى'],
    ['N', 'snack|snacks|سناک*|سناك'],
    ['F', 'eat|eating|food|foods|hungry|starving|meal|lunch|dinner|breakfast|bite|sandwich|sandwiches|خواردن|بۆ خواردن|بخۆم|نان|برسیمە|برسی*|نانی بەیانی|نانی نیوەڕۆ|ساندویچ*|أكل|الأكل|للأكل|آكل|آكله|جوعان*|جائع*|طعام|غداء|عشاء|فطور|ساندويتش*'],
    ['D', 'drink|drinks|drinking|beverage|beverages|thirsty|خواردنەوە*|بخۆمەوە|تینوومە|تینوو*|مشروب*|المشروبات|أشرب|أشربه|عطشان*'],
    ['h', 'hot|warm|warming|winter|گەرم*|ساخن*|حار|حارة|دافئ*|سخن*'],
    ['c', 'cold|iced|ice|chilled|summer|سارد*|بارد*|باردا|مثلج*'],
    ['w', 'sweet|sweeter|sugary|شیرین|شیرینم|شیرینە|حلو*|الحلو'],
    ['b', 'strong|stronger|strongest|bold|energy|boost|tired|sleepy|wake me up|wake up|awake|intense|بەهێز*|وزە*|ماندووم|ماندوو*|خەوم دێت|خەواڵوو*|قوي*|طاقة|تعبان*|نعسان*|ثقيل*'],
    ['x', 'coffee|coffees|caffeine|قاوە*|قهوة|القهوة|قهوه'],
    ['r', 'creamy|milky|smooth|soft|کرێمی*|كريمي*|ناعم*'],
    ['o', 'chocolate|chocolatey|chocolaty|choco|چۆکلێت*|شوكولاتة|شوكولا|شكولاتة|شوكولاته|بالشوكولاتة'],
    ['u', 'fruity|fruit|fruits|juicy|juice|میوە*|میوەیی|فواكه|الفواكه|فاكهة|بالفواكه|عصير'],
    ['e', 'fresh|refreshing|refresh|light|cool|فێنک*|فرێش|تازە|منعش*|خفيف*'],
    ['go', 'recommendation|recommendations|recommend|recommended|suggest|suggestion|suggestions|choose|choosing|pick|advice|advise|idea|ideas|help me|help|mood|craving|feel like|feeling|fancy|best|good|nice|great|tasty|delicious|yummy|favorite|favourite|should i|i want|want|i need|need|id like|i would like|would like|looking for|give me|get|have|try|something|some thing|پێشنیار*|هەڵبژێر*|هەڵبژاردن*|شتێک*|شتێکی|دەوێت|دەوێ|دەمەوێت|دەمەوێ|حەزم|حەز|باشە|باشترین|باش|خۆش*|یارمەتیم|یارمەتی|تام*|تنصح*|تنصحني|تنصحوني|أنصحني|انصحني|نصيحة|اقترح*|اقتراح*|تقترح*|اختيار|أختار|اختر|أريد|اريد|أبغى|أبي|أرغب|شيء|شي|شيئا|أحسن|أفضل|أطيب|طيب*|لذيذ*|ساعدني|مساعدتي|أشتهي|أجرب']
  ];
  SENSE.forEach(function (s) { s[1] = find(s[1]); });
  // words with no meaning for the choice
  var FILL = {};
  norm('i im i\'m am me my mine you u your ur we us our a an the and or but is are was be do does did can could would will may to of for in on at it its this that these those there here from by about ' +
    'what whats which who how when please pls plz thanks thank hi hello hey peri lattela ok okay yes no so very really just now today tonight morning evening afternoon day one two some any all lot bit little ' +
    'tell show see know think maybe also too then than if with like list menu item items kind kinds type types thing things stuff option options tastes taste flavor flavour flavored time going gonna wanna got ' +
    'چی چیت چیتان چییە کام کامە چۆن بۆ بۆم لە بە و یان من تۆ ئێوە پێم دەکەیت دەکەن دەکەی بکە بدە بدەن بڵێ هەیە هەیەتان تکایە سڵاو پەری لاتێلا ئێستا ئەمڕۆ زۆر کەمێک یەک یەکێک ئەم ئەو ئەمە ئەوە کە بێت بێ دەتوانیت دەتوانی یارمەتیم بدەیت بدەی هەر خۆت خۆم م پێیە پێمە پارەم هەمە چەند ' +
    'ما ماذا هو هي هل يمكنك ممكن تستطيع أن من في على عن إلى لي أنا أنت أنتم لو سمحت فضلك مرحبا أهلا بيري لاتيلا اليوم الآن جدا قليلا واحد شنو وش ايش عندكم لديكم يوجد فيه او و أو بماذا بما الذي هذا هذه يكون شوي كم تكون معي عندي لدي')
    .trim().split(' ').forEach(function (w) { FILL[w] = 1; });
  // a wish for one flavour: words the customer uses, and what to look for in the English name and description
  var FLAVOUR = [
    ['pistachio|فستق*|فستق|بالفستق|الفستق', /pistachio milk/i], ['strawberry|strawberries|شلک*|فراولة|بالفراولة|الفراولة', /strawberry/i], ['vanilla|ڤانێلا*|ڤانیلا|فانيلا|بالفانيلا', /vanilla/i],
    ['caramel|کارامێل*|کرامێل*|كراميل|بالكراميل|الكراميل', /caramel/i], ['hazelnut|بندق*|بندق|بالبندق|البندق', /hazelnut/i], ['matcha|ماتچا*|ماتشا|الماتشا', /matcha/i],
    ['banana|مۆز*|موز|بالموز|الموز', /banana/i], ['peach|قۆخ*|خوخ|بالخوخ|الخوخ', /peach/i], ['raspberry|ڕازبێری*|توت العليق', /raspberry/i], ['cherry|گێلاس*|كرز|بالكرز', /cherry/i],
    ['blueberry|بلوبێری*|بلوبيري|توت أزرق', /blueberry/i], ['orange|پرتەقاڵ*|برتقال|البرتقال', /orange/i], ['lemon|lime|لیمۆ*|ليمون|بالليمون|الليمون', /lemon/i], ['mint|نەعنا*|نعناع|بالنعناع', /mint/i],
    ['passion fruit|passionfruit|پاشن فروت|باشن فروت', /passion/i], ['coconut|گوێزی هیندی|جوز الهند', /coconut/i], ['almond|بادەم|لوز|اللوز', /almond milk/i], ['honey|هەنگوین|عسل|بالعسل', /honey/i],
    ['tea|teas|چا|چای|چایەک|شاي|الشاي', /\btea\b/i, 'Tea'], ['iced tea|ice tea|چای سارد*|شاي مثلج|شاي بارد', /iced tea/i], ['milkshake|milkshakes|shake|shakes|میلک شەیک*|میڵک شەیک*|ميلك شيك', /milkshake/i],
    ['mocktail|mocktails|مۆکتێل*|موكتيل', /./, 'Mocktails'], ['dalgona|داڵگۆنا*|دالغونا', /dalgona/i], ['latte|lattes|لاتێ|لاتيه', /latte\b(?! coffee)/i], ['decaf|decaf coffee', /decaf/i],
    ['chicken|مریشک*|دجاج|بالدجاج|الدجاج', /chicken/i], ['pizza|pizzas|پیتزا*|بيتزا|البيتزا', /pizza/i], ['cheese|cheesy|پەنیر*|جبن|جبنة|بالجبنة|الجبن', /cheese\b|cheddar/i], ['tuna|تونا*|تونة|التونة', /tuna/i], ['salami|سەلامی|سلامي', /salami/i]
  ];
  FLAVOUR.forEach(function (f) { f[0] = find(f[0]); });
  // asked for often, not on the menu. Used only while no live dish has that name.
  var ABSENT = [
    ['a flat white', 'flat white|فلات وایت*|فلات وايت', ['Latte', 'Cappuccino'], 'فلات وایت', 'فلات وايت'], ['a macchiato', 'macchiato|machiato|makiato|caramel macchiato|ماکیاتۆ*|ماكياتو|ميكاتو', ['Salted caramel latte', 'Cappuccino', 'Espresso'], 'ماکیاتۆ', 'ماكياتو'],
    ['a cortado', 'cortado|کۆرتادۆ*|كورتادو', ['Cappuccino', 'Latte'], 'کۆرتادۆ', 'كورتادو'], ['a frappe', 'frappe|frappuccino|frappucino|فراپێ*|فراپوچینۆ*|فرابيه|فرابتشينو', ['American Style Iced Coffee', 'Iced Mocha', 'Milkshake - Chocolate'], 'فراپێ', 'فرابيه'],
    ['filter coffee', 'v60|filter coffee|drip coffee|pour over|chemex|في 60', ['Americano', 'Cold brew'], 'قاوەی فلتەر', 'قهوة مقطرة'], ['a smoothie', 'smoothie|smoothies|سموزی*|سموذي|سموثي', ['Banana milk', 'Milkshake - Strawberry', 'Orange juice'], 'سموزی', 'سموذي'],
    ['tiramisu', 'tiramisu|تیرامیسۆ*|تيراميسو', ['San Sebastian', 'Affogato'], 'تیرامیسۆ', 'تيراميسو'], ['a burger', 'burger|burgers|hamburger|بەرگر*|همبرگر|برجر|برغر|همبرغر', ['Chicken steak sandwich', 'Lattela Sandwich'], 'بەرگر', 'برغر'],
    ['bubble tea', 'bubble tea|boba|بابڵ تی*|ببل تي', ['Peach Iced Tea', 'Strawberry iced tea', 'Milkshake - Strawberry'], 'بابڵ تی', 'ببل تي'], ['waffles or pancakes', 'waffle|waffles|pancake|pancakes|crepe|crepes|واڤڵ*|پانکەیک*|وافل|بان كيك|كريب', ['San Sebastian', 'Fondant Cake', 'Croissant'], 'واڤڵ و پانکەیک', 'وافل أو بان كيك']
  ];
  ABSENT.forEach(function (a) { a[1] = find(a[1]); });
  var SAFE = /\b(allerg\w*|intoleran\w*|gluten|celiac|coeliac|lactose|dairy free|nut free|vegan|vegetarian|diabet\w*|pregnan\w*|breastfeed\w*|keto|calorie\w*|baby|toddler)\b|هەستياري|گلوتين|لاكتۆز|ڤيگان|ڤێگان|شەكرەم| شەكرە|دووگيان|سكپڕ|كالۆري|حساسي|غلوتين|جلوتين|لاكتوز|نباتي|سكري|حامل|سعرات|رضيع/;
  // needs a real answer from the AI or the team
  var HARD = /\b(my order|orders?|ordered|late|jobs?|work|working|hire|hiring|position|vacancy|book|booking|reserve|reservation|table|event|events|party|birthday|wifi|wi fi|internet|password|holiday|christmas|eid|ramadan|refund|problem|wrong|complain\w*|rude|manager|owner|why|kuber|email|deliver\w*|open|close|closed|hours|halal|alcohol\w*|sugar|size|sizes|large|small|big|people working|recipe|make at home|difference)\b|كار دە|وەزيفە|داواكاري|جەژن|سەري سال|حيجز|مێز|لەدايكبوون|وايفاي|واي فاي|گەياندن|كراوە|شەكر|حەڵاڵ|كێشە|حجز|وظيف|طلبي|عيد|رمضان|راس السنه|مشكله|انترنت|توصيل|مفتوح|سكر|حلال|ميلاد|طاوله/;
  var MILK = /\b(milk alternatives?|plant milk|plant based|non dairy|(oat|almond|coconut|soy|which|what|other|kinds? of|types? of) (or (oat|almond|coconut|soy) )?milks?)\b|شيري (بادەم|شۆفان|گوێز)|جۆري شير|حليب (اللوز|لوز|الشوفان|شوفان|جوز)|انواع الحليب/;
  var MILKS = { 'almond milk': ['شیری بادەم', 'حليب اللوز'], 'coconut milk': ['شیری گوێزی هیندی', 'حليب جوز الهند'], 'oat milk': ['شیری شۆفان', 'حليب الشوفان'] };
  var NO = /^ (no|nope|nah|not that|not this|not these|i dont like (it|that|them)|نا|نەخێر|ئەمانە نا|لا|لا اريد هذا) $/;
  var YES = /^ (yes|yes please|yeah|ok|okay|perfect|great|nice|sounds good|good idea|ill take it|i will take it|بەڵێ|باشە|زۆر باشە|نعم|تمام|حلو|اوكي|ممتاز) $/;
  var OFFER = /\b(offers?|deals?|combo|discounts?|promotions?|special offer)\b|ئۆفەر|داشكاندن| (?:ال)?(?:عرض|عروض|عروضكم|خصم|خصومات|تخفيض|تخفيضات)(?= )/;
  var SUGAR = /\b(sugar free|sugarless|no sugar|without sugar|zero sugar|least sugar|diet drinks?)\b|بێ شەكر|بەبێ شەكر|بدون سكر|بلا سكر|خالي من السكر/;
  var HOWORDER = /^ (how (do|can|to) (i )?(place an )?order( online| here| now)?|can i (place an )?order( online| here| now| from here)?|i want to (place an )?order( now| online)?|where can i order|order now) $|^ (چۆن داوا (بكەم|دەكەم|دەكرێت)|دەمەوێت? داوا بكەم) $|^ (كيف (اطلب|يمكنني الطلب)|اريد ان اطلب|كيف الطلب) $/;
  var HELLO = /^ (hi+|hey+|hello+|hi there|hello there|good (morning|evening|afternoon)|(hi|hello|hey) peri|how are you|سڵاو|سلاو|سڵاو پەري|بەيانيت باش|ئێوارەت باش|چۆنيت|سڵاو چۆنيت|مرحبا|هلا|هلو|اهلا|السلام عليكم|سلام|سلام عليكم|صباح الخير|مساء الخير|كيف حالك|مرحبا بيري|شلونك|شلونكم) $/;
  var THANKS = /^ ((ok |okay )?(thanks?|thank you|thx|thank u)( (so|very) much| a lot| peri)?|great thanks?|perfect thanks?|(زۆر )?سوپاس|زۆر سوپاس|دەستت خۆش(بێت| بێت)?|شكرا|شكرا جزيلا|شكرا لك|مشكور|تسلم) $/;
  var BYE = /^ (bye|bye bye|goodbye|see you|see you later|خوات لەگەڵ|ماڵ ئاوا|مع السلامه|باي) $/;
  var ABOUT = find('what is|whats|what are|what is in|whats in|what does|contain|contains|made of|made from|made with|ingredients|describe|explain|tell me about|i want|i would like|id like|can i have|can i get|give me|describe|چییە|چیە|چی تێدایە|پێکهاتەکانی|باسی|دەمەوێت|دەمەوێ|ما هو|ما هي|ماذا يحتوي|يحتوي|مكونات|مم يتكون|شنو|أريد|اريد|or|vs|versus|یان|أو|او|better|باشترە|أفضل|احسن');
  var PEOPLE = { two: 2, three: 3, four: 4, five: 5, six: 6, couple: 2, 'دوو': 2, 'سێ': 3, 'چوار': 4, 'پێنج': 5, 'شخصين': 2, 'لشخصين': 2, 'ثلاثه': 3, 'اربعه': 4, 'خمسه': 5 };

  // small typing mistakes in English words: same first letter, one letter off (two in long words)
  var VOCAB = 'coffee cappuccino espresso americano affogato chocolate strawberry pistachio caramel hazelnut vanilla milkshake sandwich croissant recommend recommendation suggest something sweet strong cheaper cheapest creamy fruity refreshing dessert latte mocha matcha lemonade raspberry blueberry breakfast surprise'.split(' ');
  function off(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9;
    var p = [], i, j, last, tmp;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { last = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { tmp = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1)); last = tmp; } }
    return p[b.length];
  }
  function fix(text) {
    return text.replace(/[a-z]{5,}/gi, function (w) {
      var x = w.toLowerCase(), max = x.length > 7 ? 2 : 1, hit = '', best = max + 1;
      if (FILL[x] || KNOWN[x] || VOCAB.indexOf(x) >= 0) return w;
      VOCAB.forEach(function (v) { if (v[0] !== x[0] || v + 's' === x) return; var d = off(x, v, max); if (d < best) { best = d; hit = v; } });
      return hit || w;
    });
  }

  /* ---------- answering ---------- */
  function brain(text, l, ctx) {
    var w = W[l], q = norm(text), all = ctx.dishes, last = ctx.last || null, rnd = ctx.rnd || Math.random, h = { found: [], rest: '' };
    var say = function (k, v) { return w[k].replace(/\{(\w)\}/g, function (_, n) { return v[n]; }); };
    var money = function (n) { return Number(n).toLocaleString('en-US') + ' ' + w.iqd; };
    var chips = function (keys) { return keys.map(function (k) { return CHIPS[k][l]; }); };
    var item = function (title) { return all.filter(function (d) { return d.title === title; })[0]; };
    var tag = function (d) { return TASTE[d.title] || ''; };
    var has = function (d, c) { return tag(d).indexOf(c) >= 0; };
    var why = function (d) {
      if (d.desc) return d.desc;
      var o = 'hcbwrue'.split('').filter(function (c) { return has(d, c); }).slice(0, 3).map(function (c) { return w[c]; });
      if (has(d, 'D') && o.length && !has(d, 'x')) o.push(w.nox);
      if (o.length < 2) return '';
      o = o.join(w.sep);
      return o.charAt(0).toUpperCase() + o.slice(1);
    };
    var line = function (d, bare) { var y = bare ? '' : why(d); return d.name + ': ' + money(d.price) + (y ? '\n\u200b' + y : ''); }; // \u200b: the chat shows this line smaller
    var offer = function () {
      var o = (ctx.items || []).filter(function (i) { return /offer/i.test(i.title) && /sandwich/i.test(i.content) && i.price; })[0], m = o && o.content.match(/regularly ([\d,]+)/i);
      return !o ? '' : m ? say('offer', { a: money(o.price), b: m[1] + ' ' + w.iqd }) : say('offer1', { a: money(o.price) });
    };
    if (q.length > 170 || !all.length) return null;

    // a button: fixed meaning
    var want = null, key;
    for (key in CHIPS) if (norm(CHIPS[key][l]) === q) {
      want = {};
      if (CHIPS[key].add && last) Object.keys(last.want).forEach(function (k) { if (!/^(more|cheaper|cheapest|pair|wow|pop|budget|people)$/.test(k)) want[k] = last.want[k]; });
      var add = CHIPS[key].is || CHIPS[key].add;
      Object.keys(add).forEach(function (k) { want[k] = add[k]; });
      if (add.h) delete want.c;
      if (add.c) delete want.h;
      return choose(want, []);
    }

    if (SAFE.test(q)) return { text: w.safe, person: true };
    if (HELLO.test(q)) return { text: w.hi, chips: chips(START) };
    if (THANKS.test(q)) return { text: w.thanks };
    if (BYE.test(q)) return { text: w.bye };
    if (HOWORDER.test(q) || (last && YES.test(q))) return { text: w.order };
    if (last && NO.test(q)) return choose(Object.assign({}, last.want, { more: 1, cheaper: 0, cheapest: 0, pair: 0, wow: 0, pop: 0, budget: 0, people: 0 }), last.flavour || []);
    h = hits();
    if (SUGAR.test(q) && !h.found.length && q.length < 80 && !/\b(and|also)\b.*\b(wifi|open|deliver)/.test(q)) {
      var free = ['Coke Zero', 'Sugar Free Red Bull', 'Water'].map(item).filter(Boolean).map(function (d) { return d.name; });
      if (free.length) return { text: say('sugar', { x: free.join(w.sep) }), person: true };
    }
    if (HARD.test(h.rest)) return null;
    if (MILK.test(q) && q.length < 70 && !h.found.length) {
      var f = (ctx.items || []).filter(function (i) { return /milk alternatives/i.test(i.title); })[0], rows = [];
      if (f) f.content.replace(/(\w+ milk) \(([^/)]+)\/([^)]+)\): \+?([\d,]+) IQD/gi, function (_, en, ku, ar, p) { var n = MILKS[en.toLowerCase()] || [ku.trim(), ar.trim()]; rows.push((l === 'en' ? en : n[l === 'ku' ? 0 : 1]) + ': ' + (+p.replace(',', '') ? '+' + p + ' ' + w.iqd : w.free)); });
      if (rows.length) return { text: w.milk + '\n' + rows.join('\n') };
    }
    if (OFFER.test(q) && q.length < 60 && offer()) return { text: offer(), chips: chips(['eat', 'fresh', 'sweet']) };

    // dishes named in the message, longest name first
    function hits() {
      var rest = q, found = [], names = [];
      all.forEach(function (d) { var own = norm(d.name).trim(); d.names.forEach(function (n) { n = norm(n).trim(); names.push([n, d, n === own ? 1 : 0]); }); });
      names.sort(function (a, b) { return b[0].length - a[0].length || b[2] - a[2]; }).forEach(function (n) {
        if (!n[0]) return;
        var r = new RegExp(' (?:و?بال|وال|ال|و|لل)?' + n[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (/[a-z]/.test(n[0]) ? 's?' : '(?:ەكە|ێك|م)?') + '(?= )');
        if (r.test(rest)) { rest = rest.replace(r, ' '); if (found.indexOf(n[1]) < 0) found.push(n[1]); }
      });
      return { rest: rest, found: found };
    }
    var rest = h.rest, sense = {}, i;
    if (l === 'ar') rest = rest.replace(/ و(?=(?:بارد|حلو|قوي|ساخن|منعش|كريم|حار|رخيص|مشروب|خفيف|داف|مثلج|شوكول|فواك|لذيذ|بدون|شيء|طعام|اكل))/g, ' و ');

    // asked for something that is not on the menu
    for (i = 0; i < ABSENT.length; i++) {
      ABSENT[i][1].lastIndex = 0;
      if (ABSENT[i][1].test(q) && !h.found.length && known(q.replace(ABSENT[i][1], ' ').replace(SENSE[SENSE.length - 1][1], ' '))) {
        var near = ABSENT[i][2].map(item).filter(Boolean);
        if (near.length) return remember({ D: 1 }, near, say('not', { x: l === 'en' ? ABSENT[i][0] : l === 'ku' ? ABSENT[i][3] : ABSENT[i][4] }));
      }
    }
    // the money and the number of people
    var people = 1, budget = 0;
    rest = rest.replace(/ (?:for |بۆ |ل ?)?(\d{1,2}|[^\s\d]+) (people|persons|of us|كەس|كەسين|اشخاص|شخص)(?= )/, function (m, n) { var c = +n || PEOPLE[n]; if (!c) return m; people = c; return ' '; })
      .replace(/ (?:for (?:a )?(two|couple)|(لشخصين|شخصين))(?= )/, function () { people = 2; return ' '; });
    rest = rest.replace(/ (?:under|below|less than|up to|max|maximum|around|about|only|with|i have|كەمتر لە|تەنها|بە|پێيە|اقل من|تحت|بمبلغ|عندي|معي)?(?: only)? ?(\d{1,3}) ?(k|thousand|هەزار|الف|الاف)(?: (iqd|dinars?|دينار\S*))?(?= )| (?:under|below|less than|up to|max|maximum|around|about|only|with|i have|كەمتر لە|تەنها|بە|پێيە|اقل من|تحت|بمبلغ|عندي|معي)?(?: only)? ?(\d{4,6})(?: ?(iqd|dinars?|دينار\S*))?(?= )/, function (m, k, _a, _b, n) { budget = k ? k * 1000 : +n; return ' '; });
    rest = rest.replace(/ (iqd|dinars?|money|دينار\S*|پارە\S*)(?= )/g, budget ? ' ' : '$&');

    // "what is Dark Spark?", "I want a latte", "latte or mocha?"
    if (h.found.length && h.found.length < 4 && !budget) {
      var twice = h.found.some(function (d) { return all.some(function (o) { return o !== d && o.name === d.name && o.price !== d.price; }); });
      if (twice) return null;
      ABOUT.lastIndex = 0;
      if (known(rest.replace(ABOUT, ' '))) return remember(last ? last.want : { D: 1 }, h.found, '', ['pair', 'more']);
    }

    // read the taste
    var flavour = [];
    FLAVOUR.forEach(function (f) { f[0].lastIndex = 0; if (f[0].test(rest)) { rest = rest.replace(f[0], ' '); flavour.push(f); } });
    SENSE.forEach(function (s) { s[1].lastIndex = 0; if (s[1].test(rest)) { rest = rest.replace(s[1], ' '); sense[s[0]] = 1; } });
    if (!known(rest)) return null;
    // "no", "not", "without" about something else than coffee or sweet: too easy to get wrong
    if (/ (not|dont|without|never|isnt|except|بدون|بلا|ليس|مو|بێ|بەبێ) /.test(rest) || (/ no /.test(rest) && !last)) return null;
    if (sense.black) { delete sense.black; delete sense.r; sense.x = sense.b = 1; }
    if (budget) sense.budget = budget;
    if (people > 1) sense.people = people;
    var taste = Object.keys(sense).filter(function (k) { return k !== 'go'; });
    if (!taste.length && !flavour.length && !sense.go) return null;
    if (sense.nj) { delete sense.x; }
    if (h.found.length && !sense.pair) return null;
    // a short reply such as "hot" or "cheaper" continues the last suggestion
    var alone = sense;
    if (last && !flavour.length && !sense.cheapest && !sense.pop && !sense.wow && !(sense.x && !sense.cheaper && !sense.more) && (sense.cheaper || sense.more || sense.pair || !sense.go)) {
      var old = last.want, now = sense; sense = {};
      Object.keys(old).forEach(function (k) { if (!/^(more|cheaper|cheapest|pair|wow|pop|budget|people)$/.test(k)) sense[k] = old[k]; });
      if (['h', 'c', 'x', 'nox', 'now', 'b', 'e', 'u', 'r', 'o', 'w'].some(function (k) { return now[k]; }) && !now.S) { delete sense.F; delete sense.S; delete sense.N; }
      if (now.h) delete sense.c;
      if (now.c) delete sense.h;
      if (now.x) delete sense.nox;
      if (now.nox) { delete sense.x; delete sense.b; }
      if (now.w) delete sense.now;
      if (now.now) delete sense.w;
      if (now.F || now.S || now.D || now.N) { delete sense.F; delete sense.S; delete sense.D; delete sense.N; if (!now.D) { delete sense.h; delete sense.c; delete sense.x; delete sense.nox; } }
      Object.keys(now).forEach(function (k) { sense[k] = now[k]; });
      if (last.flavour && !(now.F || now.S || now.D || now.x)) flavour = last.flavour;
    }
    return choose(sense, flavour, alone);

    function known(s) { return s.trim().split(/\s+/).every(function (x) { return !x || FILL[x]; }); }

    // remember what was suggested, so "cheaper", "others" and "with it" work
    function remember(want, list, lead, keys, tail, fl) {
      var seen = (want.more && last ? last.seen : []).concat(list.map(function (d) { return d.title; }));
      var food = list.every(function (d) { return !has(d, 'D'); });
      return {
        text: (lead ? lead + '\n' : '') + list.map(function (d) { return line(d); }).join('\n') + (tail ? '\n\n' + tail : ''),
        chips: chips(keys || (food ? ['pair', 'cheaper', 'more'] : [want.h || want.c ? '' : 'hot', want.h || want.c ? '' : 'cold', 'cheaper', 'more', 'pair'].filter(Boolean))),
        last: { want: want, seen: seen, list: list.map(function (d) { return d.title; }), flavour: fl && fl.length ? fl : null }
      };
    }

    function choose(want, fl, alone) {
      var pool = all.filter(function (d) { return tag(d) && !all.some(function (o) { return o !== d && o.name === d.name && o.price !== d.price; }); });
      var score = {}, lead = w.pick, tail = '', keys = null;
      pool.forEach(function (d) { score[d.title] = +tag(d).slice(-1) + rnd() * 0.7; });
      var best = function (list, n) { // the best ones, not all from the same part of the menu
        var out = [], left = list.slice();
        while (left.length && out.length < n) {
          left.sort(function (a, b) { var p = function (d) { return score[d.title] - 1.1 * out.filter(function (o) { return o.cat === d.cat; }).length; }; return p(b) - p(a); });
          out.push(left.shift());
        }
        return out;
      };
      var titles = function (list) { return list.map(item).filter(Boolean); };

      // what goes with it
      if (want.pair) {
        var base = h.found.length ? h.found : last && last.list.length ? titles(last.list).slice(0, 1) : [];
        if (!base.length) return null;
        var b = base[0], set = !has(b, 'D')
          ? (has(b, 'S') ? ['Cappuccino', 'Latte', 'Americano', 'Turkish coffee'] : has(b, 'N') ? ['CocaCola', 'Iced latte', 'Lemonade'] : ['Iced Americano', 'Lemonade', 'Peach Iced Tea', 'CocaCola'])
          : has(b, 'x') || has(b, 'h') ? ['San Sebastian', 'Croissant', 'German Cake', 'Fondant Cake'] : has(b, 'w') ? ['Pizza Slice - Chicken', 'Popcorn', 'Crispy Grilled cheese'] : ['Chicken steak sandwich', 'Lattela Sandwich', 'Croissant Club'];
        var mates = titles(set).slice(0, 3);
        if (!mates.length) return null;
        var o1 = has(b, 'F') || mates.some(function (d) { return /sandwich/i.test(d.title); }) ? offer() : '';
        var kind = {}; kind[tag(mates[0]).charAt(0)] = 1;
        return remember(kind, mates, say('pair', { x: b.name }), ['more', 'cheaper'], o1);
      }
      if (want.wow) {
        var one = pool.filter(function (d) { return +tag(d).slice(-1) === 3 && has(d, 'D') && (!last || last.seen.indexOf(d.title) < 0); });
        one = one.length ? one : pool.filter(function (d) { return +tag(d).slice(-1) === 3; });
        return remember({ D: 1, more: 1 }, [one[Math.floor(rnd() * one.length)]], w.wow, ['wow', 'pair', 'cheaper']);
      }
      if (want.pop) {
        var top = titles(BEST).slice(0, 4);
        return top.length ? remember({}, top, w.top) : remember({}, best(pool.filter(function (d) { return has(d, 'D'); }), 2).concat(best(pool.filter(function (d) { return has(d, 'S'); }), 1)), w.best, START.slice(0, 4));
      }

      var plain = !fl.length && !Object.keys(want).some(function (k) { return want[k] && !/^(go|D|more)$/.test(k); });
      var fits = function (d, skip) {
        if (fl.length && !fl.every(function (f) { return f[2] ? d.cat === f[2] || (f[2] === 'Tea' && f[1].test(d.en)) : f[1].test(d.en + ' ' + d.title + ' ' + d.enDesc); })) return false;
        var kinds = ['F', 'S', 'N', 'D'].filter(function (k) { return want[k]; });
        if (!kinds.length && !fl.length) kinds = want.w && !want.h && !want.c && !want.x && !want.nox && !want.b ? ['D', 'S'] : ['D'];
        if (kinds.length && !kinds.some(function (k) { return has(d, k); })) return false;
        if (!has(d, 'D')) return true;
        if (want.nox && has(d, 'x')) return false;
        if (want.nj && !has(d, 'n')) return false;
        if (want.now && has(d, 'w')) return false;
        return ['h', 'c', 'x', 'w', 'b', 'r', 'o', 'u', 'e'].every(function (k) { return !want[k] || skip === k || (k === 'x' && want.nox) || has(d, k); });
      };
      var asked = fl.length > 0, list = pool.filter(function (d) { return (asked || +tag(d).slice(-1) > 0) && fits(d); });
      if (!list.length) { // leave out one wish, the least important first; hot, cold and "no coffee" stay
        'reuowb'.split('').some(function (k) { if (!want[k]) return false; list = pool.filter(function (d) { return +tag(d).slice(-1) > 0 && fits(d, k); }); return list.length; });
        if (!list.length) return null;
        lead = w.near;
      }
      var cap = want.people ? Math.floor((want.budget || 0) / want.people / 250) * 250 : want.budget;
      if (cap) {
        var can = list.filter(function (d) { return d.price <= cap; });
        lead = want.people ? say('each', { n: want.people, p: money(cap) }) : say('budget', { b: money(want.budget) });
        if (!can.length && alone && alone !== want) return choose(alone, []);
        if (!can.length) { lead = say('none', { b: money(cap) }); list = list.sort(function (a, b) { return a.price - b.price; }).slice(0, 3); } else list = can;
        // enough for a drink and something to eat
        var kindless = !['F', 'S', 'N', 'D'].some(function (k) { return want[k]; }) && !fl.length;
        if (kindless && can.length) {
          var duo = null, top = 0;
          can.forEach(function (d) {
            if (!has(d, 'D')) return;
            pool.forEach(function (f) {
              var s = score[d.title] + score[f.title];
              if ((has(f, 'F') || has(f, 'S')) && d.price + f.price <= cap && s > top) { top = s; duo = [d, f]; }
            });
          });
          if (duo) return remember(want, duo, lead, ['more', 'sweet', 'strong', 'nox'], say('sum', { x: money(duo[0].price + duo[1].price) }) + (offerPrice() && offerPrice() <= cap ? '\n' + offer() : ''));
        }
      }
      if (want.cheapest) { list = list.sort(function (a, b) { return a.price - b.price; }).slice(0, 3); return remember(want, list, w.cheapest, ['pair', 'more'], '', fl); }
      if (want.cheaper && last) {
        var low = Math.min.apply(null, titles(last.list).map(function (d) { return d.price; })), less = list.filter(function (d) { return d.price < low; });
        if (!less.length) return remember(want, list.sort(function (a, b) { return a.price - b.price; }).slice(0, 3), w.cheapest, ['pair', 'more'], '', fl);
        list = less; lead = w.cheaper;
      } else if (want.cheaper) { list = list.sort(function (a, b) { return a.price - b.price; }).slice(0, 3); lead = w.cheapest; }
      if (want.more && last) {
        var other = list.filter(function (d) { return last.seen.indexOf(d.title) < 0; });
        if (other.length) { list = other; lead = w.more; } else { lead = w.noMore; want.more = 0; }
      }
      if (want.F && !want.cheaper && !want.budget) tail = offer();
      if (plain && !want.more) { tail = w.tell; keys = START; }
      // sweet, without saying drink or cake: two drinks and a cake
      var pickd = want.w && !['F', 'S', 'N', 'D'].some(function (k) { return want[k]; }) && !fl.length && list.some(function (d) { return has(d, 'S'); }) && list.some(function (d) { return has(d, 'D'); })
        ? best(list.filter(function (d) { return has(d, 'D'); }), 2).concat(best(list.filter(function (d) { return has(d, 'S'); }), 1)) : best(list, fl.length ? 4 : 3);
      return remember(want, pickd, lead, keys, tail, fl);
    }
    function offerPrice() { var o = (ctx.items || []).filter(function (i) { return /offer/i.test(i.title) && i.price; })[0]; return o ? o.price : 0; }
  }
  brain.fix = fix;
  brain.lost = function (l) { return W[l].lost; };
  brain.taste = TASTE;
  root.LATTELA_BRAIN = brain;
})(typeof window === 'undefined' ? globalThis : window);
