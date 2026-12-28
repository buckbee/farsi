/* =========================================================
   STATE (saved when the browser allows; demo works without)
   ========================================================= */
var KEY = 'farsi.demo.v3';
function freshState(keep){ keep = keep || {}; return { scheme:keep.scheme || 'default', vowels:keep.vowels !== false, dev:!!(keep.dev || keep.unlockAll),
  newPerDay:keep.newPerDay || 10, fade:keep.fade !== false, newLog:{ date:'', n:0 }, myWords:keep.myWords || [], done:{}, cards:{}, seen:{} }; }
var S = load() || freshState();
(function(){ var d = freshState(S); for (var k in d) if (S[k] === undefined) S[k] = d[k]; delete S.unlockAll; })();   // unlockAll became Developer mode
// Developer mode exists only on this computer or the home network (python3 -m http.server), never on the live site
var DEV_HOST = (function(){ try { var h = location.hostname; return location.protocol === 'file:' || h === 'localhost' || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || /\.local$/.test(h); } catch(e){ return false; } })();
if (!DEV_HOST) S.dev = false;
S.voice = null;   // the Persian voice test is gone from Settings for now, so no ▶ buttons (speak() is kept for later)
function load(){ try { return JSON.parse(localStorage.getItem(KEY)); } catch(e){ return null; } }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }

/* =========================================================
   TEXT HELPERS
   ========================================================= */
function tr(t){
  return S.scheme === 'finnish'
    ? t.replace(/a/g,'ä').replace(/A/g,'a')
    : t.replace(/A/g,'â');
}
function vow(fa){ return S.vowels ? fa : fa.replace(/[ً-ْٰ]/g,''); }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
/* Letter shapes with the joining stroke (tatweel) at half length. The shape stays one piece of text, so it
   joins correctly in every browser (splitting it into spans broke the joins in Safari); the free half of the
   stroke is cropped off instead. ـ at the start of the text is on the right, at the end on the left. */
function tj(f){
  f = String(f);
  var r = f.charAt(0) === 'ـ', l = f.length > 1 && f.charAt(f.length - 1) === 'ـ';
  return r || l ? '<span class="tj'+(r ? ' tjr' : '')+(l ? ' tjl' : '')+'">'+f+'</span>' : f;
}
function onLine(html, cls){ return '<span class="ln"><span class="fa '+(cls||'')+'">'+html+'</span><i class="bm"></i><b class="bl"></b></span>'; }
function placeLines(){
  Array.prototype.forEach.call(app.querySelectorAll('.ln'), function(el){
    var m = el.querySelector('.bm'), l = el.querySelector('.bl');
    if (m && l) l.style.top = (m.offsetTop - 0.75) + 'px';
  });
}
function shuffle(a){ a = a.slice(); for (var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function pickN(a, n){ return shuffle(a).slice(0, n); }

/* =========================================================
   SCHEDULER (simple SM-2 style; kept separate from the UI)
   ========================================================= */
var DAY = 86400000;
function card(id){ return S.cards[id] || (S.cards[id] = { due:Date.now(), ivl:0, ease:2.5, reps:0, lapses:0 }); }
function rate(id, r){ // r: 0 didn't get it, 2 got it
  var c = card(id), now = Date.now();
  if (r === 0){ c.reps = 0; c.lapses++; c.ivl = 0; c.ease = Math.max(1.3, c.ease - 0.2); c.due = now + 60*1000; }
  else {
    if (c.reps === 0) c.ivl = 1; else if (c.reps === 1) c.ivl = 3; else c.ivl = c.ivl * c.ease;
    c.reps++; c.due = now + c.ivl * DAY;
  }
  save();
}
function dueIds(){
  var now = Date.now();
  return Object.keys(S.cards).filter(function(id){ return S.cards[id].due <= now && itemFor(id); });
}

/* =========================================================
   WORDS (Phase 2)
   Card ids: vocab word = its id (Farsi → English); id + ':r' = English → Farsi
   ========================================================= */
var BACKLOG = 50;       // more reviews than this: new words pause
var SESSION_NEW = 10;   // new words per session
function todayKey(){ return new Date().toDateString(); }
function newDoneToday(){ return S.newLog && S.newLog.date === todayKey() ? S.newLog.n : 0; }
function newLeft(){ return Math.max(0, S.newPerDay - newDoneToday()); }
function countNew(){ if (S.newLog.date !== todayKey()) S.newLog = { date:todayKey(), n:0 }; S.newLog.n++; }
function wordsOpen(){ return S.dev || isDone(LESSONS[5]); }
function vocabById(id){ return VBY[id] || S.myWords.filter(function(w){ return w.id === id; })[0]; }
/* New items in order: your own words, then each theme's words followed by the phrases that build on it */
function newOrder(){
  var out = S.myWords.slice();
  THEMES.forEach(function(T){
    out = out.concat(T.words);
    PHRASESETS.forEach(function(Ps){ if (Ps.after === T.id) out = out.concat(Ps.phrases); });
  });
  return out;
}
function unseenVocab(){ return newOrder().filter(function(W){ return !S.cards[W.id]; }); }

/* Farsi text helpers for phrases and fill-in-the-blank cards */
var PUNCT = /[\u060C\u061B\u061F!.,?:«»]+/g;
function normFa(t){
  return t.replace(/[\u064B-\u0652\u0670\u0640\u200C]/g,'').replace(/\u064A/g,'\u06CC').replace(/\u0643/g,'\u06A9').replace(PUNCT,'').trim();
}
function stripVow(t){ return t.replace(/[\u064B-\u0652\u0670]/g,''); }
function knownWell(id){ var c = S.cards[id]; return S.fade && c && c.reps >= 3; }
function faFront(W, id){ return knownWell(id) ? stripVow(W.fa) : vow(W.fa); }   // vowel marks fade on well-known cards
/* First phrase that uses a given single word: shown as an example on the word's card */
var EXAMPLE = {};
VOCAB.forEach(function(W){
  if (W.fa.indexOf(' ') >= 0) return;
  var n = normFa(W.fa);
  for (var i = 0; i < PHRASES.length; i++){
    if (PHRASES[i].fa.split(' ').some(function(t){ return normFa(t) === n; })){ EXAMPLE[W.id] = PHRASES[i]; break; }
  }
});
function exampleLine(W){
  var P = EXAMPLE[W.id]; if (!P) return '';
  return '<div class="exline">'+fi(vow(P.fa))+'<br>'+esc(P.en)+'</div>';
}
/* Fill-in-the-blank card from a phrase */
function makeCloze(P){
  var toks = P.fa.split(' '), g = normFa(P.gap), idx = -1;
  toks.forEach(function(t, i){ if (idx < 0 && normFa(t) === g) idx = i; });
  if (idx < 0) return null;
  var tail = (toks[idx].match(/[\u060C\u061B\u061F!.]+$/) || [''])[0];
  var answer = toks[idx].slice(0, toks[idx].length - tail.length);
  var inSentence = toks.map(normFa);
  var Ps = PHRASESETS.filter(function(x){ return x.id === P.set; })[0];
  var pool = VOCAB.filter(function(W){ return W.fa.indexOf(' ') < 0 && normFa(W.fa) !== g && inSentence.indexOf(normFa(W.fa)) < 0; });
  var near = pool.filter(function(W){ return Ps && W.theme === Ps.after; });
  var seen = {}, opts = [];
  pickN(near, 3).concat(pickN(pool, 6)).forEach(function(W){ var k = normFa(W.fa); if (!seen[k] && opts.length < 3){ seen[k] = 1; opts.push(W.fa); } });
  opts = shuffle(opts.concat(answer));
  var q = { keys:[], labels:{}, correct:null, P:P };
  opts.forEach(function(o, i){ var k = 'o'+i; q.keys.push(k); q.labels[k] = '<span class="fa">'+vow(o)+'</span>'; if (o === answer) q.correct = k; });
  q.before = toks.slice(0, idx).join(' '); q.after = toks.slice(idx + 1).join(' '); q.tail = tail; q.answer = answer;
  return q;
}
function backlogged(){ return dueIds().length > BACKLOG; }
function canPractise(id){ var Ls = lessonOfTheme(id); return id === 'mine' || S.dev || (Ls && isDone(Ls)); }
function learnedIn(list){ return list.filter(function(W){ return S.cards[W.id]; }).length; }
function allPhrasesSeen(){ return learnedIn(PHRASES); }

/* =========================================================
   PROGRESS
   ========================================================= */
function isDone(Ls){ return !!S.done[Ls.id]; }
function reviewed(Ls){ return S.dev || Ls.n <= REVIEWED_UP_TO; }
function isOpen(Ls){ return reviewed(Ls) && (S.dev || Ls.n === 0 || isDone(LESSONS[Ls.n - 1])); }
function nextLesson(){ for (var i = 0; i < LESSONS.length; i++) if (!isDone(LESSONS[i])) return isOpen(LESSONS[i]) ? LESSONS[i] : null; return null; }
function lettersLearned(){
  var n = 0; LESSONS.forEach(function(Ls){ if (isDone(Ls)) Ls.items.forEach(function(id){ if (!BY[id].kind) n++; }); }); return n;
}
function knownBefore(Ls){ var k = []; LESSONS.forEach(function(x){ if (x.n < Ls.n) k = k.concat(x.items); }); return k; }

/* =========================================================
   RENDER
   ========================================================= */
var app = document.getElementById('app');
var view = { name:'home' };
function go(v){ view = v; render(); }
var lastRender = 0;
var lastView = null;
function render(){
  // keep the scroll position when the same screen re-draws (e.g. toggling a setting)
  var keep = [];
  if (lastView === view.name) Array.prototype.forEach.call(app.querySelectorAll('.plain, .lessons'), function(el){ keep.push(el.scrollTop); });
  // zero: drawn as a dot (in text only, never inside tags). A number with a zero is kept in one
  // left-to-right block, or the zero's box would break the digit order inside right-to-left text (۱۰ → ۰۱)
  app.innerHTML = VIEWS[view.name](view).replace(/>([^<]*)</g, function(m, t){
    return '>'+t.replace(/[۰-۹]*۰[۰-۹]*/g, function(n){ return '<span class="nr">'+n.replace(/۰/g, '<span class="zr" role="img" aria-label="۰"></span>')+'</span>'; })+'<';
  });
  lastRender = Date.now(); lastView = view.name; bind(); placeLines();
  if (keep.length) Array.prototype.forEach.call(app.querySelectorAll('.plain, .lessons'), function(el, i){ if (keep[i] != null) el.scrollTop = keep[i]; });
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeLines);
window.addEventListener('resize', placeLines);
function bind(){
  Array.prototype.forEach.call(app.querySelectorAll('[data-act]'), function(el){
    el.addEventListener('click', function(e){ e.stopPropagation(); if (Date.now() - lastRender < 350) return; ACT[el.getAttribute('data-act')](el.getAttribute('data-arg')); });
  });
}
/* ---------- Card numbers (shown in Developer mode) ----------
   Every card has a fixed number in src/cardnums.js, so it can be referred to when reviewing content.
   A card is one kind of screen for one piece of content, e.g. "Which sound?" for ب, or the word بابا;
   it keeps its number in lessons, reviews and practice. Numbers never change and are never reused:
   build.py gives new cards the next free number (tools/number-cards.js). */
function cardKey(v){
  if (!v) return null;
  if (v.name === 'sayc') return 'sayc:'+v.id;
  if (v.name === 'intro') return v.tour ? 'tour:'+v.tour : 'intro:'+v.id;
  if (v.name === 'tour') return 'tour:'+v.id;
  if (v.name === 'nums') return 'nums:'+v.ids.join('+');
  if (v.name === 'digits') return 'digits';
  if (v.name === 'numex') return 'numex';
  if (v.name === 'gram') return 'gram:'+v.g;
  if (v.name === 'quiz') return 'quiz:'+v.src.type+':'+v.src.id;
  if (v.name === 'flash') return v.item.id;
  if (v.name === 'mc'){
    if (v.cardId) return v.cardId;
    var s = v.src || {};
    if (s.t === 'sayq') return 'sayq:'+s.id;
    if (s.t === 'spot') return 'spot:'+s.id;
    if (s.t === 'math') return 'math-'+LESSON.L.id;
    if (s.t === 'clz') return 'c-'+s.P.id;
  }
  return null;
}
function cardLabel(v){
  var k = cardKey(v);
  if (!k) return '';
  return CARD_NUMS[k] ? '#'+CARD_NUMS[k] : esc(k);   // my own words (and cards not numbered yet) show their id
}
/* Every card the course can show, roughly in course order (used to number new cards) */
function cardKeys(){
  var out = [], seen = {};
  function add(k){ if (!seen[k]){ seen[k] = 1; out.push(k); } }
  LESSONS.forEach(function(Ls){
    if (Ls.g && Ls.gFirst) add('gram:'+Ls.g);
    Ls.say.forEach(function(id){ add('sayc:'+id); });
    if (Ls.primer) TOUR.forEach(function(t){ add('tour:'+t.id); });
    else Ls.say.forEach(function(id){ add('sayq:'+id); });
    if (Ls.items.length){
      var prev = knownBefore(Ls), known = prev.slice(), inLesson = [], isNum = BY[Ls.items[0]].kind === 'num';
      var prevSame = prev.filter(function(id){ return (BY[id].kind === 'num') === isNum; });
      Ls.groups.forEach(function(g){   // same quizzes as buildLesson, without the random picks
        if (isNum) add('nums:'+g.join('+')); else g.forEach(function(id){ add('intro:'+id); });
        known = known.concat(g);
        var pool = known.slice();
        function q(id, second){ add('quiz:'+typeFor(id, pool, second)+':'+id); }
        g.forEach(function(id){ q(id, false); q(id, true); });
        inLesson.forEach(function(id){ q(id, false); });
        prevSame.forEach(function(id){ q(id, true); });
        inLesson = inLesson.concat(g);
      });
    }
    if (Ls.items.indexOf('n9') >= 0) add('digits');
    if (Ls.items.some(function(id){ return BY[id].kind === 'num'; })) add('math-'+Ls.id);
    if (Ls.items.indexOf('n9') >= 0) add('numex');
    Ls.items.forEach(function(id){ if (!BY[id].kind) add('spot:'+id); });
    if (Ls.read) WORDS.forEach(function(W){ if (W.lesson === Ls.read) add(W.id); });
    READ_POOL.forEach(function(X){ if (X.readAt === Ls.n) add('rd:'+X.id); });
    if (Ls.T) Ls.T.words.forEach(function(W){ add(W.id); add(W.id+':r'); });
    if (Ls.P) Ls.P.phrases.forEach(function(P){ add(P.id); if (P.gap) add('c-'+P.id); });
    if (Ls.g && !Ls.gFirst) add('gram:'+Ls.g);
    Ls.items.forEach(function(id){ add('L-'+id); });   // review cards
    if (!Ls.primer) Ls.say.forEach(add);
  });
  // anything not reached through a lesson
  LETTERS.forEach(function(L){ add('intro:'+L.id); add('L-'+L.id); });
  WORDS.forEach(function(W){ add(W.id); });
  VOCAB.forEach(function(W){ add(W.id); add(W.id+':r'); });
  PHRASES.forEach(function(P){ add(P.id); if (P.gap) add('c-'+P.id); });
  SAY.forEach(function(x){ add(x.id); });
  READ_POOL.forEach(function(X){ add('rd:'+X.id); });
  return out;
}
var LEFT_ACT = { 'Close':'home', 'Back':'home', 'Lessons':'lessons' };
function bar(left, right, frac){
  // Developer mode: the card's number (#12) in small grey, so it's easy to refer to
  // and Skip, to step through lessons and reviews without answering
  var tag = !right && S.dev ? cardLabel(view) : '', skip = S.dev && left === 'Close' && !!(LESSON || REVIEW || NEWS);
  var rightHtml = tag || skip
    ? '<div class="devr">'+(tag ? '<span class="slidetag">'+tag+'</span>' : '')+(skip ? '<button class="skip" data-act="skip">Skip ›</button>' : '')+'</div>'
    : '<button class="right" data-act="'+(right==='Settings'?'settings':'noop')+'">'+(right||'')+'</button>';
  return '<div class="top"><button class="left" data-act="'+(LEFT_ACT[left]||'noop')+'">'+(left||'')+'</button>' + rightHtml + '</div>' +
         (frac != null ? '<div class="progress"><i style="width:'+Math.round(frac*100)+'%"></i></div>' : '');
}
function lessonGlyphs(Ls){
  if (Ls.items.length){
    var g = Ls.items.map(function(id){ return glyph(BY[id]); }).join(' ');
    return BY[Ls.items[0]].kind === 'num' ? '<span dir="ltr" style="unicode-bidi:isolate">'+g+'</span>' : g;   // numbers run left to right
  }
  if (Ls.T) return Ls.T.words.slice(0, 3).map(function(W){ return stripVow(W.fa); }).join(' · ');
  return 'سلام';
}
/* {translit} in course text → shown with the chosen transliteration scheme */
function gx(t){ return String(t).replace(/\{([^}]+)\}/g, function(m, x){ return '<i>'+esc(tr(x))+'</i>'; }); }
/* Text-to-speech, if the device has a Persian voice. Off for now: S.voice is cleared at start-up */
function faVoice(){
  try { var vs = speechSynthesis.getVoices(); return vs.filter(function(v){ return v.voiceURI === S.voice; })[0] || vs.filter(function(v){ return /^fa/i.test(v.lang); })[0] || null; } catch(e){ return null; }
}
function speak(text){
  try { var u = new SpeechSynthesisUtterance(text.replace(/…/g, '')); var v = faVoice(); if (v) u.voice = v; u.lang = 'fa-IR'; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch(e){}
}
function playBtn(fa){ return S.voice ? '<button class="play" data-act="speak" data-arg="'+encodeURIComponent(stripVow(fa))+'">▶</button>' : ''; }

var VIEWS = {
  home: function(){
    var due = dueIds().length, nx = nextLesson(), btns = [], lines = [];
    var cont = nx ? '<button class="b" data-act="lesson" data-arg="'+nx.id+'">Continue · Lesson '+nx.n+'</button>' : '';
    var rev = due ? '<button class="b" data-act="review">Review · '+due+'</button>' : '';
    var soon = !nx && LESSONS.filter(function(Ls){ return !isDone(Ls); })[0];
    if (soon) lines.push('Lesson '+soon.n+' is coming soon.');
    if (backlogged()){ lines.push('Over '+BACKLOG+' cards due: review first.'); btns = [rev, cont]; }
    else btns = [cont, rev];
    btns = btns.filter(Boolean);
    if (btns.length) btns[0] = btns[0].replace('class="b"', 'class="b dark"');
    else btns.push('<button class="b off" disabled>All done for now</button>');
    var main = nx
      ? '<div class="kicker">Lesson '+nx.n+'</div><div class="h1">'+nx.title+'</div><div class="fa home-letters">'+lessonGlyphs(nx)+'</div>'
      : '<div class="big-num">'+due+'</div><div class="home-sub">'+(due===1?'card':'cards')+' to review</div>';
    main += '<div class="home-stats">'+lettersLearned()+' / 32 letters &nbsp;·&nbsp; '+learnedIn(VOCAB.concat(S.myWords))+' words &nbsp;·&nbsp; '+allPhrasesSeen()+' phrases</div>' +
      (nx && due ? '<div class="home-note">'+due+' '+(due===1?'card':'cards')+' to review</div>' : '') +
      lines.map(function(l){ return '<div class="home-note">'+l+'</div>'; }).join('');
    return '<div class="top"><div><button class="left" data-act="lessons">Lessons</button><button class="left" style="margin-left:18px" data-act="words">Words</button></div>' +
           '<button class="right" data-act="settings">Settings</button></div>' +
      '<div class="plain">'+main+'</div><div class="btns">'+btns.join('')+'</div>';
  },

  words: function(){
    var rows = THEMES.map(function(T){
      return '<div class="lrow" data-act="theme" data-arg="'+T.id+'"><div class="ln-t"><div>'+T.title+' <span class="muted-s">· Lesson '+lessonOfTheme(T.id).n+'</span></div>' +
        '<div class="fa ln-g" style="letter-spacing:0">'+T.words.slice(0,3).map(function(W){ return vow(W.fa); }).join('  ·  ')+'</div></div>' +
        '<div class="ln-s">'+learnedIn(T.words)+' / '+T.words.length+'</div></div>';
    }).join('');
    var mine = '<div class="lrow" data-act="theme" data-arg="mine"><div class="ln-t"><div>My words</div>' +
      '<div class="muted-s">'+(S.myWords.length ? S.myWords.length+' added' : 'Add your own words')+'</div></div><div class="ln-s">›</div></div>';
    var prow = PHRASESETS.map(function(Ps){
      var T = THEMES.filter(function(x){ return x.id === Ps.after; })[0];
      return '<div class="lrow" data-act="theme" data-arg="'+Ps.id+'"><div class="ln-t"><div>'+Ps.title+'</div>' +
        '<div class="muted-s">Lesson '+lessonOfTheme(Ps.id).n+'</div></div>' +
        '<div class="ln-s">'+learnedIn(Ps.phrases)+' / '+Ps.phrases.length+'</div></div>';
    }).join('');
    var tips = '<div class="lrow" data-act="spoken"><div class="ln-t"><div>Spoken Tehran</div><div class="muted-s">How everyday speech differs from writing</div></div><div class="ln-s">›</div></div>';
    return bar('Back', '') +
      '<div class="h1" style="margin:10px 0 6px">Words</div>' +
      '<div class="home-sub" style="margin:0 0 10px">Everything you\'ll learn, by theme. New words and phrases arrive through lessons; your own words go straight into reviews.</div>' +
      '<div class="lessons">'+mine+rows+'<div class="sect">Phrases</div>'+tips+prow+'</div>';
  },

  theme: function(v){
    var mine = v.id === 'mine', Ps = PHRASESETS.filter(function(x){ return x.id === v.id; })[0];
    var T = mine ? { title:'My words', words:S.myWords } : Ps ? { title:Ps.title, words:Ps.phrases } : THEMES.filter(function(x){ return x.id === v.id; })[0];
    var rows = T.words.map(function(W){
      var c = S.cards[W.id], st = c ? (c.reps >= 2 ? '●' : '◐') : '○';
      return '<div class="wrow"'+(mine ? ' data-act="editword" data-arg="'+W.id+'"' : '')+'><span class="st">'+st+'</span>' +
        '<span class="wt"><b>'+esc(tr(W.tr))+'</b> · '+esc(W.en)+'</span><span class="fa">'+vow(W.fa)+'</span></div>';
    }).join('') || '<div class="home-sub" style="margin-top:20px">No words yet.</div>';
    return '<div class="top"><button class="left" data-act="words">Back</button><button class="right" data-act="'+(mine?'addword':'noop')+'">'+(mine?'+ Add':'')+'</button></div>' +
      '<div class="h1" style="margin:10px 0 4px">'+esc(T.title)+'</div>' +
      '<div class="home-sub" style="margin:0 0 8px">○ new &nbsp; ◐ learning &nbsp; ● known</div>' +
      '<div class="lessons">'+rows+'</div>' +
      (canPractise(v.id) && T.words.length ? '<div class="btns" style="margin-top:12px"><button class="b dark" data-act="trytheme" data-arg="'+v.id+'">Practise all '+T.words.length+(Ps ? ' phrases' : ' words')+'</button></div>' : '');
  },

  spoken: function(){
    var rows = SPOKEN_TIPS.map(function(t){
      return '<div class="tip"><div class="tip-r">'+t.rule+'</div>' +
        '<div class="tip-e"><span>'+fi(vow(t.ex[0][0]))+' <i>'+esc(tr(t.ex[0][1]))+'</i></span><span class="arr">→</span><span>'+fi(t.ex[1][0])+' <i>'+esc(tr(t.ex[1][1]))+'</i></span></div></div>';
    }).join('');
    return '<div class="top"><button class="left" data-act="words">Back</button><button class="right"></button></div>' +
      '<div class="h1" style="margin:10px 0 4px">Spoken Tehran</div>' +
      '<div class="home-sub" style="margin:0 0 10px;text-align:left">Written Persian is the same everywhere. Everyday speech in Tehran shortens it in a few regular ways. Cards show the spoken form under "Spoken in Tehran".</div>' +
      '<div class="lessons">'+rows+'</div>';
  },

  wordform: function(v){
    var W = v.id ? vocabById(v.id) : { fa:'', tr:'', en:'' };
    return '<div class="top"><button class="left" data-act="theme" data-arg="mine">Cancel</button><button class="right"></button></div>' +
      '<div class="h1" style="margin:10px 0 14px">'+(v.id ? 'Edit word' : 'Add a word')+'</div>' +
      '<div class="form-f"><label>Farsi</label><input id="f-fa" dir="rtl" class="fa-in" autocomplete="off" autocorrect="off" spellcheck="false" value="'+esc(W.fa)+'"></div>' +
      '<div class="form-f"><label>Transliteration</label><input id="f-tr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. ketâb" value="'+esc(tr(W.tr))+'"></div>' +
      '<div class="form-f"><label>English</label><input id="f-en" autocomplete="off" value="'+esc(W.en)+'"></div>' +
      '<div class="home-note" id="f-msg" style="text-align:left"></div>' +
      '<div style="flex:1"></div>' +
      '<div class="btns">' + (v.id ? '<button class="b" data-act="delword" data-arg="'+v.id+'">'+(v.confirm ? 'Tap again to delete' : 'Delete')+'</button>' : '') +
      '<button class="b dark" data-act="saveword" data-arg="'+(v.id||'')+'">Save</button></div>';
  },

  lessons: function(){
    var rows = LESSONS.map(function(Ls){
      var open = isOpen(Ls), done = isDone(Ls);
      var status = done ? '✓' : open ? 'Start' : reviewed(Ls) ? '' : 'Soon';
      return '<div class="lrow'+(open?'':' locked')+'"'+(open?' data-act="lesson" data-arg="'+Ls.id+'"':'')+'>' +
        '<div class="ln-n">'+Ls.n+'</div>' +
        '<div class="ln-t"><div>'+Ls.title+'</div><div class="fa ln-g"'+(Ls.items.length ? '' : ' style="letter-spacing:0"')+'>'+lessonGlyphs(Ls)+'</div></div>' +
        '<div class="ln-s">'+status+'</div></div>';
    }).join('');
    return bar('Back', '') +
      '<div class="h1" style="margin:10px 0 6px">Lessons</div>' +
      '<div class="home-sub" style="margin:0 0 10px">'+lettersLearned()+' of 32 letters learned</div>' +
      '<div class="lessons">'+rows+'</div>';
  },

  // ---- lesson: introduce one letter or vowel mark ----
  intro: function(v){
    var L = BY[v.id], total = LESSON.steps, help = '', top, row = '', exRows = L.exs || [];
    if (L.kind === 'num'){
      top = onLine(L.ch, 'letter intro');
      exRows = [ { pos:'word', fa:L.word, tr:'', en:'' } ];
      if (L.spoken) exRows.push({ pos:'spoken', fa:'', tr:L.spoken, en:'in Tehran' });
      if (L.arabic) exRows.push({ pos:'also seen', fa:'<span class="arabd">'+L.arabic+'</span>', tr:'', en:'Arabic-style digit' });
    } else if (L.kind === 'mark' || L.kind === 'extra'){
      if (L.kind === 'mark' && !S.seen.marks) help = 'Short vowels are small marks above or below a letter. Normal Persian writing leaves them out; you can toggle their visibility in Settings.';
      top = onLine(L.show, 'letter intro');
      if (L.row) row = '<div class="forms syl">' + L.row.map(function(s){ return '<div>'+onLine(s[0])+'<small>'+(s[2] != null ? s[2] : esc(tr(s[1])))+'</small></div>'; }).join('') + '</div>';
    } else {
      if (!S.seen.forms) help = 'Letters change shape by position. Tap a shape to see how it\'s written.';
      else if (!L.joins && !S.seen.nj) help = 'Doesn\'t join to the next letter, so a small gap follows it.';
      if (!help && !S.seen.write) help = 'Tap a shape to see how it\'s written.';
      top = onLine(L.ch, 'letter intro');
      row = '<div class="forms">' + L.forms.map(function(f,k){ return '<div class="form" data-act="write" data-arg="'+k+'">'+onLine(tj(f))+'<small>'+POS[k]+'</small></div>'; }).join('') + '</div>';
    }
    var exs = exRows.map(function(e){
      var t = [e.tr ? esc(tr(e.tr)) : '', e.en || ''].filter(Boolean).join(' · ');
      var fa = vow(e.fa||''); if (!L.kind) fa = hl(fa, letterChars(L)); else if (L.kind === 'mark') fa = hl(fa, [], markChars(L));   // the letter or mark shows in colour
      return '<div class="ex"><span class="pos">'+(e.pos||'')+'</span><span class="t">'+t+'</span><span class="fa">'+fa+'</span></div>';
    }).join('');
    var T = v.tour ? TOURBY[v.tour] : null;
    if (T){ help = ''; }
    var note = T ? T.body : L.kind === 'num' ? (L.note ? numNote(L) : '') : (L.note ? letterNote(L.note) : '');
    return bar('Close', '', v.step/total) +
      '<div class="card">' + (T ? '<div class="kicker">How it works · '+esc(T.title)+'</div>' : '') + top +
        '<div class="sound">'+esc(say(L))+'</div>' +
        '<div class="meta">'+esc(tr(L.name))+'</div>' + row +
        '<div class="exs">'+exs+'</div>' +
        ((note || help) ? '<div class="notebox">' + (note ? (/^<div>/.test(note) ? note : '<div>'+note+'</div>') : '') + (help ? '<div>'+help+'</div>' : '') + '</div>' : '') +
      '</div>' +
      '<div class="btns"><button class="b dark" data-act="next">Next</button></div>' +
      (v.write != null ? writeSheet(L, v.write) : '');
  },

  // ---- lesson: numbers in a sentence (digits in colour; the letters are not taught yet) ----
  numex: function(v){
    var ex = NUM_EXAMPLES.map(function(X){
      var fa = vow(X.fa).replace(/[۰-۹]+/g, function(d){ return '<span class="hl">'+d+'</span>'; });
      var nb = function(t){ return esc(tr(t)).replace(/-/g, '\u2011'); };   // hyphens that never break a number apart
      return '<div class="numex"><div class="fa phrase">'+fa+'</div><div class="ptr">'+nb(X.tr)+'</div><div class="meta">'+esc(X.en)+'</div>' +
        (X.sp ? '<div class="note">Spoken: '+fi(vow(X.spFa).replace(/[۰-۹]+/g, function(d){ return '<span class="hl">'+d+'</span>'; }))+'</div><div class="ptr">'+nb(X.sp)+'</div>' : '') + (X.note ? '<div class="exnote">'+esc(X.note)+'</div>' : '') + '</div>';
    }).join('');
    return bar('Close', '', v.step / LESSON.steps) +
      '<div class="card peek">' +
        '<div class="badge">A look ahead</div><div class="kicker">Numbers in a sentence</div>' + ex +
        '<div class="notebox">'+letterNote(NUM_EXAMPLES_NOTE)+'</div>' +
      '</div>' +
      '<div class="btns"><button class="b dark" data-act="next">Next</button></div>';
  },

  // ---- lesson: all ten digits, Western and Persian side by side ----
  digits: function(v){
    function col(from){
      var rows = '';
      for (var d = from; d < from + 5; d++){ var N = BY['n'+d];
        rows += '<div class="drow"><span class="dw">'+d+'</span><span class="fa dp">'+N.ch+'</span><span class="fa dn">'+vow(N.word)+'</span><span class="dt">'+esc(tr(N.name))+(N.spoken ? ' · '+esc(tr(N.spoken)) : '')+'</span></div>'; }
      return '<div class="dcol">'+rows+'</div>';
    }
    var arab = [];
    for (var d = 0; d < 10; d++) if (BY['n'+d].arabic) arab.push('<span class="fa arabd">'+BY['n'+d].arabic+'</span> for '+d);
    return bar('Close', '', v.step / LESSON.steps) +
      '<div class="card">' +
        '<div class="kicker">All ten digits</div>' +
        '<div class="digits">'+col(0)+col(5)+'</div>' +
        '<div class="notebox"><div>Western and Persian digits side by side, with each number written as a word. After the dot: how it\'s said in Tehran.</div><div><b>Note:</b> some print and old signs use Arabic-style digits that look different: '+arab.join(', ')+'.</div></div>' +
      '</div>' +
      '<div class="btns"><button class="b dark" data-act="next">Next</button></div>';
  },

  // ---- lesson: a group of new numbers on one card ----
  nums: function(v){
    var Ns = v.ids.map(function(id){ return BY[id]; });
    var cells = Ns.map(function(N){
      return '<div>' + onLine(N.ch, 'numd') + '<div class="sound">'+esc(tr(N.name))+'</div><div class="fa nw">'+vow(N.word)+'</div>' +
        (N.spoken ? '<small>'+esc(tr(N.spoken))+' in Tehran</small>' : '') + (N.arabic ? '<small>also <span class="fa arabd">'+N.arabic+'</span></small>' : '') + '</div>';
    }).join('');
    var notes = (v.ids.indexOf('n0') >= 0 ? '<div>'+DIGITS_NOTE+'</div>' : '') +
      Ns.filter(function(N){ return N.note; }).map(function(N){ return '<div>'+numNote(N)+'</div>'; }).join('') +
      (v.ids.indexOf('n0') >= 0 ? '<div>'+ZERO_NOTE+'</div>' : '');
    return bar('Close', '', v.step / LESSON.steps) +
      '<div class="card">' +
        '<div class="kicker">New numbers</div>' +
        '<div class="numrow" style="grid-template-columns:repeat('+Ns.length+',1fr)">'+cells+'</div>' +
        (notes ? '<div class="notebox">'+notes+'</div>' : '') +
      '</div>' +
      '<div class="btns"><button class="b dark" data-act="next">Next</button></div>';
  },

  // ---- lesson: quiz (two kinds) ----
  quiz: function(v){
    var q = v.q, L = BY[q.id], prompt, answered = '';
    var choices = q.keys.map(function(k){
      var cls = v.marks[k] || '', dis = v.answered || v.marks[k];
      return '<button class="b '+cls+(q.type==='pick'?' glyphb':'')+(q.type==='read'?' readb':'')+'" data-act="pick" data-arg="'+k+'"'+(dis?' disabled':'')+'>'+q.labels[k]+'</button>';
    }).join('');
    if (q.type === 'read'){
      prompt = onLine(vow(q.glyph), 'word') +
               '<div class="meta">'+(v.answered ? esc(tr(q.word.tr))+' · '+q.word.en : 'How is it read?')+'</div>';
    } else if (q.type === 'pick'){
      prompt = '<div class="big-sound">'+esc(say(L))+'</div><div class="meta">'+esc(tr(L.name))+'</div>' +
               '<div class="meta" style="margin-top:14px">'+(v.answered ? '' : 'Which letter?')+'</div>';
    } else {
      var isWord = q.glyph.length > 3;
      prompt = onLine(isWord ? q.glyph : tj(q.glyph), isWord ? 'word' : 'letter') +
               '<div class="meta'+(L.kind === 'mark' ? ' below' : '')+'">'+(v.answered ? esc(tr(L.name)) + (L.kind ? '' : ' · '+POS[q.form]) : (L.kind === 'num' ? 'Which number?' : L.kind === 'mark' ? 'Which vowel sound?' : 'Which sound?'))+'</div>';
    }
    return bar('Close', '', v.step/LESSON.steps) +
      '<div class="card">'+prompt+'</div>' +
      '<div class="choices">'+choices+'</div>' +
      '<div class="btns" style="margin-top:10px"><button class="b '+(v.answered?'dark':'off')+'" data-act="next"'+(v.answered?'':' disabled')+'>Continue</button></div>';
  },

  // ---- flashcard (lesson words + review) ----
  flash: function(v){
    var it = v.item, front, back = '';
    if (it.kind === 'letter'){
      front = onLine(glyph(it.L), 'letter');
      if (v.revealed) back = '<div class="sound">'+esc(say(it.L))+'</div><div class="meta">'+esc(tr(it.L.name))+'</div>';
    } else if (it.kind === 'vocab' && it.rev){
      var V = it.W;
      front = '<div class="big-en">'+esc(V.en)+'</div>' + (v.revealed ? '' : '<div class="meta">In Farsi?</div>');
      if (v.revealed){
        back = onLine(vow(V.fa), 'word') + '<div class="sound">'+esc(tr(V.tr))+'</div>';
        if (V.spoken) back += '<div class="note">Spoken in Tehran: '+fi(V.spokenFa)+' '+esc(tr(V.spoken))+'</div>';
        back += exampleLine(V);
      }
    } else if (it.kind === 'read'){
      var R = it.W;
      front = '<div class="fa phrase mv">'+faFront(R, it.id)+'</div><div class="meta" style="margin-top:12px">'+esc(R.en)+'</div>' +
        (!v.revealed && !S.seen.readit ? '<div class="notebox" style="margin-top:18px">Read it aloud, then tap to check the pronunciation.</div>' : '');
      if (v.revealed){
        back = '<div class="ptr" style="margin-top:14px">'+esc(tr(R.tr))+' '+playBtn(R.fa)+'</div>';
        if (R.spoken) back += '<div class="note">Spoken in Tehran: '+fi(R.spokenFa)+'<br>'+esc(tr(R.spoken))+'</div>';
      }
    } else if (it.kind === 'say'){
      var X = it.W;
      front = '<div class="big-tr mv">'+esc(tr(X.tr))+'</div>' + (v.revealed ? '' : '<div class="meta">Meaning?</div>');
      if (v.revealed){
        back = '<div class="meta" style="font-size:22px;color:#000;margin-top:10px">'+esc(X.en)+'</div><div class="say-fa">'+fi(vow(X.fa))+' '+playBtn(X.fa)+'</div>';
        if (X.spoken) back += '<div class="note">Spoken: '+fi(X.spokenFa)+' '+esc(tr(X.spoken))+'</div>';
      }
    } else if (it.kind === 'phrase'){
      var P = it.W;
      front = '<div class="fa phrase mv">'+faFront(P, it.id)+'</div>';
      if (v.revealed){
        back = '<div class="ptr">'+esc(tr(P.tr))+' '+playBtn(P.fa)+'</div><div class="meta">'+esc(P.en)+'</div>';
        if (P.spoken) back += '<div class="note">Spoken in Tehran: '+fi(P.spokenFa)+'<br>'+esc(tr(P.spoken))+'</div>';
      }
    } else {
      var W = it.W;
      front = onLine(faFront(W, it.id), 'word');
      if (v.revealed){
        back = '<div class="sound">'+esc(tr(W.tr))+' '+playBtn(W.fa)+'</div><div class="meta">'+W.en+'</div>';
        if (W.spoken) back += '<div class="note">Spoken in Tehran: '+fi(W.spokenFa)+' '+esc(tr(W.spoken))+'</div>';
        if (W.note) back += '<div class="note">'+W.note+'</div>';
        if (it.kind === 'vocab') back += exampleLine(W);
      }
    }
    var frac = v.total ? v.done / v.total : null;
    var btns = v.revealed
      ? '<div class="row"><button class="b" data-act="rate" data-arg="0">Didn\'t get it</button>' +
        '<button class="b dark" data-act="rate" data-arg="2">Got it</button></div>'
      : '<button class="b dark" data-act="reveal">Show</button>';
    return bar('Close', '', frac) +
      '<div class="card tap" data-act="reveal">' + (v.mode === 'new' && !S.cards[it.id] ? '<div class="tag">New</div>' : '') + front + (back ? '<div class="reveal-in">'+back+'</div>' : '') +
        (!v.revealed && !S.seen.tap && it.kind !== 'read' ? '<div class="hint">Try to read it, then tap.</div>' : '') +
      '</div>' +
      '<div class="btns">'+btns+'</div>';
  },

  // ---- generic multiple choice (meaning, spot the letter, fill the blank, grammar) ----
  mc: function(v){
    var q = v.q;
    var choices = q.keys.map(function(k){
      var cls = v.marks[k] || '', dis = v.answered || v.marks[k];
      var label = v.answered && q.labelsDone && q.labelsDone[k] || q.labels[k];
      return '<button class="b '+cls+' '+(q.cls||'')+'" data-act="mcpick" data-arg="'+k+'"'+(dis?' disabled':'')+'>'+label+'</button>';
    }).join('');
    var frac = v.mode === 'lesson' ? v.step / LESSON.steps : (v.total ? v.done / v.total : null);
    return bar('Close', '', frac) +
      '<div class="card">' + (v.answered && q.promptDone ? q.promptDone : q.prompt) + '</div>' +
      '<div class="choices">'+choices+'</div>' +
      '<div class="btns" style="margin-top:10px"><button class="b '+(v.answered?'dark':'off')+'" data-act="mcnext"'+(v.answered?'':' disabled')+'>Continue</button></div>';
  },

  // ---- Say it: a spoken phrase, from transliteration ----
  sayc: function(v){
    var X = SAYBY[v.id], first = !S.seen.say;
    return bar('Close', '', v.step / LESSON.steps) +
      '<div class="card">' +
        '<div class="kicker">Say it</div>' +
        '<div class="big-tr">'+esc(tr(X.tr))+'</div>' +
        '<div class="meta" style="margin-top:10px">'+esc(X.en)+'</div>' +
        '<div class="say-fa">'+fi(vow(X.fa))+' '+playBtn(X.fa)+'</div>' +
        (X.spoken ? '<div class="note">Spoken: '+fi(X.spokenFa)+' '+esc(tr(X.spoken))+'</div>' : '') +
        (first ? '<div class="notebox">Learn it from the transliteration. You don\'t need to read the Farsi yet; you\'ll be able to soon.</div>' : '') +
      '</div>' +
      '<div class="btns"><button class="b dark" data-act="next">Next</button></div>';
  },

  // ---- Grammar card ----
  gram: function(v){
    var g = GBY[v.g], mk = g.asWritten ? function(t){ return t; } : vow;
    var ex = g.ex.map(function(e){ return '<div class="ex"><span class="t">'+gx(e[1])+' · '+esc(e[2])+'</span><span></span><span class="fa">'+mk(e[0])+'</span></div>'; }).join('');
    return bar('Close', '', v.step / LESSON.steps) +
      '<div class="card" style="text-align:left;align-items:stretch">' +
        '<div class="kicker">Grammar</div>' +
        '<div class="gtitle">'+esc(g.title)+'</div>' +
        '<div class="gbody">'+mk(gx(g.body))+'</div>' +
        (ex ? '<div class="exs gex">'+ex+'</div>' : '') +
      '</div>' +
      '<div class="btns"><button class="b dark" data-act="next">Next</button></div>';
  },

  // ---- Lesson 0: how the app works ----
  tour: function(v){
    var T = TOURBY[v.id], demo = '';
    if (T.demo === 'quiz') demo = onLine('ب', 'letter') + '<div class="meta">Which sound?</div>' +
      '<div class="row"><button class="b warn" disabled>'+esc(say(BY.pe))+'</button><button class="b ok" disabled>'+esc(say(BY.be))+'</button><button class="b" disabled>'+esc(say(BY.te))+'</button></div>';
    if (T.demo === 'print') demo = onLine('ر م ن د', 'word') + '<div class="meta">printed</div>';
    if (T.demo === 'read') demo = onLine(vow('بابا'), 'word') + '<div class="sound">'+esc(tr('bAbA'))+'</div><div class="meta">dad</div>' +
      '<div class="row"><button class="b" disabled>Didn\'t get it</button><button class="b dark" disabled>Got it</button></div>';
    if (T.demo === 'grammar'){ var g = GBY.g1;
      demo = '<div style="text-align:left"><div class="kicker">Grammar</div><div class="gtitle">'+esc(g.title)+'</div>' +
        '<div class="exs gex"><div class="ex"><span class="t">'+gx(g.ex[0][1])+' · '+esc(g.ex[0][2])+'</span><span></span><span class="fa">'+vow(g.ex[0][0])+'</span></div></div></div>'; }
    return bar('Close', '', v.step / LESSON.steps) +
      '<div class="card">' +
        '<div class="kicker">How it works</div>' +
        '<div class="gtitle">'+esc(T.title)+'</div>' +
        (demo ? '<div class="demo">'+demo+'</div>' : '') +
        '<div class="notebox">'+T.body+'</div>' +
      '</div>' +
      '<div class="btns"><button class="b dark" data-act="next">Next</button></div>';
  },

  done: function(v){
    return bar('', '') +
      '<div class="plain"><div class="h1">'+(v.title||'Done')+'</div><div class="home-sub">'+(v.sub||'')+'</div></div>' +
      '<div class="btns"><button class="b dark" data-act="home">Finish</button></div>';
  },

  restore: function(v){
    return bar('Back', '') +
      '<div class="h1" style="margin:10px 0 8px">Restore backup</div>' +
      '<div class="home-sub" style="margin:0 0 10px;text-align:left">Paste a backup copied from this app. It replaces the progress on this device.</div>' +
      '<textarea id="bk-in" class="bk" style="flex:1" placeholder="Paste here"></textarea>' +
      '<div class="home-note" id="bk-err" style="text-align:left"></div>' +
      '<div class="btns" style="margin-top:10px"><button class="b dark" data-act="restore">Restore</button></div>';
  },

  settings: function(){
    function on(c){ return c ? ' on' : ''; }
    return bar('Back', '') +
      '<div class="plain" style="justify-content:flex-start;overflow-y:auto"><div class="set">' +
        '<div class="h1" style="margin-top:8px">Settings</div>' +
        '<h3>Transliteration</h3>' +
        '<div class="row"><button class="b'+on(S.scheme==='default')+'" data-act="scheme" data-arg="default">â / a</button>' +
        '<button class="b'+on(S.scheme==='finnish')+'" data-act="scheme" data-arg="finnish">a / ä</button></div>' +
        '<div class="preview">'+fi('آب')+' '+tr('Ab')+' &nbsp;·&nbsp; '+fi('مَرد')+' '+tr('mard')+'</div>' +
        '<h3>Vowel marks</h3>' +
        '<div class="row"><button class="b'+on(S.vowels)+'" data-act="vowels" data-arg="1">Show</button>' +
        '<button class="b'+on(!S.vowels)+'" data-act="vowels" data-arg="0">Hide</button></div>' +
        '<div class="preview">'+fi(vow('مادَر'))+'</div>' +
        '<div class="row" style="margin-top:10px"><button class="b'+on(S.fade)+'" data-act="fade">'+(S.fade ? 'Fading on known cards' : 'Fade on known cards: off')+'</button></div>' +
        '<div class="preview">Vowel marks disappear from cards you\'ve got right three times in a row.</div>' +
        '<h3>Backup</h3>' +
        '<div class="row"><button class="b" data-act="backup">Copy backup</button><button class="b" data-act="restoreview">Restore</button></div>' +
        '<div class="preview" id="bk-msg">Copies all progress and your own words as text you can paste into Notes.</div>' +
        '<textarea id="bk-out" class="bk" readonly style="display:none"></textarea>' +
        (DEV_HOST ? '<h3>Developer</h3>' +
        '<div class="row"><button class="b'+on(S.dev)+'" data-act="dev">'+(S.dev?'Developer mode: on':'Developer mode')+'</button></div>' +
        '<div class="preview">Shows card numbers (#12), a Skip button on lesson and review cards, and unlocks all lessons. Only on localhost, never on the live site.</div>' : '') +
        '<h3>Progress</h3>' +
        '<div class="row"><button class="b" data-act="reset">Start over</button></div>' +
        '<div class="preview">Demo version: progress may not be kept after closing the app.</div>' +
      '</div></div>';
  }
};

/* =========================================================
   WRITING GUIDE
   ========================================================= */
function writeSheet(L, k){
  var parts = strokesFor(L, k) || [];
  function dotsOf(p){ return p.dots || (p.dot ? [p.dot] : null); }
  var svg = '<svg viewBox="0 0 300 220" id="wsvg">' +
    '<line x1="0" y1="130" x2="300" y2="130" stroke="#c8c8c8" stroke-width="1.5"/>' +
    parts.map(function(p){
      var ds = dotsOf(p);
      if (ds) return ds.map(function(d){ return '<circle cx="'+d[0]+'" cy="'+d[1]+'" r="8" fill="#e4e4e4"/>'; }).join('');
      return '<path d="'+p.d+'" fill="none" stroke="#e4e4e4" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>';
    }).join('') +
    parts.map(function(p, i){
      var ds = dotsOf(p);
      if (ds) return '<g class="ink" data-i="'+i+'" opacity="0">' + ds.map(function(d){ return '<circle cx="'+d[0]+'" cy="'+d[1]+'" r="8" fill="#000"/>'; }).join('') + '</g>';
      return '<path class="ink" data-i="'+i+'" data-at="'+(p.at || 0.5)+'" d="'+p.d+'" fill="none" stroke="#000" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>';
    }).join('') +
    '<g id="wmarks"></g><circle id="pen" r="7" fill="#fff" stroke="#000" stroke-width="3" opacity="0"/>' +
  '</svg>';
  var dotSteps = parts.filter(function(p){ return dotsOf(p); });
  var nDots = dotSteps.reduce(function(n, p){ return n + dotsOf(p).length; }, 0);
  var tips = ['Start at <b>1</b>, follow the arrow.'];
  if (k >= 2) tips.push('Right-hand line: joins from the previous letter.');
  if (L.joins && (k === 1 || k === 2)) tips.push('Left-hand line: joins to the next letter.');
  if (nDots) tips.push(nDots > 1 ? 'Dots last.' : 'Dot last.');
  if (parts.some(function(p){ return p.madda; })) tips.push('Stroke 2 (the hat, '+fi('آ')+') is only for the â sound.');
  var wt = writeTip(L, k); if (wt) tips.push(wt);
  return '<div class="sheet">' + bar('', '') +
    '<div class="card">' +
      '<div class="fa glyph">'+(L.id === 'alef' && k === 1 ? 'ا &nbsp; آ' : L.forms[k])+'</div>' +
      '<div class="meta">'+esc(tr(L.name))+' · '+POS[k]+'</div>' + svg +
      '<div class="steps">'+tips.join('<br>')+'</div>' +
      '<div class="wnav">' +
        '<button class="nav" data-act="wmove" data-arg="1"'+(k >= 3 ? ' disabled' : '')+'>&#8249;</button>' +
        '<div class="dots">'+[3,2,1,0].map(function(j){ return '<span class="'+(j===k?'on':'')+'">'+POS[j]+'</span>'; }).join('')+'</div>' +
        '<button class="nav" data-act="wmove" data-arg="-1"'+(k <= 0 ? ' disabled' : '')+'>&#8250;</button>' +
      '</div>' +
    '</div>' +
    '<div class="row"><button class="b" data-act="replay">Replay</button><button class="b dark" data-act="closewrite">Close</button></div>' +
  '</div>';
}
var animId = 0;
function animateWriting(){
  var svg = document.getElementById('wsvg'); if (!svg) return;
  var my = ++animId;
  var inks = Array.prototype.slice.call(svg.querySelectorAll('.ink'));
  var marks = svg.querySelector('#wmarks'), pen = svg.querySelector('#pen');
  var spots = badgeSpots(inks);
  marks.innerHTML = '';
  inks.forEach(function(el){
    if (el.tagName === 'path'){ var len = el.getTotalLength(); el.style.strokeDasharray = len; el.style.strokeDashoffset = len; }
    else el.setAttribute('opacity','0');
  });
  var NS = 'http://www.w3.org/2000/svg';
  function badge(x, y, num){
    var g = document.createElementNS(NS,'g');
    g.innerHTML = '<circle cx="'+x+'" cy="'+y+'" r="11" fill="#000"/><text x="'+x+'" y="'+(y+4.5)+'" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="-apple-system,Helvetica,Arial">'+num+'</text>';
    marks.appendChild(g);
  }
  function arrow(el){
    // open chevron ">" sitting on the stroke, pointing the way the pen moves
    var len = el.getTotalLength(), at = len * (+el.getAttribute('data-at') || 0.5);
    var a = el.getPointAtLength(Math.min(len, at + 6)), b = el.getPointAtLength(Math.max(0, at - 6));
    var ang = Math.atan2(a.y - b.y, a.x - b.x), arm = 15, spread = 0.75;
    var tip = { x: a.x + Math.cos(ang)*4, y: a.y + Math.sin(ang)*4 };
    var l = { x: tip.x - Math.cos(ang - spread)*arm, y: tip.y - Math.sin(ang - spread)*arm };
    var r = { x: tip.x - Math.cos(ang + spread)*arm, y: tip.y - Math.sin(ang + spread)*arm };
    var t = document.createElementNS(NS,'polyline');
    t.setAttribute('points', l.x+','+l.y+' '+tip.x+','+tip.y+' '+r.x+','+r.y);
    t.setAttribute('fill','none'); t.setAttribute('stroke','#000'); t.setAttribute('stroke-width','4');
    t.setAttribute('stroke-linecap','round'); t.setAttribute('stroke-linejoin','round');
    marks.appendChild(t);
  }
  var i = 0;
  function nextStroke(){
    if (my !== animId) return;
    if (i >= inks.length){ pen.setAttribute('opacity','0'); return; }
    var el = inks[i], num = i + 1, spot = spots[i]; i++;
    if (el.tagName !== 'path'){
            pen.setAttribute('opacity','0');
      setTimeout(function(){ if (my !== animId) return; badge(spot.x, spot.y, num); el.setAttribute('opacity','1'); setTimeout(nextStroke, 500); }, 250);
      return;
    }
    var len = el.getTotalLength(), p0 = el.getPointAtLength(0), dur = Math.max(900, len * 6), t0 = null;
    badge(spot.x, spot.y, num);
    pen.setAttribute('opacity','1');
    function frame(ts){
      if (my !== animId) return;
      if (t0 === null) t0 = ts;
      var t = Math.min(1, (ts - t0) / dur), e = t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;
      el.style.strokeDashoffset = len * (1 - e);
      var pt = el.getPointAtLength(len * e); pen.setAttribute('cx', pt.x); pen.setAttribute('cy', pt.y);
      if (t < 1) requestAnimationFrame(frame);
      else { arrow(el); setTimeout(nextStroke, 350); }
    }
    requestAnimationFrame(frame);
  }
  setTimeout(nextStroke, 300);
}

/* =========================================================
   LESSON FLOW
   For each group: introduce letters → quiz them (plus earlier ones) → next group.
   Then read the lesson's words.
   ========================================================= */
var LESSON = null;
/* Shuffle questions so the same item never comes twice in a row */
function apart(qs){
  for (var t = 0; t < 60; t++){ var o = shuffle(qs); if (o.every(function(q, i){ return !i || q.id !== o[i-1].id; })) return o; }
  return shuffle(qs);
}
function quizStep(type, id, pool){ return { t:'quiz', type:type, id:id, pool:pool }; }
function hasLookalike(id, pool){
  var L = BY[id]; if (!L.fam) return false;
  return pool.some(function(o){ return o !== id && BY[o].fam === L.fam && !BY[o].kind; });
}
function typeFor(id, pool, second){
  if (BY[id].quizWords) return 'read';
  return second && hasLookalike(id, pool) ? 'pick' : 'sound';
}
function buildLesson(Ls){
  var steps = [], prev = knownBefore(Ls), known = prev.slice(), inLesson = [];
  function gramSteps(){ steps.push({ t:'gram', g:Ls.g }); }
  if (Ls.g && Ls.gFirst) gramSteps();   // Lesson 0 opens with its card
  // 1. Say it: phrase cards, then "what does it mean?" (sayAfter:n = after the n-th group instead of first)
  function saySteps(){
    Ls.say.forEach(function(id){ steps.push({ t:'say', id:id }); });
    if (Ls.primer) TOUR.forEach(function(t){ steps.push({ t:'tour', id:t.id }); });   // Lesson 0: how it works, no questions
    else shuffle(Ls.say).forEach(function(id){ steps.push({ t:'sayq', id:id }); });
  }
  if (!Ls.sayAfter) saySteps();
  // 2–3. New letters / numbers, each group followed by a quiz
  if (Ls.items.length){
    var isNum = BY[Ls.items[0]].kind === 'num';
    var prevSame = prev.filter(function(id){ return (BY[id].kind === 'num') === isNum; });
    Ls.groups.forEach(function(g, gi){
      if (isNum) steps.push({ t:'nums', ids:g });   // numbers: the whole group on one card
      else g.forEach(function(id){ steps.push({ t:'intro', id:id }); });
      known = known.concat(g);
      var pool = known.slice(), qs = [];
      g.forEach(function(id){
        qs.push(quizStep(typeFor(id, pool, false), id, pool));
        if (!isNum) qs.push(quizStep(typeFor(id, pool, true), id, pool));   // numbers: one question each
      });
      pickN(inLesson, 3).forEach(function(id){ qs.push(quizStep(typeFor(id, pool, false), id, pool)); });
      pickN(prevSame, Ls.groups.length > 2 ? 1 : 2).forEach(function(id){ qs.push(quizStep(typeFor(id, pool, true), id, pool)); });
      inLesson = inLesson.concat(g);
      apart(qs).forEach(function(s){ steps.push(s); });
      if (Ls.sayAfter === gi + 1) saySteps();
    });
  }
  if (Ls.items.indexOf('n9') >= 0) steps.push({ t:'digits' });   // all ten digits together
  // Number lessons: a few sums
  if (Ls.items.some(function(id){ return BY[id].kind === 'num'; })) for (var m = 0; m < 3; m++) steps.push({ t:'math', n:Ls.n });
  if (Ls.items.indexOf('n9') >= 0) steps.push({ t:'numex' });   // numbers in a sentence: a first look
  // 4. Spot the letters: which of these words contains …?
  var spotable = Ls.items.filter(function(id){ return !BY[id].kind; });
  pickN(spotable, 3).forEach(function(id){ steps.push({ t:'spot', id:id }); });
  // 5. Read: words using only letters learned so far
  var words = Ls.read ? WORDS.filter(function(W){ return W.lesson === Ls.read && readableAt(W.fa, Ls.n); }) : [];   // only words whose letters are all taught
  shuffle(words).forEach(function(W){ steps.push({ t:'word', W:W }); });
  // Read it: sentences you can now read, with English, pronunciation on tap
  var isNumLesson = Ls.items.some(function(id){ return BY[id].kind === 'num'; });
  var reads = Ls.n >= 1 && !isNumLesson ? readSteps(Ls, Ls.T ? 2 : 3) : [];   // number lessons stay on numbers; these sentences come in the next lesson
  reads.forEach(function(x){ steps.push(x); });
  // Theme lessons: new words, then phrases, then a few fill-in-the-blanks
  if (Ls.T) Ls.T.words.forEach(function(W){ steps.push({ t:'new', W:W }); });
  if (Ls.P){
    Ls.P.phrases.forEach(function(P){ steps.push({ t:'new', W:P }); });
    pickN(Ls.P.phrases.filter(function(P){ return P.gap; }), 3).forEach(function(P){ steps.push({ t:'clz', P:P }); });
  }
  // 6. Grammar card
  if (Ls.g && !Ls.gFirst) gramSteps();
  LESSON = { L:Ls, steps:steps.length, queue:steps, nWords:words.length, nReads:reads.length };
}
function soundKey(L){ return L.sound; }
/* Generic multiple-choice question: { prompt, promptDone, sub, subDone, keys, labels, correct, cls } */
function mcFrom(opts, correctIdx, labelFn){
  var order = shuffle(opts.map(function(o, i){ return i; })), q = { keys:[], labels:{} };
  order.forEach(function(i, n){ var k = 'o'+n; q.keys.push(k); q.labels[k] = labelFn(opts[i]); if (i === correctIdx) q.correct = k; });
  return q;
}
function sayQ(id){
  function one(x){ return x.fa.trim().indexOf(' ') < 0 && !/[.?!]$/.test(x.en.replace(/\s*\([^)]*\)$/, '')); }   // a word (not a sentence) only gets words as options
  var S0 = SAYBY[id], others = shuffle(SAY.filter(function(x){ return x.en !== S0.en && one(x) === one(S0); })).slice(0, 3).map(function(x){ return x.en; });
  var q = mcFrom([S0.en].concat(others), 0, esc);
  q.prompt = '<div class="big-tr">'+esc(tr(S0.tr))+'</div><div class="meta" style="margin-top:12px">What does it mean?</div>';
  q.promptDone = '<div class="big-tr">'+esc(tr(S0.tr))+'</div><div class="meta" style="margin-top:10px">'+fi(vow(S0.fa))+'</div>';
  q.cls = 'readb';
  return q;
}
/* Words to use in "which of these contains …?": everyday words, reading words and letter examples */
var SPOTPOOL = (function(){
  var seen = {}, out = [];
  VOCAB.concat(WORDS).concat([].concat.apply([], LETTERS.map(function(L){ return L.exs || []; }))).forEach(function(W){
    if (!W.fa || /[۰-۹]/.test(W.fa)) return;
    var k = normFa(W.fa); if (seen[k]) return; seen[k] = 1; out.push(W);
  });
  return out;
})();
/* ---------- Read it: sentences you can read with the letters learned so far ---------- */
/* A letter's note: one point, or a list of points (each on its own line). {irAn}: a pronunciation, in the chosen spelling */
function letterNote(n){
  return (Array.isArray(n) ? n : [n]).map(function(t){ return '<div>'+vow(t.replace(/\{([^}]+)\}/g, function(m, x){ return esc(tr(x)); }))+'</div>'; }).join('');
}
function numNote(N){   // every note starts with the number it is about: "haft (7) opens upward like a V."
  var t = N.note.replace(/\{([^}]+)\}/g, function(m, x){ return esc(tr(x)); });   // {chAr}: a pronunciation, in the chosen spelling
  return '<b>'+esc(tr(N.name))+'</b> ('+N.sound+') '+t;
}
function readableNow(fa){   // all letters taught by now: in this lesson or any finished one
  var n = LESSON ? LESSON.L.n : -1;
  LESSONS.forEach(function(Ls){ if (isDone(Ls)) n = Math.max(n, Ls.n); });
  return readableAt(fa, n);
}
function readableAt(fa, n){ var K = KNOWN_AFTER[n] || {}; return lettersIn(fa).every(function(c){ return K[c]; }); }   // after lesson n
function lettersIn(fa){ return fa.replace(/[ً-ْٰـ‌،؛؟!.?:«»…\s۰-۹0-9]/g, '').replace(/[آأ]/g, 'ا').split(''); }
var KNOWN_AFTER = [];   // KNOWN_AFTER[n] = letters known after lesson n
(function(){
  var known = {};
  LESSONS.forEach(function(Ls){
    Ls.items.forEach(function(id){
      var L = BY[id];
      if (!L.kind) known[L.ch] = 1;
      if (id === 'hamze') ['ء','ئ','ؤ'].forEach(function(c){ known[c] = 1; });
    });
    var copy = {}; for (var k in known) copy[k] = 1; KNOWN_AFTER[Ls.n] = copy;
  });
})();
var READ_POOL = READS.concat(PHRASES).concat(SAY).filter(function(X){ return X.fa.trim().indexOf(' ') > 0; });
var READBY = {};
READ_POOL.forEach(function(X){
  READBY[X.id] = X;
  X.readAt = 99;
  for (var n = 0; n < LESSONS.length; n++){
    var K = KNOWN_AFTER[n];
    if (lettersIn(X.fa).every(function(c){ return K[c]; })){ X.readAt = n; break; }
  }
  if (/[aeo]/.test(X.tr) && X.readAt < 2) X.readAt = 2;   // short vowels are taught in Lesson 2
});
function readSteps(Ls, howMany){
  var cand = READ_POOL.filter(function(X){ return X.readAt <= Ls.n && !S.cards['rd:'+X.id] && Ls.say.indexOf(X.id) < 0; });
  // newly readable first, then this lesson's phrases, then anything else still unread
  cand.sort(function(a, b){
    var sa = (a.readAt === Ls.n ? 0 : (Ls.P && a.set === Ls.P.id ? 1 : 2)), sb = (b.readAt === Ls.n ? 0 : (Ls.P && b.set === Ls.P.id ? 1 : 2));
    return sa - sb || Math.random() - 0.5;
  });
  return cand.slice(0, howMany).map(function(X){ return { t:'readit', X:X }; });
}

/* ---------- Number maths: sums in words, digits or mixed ---------- */
var LOOKALIKE_NUM = { 2:[3], 3:[2,30], 4:[6,40], 6:[4,60], 7:[8,70], 8:[7,80], 0:[5], 5:[0,50], 9:[90], 13:[30], 30:[3,13], 60:[6], 50:[5], 70:[7], 80:[8], 90:[9] };
function numItemsUpTo(n){ var out = []; LESSONS.forEach(function(Ls){ if (Ls.n <= n) Ls.items.forEach(function(id){ if (BY[id].kind === 'num') out.push(BY[id]); }); }); return out; }
function mathQ(lessonN){
  var pool = numItemsUpTo(lessonN), byV = {};
  pool.forEach(function(N){ byV[+N.sound] = N; });
  var newV = LESSONS[lessonN].items.filter(function(id){ return BY[id].kind === 'num'; }).map(function(id){ return +BY[id].sound; });
  var tens = newV.some(function(v){ return v >= 20; });
  var a, b, r, op, ok = false;
  for (var tries = 0; tries < 500 && !ok; tries++){
    op = Math.random() < 0.6 ? '+' : '-';
    var src = tens ? pool.filter(function(N){ return +N.sound % 10 === 0 && +N.sound >= 10; }) : pool;
    a = +pickN(src, 1)[0].sound; b = +pickN(src, 1)[0].sound;
    r = op === '+' ? a + b : a - b;
    ok = r >= 0 && byV[r] && !(a === 0 && b === 0) && (a + b + r > 0) &&
         [a, b, r].some(function(v){ return newV.indexOf(v) >= 0; });
  }
  if (!ok){ op = '+'; a = 1; b = 1; r = 2; }
  var A = byV[a], B = byV[b], R = byV[r];
  // close wrong answers: off by one or ten, look-alike digits and words
  var near = [r+1, r-1, r+10, r-10, r*10, r/10].concat(LOOKALIKE_NUM[r] || []);
  var wrong = [];
  shuffle(near).concat(shuffle(Object.keys(byV).map(Number))).forEach(function(v){
    if (wrong.length < 3 && byV[v] && v !== r && wrong.indexOf(v) < 0) wrong.push(v);
  });
  var canWords = [a, b, r].concat(wrong).every(function(v){ return readableNow(byV[v].word); });   // words only once they can be read
  var style = canWords ? pickN(['words','digits','mixed'], 1)[0] : 'digits';
  var ansStyle = !canWords ? 'digits' : style === 'words' ? 'digits' : style === 'digits' ? 'words' : pickN(['words','digits'], 1)[0];
  function show(N, st){ return st === 'words' ? vow(N.word) : N.ch; }
  var sa = style === 'mixed' ? 'words' : style, sb = style === 'mixed' ? 'digits' : style;
  if (style === 'mixed' && Math.random() < 0.5){ sa = 'digits'; sb = 'words'; }
  var q = mcFrom([r].concat(wrong), 0, function(v){ return '<span class="fa">'+show(byV[v], ansStyle)+'</span>'; });
  function line(done){
    return '<div class="math" dir="ltr"><span class="fa">'+show(A, sa)+'</span><span class="op">'+(op === '+' ? '+' : '−')+'</span><span class="fa">'+show(B, sb)+'</span><span class="op">=</span>' +
      (done ? '<span class="fa">'+show(R, ansStyle)+'</span>' : '<span class="qm">?</span>') + '</div>';
  }
  var said = op === '+' ? A.name+' o '+B.name+' mishe '+R.name : A.name+' menhA-ye '+B.name+' mishe '+R.name;
  q.prompt = line(false) + '<div class="meta" style="margin-top:14px">'+(ansStyle === 'words' ? 'Pick the answer in words' : 'Pick the answer in digits')+'</div>';
  q.promptDone = line(true) + '<div class="ptr reveal-in" style="margin-top:14px">'+esc(tr(said))+'</div>' +
    '<div class="meta reveal-in">'+a+' '+(op === '+' ? 'plus' : 'minus')+' '+b+' makes '+r+'</div>';
  q.cls = ansStyle === 'words' ? 'clozeb' : 'clozeb numb';
  return q;
}
/* Colour a letter (chars) or a vowel mark (marks) inside a word without breaking how the word joins.
   A coloured letter is shaped on its own (an inline-block, so no browser cuts its dots or hat at the colour change:
   Safari did), with a zero-width joiner (U+200D) on each side of the cut to keep the joined shapes.
   Vowel marks can't be coloured apart from their letter, so the word is drawn in layers stacked exactly on top
   of each other: the letters, then only the marks that stay black, then only the marks that turn blue. */
var NO_JOIN_NEXT = 'اآأإدذرزژوؤةء';   // letters that never join to the letter after them
var MARK_RE = /[\u064B-\u0652\u0670]/;
function hl(text, chars, marks){
  marks = marks || [];
  var cl = [];   // clusters: a letter with its vowel marks
  for (var i = 0; i < text.length; i++){ var c = text.charAt(i);
    if (MARK_RE.test(c) && cl.length) cl[cl.length - 1].m.push(c); else cl.push({ b:c, m:[], on:chars.indexOf(c) >= 0 }); }
  var anyMark = cl.some(function(x){ return x.m.some(function(c){ return marks.indexOf(c) >= 0; }); });
  if (!anyMark && !cl.some(function(x){ return x.on; })) return text;
  var isL = function(c){ return /[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC\u0640]/.test(c); };
  var joins = function(p, x){ return p && x && isL(p.b) && isL(x.b) && NO_JOIN_NEXT.indexOf(p.b) < 0 && x.b !== 'ء'; };
  var Z = '\u200D';
  // one layer: keep(x, c) says which marks it shows; pieces are always cut the same way so the layers line up
  function layer(keep, colourLetters){
    var out = '';
    cl.forEach(function(x, n){
      var p = cl[n - 1], q = cl[n + 1], t = x.b + x.m.filter(function(c){ return keep(x, c); }).join('');
      if (!x.on){ out += (p && p.on && joins(p, x) ? Z : '') + t + (q && q.on && joins(x, q) ? Z : ''); return; }
      out += '<span class="hlp'+(colourLetters ? ' hl' : '')+'">' + (joins(p, x) ? Z : '') + t + (joins(x, q) ? Z : '') + '</span>';
    });
    return out;
  }
  var blue = function(x, c){ return marks.indexOf(c) >= 0; };
  var top = layer(function(x, c){ return !x.on && !blue(x, c); }, true);   // letters, with the marks of the other letters
  var blackOnBlue = cl.some(function(x){ return x.on && x.m.some(function(c){ return !blue(x, c); }); });
  return '<span class="hlw">' +
    (blackOnBlue ? '<span class="hlk">' + layer(function(x, c){ return x.on && !blue(x, c); }, false) + '</span>' : '') +
    (anyMark ? '<span class="hlk hlm">' + layer(blue, false) + '</span>' : '') +
    '<span class="hlk">' + top + '</span></span>';
}
function markChars(L){ return L.ch.replace(/ـ/g, '').split(''); }
function letterChars(L){ return L.id === 'alef' ? ['ا','آ'] : L.id === 'ye' ? ['ی'] : [L.ch]; }
function spotQ(id){
  var L = BY[id], chars = letterChars(L);
  var has = function(W){ var n = normFa(W.fa); return chars.some(function(c){ return n.indexOf(c) >= 0; }); };
  var famChars = LETTERS.filter(function(o){ return o.fam && o.fam === L.fam && o.id !== L.id && !o.kind; }).map(function(o){ return o.ch; });
  var yes = SPOTPOOL.filter(has), no = SPOTPOOL.filter(function(W){ return !has(W); });
  var tricky = no.filter(function(W){ var n = normFa(W.fa); return famChars.some(function(c){ return n.indexOf(c) >= 0; }); });
  var right = pickN(yes, 1)[0], wrong = pickN(tricky, 2);
  pickN(no, 6).forEach(function(W){ if (wrong.length < 3 && wrong.indexOf(W) < 0) wrong.push(W); });
  var marks = LESSON && LESSON.L.n < 2 ? stripVow : vow;   // no vowel marks before Lesson 2 teaches them
  var q = mcFrom([right].concat(wrong), 0, function(W){ return '<span class="fa">'+marks(W.fa)+'</span>'; });
  var shown = L.id === 'alef' ? 'ا آ' : L.ch, asked = L.id === 'alef' ? fi('ا')+' or '+fi('آ') : fi(L.ch);   // آ is alef with a hat
  q.prompt = onLine(shown, 'letter') + '<div class="meta">Which word contains '+asked+'?</div>';
  q.promptDone = onLine(shown, 'letter') + '<div class="meta">'+fi(hl(marks(right.fa), chars))+' '+esc(tr(right.tr))+' · '+esc(right.en)+'</div>';
  q.labelsDone = {}; q.labelsDone[q.correct] = '<span class="fa">'+hl(marks(right.fa), chars)+'</span>';
  q.cls = 'clozeb';
  return q;
}
function clozeQ(P){
  var c = makeCloze(P); if (!c) return null;
  var line = function(done){
    var gap = done ? '<span class="gapf">'+vow(c.answer)+'</span>' : '<span class="gap">   </span>';
    return '<div class="fa phrase">'+vow(c.before)+(c.before ? ' ' : '')+gap+c.tail+(c.after ? ' ' : '')+vow(c.after)+'</div><div class="meta" style="margin-top:12px">'+esc(P.en)+'</div>';
  };
  c.prompt = line(false) + '<div class="meta" style="margin-top:14px;font-size:15px">Which word fits?</div>';
  c.promptDone = line(true) + '<div class="ptr reveal-in" style="margin-top:14px">'+esc(tr(P.tr))+'</div>';
  c.cls = 'clozeb';
  return c;
}
function say(L){ return L.sayRaw || tr(L.say || L.sound); }
function makeQuiz(s){
  var L = BY[s.id], q = { type:s.type, id:s.id, labels:{} };
  if (s.type === 'read'){
    // read the word: the right reading among near-misses (e.g. bachche vs bache)
    var w = L.quizWords[Math.floor(Math.random()*L.quizWords.length)];
    var opts = shuffle([w.tr].concat(w.wrong));
    q.glyph = w.fa; q.word = w;
    q.keys = opts.map(function(o, i){ q.labels['o'+i] = esc(tr(o)); return 'o'+i; });
    q.correct = 'o' + opts.indexOf(w.tr);
    return q;
  }
  var choices;
  if (s.type === 'pick'){
    // look-alike drill: show the sound + name, pick the letter. Same-family letters first.
    var fam = s.pool.filter(function(o){ return o !== s.id && BY[o].fam === L.fam && !BY[o].kind; });
    var rest = s.pool.filter(function(o){ return o !== s.id && !BY[o].kind && fam.indexOf(o) < 0; });
    choices = shuffle(pickN(fam, 3).concat(pickN(rest, Math.max(0, 3 - Math.min(3, fam.length)))).concat(s.id));
    choices.forEach(function(id){ q.labels[id] = '<span class="fa cg">'+BY[id].ch+'</span>'; });
  } else {
    // which sound / number? never offer another item with the same sound (e.g. س and ص)
    var fits = function(o){ var k = BY[o].kind; return L.kind === 'num' ? k === 'num' : (k !== 'num' && k !== 'extra'); };
    var ok = s.pool.filter(function(o){ return o !== s.id && fits(o) && soundKey(BY[o]) !== soundKey(L); });
    var seen = {}; ok = ok.filter(function(o){ var k = soundKey(BY[o]); if (seen[k]) return false; seen[k] = 1; return true; });
    var near = ok.filter(function(o){ return (L.fam && BY[o].fam === L.fam) || (L.vg && BY[o].vg === L.vg); });
    var far = ok.filter(function(o){ return near.indexOf(o) < 0; });
    choices = shuffle(pickN(near, 3).concat(pickN(far, Math.max(0, 3 - Math.min(3, near.length)))).slice(0,3).concat(s.id));
    if (L.kind === 'num') choices.sort(function(a, b){ return +BY[a].sound - +BY[b].sound; });
    choices.forEach(function(id){ q.labels[id] = esc(say(BY[id])); });
    if (L.quiz){ var cues = L.kind === 'num' ? L.quiz.filter(function(c, i){ return i === 0 || readableNow(c); }) : L.quiz;   // a number word only once it can be read
      q.glyph = cues[Math.floor(Math.random()*cues.length)]; }
    else { q.form = Math.floor(Math.random()*4); q.glyph = L.forms[q.form]; }
  }
  q.keys = choices; q.correct = s.id;
  return q;
}
function lessonStep(){
  if (!LESSON || !LESSON.queue.length){
    var Ls = LESSON.L, tomorrow = Date.now() + DAY;
    S.done[Ls.id] = true;
    // just practised: first review tomorrow
    function later(id){ if (!S.cards[id]){ var c = card(id); c.reps = 1; c.ivl = 1; c.due = tomorrow; } }
    Ls.items.forEach(function(id){ later('L-'+id); });
    if (!Ls.primer) Ls.say.forEach(later);   // Lesson 0 is only a first look
    if (Ls.items.some(function(id){ return BY[id].kind === 'num'; })) later('math-'+Ls.id);
    save();
    // what you just learned, one line each
    var c = { letter:0, mark:0, extra:0, num:0 }, sayW = 0, sayP = 0;
    Ls.items.forEach(function(id){ c[BY[id].kind || 'letter']++; });
    Ls.say.forEach(function(id){ if (SAYBY[id].tr.trim().split(/\s+/).length > 1) sayP++; else sayW++; });
    function n(k, one, many){ return k + ' ' + (k === 1 ? one : many); }
    var parts = [];
    if (c.letter) parts.push(n(c.letter, 'letter', 'letters'));
    if (c.mark) parts.push(n(c.mark, 'vowel mark', 'vowel marks'));
    if (c.extra) parts.push(n(c.extra, 'spelling rule', 'spelling rules'));
    if (c.num) parts.push(n(c.num, 'number', 'numbers'));
    if (sayW) parts.push(n(sayW, 'word to say', 'words to say'));
    if (sayP) parts.push(n(sayP, 'phrase to say', 'phrases to say'));
    if (Ls.T) parts.push(n(Ls.T.words.length, 'word', 'words'));
    if (Ls.P) parts.push(n(Ls.P.phrases.length, 'phrase', 'phrases'));
    if (Ls.g) parts.push('1 grammar point: ' + esc(GBY[Ls.g].title));
    if (Ls.primer) parts.push('How the app works');
    var read = [];
    if (LESSON.nWords) read.push(n(LESSON.nWords, 'word', 'words'));
    if (LESSON.nReads) read.push(n(LESSON.nReads, 'sentence', 'sentences'));
    var sub = '<div class="learned"><div class="muted-s">You learned</div>' + parts.map(function(t){ return '<div>'+t+'</div>'; }).join('') +
      (read.length ? '<div class="muted-s" style="margin-top:12px">You read</div><div>'+read.join(' and ')+'</div>' : '') + '</div>';
    return go({ name:'done', title:'Lesson '+Ls.n+' complete', sub: sub });
  }
  var s = LESSON.queue.shift();
  var step = LESSON.steps - LESSON.queue.length - 1, base = { step:step, marks:{}, tries:0, src:s, mode:'lesson' };
  function mc(q){ if (!q) return lessonStep(); base.name = 'mc'; base.q = q; return go(base); }
  if (s.t === 'say') return go({ name:'sayc', id:s.id, step:step });
  if (s.t === 'sayq') return mc(sayQ(s.id));
  if (s.t === 'intro') return go({ name:'intro', id:s.id, step:step });
  if (s.t === 'nums') return go({ name:'nums', ids:s.ids, step:step });
  if (s.t === 'digits') return go({ name:'digits', step:step });
  if (s.t === 'numex') return go({ name:'numex', step:step });
  if (s.t === 'tour') return TOURBY[s.id].letter ? go({ name:'intro', id:TOURBY[s.id].letter, step:step, tour:s.id }) : go({ name:'tour', id:s.id, step:step });
  if (s.t === 'quiz') return go({ name:'quiz', step:step, marks:{}, tries:0, src:s, q:makeQuiz(s) });
  if (s.t === 'spot') return mc(spotQ(s.id));
  if (s.t === 'math') return mc(mathQ(s.n));
  if (s.t === 'readit') return go({ name:'flash', mode:'lesson', src:s, item:{ kind:'read', id:'rd:'+s.X.id, W:s.X }, done:step, total:LESSON.steps });
  if (s.t === 'word') return go({ name:'flash', mode:'lesson', src:s, item:{ kind:'word', id:s.W.id, W:s.W }, done:step, total:LESSON.steps });
  if (s.t === 'new') return go({ name:'flash', mode:'lesson', src:s, item:{ kind:s.W.kind === 'phrase' ? 'phrase' : 'vocab', id:s.W.id, W:s.W, rev:false }, done:step, total:LESSON.steps });
  if (s.t === 'clz') return mc(clozeQ(s.P));
  if (s.t === 'gram') return go({ name:'gram', g:s.g, step:step });
}
/* A missed lesson step comes back a few steps later. If nothing else is left it would come straight back,
   so it goes to the review deck instead (due now). */
function retry(src){
  if (LESSON.queue.length){
    var Q = LESSON.queue, at = Math.min(3, Q.length);   // a few cards later, but not next to the same item
    while (at < Q.length && (Q[at - 1] && Q[at - 1].id === src.id || Q[at] && Q[at].id === src.id)) at++;
    Q.splice(at, 0, src); LESSON.steps++; return;
  }
  var id = src.t === 'quiz' || src.t === 'spot' ? 'L-'+src.id : src.t === 'sayq' ? src.id : src.t === 'math' ? 'math-'+LESSON.L.id : src.t === 'clz' ? 'c-'+src.P.id : null;
  if (id){ var c = card(id); c.reps = 0; c.ivl = 0; c.due = Date.now(); save(); }   // flashcards were already rated
}

/* =========================================================
   REVIEW FLOW
   ========================================================= */
var REVIEW = null;
function itemFor(id){
  if (id.indexOf('L-') === 0) return BY[id.slice(2)] ? { kind:'letter', id:id, L:BY[id.slice(2)] } : null;
  if (WBY[id]) return readableNow(WBY[id].fa) ? { kind:'word', id:id, W:WBY[id] } : null;   // waits until all its letters are taught
  if (PBY[id]) return { kind:'phrase', id:id, W:PBY[id] };
  if (id.indexOf('c-') === 0) return PBY[id.slice(2)] ? { kind:'cloze', id:id, P:PBY[id.slice(2)] } : null;
  if (SAYBY[id]) return { kind:'say', id:id, W:SAYBY[id] };
  if (id.indexOf('rd:') === 0) return READBY[id.slice(3)] ? { kind:'read', id:id, W:READBY[id.slice(3)] } : null;
  if (id.indexOf('math-') === 0){ var ML = LESSONS.filter(function(x){ return x.id === id.slice(5); })[0]; return ML ? { kind:'math', id:id, n:ML.n } : null; }
  if (/^g-g\d+-\d+$/.test(id)) return null;   // old grammar-question cards: no longer asked
  var rev = /:r$/.test(id), W = vocabById(id.replace(/:r$/, ''));
  return W ? { kind:'vocab', id:id, W:W, rev:rev } : null;
}
var NEWS = null;
function newStep(){
  if (!NEWS.queue.length) return go({ name:'done', title: NEWS.demo ? 'Theme done' : 'New words done', sub:NEWS.total + ' words · they\'ll come back in reviews' });
  var W = NEWS.queue.shift();
  go({ name:'flash', mode:'new', item:{ kind:W.kind === 'phrase' ? 'phrase' : 'vocab', id:W.id, W:W, rev:false }, done:NEWS.total - NEWS.queue.length - 1, total:NEWS.total });
}
function reviewStep(){
  if (!REVIEW.queue.length) return go({ name:'done', title:'Review done', sub:REVIEW.total + ' cards' });
  var id = REVIEW.queue.shift(), it = itemFor(id), done = REVIEW.total - REVIEW.queue.length - 1;
  if (!it) return reviewStep();   // e.g. a deleted word
  if (it.kind === 'cloze' || it.kind === 'math'){
    var q = it.kind === 'cloze' ? clozeQ(it.P) : mathQ(it.n);
    if (q) return go({ name:'mc', mode:'review', cardId:id, q:q, marks:{}, tries:0, done:done, total:REVIEW.total });
    return reviewStep();
  }
  go({ name:'flash', mode:'review', item:it, done:done, total:REVIEW.total });
}

/* =========================================================
   ACTIONS
   ========================================================= */
var ACT = {
  noop: function(){},
  // Developer mode: next card, without answering or rating this one
  skip: function(){
    animId++;
    if (view.mode === 'review') return reviewStep();
    if (view.mode === 'new') return newStep();
    if (LESSON) return lessonStep();
  },
  home: function(){ animId++; LESSON = null; REVIEW = null; NEWS = null; go({ name:'home' }); },
  lessons: function(){ go({ name:'lessons' }); },
  words: function(){ go({ name:'words' }); },
  theme: function(id){ go({ name:'theme', id:id }); },
  learn: function(){
    var q = unseenVocab().slice(0, Math.min(newLeft(), SESSION_NEW));
    if (!q.length) return go({ name:'home' });
    NEWS = { queue:q, total:q.length, counted:{} }; newStep();
  },
  trytheme: function(id){   // demo: practise a whole theme, outside the daily limit
    var Ps = PHRASESETS.filter(function(x){ return x.id === id; })[0];
    var list = id === 'mine' ? S.myWords : Ps ? Ps.phrases : THEMES.filter(function(x){ return x.id === id; })[0].words;
    NEWS = { queue:list.slice(), total:list.length, counted:{}, demo:true, back:id }; newStep();
  },
  spoken: function(){ go({ name:'spoken' }); },
  fade: function(){ S.fade = !S.fade; save(); render(); },
  mcpick: function(k){
    if (view.answered || view.marks[k]) return;
    if (k === view.q.correct){ view.marks[k] = 'ok'; view.answered = true; }
    else {
      view.tries++; view.marks[k] = view.tries === 1 ? 'warn' : 'bad';
      if (view.tries >= 2 || view.q.keys.length <= 2){ view.marks[view.q.correct] = 'show'; view.answered = true; }
    }
    render();
  },
  mcnext: function(){
    var ok = view.tries === 0;
    if (view.mode === 'lesson'){
      if (!ok) retry(view.src);
      return lessonStep();
    }
    rate(view.cardId, ok ? 2 : 0);
    if (!ok && REVIEW.queue.length) REVIEW.queue.push(view.cardId);   // last card: comes back in a later review
    reviewStep();
  },
  speak: function(t){ speak(decodeURIComponent(t)); },
  addword: function(){ go({ name:'wordform' }); },
  editword: function(id){ go({ name:'wordform', id:id }); },
  saveword: function(id){
    var fa = document.getElementById('f-fa').value.trim(), t = document.getElementById('f-tr').value.trim(), en = document.getElementById('f-en').value.trim();
    if (!fa || !en){ document.getElementById('f-msg').textContent = 'Add at least the Farsi word and the English meaning.'; return; }
    fa = fa.replace(/\u064A/g,'\u06CC').replace(/\u0643/g,'\u06A9');   // Arabic ي ك → Persian ی ک
    if (id){ var W = vocabById(id); W.fa = fa; W.tr = t; W.en = en; }
    else { var nw = { id:'m-' + Date.now().toString(36), fa:fa, tr:t, en:en, theme:'mine' }; S.myWords.unshift(nw); card(nw.id); }   // due straight away
    save(); go({ name:'theme', id:'mine' });
  },
  delword: function(id){
    if (!view.confirm){ view.confirm = true; render(); return; }
    S.myWords = S.myWords.filter(function(w){ return w.id !== id; });
    delete S.cards[id]; delete S.cards[id + ':r'];
    save(); go({ name:'theme', id:'mine' });
  },
  perday: function(n){ S.newPerDay = +n; save(); render(); },
  backup: function(){
    var text = JSON.stringify({ app:'farsi', v:2, saved:new Date().toISOString(), state:S });
    var out = document.getElementById('bk-out'), msg = document.getElementById('bk-msg');
    function show(){ out.style.display = 'block'; out.value = text; out.focus(); out.select(); msg.textContent = 'Select the text below and copy it.'; }
    try { navigator.clipboard.writeText(text).then(function(){ msg.textContent = 'Backup copied. Paste it somewhere safe, like Notes.'; }, show); }
    catch(e){ show(); }
  },
  restoreview: function(){ go({ name:'restore' }); },
  restore: function(){
    var err = document.getElementById('bk-err');
    try {
      var data = JSON.parse(document.getElementById('bk-in').value);
      if (!data || data.app !== 'farsi' || !data.state || !data.state.cards) throw new Error('bad');
      S = data.state; var d = freshState(); for (var k in d) if (S[k] === undefined) S[k] = d[k];
      save(); go({ name:'home' });
    } catch(e){ err.textContent = 'That doesn\'t look like a backup from this app.'; }
  },
  settings: function(){ go({ name:'settings' }); },
  lesson: function(id){
    var Ls = LESSONS.filter(function(x){ return x.id === id; })[0] || nextLesson() || LESSONS[0];
    if (!isOpen(Ls)) return;
    buildLesson(Ls); lessonStep();
  },
  review: function(){ var q = shuffle(dueIds()).slice(0,50); REVIEW = { queue:q, total:q.length }; reviewStep(); },
  next: function(){
    if (view.name === 'sayc'){ S.seen.say = true; save(); }
    if (view.name === 'intro'){
      var L = BY[view.id];
      if (L.kind === 'mark') S.seen.marks = true; else if (!L.kind){ S.seen.forms = true; if (!L.joins) S.seen.nj = true; }
      save();
    }
    lessonStep();
  },
  pick: function(id){
    if (view.answered || view.marks[id]) return;
    if (id === view.q.correct){ view.marks[id] = 'ok'; view.answered = true; }
    else {
      view.tries++;
      view.marks[id] = view.tries === 1 ? 'warn' : 'bad';
      if (view.tries >= 2 || view.q.keys.length <= 2){ view.marks[view.q.correct] = 'show'; view.answered = true; }
    }
    if (view.answered && view.tries > 0) retry(view.src);
    render();
  },
  reveal: function(){
    if (view.name !== 'flash' || view.revealed) return;
    var sel = '.card .ln, .card .mv';
    var before = app.querySelector(sel), y0 = before ? before.getBoundingClientRect().top : null;
    view.revealed = true; S.seen.tap = true; if (view.item && view.item.kind === 'read') S.seen.readit = true; save(); render();
    var after = app.querySelector(sel);
    if (after && y0 !== null){
      var dy = y0 - after.getBoundingClientRect().top;
      if (Math.abs(dy) > 1){
        after.style.transition = 'none'; after.style.transform = 'translateY('+dy+'px)';
        after.getBoundingClientRect();
        after.style.transition = 'transform .7s cubic-bezier(.2,.7,.2,1)'; after.style.transform = '';
      }
    }
  },
  rate: function(r){
    r = +r; rate(view.item.id, r);
    var it = view.item;
    if (it.kind === 'vocab' && !it.rev && r > 0 && S.cards[it.id].reps >= 2 && !S.cards[it.id + ':r']){
      var c = card(it.id + ':r'); c.due = Date.now() + DAY; save();   // now practise English → Farsi too
    }
    if (it.kind === 'phrase' && r > 0 && it.W.gap && S.cards[it.id].reps >= 2 && !S.cards['c-' + it.id]){
      var cz = card('c-' + it.id); cz.due = Date.now() + DAY; save();   // and fill-in-the-blank
    }
    if (view.mode === 'lesson'){
      if (r === 0) retry(view.src);
      lessonStep();
    } else if (view.mode === 'new'){
      if (!NEWS.counted[view.item.id] && !NEWS.demo){ NEWS.counted[view.item.id] = 1; countNew(); save(); }
      if (r === 0 && NEWS.queue.length) NEWS.queue.splice(Math.min(3, NEWS.queue.length), 0, view.item.W);
      newStep();
    } else {
      if (r === 0 && REVIEW.queue.length) REVIEW.queue.push(view.item.id);
      reviewStep();
    }
  },
  write: function(k){ view.write = +k; S.seen.write = true; save(); render(); animateWriting(); },
  replay: function(){ animateWriting(); },
  wmove: function(d){ var k = view.write + (+d); if (k < 0 || k > 3) return; view.write = k; render(); animateWriting(); },
  closewrite: function(){ animId++; view.write = null; render(); },
  scheme: function(s){ S.scheme = s; save(); render(); },
  vowels: function(v){ S.vowels = v === '1'; save(); render(); },
  dev: function(){ S.dev = !S.dev; save(); render(); },
  reset: function(){
    if (view.confirm){ S = freshState(S); save(); go({ name:'home' }); }
    else { view.confirm = true; render(); app.querySelector('[data-act=reset]').textContent = 'Tap again to confirm'; }
  }
};

render();
