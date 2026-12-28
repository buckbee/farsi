/* ---------------------------------------------------------
   HANDWRITING STROKES (right to left). Shapes are traced over the Vazirmatn outlines
   (font-size 150, baseline y = 130); alef and the be family are hand-tuned.
   viewBox 0 0 300 220, baseline y = 130.
   Each form: list of steps in writing order.
   {d, at} = pen stroke (at = where the direction arrow sits, 0–1)
   {dots:[[x,y],…]} = dot(s), added together as one step.
   --------------------------------------------------------- */
var BEND_IN  = 'M224 130 L162 130 Q152 130 152 100 Q152 130 142 130 L82 130'; // tooth in the middle of a word
var TOOTH_ST = 'M196 100 Q200 130 181 130 L154 130';                          // tooth at the start of a word
var BE_ALONE = 'M222 96 C226 122 216 130 198 130 L102 130 C84 130 76 120 78 98';
var BE_END   = 'M262 130 L222 130 Q212 130 212 102 Q212 130 198 130 L106 130 C88 130 80 120 82 98';

/* Hand-tuned letters from Lesson 1 (reviewed: alef, be; native-speaker notes applied to dal, mim) */
var STROKES = {
  alef: { alone:[ {d:'M150 30 L150 130'} ],
          start:[ {d:'M150 58 L150 130'}, {d:'M180 30 Q169 16 157 27 Q145 38 128 26', madda:true, at:0.8} ],
          end:  [ {d:'M181 130 L162 130 Q150 130 150 118 L150 30', at:0.75} ] },
  be:   { alone:[ {d:BE_ALONE}, {dots:[[150,160]]} ],
          start:[ {d:TOOTH_ST}, {dots:[[180,160]]} ],
          middle:[ {d:BEND_IN, at:0.85}, {dots:[[152,160]]} ],
          end:  [ {d:BE_END, at:0.7}, {dots:[[148,160]]} ] },
  /* dal: handwritten as a sideways V with its corner on the line, one arm above it and one equally far below (print is rounder) */
  dal:  { alone:[ {d:'M136 104 L176 130 L136 156', at:0.3} ],
          end:  [ {d:'M212 130 L176 130 L136 104 L176 130 L136 156', at:0.55} ] },
  re:   { alone:[ {d:'M178 108 Q176 130 166 146 Q148 176 104 180', at:0.65} ],
          end:  [ {d:'M221 130 L180 130 Q170 132 164 146 Q148 176 104 180', at:0.6} ] },
  /* mim: a small eye; alone and end run along the line before the tail drops */
  mim:  { alone:[ {d:'M141 120 C146 106 155 97 165 97 C174 97 179 106 177 114 C174 123 161 125 150 120 L130 120 C120 120 116 126 116 136 L116 186', at:0.12} ],
          start:[ {d:'M144 128 C157 132 175 130 178 119 C182 108 176 95 163 95 C152 95 149 106 143 120 C140 127 133 130 122 130 L60 130', at:0.3} ],
          middle:[ {d:'M262 130 L184 130 C173 130 154 125 149 116 C144 106 152 100 162 100 C172 100 178 108 175 116 C172 125 154 130 136 130 L50 130', at:0.4} ],
          end:  [ {d:'M223 130 L184 130 C173 130 154 125 149 116 C144 106 152 100 162 100 C172 100 178 108 175 116 C172 125 154 129 140 129 L125 130 C115 130 111 138 111 148 L111 186', at:0.3} ] },
  nun:  { alone:[ {d:'M186 120 C194 154 184 182 150 182 C114 182 104 154 112 122'}, {dots:[[150,104]]} ],
          start:[ {d:TOOTH_ST}, {dots:[[182,78]]} ],
          middle:[ {d:BEND_IN, at:0.85}, {dots:[[146,78]]} ],
          end:  [ {d:'M262 130 L206 130 C196 130 192 124 190 116 C196 152 186 182 152 182 C116 182 106 154 114 122', at:0.6}, {dots:[[152,104]]} ] }
};

/* Base shapes shared by letter families (no dots). DRAFT — to be reviewed. */
var SHAPES = {
  be: { alone:[ {d:BE_ALONE} ],
        start:[ {d:TOOTH_ST} ], middle:[ {d:BEND_IN, at:0.85} ],
        end:[ {d:BE_END, at:0.7} ] },
  dal: STROKES.dal,
  re:  STROKES.re,
  /* jim: traced over the Vazirmatn outline. Head = small bump up, then down to the right-hand corner;
     from the corner the pen turns back down-left (to the line, or into the bowl).
     Joined forms follow print: connecting line up to the corner, lift, then the head from the left. */
  jim: { alone:[ {d:'M108 86 C120 70 140 72 158 80 C170 86 180 90 190 93 C160 100 112 118 112 152 C112 182 160 180 190 170', at:0.2} ],
         start:[ {d:'M110 92 C122 76 142 78 160 86 C172 92 182 95 190 98 C164 106 140 130 112 130 L60 130', at:0.22} ],
         middle:[ {d:'M262 130 L210 130 C198 130 192 116 190 98'}, {d:'M110 92 C122 76 142 78 160 86 C172 92 182 95 190 98 C164 106 140 130 112 130 L50 130', at:0.2} ],
         end:[ {d:'M262 130 L210 130 C198 130 192 112 190 93'}, {d:'M108 86 C120 70 140 72 158 80 C170 86 180 90 190 93 C160 100 112 118 112 152 C112 182 160 180 190 170', at:0.2} ] },
  sin: { alone:[ {d:'M224 86 C224 114 220 130 208 130 C196 130 190 114 188 92 C188 114 184 130 168 130 C154 130 146 114 143 94 C148 154 134 172 108 172 C78 172 62 140 74 98', at:0.8} ],
         start:[ {d:'M224 86 C224 114 220 130 208 130 C196 130 190 114 188 92 C188 114 184 130 168 130 C154 130 146 114 143 94 C143 118 138 130 124 130 L70 130', at:0.9} ],
         middle:[ {d:'M262 130 L238 130 C228 130 225 112 224 92 C224 114 220 130 208 130 C196 130 190 114 188 92 C188 114 184 130 168 130 C154 130 146 114 143 94 C143 118 138 130 124 130 L50 130', at:0.92} ],
         end:[ {d:'M262 130 L238 130 C228 130 225 112 224 92 C224 114 220 130 208 130 C196 130 190 114 188 92 C188 114 184 130 168 130 C154 130 146 114 143 94 C148 154 134 172 108 172 C78 172 62 140 74 98', at:0.82} ] },
  sad: { alone:[ {d:'M158 128 C166 108 188 80 210 80 C232 80 240 106 230 122 C224 130 190 130 160 130 C150 130 144 118 142 100 C142 152 125 168 105 168 C80 168 66 142 74 102', at:0.12} ],
         start:[ {d:'M158 128 C166 108 188 80 210 80 C232 80 240 106 230 122 C224 130 190 130 160 130 C150 130 144 118 142 100 C142 122 136 130 124 130 L70 130', at:0.14} ],
         middle:[ {d:'M262 130 L160 130 C166 108 188 80 210 80 C232 80 240 106 230 122 C224 130 190 130 160 130 C150 130 144 118 142 100 C142 122 136 130 124 130 L50 130', at:0.34} ],
         end:[ {d:'M262 130 L160 130 C166 108 188 80 210 80 C232 80 240 106 230 122 C224 130 190 130 160 130 C150 130 144 118 142 100 C142 152 125 168 105 168 C80 168 66 142 74 102', at:0.3} ] },
  ta:  { alone:[ {d:'M136 128 C146 108 164 80 180 80 C202 80 208 106 198 122 C192 130 160 130 136 130 L106 130', at:0.2}, {d:'M132 30 L132 128'} ],
         start:[ {d:'M136 128 C146 108 164 80 180 80 C202 80 208 106 198 122 C192 130 160 130 136 130 L60 130', at:0.16}, {d:'M132 30 L132 128'} ],
         middle:[ {d:'M262 130 L136 130 C146 108 164 80 180 80 C202 80 208 106 198 122 C192 130 160 130 136 130 L50 130', at:0.42}, {d:'M132 30 L132 128'} ],
         end:[ {d:'M262 130 L136 130 C146 108 164 80 180 80 C202 80 208 106 198 122 C192 130 160 130 136 130 L106 130', at:0.48}, {d:'M132 30 L132 128'} ] },
  eyn: { alone:[ {d:'M178 78 C166 62 132 66 132 88 C132 104 150 110 172 110 C140 112 114 126 114 150 C114 180 160 180 188 170', at:0.6} ],
         start:[ {d:'M178 78 C166 62 130 68 130 92 C130 112 150 122 176 118 C160 128 140 130 120 130 L70 130', at:0.2} ],
         middle:[ {d:'M262 130 L200 130 C180 130 150 112 132 92 C122 80 134 78 152 78 C172 78 184 80 174 92 C156 112 126 130 104 130 L50 130', at:0.5} ],
         end:[ {d:'M262 130 L200 130 C180 130 150 112 132 92 C122 80 134 78 152 78 C172 78 184 80 174 92 C160 112 114 124 114 152 C114 182 160 182 188 172', at:0.42} ] },
  fe:  { alone:[ {d:'M198 92 C190 98 164 98 160 80 C157 62 172 56 182 56 C196 56 204 70 204 90 L204 112 C204 126 196 130 184 130 L112 130 C92 130 86 118 88 96', at:0.7} ],
         start:[ {d:'M198 92 C190 98 164 98 160 80 C157 62 172 56 182 56 C196 56 204 70 204 90 L204 112 C204 126 196 130 184 130 L80 130', at:0.8} ],
         middle:[ {d:'M262 130 L196 130 C176 130 160 122 150 112 C136 98 134 72 152 72 C170 72 170 98 156 112 C146 122 130 130 110 130 L50 130', at:0.9} ],
         end:[ {d:'M262 130 L196 130 C176 130 160 122 150 112 C136 98 134 72 152 72 C170 72 170 98 156 112 C146 122 130 130 110 130 L96 130 C76 130 70 118 72 96', at:0.8} ] },
  qaf: { alone:[ {d:'M186 114 C178 120 152 120 148 102 C145 84 158 78 168 78 C182 78 191 92 191 110 C192 140 176 158 150 158 C122 158 106 136 112 98', at:0.75} ],
         end:[ {d:'M262 130 L214 130 C202 130 194 122 186 114 C178 120 152 120 148 102 C145 84 158 78 168 78 C182 78 191 92 191 110 C192 140 176 158 150 158 C122 158 106 136 112 98', at:0.8} ] },
  kaf: { alone:[ {d:'M156 62 C176 76 204 96 202 112 C200 128 184 130 168 130 L112 130 C92 130 86 118 88 96', at:0.25}, {d:'M212 38 L156 62'} ],
         start:[ {d:'M156 62 C176 76 204 96 202 112 C200 128 184 130 168 130 L80 130', at:0.25}, {d:'M212 38 L156 62'} ],
         middle:[ {d:'M262 130 L202 130 C192 126 174 88 156 62 C170 84 182 108 176 120 C172 128 160 130 146 130 L50 130', at:0.3}, {d:'M212 38 L156 62'} ],
         end:[ {d:'M262 130 L202 130 C192 126 174 88 156 62 C170 84 182 108 176 120 C172 128 160 130 146 130 L112 130 C92 130 86 118 88 96', at:0.28}, {d:'M212 38 L156 62'} ] },
  gaf: { alone:[ {d:'M156 62 C176 76 204 96 202 112 C200 128 184 130 168 130 L112 130 C92 130 86 118 88 96', at:0.25}, {d:'M212 38 L156 62'}, {d:'M206 14 L160 34'} ],
         start:[ {d:'M156 62 C176 76 204 96 202 112 C200 128 184 130 168 130 L80 130', at:0.25}, {d:'M212 38 L156 62'}, {d:'M206 14 L160 34'} ],
         middle:[ {d:'M262 130 L202 130 C192 126 174 88 156 62 C170 84 182 108 176 120 C172 128 160 130 146 130 L50 130', at:0.3}, {d:'M212 38 L156 62'}, {d:'M206 14 L160 34'} ],
         end:[ {d:'M262 130 L202 130 C192 126 174 88 156 62 C170 84 182 108 176 120 C172 128 160 130 146 130 L112 130 C92 130 86 118 88 96', at:0.28}, {d:'M212 38 L156 62'}, {d:'M206 14 L160 34'} ] },
  lam: { alone:[ {d:'M200 30 L200 122 Q200 152 168 162 Q128 172 104 150 Q92 138 96 118', at:0.3} ],
         start:[ {d:'M180 30 L180 122 Q180 130 168 130 L96 130', at:0.3} ],
         middle:[ {d:'M262 130 L180 130 L180 30 L180 130 L70 130', at:0.33} ],
         end:[ {d:'M262 130 L200 130 L200 30 L200 122 Q200 152 168 162 Q128 172 104 150 Q92 138 96 118', at:0.25} ] },
  vav: { alone:[ {d:'M166 120 C158 127 132 127 129 108 C126 92 138 85 148 85 C162 85 170 98 170 114 C170 140 152 156 128 164', at:0.8} ],
         end:[ {d:'M262 130 L196 130 C176 130 158 126 148 120 C130 108 130 85 148 85 C164 85 171 98 171 114 C171 140 152 156 128 164', at:0.85} ] },
  he:  { alone:[ {d:'M146 68 C160 80 174 90 176 104 C178 118 168 128 152 128 C140 128 128 124 126 108 C124 96 132 80 146 68', at:0.25} ],
         start:[ {d:'M142 66 C170 76 196 96 192 114 C190 128 172 130 156 130 C136 130 118 116 118 98 C118 80 130 70 142 70 C156 72 160 98 148 114 C142 124 130 130 116 130 L70 130', at:0.12} ],
         /* school hand: a "v" below the line (like the digit ۷), not the two-loop shape most fonts show */
         middle:[ {d:'M262 130 L180 130 Q174 130 170 137 L152 166 L134 137 Q130 130 124 130 L50 130', at:0.42} ],
         end:[ {d:'M262 130 L184 130 C174 130 168 100 162 62 L163 71 C142 76 122 88 124 102 C126 118 148 122 168 112', at:0.45} ] },
  ye:  { alone:[ {d:'M188 110 C178 100 158 106 158 122 C158 134 172 138 186 140 C200 142 202 158 192 168 C178 182 152 186 136 182 C114 176 106 152 114 124', at:0.75} ],
         end:[ {d:'M219 130 L176 130 C162 130 160 142 176 144 C198 146 204 164 190 176 C176 188 148 190 132 184 C110 176 102 150 110 122', at:0.75} ] }
};

/* Where dots go for each shape and position: x, y above (up), y below (dn) */
var ANCHOR = {
  be:  { alone:{x:150,up:88,dn:160}, start:{x:186,up:80,dn:160}, middle:{x:152,up:80,dn:160}, end:{x:147,up:88,dn:160} },
  dal: { alone:{x:138,up:78}, end:{x:138,up:78} },
  re:  { alone:{x:184,up:88}, end:{x:170,up:104} },
  jim: { alone:{x:158,dn:140,up:54}, start:{x:150,dn:156,up:58}, middle:{x:150,dn:156,up:58}, end:{x:152,dn:140,up:54} },
  sin: { alone:{x:186,up:62}, start:{x:186,up:62}, middle:{x:186,up:62}, end:{x:186,up:62} },
  sad: { alone:{x:204,up:56}, start:{x:204,up:56}, middle:{x:204,up:56}, end:{x:204,up:56} },
  ta:  { alone:{x:170,up:48}, start:{x:170,up:48}, middle:{x:170,up:48}, end:{x:170,up:48} },
  eyn: { alone:{x:154,up:44}, start:{x:152,up:48}, middle:{x:152,up:56}, end:{x:152,up:56} },
  fe:  { alone:{x:180,up:34}, start:{x:180,up:34}, middle:{x:152,up:50}, end:{x:152,up:50} },
  qaf: { alone:{x:168,up:56}, end:{x:168,up:56} }
};
function dotGroup(n, x, y, below){
  if (n === 1) return [[x, y]];
  if (n === 2) return [[x - 11, y], [x + 11, y]];
  return below ? [[x - 11, y], [x + 11, y], [x, y + 17]] : [[x - 11, y], [x + 11, y], [x, y - 17]];
}
/* Letter → shape + dots. pos-specific shape where a letter borrows another shape. */
var BUILD = {
  pe:   { shape:'be', n:3, below:true },
  te:   { shape:'be', n:2 },
  se:   { shape:'be', n:3 },
  ye:   { shape:{ start:'be', middle:'be', alone:'ye', end:'ye' }, n:{ start:2, middle:2 }, below:true, x:{ middle:128 } },   // middle: dots past the tooth, to the left
  jim:  { shape:'jim', n:1, below:true },
  che:  { shape:'jim', n:3, below:true },
  he2:  { shape:'jim' },
  khe:  { shape:'jim', n:1 },
  zal:  { shape:'dal', n:1 },
  ze:   { shape:'re', n:1 },
  zhe:  { shape:'re', n:3 },
  sin:  { shape:'sin' },
  shin: { shape:'sin', n:3 },
  sad:  { shape:'sad' },
  zad:  { shape:'sad', n:1 },
  ta:   { shape:'ta' },
  za:   { shape:'ta', n:1 },
  eyn:  { shape:'eyn' },
  gheyn:{ shape:'eyn', n:1 },
  fe:   { shape:'fe', n:1 },
  qaf:  { shape:{ start:'fe', middle:'fe', alone:'qaf', end:'qaf' }, n:2 },
  kaf:  { shape:'kaf' }, gaf:{ shape:'gaf' }, lam:{ shape:'lam' }, vav:{ shape:'vav' }, he:{ shape:'he' }
};

function strokesFor(L, k){
  var pos = POS[k];
  if (!L.joins){ if (pos === 'start') pos = 'alone'; if (pos === 'middle') pos = 'end'; }
  var own = STROKES[L.id];
  if (own){ return own[POS[k]] || own[pos]; }
  var b = BUILD[L.id]; if (!b) return null;
  var shape = typeof b.shape === 'string' ? b.shape : b.shape[pos];
  var base = SHAPES[shape][pos]; if (!base) return null;
  var n = typeof b.n === 'object' ? (b.n[pos] || 0) : (b.n || 0);
  var steps = base.slice();
  if (n){
    var a = (ANCHOR[shape] || {})[pos] || { x:150, up:90, dn:160 };
    var x = b.x && b.x[pos] != null ? b.x[pos] : a.x;   // a letter can move its dots along the shape
    steps.push({ dots: dotGroup(n, x, b.below ? a.dn : a.up, !!b.below) });
  }
  return steps;
}

/* Where each step's number badge goes. Tries spots around the stroke's start (or around a dot group)
   and takes the first that stays clear of dots, other badges, direction arrows and ink. */
function badgeSpots(inks){
  var R = 11, dots = [], pts = [], arrows = [], placed = [];
  inks.forEach(function(el, i){
    if (el.tagName === 'path'){
      var len = el.getTotalLength();
      for (var d = 0; d <= len; d += 5){ var q = el.getPointAtLength(d); pts.push({ x:q.x, y:q.y, i:i, d:d }); }
      var a = el.getPointAtLength(len * (+el.getAttribute('data-at') || 0.5)); arrows.push({ x:a.x, y:a.y });
    } else {
      Array.prototype.forEach.call(el.querySelectorAll('circle'), function(c){ dots.push({ x:+c.getAttribute('cx'), y:+c.getAttribute('cy') }); });
    }
  });
  function near(a, b, r){ var dx = a.x - b.x, dy = a.y - b.y; return dx*dx + dy*dy < r*r; }
  function cost(c, i){
    if (c.x < 13 || c.x > 287 || c.y < 13 || c.y > 207) return 1e6;
    var k = 0;
    dots.forEach(function(d){ if (near(c, d, R + 8 + 3)) k += 1000; });
    placed.forEach(function(b){ if (near(c, b, 2*R + 1)) k += 1000; });
    arrows.forEach(function(a){ if (near(c, a, R + 13)) k += 200; });
    pts.forEach(function(q){ if (q.i === i && q.d < 26) return; if (near(c, q, R + 4 + 2)) k += 10; });
    return k;
  }
  var DIRS = [[0,-1],[0.7,-0.7],[1,0],[-0.7,-0.7],[-1,0],[0.7,0.7],[0,1],[-0.7,0.7]];
  return inks.map(function(el, i){
    var cands = [];
    if (el.tagName === 'path'){
      var p0 = el.getPointAtLength(0);
      [20, 30, 42].forEach(function(r){ DIRS.forEach(function(v){ cands.push({ x:p0.x + v[0]*r, y:p0.y + v[1]*r }); }); });
    } else {
      var x0 = 999, x1 = -999, y0 = 999, y1 = -999;
      Array.prototype.forEach.call(el.querySelectorAll('circle'), function(c){
        var x = +c.getAttribute('cx'), y = +c.getAttribute('cy');
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      });
      var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      [24, 34, 46].forEach(function(g){
        cands.push({ x:x0 - g, y:cy }, { x:x1 + g, y:cy }, { x:cx, y:y0 - g }, { x:cx, y:y1 + g },
                   { x:x0 - g*0.8, y:y0 - g*0.8 }, { x:x1 + g*0.8, y:y0 - g*0.8 }, { x:x0 - g*0.8, y:y1 + g*0.8 }, { x:x1 + g*0.8, y:y1 + g*0.8 });
      });
    }
    var best = cands[0], bc = Infinity;
    cands.forEach(function(c, n){ var k = cost(c, i) + n * 0.01; if (k < bc){ bc = k; best = c; } });
    best.cost = bc; placed.push(best); return best;
  });
}

/* Tips shown on the writing sheet where the handwritten shape differs from the printed letter above it,
   or where there is more than one accepted way. Keyed by letter id, or by the shared base shape. */
var WTIPS = {
  dal: { all:'Handwriting: a sideways V with its corner on the line, one arm above and one equally far below. Print shows a softer bend.' },
  mim: { alone:'Another common way: start the loop below the line and go round anticlockwise, then the same tail.',
         start:'Another common way: make the loop below the line.',
         middle:'One loop in a single stroke, a bit like a handwritten f.' },
  nun: { alone:'Handwriting: the bowl hangs below the line. Only the two tips and the dot are above it.',
         end:'Handwriting: the bowl hangs below the line. Only the two tips and the dot are above it.' },
  ye:  { alone:'Handwriting: the letter sits lower than in print, with the bowl below the line.',
         end:'Handwriting: the bowl is round and hangs below the line, finishing just above it.' },
  he:  { alone:'Drawn clockwise, starting at the top.',
         middle:'Handwriting uses this "v" below the line. Print shows two loops ('+fi('ـهـ')+'), which are rarely written by hand.' },
  jim: { middle:'Stroke 1 is the join from the previous letter. Lift the pen, then write the head from the left. Some writers keep the pen down instead.',
         end:'Stroke 1 is the join from the previous letter. Lift the pen, then write the head from the left. Some writers keep the pen down instead.' },
  kaf: { all:'The flag on top is written last.' },
  gaf: { all:'The two flags on top are written last.' },
  ta:  { all:'Loop first, then the upright from the top down.' }
};
function writeTip(L, k){
  var pos = POS[k];
  if (!L.joins){ if (pos === 'start') pos = 'alone'; if (pos === 'middle') pos = 'end'; }
  var b = BUILD[L.id], shape = b ? (typeof b.shape === 'string' ? b.shape : b.shape[pos]) : null;
  var t = WTIPS[L.id] || WTIPS[shape];
  return t ? (t[pos] || t.all || '') : '';
}
