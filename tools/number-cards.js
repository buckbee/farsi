// Gives every new card the next free number in src/cardnums.js (build.py runs this).
// Numbers are never changed or reused, so a number always means the same card.
// Usage: node tools/number-cards.js   (after building index.html)
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
const NUMS = path.join(root, 'src', 'cardnums.js');

// Run the built app with just enough of a browser around it to load its content
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const js = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
const el = { querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, style: {} };
const ctx = vm.createContext({
  document: { getElementById: () => el, querySelector: () => null, querySelectorAll: () => [], fonts: null },
  window: { addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} },
  navigator: {}, setTimeout, clearTimeout, console
});
vm.runInContext(js, ctx);
const keys = vm.runInContext('cardKeys()', ctx);

// Current numbers
const nums = {};
if (fs.existsSync(NUMS)) {
  const c = vm.createContext({});
  vm.runInContext(fs.readFileSync(NUMS, 'utf8'), c);
  Object.assign(nums, vm.runInContext('CARD_NUMS', c));
}
let next = Math.max(0, ...Object.values(nums)) + 1;
const added = keys.filter(k => !(k in nums));
added.forEach(k => { nums[k] = next++; });
const retired = Object.keys(nums).filter(k => !keys.includes(k));

if (added.length) {
  const lines = Object.entries(nums).sort((a, b) => a[1] - b[1]).map(([k, n]) => '  ' + JSON.stringify(k) + ': ' + n);
  fs.writeFileSync(NUMS,
    '/* Card numbers, shown in Developer mode (#12) so a card is easy to refer to.\n' +
    '   Written by tools/number-cards.js: never edit, reorder or reuse a number; retired cards keep theirs. */\n' +
    'var CARD_NUMS = {\n' + lines.join(',\n') + '\n};\n');
}
console.log(`Card numbers: ${keys.length} cards, ${added.length} newly numbered` + (retired.length ? `, ${retired.length} retired (numbers kept)` : ''));
