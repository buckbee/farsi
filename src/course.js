/* =========================================================
   COURSE (restructure, 4 Nov 2026): one path, Lesson 0 – Lesson 18
   Text conventions in this file:
     {…}  = transliteration in the app's internal format (A = â); shown with the chosen scheme
     fi() = inline Farsi
   ========================================================= */

/* ---------- Say it: spoken words and phrases ----------
   From Lesson 1 on, a lesson only uses letters taught up to and including that lesson
   (and no short vowels in Lesson 1). Exception: do tâ chây in Lesson 3. */
function say_(id, fa, tr, en, spFa, sp){ var o = { id:'say-'+id, fa:fa, tr:tr, en:en }; if (spFa){ o.spokenFa = spFa; o.spoken = sp; } return o; }
var SAY = [
  say_('salam-chetori', 'سَلام، چِطوری؟', 'salAm, chetori?', 'Hi, how are you? (casual)'),
  say_('khubam-to', 'مِرسی، مَن خوبَم. تو چِطوری؟', 'mersi, man khubam. to chetori?', 'Thanks, I\'m good. How are you?'),
  say_('manham', 'مَن هَم خوبَم، مِرسی.', 'man ham khubam, mersi.', 'I\'m good too, thanks.'),
  say_('esm', 'اِسمِ مَن … است.', 'esm-e man … ast.', 'My name is …', 'اسمم … ـه.', 'esmam …-e.'),
  say_('khodahafez', 'خُداحافِظ!', 'khodAhAfez!', 'Goodbye!', 'خُدافِظ!', 'khodAfez!'),
  say_('salam', 'سَلام!', 'salAm!', 'Hello!'),
  say_('tochetori', 'تو چِطوری؟', 'to chetori?', 'How are you? (casual)'),
  say_('dotachay', 'دو تا چای', 'do tA chAy', 'two teas'),
  say_('esmet', 'اِسمِت چیه؟', 'esmet chiye?', 'What\'s your name? (casual)'),
  say_('halet', 'حالِت چِطوره؟', 'hAlet chetore?', 'How are you? (casual, "how\'s your state?")'),
  say_('halshoma', 'حالِ شُما چِطوره؟', 'hAl-e shomA chetore?', 'How are you? (polite)'),
  say_('mamnun', 'خِیلی مَمنون.', 'kheyli mamnun.', 'Thank you very much.'),
  say_('bebakhshid', 'بِبَخشید.', 'bebakhshid.', 'Excuse me. / Sorry.'),
  say_('sobh', 'صُبح بِخِیر!', 'sobh bekheyr!', 'Good morning!'),
  say_('shab', 'شَب بِخِیر.', 'shab bekheyr.', 'Good night.'),
  say_('lotfan', 'لُطفاً.', 'lotfan.', 'Please.'),
  say_('balelotfan', 'بَله، لُطفاً.', 'bale, lotfan.', 'Yes, please.'),
  say_('chandsal', 'چَند سال داری؟', 'chand sAl dAri?', 'How old are you? (casual)'),
  say_('bistsalame', 'بیست سالَمه.', 'bist sAlame.', 'I\'m twenty. (spoken)'),
  say_('chande', 'چَنده؟', 'chande?', 'How much is it? (casual)'),
  say_('gerune', 'گِرونه!', 'gerune!', 'It\'s expensive! (spoken)'),
  /* Lesson 1: ا ب د ر م ن, long â only */
  say_('baba', 'بابا', 'bAbA', 'dad'),
  say_('ab', 'آب', 'Ab', 'water'),
  say_('nan', 'نان', 'nAn', 'bread', 'نون', 'nun'),
  say_('maman', 'مامان', 'mAmAn', 'mom'),
  /* Lesson 2: + short vowels, و ی */
  say_('man', 'مَن', 'man', 'I, me'),
  say_('mamnun-short', 'مَمنون.', 'mamnun.', 'Thanks.'),
  say_('badnabud', 'بَد نَبود.', 'bad nabud.', 'It wasn\'t bad.'),
  say_('baba-amad', 'بابا آمَد.', 'bAbA Amad.', 'Dad came.'),
  /* Lesson 4: + ت پ ز س ش ل */
  say_('mersi', 'مِرسی.', 'mersi.', 'Thanks. (casual)'),
  /* Lesson 5: + ک گ ه ف ق */
  say_('bale', 'بَله.', 'bale.', 'Yes.'),
  say_('na', 'نَه.', 'na.', 'No.'),
  say_('moshkeli', 'مُشکِلی نیست.', 'moshkeli nist.', 'No problem.'),
  say_('yekam', 'یه کَم فارسی بَلَدَم.', 'ye kam fArsi baladam.', 'I know a little Persian. (spoken)')
];
var SAYBY = {}; SAY.forEach(function(s){ SAYBY[s.id] = s; });

/* ---------- Grammar: one short card per lesson (no questions: tests stick to letters, words and numbers) ----------
   ex: [Farsi with vowel marks, {translit}, English] · asWritten: show the Farsi exactly as given, even with vowel marks off */
function gram(id, title, body, ex, asWritten){ return { id:id, title:title, body:body, ex:ex || [], asWritten:!!asWritten }; }
var GRAMMAR = [
  gram('g0', 'Right to left',
    'Persian is written and read from right to left, with 32 letters. Each lesson mixes a little speaking, a few new letters, reading and one grammar point. You\'ll learn to say things before you can read them.',
    [['سَلام','{salAm}','hello (start reading at the right)']]),
  gram('g1', 'No "the" or "a"',
    'There\'s no word for "the" or "a": '+fi('کِتاب')+' {ketAb} means "book", "a book" or "the book". To say "a book" clearly, add {-i}: '+fi('کِتابی')+' {ketAb-i}. '+fi('یِک')+' {yek} ("one") in front works too.',
    [['کِتاب','{ketAb}','book · a book · the book'], ['کِتابی','{ketAb-i}','a book'], ['یِک کِتاب','{yek ketAb}','a book, one book']]),
  gram('g2', 'Short vowels are usually not written',
    'Long vowels are letters: {A} “'+fi('آ')+'” ('+fi('ا')+' after the start of a word), {i} “'+fi('ی')+'”, {u} “'+fi('و')+'”. Short {a}, {e}, {o} are only small marks, and normal writing leaves them out: '+fi('کتاب')+' is read {ketAb}, though the e isn\'t written.',
    [['کِتاب','{ketAb}','with the vowel mark'], ['کتاب','{ketAb}','as normally written']], true),
  gram('g3', 'Counting with tâ',
    'When counting things, put '+fi('تا')+' {tA} between the number and the thing, and keep the thing singular: {do tA chAy} "two teas".',
    [['دو تا چای','{do tA chAy}','two teas'], ['سه تا کِتاب','{se tA ketAb}','three books']]),
  gram('g4', 'Pronouns',
    '{man} I · {to} you (casual) · {u} he or she · {mA} we · {shomA} you (polite, or more than one) · {AnhA} they (spoken {unA}). One word covers both he and she.',
    [['مَن','{man}','I'], ['شُما','{shomA}','you (polite)'], ['او','{u}','he, she']]),
  gram('g5', '"To be": -am, -i, -e',
    'Short endings mean "am / are / is": {khub-am} I am good · {khub-i} you are good · {khub-e} he or she is good (written {khub ast}). That\'s why {chetor-i?} means "how are you?".',
    [['خوبَم','{khubam}','I am good'], ['خوبی','{khubi}','you are good'], ['خوبه','{khube}','she / he is good (spoken)']]),
  gram('g6', 'Plurals with -hâ',
    'Add '+fi('ها')+' {-hA} to make most nouns plural: {ketAb-hA} books. In speech it often shrinks to {-A}: {ketAbA}.',
    [['کِتاب‌ها','{ketAb-hA}','books'], ['بَچّه‌ها','{bachche-hA}','children']]),
  gram('g7', 'Linking words with -e (ezafe)',
    'To join two words, like "name of me" or "big book", add {-e} to the first: {esm-e man} my name · {ketAb-e bozorg} big book. It\'s usually not written.',
    [['اِسمِ مَن','{esm-e man}','my name'], ['کِتابِ بُزُرگ','{ketAb-e bozorg}','big book']]),
  gram('g8', 'My, your, his: -am, -et, -esh',
    'Instead of {esm-e man}, add an ending: {esm-am} my name · {esm-et} your name · {esm-esh} his / her name. Very common in speech: {hAl-et chetore?} "how\'s your state?".',
    [['اِسمَم','{esmam}','my name'], ['اِسمِت','{esmet}','your name'], ['اِسمِش','{esmesh}','his / her name']]),
  gram('g9', 'Saying your age',
    'Age is counted in years: {chand sAl dAri?} "how many years do you have?". Answer {bist sAlame} "I\'m twenty" (spoken; written {bist sAl dAram}).',
    [['چَند سال داری؟','{chand sAl dAri?}','how old are you?'], ['بیست سالَمه','{bist sAlame}','I\'m twenty (spoken)']]),
  gram('g10', 'Asking questions',
    'A question uses the same word order as a statement. Just raise your voice at the end: {khubi.} "you\'re good." → {khubi?} "are you good?". In writing you may see '+fi('آیا')+' {AyA} at the start.',
    [['خوبی.','{khubi.}','You\'re good.'], ['خوبی؟','{khubi?}','Are you good?']]),
  gram('g11', 'Two ways to say "my mother"',
    '{mAdar-e man} (linking {-e} + "me") or {mAdar-am} (ending). Both are correct; the ending is more casual.',
    [['مادَرِ مَن','{mAdar-e man}','my mother'], ['مادَرَم','{mAdaram}','my mother']]),
  gram('g12', 'Present tense, and "I want"',
    'Present tense = {mi-} + verb stem + ending: {mi-khor-am} I eat · {mi-khor-i} you eat. "I want" is {mikhAm} in speech (written {mikhAham}): {ye chAy mikhAm} "I want a tea".',
    [['می‌خورَم','{mikhoram}','I eat'], ['یه چای می‌خوام','{ye chAy mikhAm}','I want a tea (spoken)']]),
  gram('g13', 'Bigger numbers and prices',
    'Join numbers with {-o-} ("and"): {bist-o yek} 21 · {sad-o bist} 120. Asking a price: {chande?} "how much is it?". Prices are usually said in {tomAn} (1 tomân = 10 rials).',
    [['بیست و یک','{bist-o yek}','21'], ['صَد و بیست','{sad-o bist}','120']]),
  gram('g14', 'Saying "not"',
    'Put {na-} before a verb: {dAram} I have → {nadAram} I don\'t have. Before {mi-} it\'s {ne-}: {mikhAm} → {nemikhAm} I don\'t want.',
    [['نَدارَم','{nadAram}','I don\'t have'], ['نِمی‌خوام','{nemikhAm}','I don\'t want (spoken)']]),
  gram('g15', 'râ (ro), and little words for place',
    'A specific object gets '+fi('را')+' {rA} after it, spoken {ro} or {-o}: {dar rA beband} → {daro beband} "close the door". Small words: {be} to · {az} from · {dar} in · {bA} with.',
    [['دَرو بِبَند','{daro beband}','close the door (spoken)'], ['با مَن','{bA man}','with me']]),
  gram('g16', 'Describing: adjective after the noun',
    'Adjectives come after the noun, linked with {-e}: {mAshin-e ghermez} red car. Add {-tar} for "more": {bozorgtar} bigger.',
    [['ماشینِ قِرمِز','{mAshin-e ghermez}','red car'], ['بُزُرگ‌تَر','{bozorgtar}','bigger']]),
  gram('g17', 'Past tense',
    'Past tense = past stem + ending: {raft-am} I went · {did-am} I saw · {khord-am} I ate. The past stem is the "to …" form without {-an}: {raftan} → {raft}.',
    [['رَفتَم','{raftam}','I went'], ['دیدَم','{didam}','I saw']]),
  gram('g18', 'Word order: the verb goes last',
    'The verb comes at the end: {man ketAb mikhunam} "I read a book" (I · book · read). Question words sit where the answer would go: {kojA miri?} "where are you going?".',
    [['مَن کِتاب می‌خونَم','{man ketAb mikhunam}','I read a book (spoken)'], ['کُجا می‌ری؟','{kojA miri?}','where are you going? (spoken)']])
];
var GBY = {}; GRAMMAR.forEach(function(g){ GBY[g.id] = g; });

/* ---------- Lesson 0: how the app works ----------
   Lesson 0 is only a first look: no questions and nothing added to reviews.
   After its Say-it phrases come these cards. letter: shows that letter's real card. */
var TOUR = [
  { id:'tour-letter', letter:'alef', title:'Letters',
    body:'Each new letter gets a card like this one: its sound, its name and its four shapes, because a letter changes shape with its place in a word. Tap a shape to see how it\'s written by hand. This is alef; you\'ll learn it in Lesson 1.' },
  { id:'tour-print', title:'Print and handwriting', demo:'print',
    body:'The letters in this app are printed, as in books, on signs and on screens. Handwriting often looks a little different: for example, '+fi('ر')+' starts closer to the line, '+fi('م')+' has a smaller loop and a longer line before its tail, '+fi('ن')+' sits lower, and '+fi('د')+' is written like a triangle. The writing guide (tap a shape on a letter card) shows the handwritten form.' },
  { id:'tour-quiz', title:'Quick questions', demo:'quiz',
    body:'After every few letters come quick questions. Tap an answer: green means right. A first wrong guess turns yellow, so you can try again; a second turns red and the right answer is shown. A missed question comes back a few steps later.' },
  { id:'tour-read', title:'Reading', demo:'read',
    body:'You\'ll read real words using only the letters you know. Read the word aloud, tap the card to check, then choose Got it or Didn\'t get it.' },
  { id:'tour-grammar', title:'Grammar', demo:'grammar',
    body:'Each lesson ends with one short grammar point and a few examples, like this.' },
  { id:'tour-review', title:'Reviews',
    body:'What you learn comes back in reviews over the following days, just before you\'d forget it. The home screen shows how many cards are due. Lesson 0 adds nothing to review: it\'s only a first look.' }
];
var TOURBY = {}; TOUR.forEach(function(t){ TOURBY[t.id] = t; });

/* ---------- The path ---------- */
// Lessons up to this number have been checked by a native speaker and can be started; later ones show
// greyed out as "Soon" (Developer mode opens them all). Raise it as each lesson is reviewed.
var REVIEWED_UP_TO = 3;

var LESSONS = [
  { id:'c0',  title:'Hello', say:['say-salam-chetori','say-khubam-to','say-manham','say-esm','say-khodahafez'], g:'g0', gFirst:true, primer:true },
  { id:'c1',  title:'First letters', say:['say-baba','say-ab','say-nan','say-maman'], groups:[['alef','be','dal'],['re','mim','nun']], read:'l1', g:'g1' },
  { id:'c2',  title:'Vowels', say:['say-man','say-mamnun-short','say-badnabud','say-baba-amad'], groups:[['zebar','zir','pish'],['vav','ye']], read:'l2', g:'g2' },
  { id:'c3',  title:'Numbers 0–10', say:['say-dotachay'], sayAfter:1, groups:[['n0','n1','n2'],['n3','n4','n5'],['n6','n7','n8'],['n9','n10']], read:'l8', g:'g3' },
  { id:'c4',  title:'Dots and teeth', say:['say-salam','say-esm','say-mersi'], groups:[['te','pe','ze'],['sin','shin','lam']], read:'l3', g:'g4' },
  { id:'c5',  title:'Tall letters and loops', say:['say-bale','say-na','say-moshkeli','say-yekam'], groups:[['kaf','gaf','he'],['fe','qaf']], read:'l4', g:'g5' },
  { id:'c6',  title:'The jim family', say:['say-manham','say-mamnun','say-bebakhshid'], groups:[['jim','che','khe'],['he2','eyn','gheyn']], read:'l5', g:'g6' },
  { id:'c7',  title:'Same sound, different letter', say:['say-khodahafez','say-tochetori','say-sobh','say-shab'], groups:[['se','sad','ta'],['zal','zad','za','zhe']], read:'l6', g:'g7' },
  { id:'c8',  title:'Extra marks and spellings', say:['say-lotfan','say-balelotfan','say-esmet','say-halet'], groups:[['tashdid','hamze'],['khva','tanvin']], read:'l7', g:'g8' },
  { id:'c9',  title:'Numbers 11–19', say:['say-chandsal','say-bistsalame','say-halshoma'], groups:[['n11','n12','n13'],['n14','n15','n16'],['n17','n18','n19']], read:'l9', g:'g9' },
  { id:'c10', title:'Greetings and basics', theme:'greet', set:'ph-greet', g:'g10' },
  { id:'c11', title:'People and family', theme:'family', set:'ph-me', g:'g11' },
  { id:'c12', title:'Food and drink', theme:'food', set:'ph-food', g:'g12' },
  { id:'c13', title:'Tens, 100 and prices', say:['say-chande','say-gerune'], groups:[['n20','n30','n40'],['n50','n60','n70'],['n80','n90','n100']], read:'l10', g:'g13' },
  { id:'c14', title:'Home and things', theme:'home', set:'ph-home', g:'g14' },
  { id:'c15', title:'Places and time', theme:'time', set:'ph-time', g:'g15' },
  { id:'c16', title:'Describing things', theme:'describe', g:'g16' },
  { id:'c17', title:'Everyday verbs', theme:'verbs', g:'g17' },
  { id:'c18', title:'Question words and pronouns', theme:'small', set:'ph-ask', g:'g18' }
];
LESSONS.forEach(function(Ls, i){
  Ls.n = i; Ls.groups = Ls.groups || []; Ls.say = Ls.say || [];
  Ls.items = [].concat.apply([], Ls.groups);
  Ls.T = Ls.theme ? THEMES.filter(function(T){ return T.id === Ls.theme; })[0] : null;
  Ls.P = Ls.set ? PHRASESETS.filter(function(P){ return P.id === Ls.set; })[0] : null;
});
function lessonOfTheme(themeId){ return LESSONS.filter(function(Ls){ return Ls.theme === themeId || Ls.set === themeId; })[0]; }
