// jsdom で 家庭科プリントの 全単元・小単元・種類・★ を作って、例外や おかしな文字を さがす
const { JSDOM } = require(process.env.JSDOM || 'jsdom');
const fs = require('fs');
const file = process.argv[2];
const html = fs.readFileSync(file, 'utf8');
const errs = [];
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.com/kateika/', beforeParse(w) { w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {} }); w.scrollTo = () => {}; w.print = () => {}; w.HTMLCanvasElement.prototype.getContext = () => null; } });
dom.window.addEventListener('error', (e) => errs.push(String(e.error || e.message)));
setTimeout(() => {
  const T = dom.window.__T;
  if (!T) { console.log('NO __T', errs.slice(0, 3)); process.exit(1); }
  let sheets = 0, bad = 0, gfail = {};
  const isKanji = (ch) => { const c = ch.codePointAt(0); return c >= 0x4e00 && c <= 0x9fff || c === 0x3005; };
  // 1) 部品ごと
  for (const [g, data] of Object.entries(T.GRADES)) for (const unit of data.units) for (const topic of unit.topics) {
    const gen = T.getGenerator(topic.generator);
    for (const level of ['basic', 'normal', 'challenge']) {
      const p = T.topicParams(topic, level);
      const keys = new Set();
      for (let i = 0; i < 60; i++) {
        let pr;
        try { pr = gen.generate(T.makeRng(1000 + i * 7919), p, { index: i }); } catch (e) { gfail[`${unit.id} ${topic.generator} ${level}: ${e.message}`] = 1; continue; }
        keys.add(pr.key);
        const col = [pr.text, pr.answer?.display];
        const f = pr.figure; if (f && f.type === 'table') col.push(...f.head, ...f.rows.flat());
        for (const s of col) {
          if (s == null) { gfail[`${unit.id} ${topic.generator} ${level}: empty`] = 1; continue; }
          const str = String(s);
          if (/undefined|NaN|null|\{\{|\}\}|\$\{|(^|[^0-9A-Za-z])-[0-9]/.test(str.replace(/\{[^{}|]+\|[^{}]*\}/g, 'X'))) gfail[`${unit.id} ${topic.generator}: bad ${str.slice(0, 70)}`] = 1;
          const raw = str.replace(/\{([^{}|]+)\|([^{}|]*)\}/g, '');
          for (const ch of raw) if (isKanji(ch)) gfail[`${topic.generator}: no-ruby kanji ${ch} in ${str.slice(0, 40)}`] = 1;
        }
      }
      if (keys.size < 4) gfail[`${unit.id} ${topic.generator} ${level}: only ${keys.size} distinct`] = 1;
    }
  }
  // 2) プリントを作る
  for (const [g, data] of Object.entries(T.GRADES)) for (const unit of data.units) {
    const kinds = new Set(unit.topics.flatMap((t) => t.kinds));
    for (const kind of kinds) for (const level of ['basic', 'normal', 'challenge']) for (const seed of [11, 22, 33]) {
      try {
        const sh = T.buildSheet({ gradeData: data, unitId: unit.id, kind, level, count: kind === 'figure' ? 2 : kind === 'drill' ? 6 : 10, seed });
        sheets++;
        const n = JSON.stringify(sh).length > 800 ? 1 : 0; if (!global.shown) { global.shown = 1; console.log(Object.keys(sh)); }
        if (kind !== 'test' && kind !== 'practice' && n === 0) { bad++; console.log('EMPTY', g, unit.id, kind, level); }
      } catch (e) { bad++; console.log('ERR', g, unit.id, kind, level, e.message); }
    }
  }
  console.log(Object.keys(gfail).slice(0, 60).join('\n'));
  console.log('generator problems', Object.keys(gfail).length, 'sheets', sheets, 'sheet errors', bad, 'pageerrors', errs.slice(0, 3));
  process.exit(0);
}, 3000);
