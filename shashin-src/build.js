// 歴史の写真さがし のデータを作る。
//   npm install kuromoji(はじめの1回) → node build.js
// もと: sheet-dekigoto.tsv・sheet-site.tsv(スプレッドシートの2まい)、dekigoto.txt(せつめい・問い)、yomi.txt(ふりがなの直し)
// できるもの: ../shashin/data.js、yomi-report.txt(ふりがなを目で確かめる用)
const fs = require('fs'), path = require('path'), kuromoji = require('kuromoji');
const rd = f => fs.readFileSync(path.join(__dirname, f), 'utf8').trimEnd().split('\n');
const K = /[一-鿿々〆]/, hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const yomi = rd('yomi.txt').filter(l => l.trim() && !l.startsWith('#')).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1)]; }).sort((a, b) => b[0].length - a[0].length);
const bad = new Set(), report = [];
function align(sf, r) {
  const p = sf.match(/[一-鿿々〆]+|[^一-鿿々〆]+/g);
  const m = new RegExp('^' + p.map(x => K.test(x) ? '(.+?)' : '(' + hira(x) + ')').join('') + '$').exec(hira(r));
  return m && p.map((x, i) => K.test(x) ? `{${x}|${m[i + 1]}}` : x).join('');
}
function ruby(s, tk) {
  let ps = [[s, 0]];
  for (const [k, v] of yomi) ps = ps.flatMap(([x, d]) => d || !x.includes(k) ? [[x, d]] : x.split(k).flatMap((y, i) => i ? [[v, 1], [y, 0]] : [[y, 0]]));
  const out = ps.map(([x, d]) => d || !K.test(x) ? x : tk.tokenize(x).map(t => {
    if (!K.test(t.surface_form)) return t.surface_form;
    const a = t.reading && align(t.surface_form, t.reading);
    if (!a) bad.add(t.surface_form);
    return a || t.surface_form;
  }).join('')).join('')
  // 〜月 は がつ(〜か月 は そのまま)
  .replace(/([0-9])\{月\|つき\}/g, '$1{月|がつ}');
  report.push(out);
  return out;
}
kuromoji.builder({ dicPath: path.join(path.dirname(require.resolve('kuromoji/package.json')), 'dict') }).build((err, tk) => {
  if (err) throw err;
  const info = new Map(rd('dekigoto.txt').filter(l => !l.startsWith('#')).map(l => { const r = l.split('|'); return [r[0], r]; }));
  const same = { '岩倉使節団・女子留学': '岩倉使節団' };
  // シートに「授業前に写真の内容を確認」がなくても、つらい写真が出やすいので印をつける
  const care = new Set(['関東大震災', '満州事変', 'ハンガリー動乱', 'イラン革命']);
  const ev = new Map();
  for (const l of rd('sheet-dekigoto.tsv').slice(1)) {
    const [y, n0, org, what, url, note] = l.split('\t'), n = same[n0] || n0;
    if (!info.has(n)) throw new Error('dekigoto.txt にない: ' + n);
    if (!ev.has(n)) {
      const [, area, t, q, h] = info.get(n);
      ev.set(n, { n, y, s: +y.match(/\d{4}/)?.[0] || 1905, a: area, nr: ruby(n, tk), t: ruby(t, tk), q: ruby(q, tk), h, c: care.has(n) ? 1 : 0, l: [] });
    }
    const e = ev.get(n);
    if (note.includes('授業前')) e.c = 1;
    e.l.push([org, what, url, note.replace(/。?授業前に写真の内容を確認/, '')]);
  }
  const site = rd('sheet-site.tsv').slice(1).map(l => { const [k, a, n, w, u, b] = l.split('\t'); return { k, a, n, w, u, b: b.replace(/。?授業前に写真の内容を確認/, ''), c: b.includes('授業前') ? 1 : 0 }; });
  const events = [...ev.values()].sort((a, b) => a.s - b.s);
  fs.writeFileSync(path.join(__dirname, '../shashin/data.js'), '// shashin-src/build.js が作ったもの。直すときは shashin-src を直して作りなおす。\nconst EVENTS = [\n' + events.map(e => JSON.stringify(e)).join(',\n') + '\n];\nconst SITES = [\n' + site.map(e => JSON.stringify(e)).join(',\n') + '\n];\n');
  fs.writeFileSync(path.join(__dirname, 'yomi-report.txt'), report.join('\n') + '\n');
  console.log('できごと', events.length, 'サイト', site.length, '読めない', [...bad].join(' '));
});
