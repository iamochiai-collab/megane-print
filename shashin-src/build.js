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
  const care = new Set(['関東大震災', '満州事変', 'ハンガリー動乱', 'イラン革命', '三・一独立運動', '辛亥革命', 'ロシア革命', 'サラエボ事件', 'プラハの春への軍事介入']);
  // その場で見せる写真の もと(Wikimedia Commons のカテゴリ)。書いてないものは リンクのカテゴリを使う
  const cats = {
    '東京オリンピック': ['1964_Summer_Olympics_opening_ceremony', '1964_Summer_Olympics_cauldron', '1964_Summer_Olympics'],
    '岩倉使節団': ['Iwakura_Mission'], '児童労働': ['Child_labor_in_the_United_States'], '関東大震災': ['1923_Great_Kantō_earthquake'],
    '世界恐慌': ['Great_Depression_in_the_United_States'], '広島への原爆投下': ['Atomic_bombing_of_Hiroshima'], '第二次世界大戦終結': ['Surrender_of_Japan'],
    'ワシントン大行進': ['March_on_Washington_for_Jobs_and_Freedom'], 'アポロ11号月面着陸': ['Apollo_11'], 'ベルリンの壁崩壊': ['Fall_and_demolition_of_the_Berlin_Wall'],
    'アメリカ南北戦争': ['American_Civil_War', 'Battle_of_Gettysburg'], 'リンカーン大統領': ['Abraham_Lincoln', 'Abraham_Lincoln_by_year'], 'スエズ運河': ['Suez_Canal_in_the_19th_century', 'Suez_Canal'],
    'ベトナム戦争': ['Vietnam_War_in_1968'], '朝鮮戦争': ['Photographs_of_the_Korean_War'], 'アメリカ同時多発テロ': ['September_11_attacks_at_the_World_Trade_Center'],
    '東日本大震災': ['2011_Tōhoku_earthquake_damage', '2011_Tōhoku_earthquake'] };
  // 先に出す写真: 英語版 Wikipedia の記事に使われているもの(代表的な写真が多い)
  const wiki = Object.fromEntries(`ロンドン万国博覧会=Great Exhibition
アメリカ南北戦争=American Civil War
リンカーン大統領=Abraham Lincoln
アメリカ大陸横断鉄道=First transcontinental railroad
辛亥革命=1911 Revolution
女性参政権運動=Suffragette
タイタニック号の沈没=Titanic
第一次世界大戦=World War I
ロシア革命=Russian Revolution
ベルサイユ条約=Treaty of Versailles
国際連盟=League of Nations
アメリカの禁酒法=Prohibition in the United States
関東大震災=1923 Great Kantō earthquake
ドイツのハイパーインフレ=Hyperinflation in the Weimar Republic
ナチスの政権獲得=Adolf Hitler's rise to power
世界恐慌=Great Depression in the United States
ベルリンオリンピック=1936 Summer Olympics
日独伊三国同盟=Tripartite Pact
ロンドン空襲=The Blitz
真珠湾攻撃=Attack on Pearl Harbor
ノルマンディー上陸作戦=Normandy landings
ヤルタ会談=Yalta Conference
東京大空襲など東京への空襲=Bombing of Tokyo (10 March 1945)
沖縄戦=Battle of Okinawa
ポツダム会談=Potsdam Conference
第二次世界大戦終結=Surrender of Japan
占領下の日本=Occupation of Japan
マーシャル・プラン=Marshall Plan
ベルリン封鎖=Berlin Blockade
朝鮮戦争=Korean War
ベトナム戦争=Vietnam War
ガガーリンの宇宙飛行=Yuri Gagarin
キューバ危機=Cuban Missile Crisis
ワシントン大行進=March on Washington for Jobs and Freedom
プラハの春への軍事介入=Warsaw Pact invasion of Czechoslovakia
アポロ11号月面着陸=Apollo 11
大阪万博=Expo '70
ニクソン訪中=1972 visit by Richard Nixon to China
石油危機=1973 oil crisis
イラン革命=Iranian Revolution
チョルノービリ（チェルノブイリ）原発事故=Chernobyl disaster
中距離核戦力（INF）全廃条約=Intermediate-Range Nuclear Forces Treaty
ベルリンの壁崩壊=Fall of the Berlin Wall
湾岸戦争=Gulf War
阪神・淡路大震災=Great Hanshin earthquake
アメリカ同時多発テロ=September 11 attacks
東日本大震災=2011 Tōhoku earthquake and tsunami`.split('\n').map(l => l.split('=')));
  for (const k of Object.keys(wiki)) if (!info.has(k)) throw new Error('wiki の名前ちがい: ' + k);
  // 同じ年の中の順(月)
  const month = { 'ヤルタ会談': 2, '東京大空襲など東京への空襲': 3, '沖縄戦': 4, 'ポツダム会談': 7, '広島への原爆投下': 8, '長崎への原爆投下': 8.5, '第二次世界大戦終結': 9, '占領下の日本': 10, 'ニュルンベルク裁判': 11 };
  const ev = new Map();
  for (const l of [...rd('sheet-dekigoto.tsv').slice(1), ...rd('tuika-dekigoto.tsv')]) {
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
  for (const e of ev.values()) {
    e.p = cats[e.n] || e.l.map(l => l[2].split('/wiki/Category:')[1]).filter(Boolean);
    if (wiki[e.n]) e.w = wiki[e.n];
    if (!e.p.length) console.log('写真なし', e.n);
  }
  const site = rd('sheet-site.tsv').slice(1).map(l => { const [k, a, n, w, u, b] = l.split('\t'); return { k, a, n, w, u, b: b.replace(/。?授業前に写真の内容を確認/, ''), c: b.includes('授業前') ? 1 : 0 }; });
  const events = [...ev.values()].sort((a, b) => a.s - b.s || (month[a.n] || 0) - (month[b.n] || 0));
  fs.writeFileSync(path.join(__dirname, '../shashin/data.js'), '// shashin-src/build.js が作ったもの。直すときは shashin-src を直して作りなおす。\nconst EVENTS = [\n' + events.map(e => JSON.stringify(e)).join(',\n') + '\n];\nconst SITES = [\n' + site.map(e => JSON.stringify(e)).join(',\n') + '\n];\n');
  fs.writeFileSync(path.join(__dirname, 'yomi-report.txt'), report.join('\n') + '\n');
  console.log('できごと', events.length, 'サイト', site.length, '読めない', [...bad].join(' '));
});
