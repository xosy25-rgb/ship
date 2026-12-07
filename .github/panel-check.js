// パネル（Android 7 の WebView = Chrome 52）で動かない書き方がないかを調べる
// JS の書き方・機能 → エラー（動かなくなる）／CSS → 注意（見た目が崩れるだけ）
const fs = require('fs');
const acorn = require('acorn');
const html = fs.readFileSync('index.html', 'utf8');
const js = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n;\n');
const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n') +
  [...html.matchAll(/\sstyle="([^"]*)"/g)].map(m => m[1]).join('\n');
const errors = [], notes = [];

// 1) 文法（Chrome 52 は ES2016 まで。async/await・?.・??・{...obj} などは動かない）
try { acorn.parse(js, { ecmaVersion: 2016, sourceType: 'script' }); }
catch (e) { errors.push(`文法：ES2016より新しい書き方があります（${e.message}）\n    → ${js.split('\n')[e.loc.line - 1].trim().slice(0, 120)}`); }

// 2) Chrome 52 にない機能（同じ名前を自分で足している＝ポリフィルがあれば除外）
const JS = [
  ['padStart', /\.padStart\(/, 57], ['padEnd', /\.padEnd\(/, 57],
  ['Object.values / entries', /Object\.(values|entries)\(/, 54], ['Object.fromEntries', /Object\.fromEntries\(/, 73],
  ['Promise.finally', /\.finally\(/, 63], ['Array.flat / flatMap', /\.(flat|flatMap)\(/, 69],
  ['replaceAll', /\.replaceAll\(/, 85], ['matchAll', /\.matchAll\(/, 73], ['Array/String .at()', /\.at\(-?\d/, 92],
  ['trimStart / trimEnd', /\.(trimStart|trimEnd)\(/, 66], ['globalThis', /\bglobalThis\b/, 71],
  ['structuredClone', /\bstructuredClone\(/, 98], ['AbortController', /\bAbortController\b/, 66],
  ['ResizeObserver', /\bResizeObserver\b/, 64], ['toggleAttribute', /\.toggleAttribute\(/, 69],
  ['append / prepend / replaceWith', /\.(append|prepend|replaceWith)\(/, 54],
  ['scrollTo({…})', /\.scroll(To|By)?\(\s*\{/, 61], ['Intl.RelativeTimeFormat', /Intl\.RelativeTimeFormat/, 71],
];
for (const [name, re, ver] of JS) {
  if (!re.test(js)) continue;
  const key = name.split(/[ /(]/)[0].replace(/^.*\./, '');
  if (new RegExp('prototype\\.' + key + '\\s*=|\\b' + key + '\\s*=\\s*function').test(js)) continue;   // 自分で足している
  const line = js.split('\n').find(l => re.test(l)) || '';
  errors.push(`機能：${name}（Chrome ${ver}から）\n    → ${line.trim().slice(0, 120)}`);
}
// 3) CSS（崩れるだけなので注意）
const CSS = [
  ['display:grid', /display\s*:\s*grid/, 57], ['flex の gap', /(^|[;{\s])gap\s*:/, 84], ['inset', /(^|[;{\s])inset\s*:/, 87],
  ['aspect-ratio', /aspect-ratio\s*:/, 88], ['clamp() / min() / max()', /\b(clamp|min|max)\(/, 79],
  ['backdrop-filter', /backdrop-filter/, 76], [':is() / :where()', /:(is|where)\(/, 88], ['place-items / place-content', /place-(items|content)\s*:/, 59],
];
for (const [name, re, ver] of CSS) if (re.test(css)) notes.push(`CSS：${name}（Chrome ${ver}から。パネルでは無視されて並びが崩れることがあります）`);

console.log('=== パネル（Chrome 52）向けチェック ===');
if (notes.length) console.log('\n[注意]\n  ' + notes.join('\n  '));
if (errors.length) { console.log('\n[エラー：パネルで動かなくなります]\n  ' + errors.join('\n  ')); process.exit(1); }
console.log('\nエラーはありません。パネルでも動きます。');
