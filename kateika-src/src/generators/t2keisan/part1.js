// このファイルは tools/kasei/annotate.py が content/t2keisan.js から作ったもの。直すときは content/t2keisan.js を直して作りなおす。
// 家庭科:計算・表の読みとり(買い物・計量・分量・洗ざいの量・単価・おこづかい帳・レシート・3つのグループ・期限・栄養成分表示)
// p.st … やさしさ(1:中学部などのやさしい形、2:ふつう)。p.max … むずかしさ(1〜3)
// 店の名前は、すべてこのアプリのために作った架空のもの
var t2keisan = (() => {
  const { figs, calc, table } = RK;
  const yen = (n) => `${Number(n).toLocaleString("ja-JP")}{円|えん}`;
  const st = (p) => (p && p.st) || 2;
  const join = (a) => a.join("・");

  // ===== 買い物の計算(合計・おつり) =====
  const GOODS = [["ノート", 120], ["えんぴつ", 60], ["{消|け}しゴム", 80], ["{牛乳|ぎゅうにゅう}", 180], ["{食|しょく}パン", 150], ["たまご", 220], ["にんじん", 90], ["たまねぎ", 70], ["じゃがいも", 50], ["バナナ", 130], ["ヨーグルト", 100], ["お{茶|ちゃ}", 110], ["ハンカチ", 300], ["くつ{下|した}", 250], ["ふきん", 200], ["{石|いし}けん", 140]];
  const okane = calc("t.okane", "{次|つぎ}の{問|と}いに{答|こた}えましょう。", (rng, p) => {
    const S = st(p), lv = p.max || 1;
    const kind = S === 1 ? lv : lv + 1; // 1〜4
    if (kind === 1) {
      const [[a, x], [b, y]] = rng.shuffle(GOODS.filter((g) => g[1] % 50 === 0 || g[1] % 10 === 0).slice()).slice(0, 2).map(([n, v]) => [n, Math.round(v / 50) * 50 || 50]);
      return { text: `${x}{円|えん}の${a}と、${y}{円|えん}の${b}を{買|か}います。{合計|ごうけい}はいくらですか。`, a: yen(x + y), key: `a${a}${x}${b}${y}` };
    }
    if (kind === 2) {
      const [a, x] = rng.pick(GOODS), pay = [500, 1000].find((v) => v > x);
      return { text: `${x}{円|えん}の${a}を{買|か}って、${pay}{円|えん}はらいました。おつりはいくらですか。`, a: yen(pay - x), key: `b${a}${x}${pay}` };
    }
    if (kind === 3) {
      const [[a, x], [b, y]] = rng.shuffle(GOODS.slice()).slice(0, 2), n = rng.int(2, 4);
      const tot = x * n + y, pay = [500, 1000, 2000].find((v) => v > tot);
      return { text: `${x}{円|えん}の${a}を${n}こと、${y}{円|えん}の${b}を1こ{買|か}って、${pay}{円|えん}はらいました。おつりはいくらですか。`, a: yen(pay - tot), key: `c${a}${n}${b}${pay}`, work: 26 };
    }
    // 予算の中で買えるか・のこり
    const [[a, x], [b, y], [c, z]] = rng.shuffle(GOODS.slice()).slice(0, 3);
    const tot = x + y + z, budget = Math.ceil((tot + rng.int(1, 6) * 50) / 100) * 100;
    return { text: `${budget}{円|えん}の{予算|よさん}で、${a}(${x}{円|えん})・${b}(${y}{円|えん})・${c}(${z}{円|えん})を{買|か}います。{予算|よさん}はいくらのこりますか。`, a: yen(budget - tot), key: `d${a}${b}${c}${budget}`, work: 26 };
  }, { work: 18 });

  // ===== 計量スプーン・カップ =====
  const keiryo = calc("t.keiryo", "{次|つぎ}の{問|と}いに{答|こた}えましょう。({大|おお}さじ1は15mL、{小|こ}さじ1は5mL、{計量|けいりょう}カップ1ぱいは200mLです)", (rng, p) => {
    const S = st(p), lv = p.max || 1;
    const kind = S === 1 ? lv : lv + 1; // 1〜4
    if (kind === 1) {
      const n = rng.int(1, 5), sp = rng.pick([["{大|おお}さじ", 15], ["{小|こ}さじ", 5]]);
      return { text: `${sp[0]}${n}ぱいは、{何|なん}mLですか。`, a: `${sp[1] * n}mL`, key: `a${sp[0]}${n}` };
    }
    if (kind === 2) {
      if (rng.next() < 0.5) {
        const n = rng.int(1, 3);
        return { text: `{計量|けいりょう}カップ${n}ぱいは、{何|なん}mLですか。`, a: `${200 * n}mL`, key: `b${n}` };
      }
      const n = rng.int(1, 4);
      return { text: `{大|おお}さじ1ぱいは、{小|こ}さじ3ばい{分|ぶん}です。{大|おお}さじ${n}ぱいは、{小|こ}さじ{何|なん}ばい{分|ぶん}ですか。`, a: `{小|こ}さじ${3 * n}はい`, key: `c${n}` };
    }
    if (kind === 3) {
      const a = rng.int(1, 3), b = rng.int(1, 3);
      return { text: `しょうゆを{大|おお}さじ${a}ぱいと{小|こ}さじ${b}はい{入|い}れます。{全部|ぜんぶ}で{何|なん}mLですか。`, a: `${15 * a + 5 * b}mL`, key: `d${a}-${b}` };
    }
    // 半分・人数で
    const k = rng.pick([["{大|おお}さじ", 15], ["{小|こ}さじ", 5]]), n = rng.int(1, 3) * 2;
    return { text: `4{人分|にんぶん}で、さとうを${k[0]}${n}はい{使|つか}います。2{人分|にんぶん}なら${k[0]}{何|なん}ばいで、{何|なん}mLですか。`, a: `${k[0]}${n / 2}はい(${k[1] * n / 2}mL)`, key: `e${k[0]}${n}`, work: 26 };
  }, { work: 16 });

  // ===== 分量の計算(人数分) =====
  const ZAI = [["{米|こめ}", "g", 80], ["みそしるの{水|みず}", "mL", 150], ["みそ", "g", 12], ["にんじん", "g", 30], ["じゃがいも", "g", 50], ["キャベツ", "g", 60], ["ほうれんそう", "g", 40], ["ぶた{肉|にく}", "g", 50], ["とうふ", "g", 40], ["ベーコン", "g", 10]];
  const bunryo = calc("t.bunryo", "{次|つぎ}の{問|と}いに{答|こた}えましょう。", (rng, p) => {
    const S = st(p), lv = p.max || 1;
    const kind = S === 1 ? lv : lv + 1; // 1〜4
    const [m, u, one] = rng.pick(ZAI);
    if (kind === 1) {
      const n = rng.int(2, 4);
      return { text: `1{人分|にんぶん}の${m}は${one}${u}です。${n}{人分|にんぶん}では{何|なん}${u}になりますか。`, a: `${one * n}${u}`, key: `a${m}${n}` };
    }
    if (kind === 2) {
      const n = rng.int(3, 6);
      return { text: `1{人分|にんぶん}の${m}は${one}${u}です。${n}{人分|にんぶん}では{何|なん}${u}になりますか。`, a: `${one * n}${u}`, key: `b${m}${n}` };
    }
    if (kind === 3) {
      const n = rng.pick([2, 3, 4]), tot = one * n;
      return { text: `${n}{人分|にんぶん}の${m}は${tot}${u}です。1{人分|にんぶん}は{何|なん}${u}ですか。`, a: `${one}${u}`, key: `c${m}${n}` };
    }
    const [a, b] = rng.pick([[4, 6], [4, 2], [2, 5], [3, 6], [6, 4]]);
    return { text: `${a}{人分|にんぶん}の${m}は${one * a}${u}です。${b}{人分|にんぶん}にするには、{何|なん}${u}にすればよいですか。`, a: `${one * b}${u}`, key: `d${m}${a}-${b}`, work: 26 };
  }, { work: 18 });

  // ===== 洗ざいの量 =====
  const senzai = calc("t.senzai", "{次|つぎ}の{問|と}いに{答|こた}えましょう。({洗|せん}ざいの{量|りょう}は、{水|みず}の{量|りょう}に{合|あ}わせて{使|つか}います)", (rng, p) => {
    const S = st(p), lv = p.max || 1;
    const kind = S === 1 ? lv : lv + 1; // 1〜4
    if (kind === 1) {
      const w = rng.pick([10, 15, 20, 25, 30]), k = rng.pick([2, 3]);
      return { text: `{洗|せん}ざいは、{水|みず}10Lに${w}gです。{水|みず}${k * 10}Lのときは、{何|なん}g{使|つか}いますか。`, a: `${w * k}g`, key: `a${w}-${k}` };
    }
    if (kind === 2) {
      const w = rng.pick([10, 15, 20]), n = rng.int(2, 5);
      return { text: `{洗|せん}ざいは、{水|みず}10Lに${w}gです。{水|みず}${n * 10}Lのときは、{何|なん}g{使|つか}いますか。`, a: `${w * n}g`, key: `b${w}-${n}` };
    }
    if (kind === 3) {
      const g = rng.pick([20, 25, 30]), L = rng.pick([60, 90, 15]);
      return { text: `{洗|せん}ざいは、{水|みず}30Lに${g}gです。{水|みず}${L}Lのときは、{何|なん}g{使|つか}いますか。`, a: `${g * L / 30}g`, key: `c${g}-${L}` };
    }
    // 液体洗ざい:mL
    const ml = rng.pick([10, 15, 20]), L = rng.pick([20, 30, 40, 50]), base = 10;
    return { text: `{液体|えきたい}{洗|せん}ざいは、{水|みず}${base * 3}Lに${ml * 3}mLです。{水|みず}${L}Lのときは、{何|なん}mL{使|つか}いますか。`, a: `${ml * L / base}mL`, key: `d${ml}-${L}`, work: 26 };
  }, { work: 18 });

  // ===== どちらがおとく(単価くらべ) =====
  const TK = [["お{茶|ちゃ}", "mL"], ["{牛乳|ぎゅうにゅう}", "mL"], ["{米|こめ}", "g"], ["しょうゆ", "mL"], ["{洗|せん}ざい", "g"], ["ジュース", "mL"]];
  const tanka = calc("t.tanka", "{次|つぎ}の{問|と}いに{答|こた}えましょう。", (rng, p) => {
    const S = st(p), lv = p.max || 1;
    const kind = S === 1 ? lv : lv + 1; // 1〜4
    const [m, u] = rng.pick(TK);
    const bm = rng.pick(["お{茶|ちゃ}", "ジュース", "スポーツドリンク", "{水|みず}"]);
    if (kind === 1) {
      const per = rng.pick([80, 90, 100, 120, 150]), n = rng.int(2, 6);
      return { text: `${bm}が${n}{本|ほん}で${per * n}{円|えん}です。1{本|ぽん}あたり、いくらですか。`, a: yen(per), key: `a${bm}${per}${n}` };
    }
    if (kind === 2) {
      const m = bm, a = rng.pick([90, 100, 110, 120]), b = a + rng.pick([10, 20, -10, -20]);
      const nA = rng.pick([2, 4]), nB = rng.pick([3, 5]);
      const cheap = a < b ? "A" : "B";
      if (a === b) return { text: `${m}が、Aは${nA}{本|ほん}で${a * nA}{円|えん}です。1{本|ぽん}あたり、いくらですか。`, a: yen(a), key: `b0${m}${a}${nA}` };
      return { text: `${m}が、Aは${nA}{本|ほん}で${a * nA}{円|えん}、Bは${nB}{本|ほん}で${b * nB}{円|えん}です。1{本|ぽん}あたりが{安|やす}いのはどちらですか。`, a: `${cheap}(1{本|ぽん}あたり ${yen(Math.min(a, b))})`, key: `b${m}${a}${b}${nA}${nB}`, work: 26 };
    }
    if (kind === 3) {
      const q = rng.pick([500, 1000]), price = rng.pick([150, 200, 250, 300, 400]);
      return { text: `${m}${q}${u}で${price}{円|えん}です。100${u}あたり、いくらですか。`, a: yen(price * 100 / q), key: `c${m}${q}${price}` };
    }
    const qA = rng.pick([500, 1000]), qB = qA === 500 ? 2000 : 1500;
    const pA = rng.pick([100, 120, 150, 200]) * qA / 500, pB = Math.round(pA / qA * qB * rng.pick([0.8, 0.9, 1.1, 1.2]) / 10) * 10;
    const uA = pA * 100 / qA, uB = pB * 100 / qB, cheap = uA < uB ? "A" : uA > uB ? "B" : "{同|おな}じ";
    return { text: `${m}が、Aは${qA}${u}で${pA}{円|えん}、Bは${qB}${u}で${pB}{円|えん}です。100${u}あたりで{安|やす}いのはどちらですか。`, a: cheap === "{同|おな}じ" ? "{同|おな}じ" : `${cheap}(100${u}あたり ${yen(Math.round(Math.min(uA, uB) * 10) / 10)})`, key: `d${m}${qA}${pA}${pB}`, work: 28 };
  }, { work: 22 });

  // ===== おこづかい帳 =====
  const IN = [["おこづかい", 1000], ["おこづかい", 1500], ["おてつだい", 200], ["おてつだい", 300]];
  const OUT = [["ノート", 120], ["おかし", 150], ["{本|ほん}", 500], ["えんぴつ", 90], ["ジュース", 130], ["シール", 200], ["ハンカチ", 300], ["プレゼント", 400], ["{文|ぶん}ぼう{具|ぐ}", 250]];
  const kozukai = figs("t.kozukai", [1, 2, 3].map((lv) => ({ lv, make: (rng, p) => {
    const S = st(p);
    const n = (S === 1 ? 3 : 4) + (lv - 1);
    const mm = rng.int(4, 11);
    let have = rng.pick([300, 500, 800]);
    const rows = [[`${mm}/1`, "{前|まえ}の{月|つき}から", "", "", yen(have)]];
    const ev = [];
    const outs = rng.shuffle(OUT.slice());
    for (let i = 0; i < n; i++) {
      const isIn = i === 0 || (i === 2 && lv >= 2);
      // 出たお金は、のこりより多くならないようにする(のこりがマイナスにならない)
      const cand = outs.filter((x) => x[1] <= have && !ev.some((y) => y.k === x[0]));
      const [k, v] = isIn ? rng.pick(IN) : cand.length ? rng.pick(cand) : rng.pick(IN);
      const inFlag = isIn || !cand.length;
      have += inFlag ? v : -v;
      ev.push({ d: `${mm}/${3 + i * 4}`, k, inN: inFlag ? v : 0, outN: inFlag ? 0 : v, rest: have });
    }
    // のこりを かくす行(答える行)
    const hide = new Set(S === 1 && lv === 1 ? [ev.length - 1] : [1, ev.length - 1]);
    ev.forEach((x, i) => rows.push([x.d, x.k, x.inN ? yen(x.inN) : "", x.outN ? yen(x.outN) : "", hide.has(i) ? "(  ?  )" : yen(x.rest)]));
    const qs = [...hide].map((i) => [`${ev[i].d}の のこりは、いくらですか。`, yen(ev[i].rest)]);
    const sumOut = ev.reduce((a, x) => a + x.outN, 0);
    if (lv >= 2) qs.push(["この{月|つき}に{使|つか}ったお{金|かね}({出|で}たお{金|かね})は、{全部|ぜんぶ}でいくらですか。", yen(sumOut)]);
    if (lv === 3) {
      const top = ev.filter((x) => x.outN).reduce((a, x) => (x.outN > a.outN ? x : a), { outN: 0 });
      if (ev.filter((x) => x.outN === top.outN).length === 1) qs.push(["いちばん{多|おお}くお{金|かね}を{使|つか}ったのは、{何|なに}を{買|か}ったときですか。", top.k]);
    }
    return { fig: table(["{月|がつ}/{日|にち}", "{内|ない}よう", "{入|はい}ったお{金|かね}", "{出|で}たお{金|かね}", "のこり"], rows), text: "おこづかい{帳|ちょう}を{見|み}て、{次|つぎ}の{問|と}いに{答|こた}えましょう。", qs, key: `kz${S}${lv}` + rows.flat().join(), side: false };
  } })));

  // ===== レシート =====
  const SHOP = ["みどりマート", "スーパーさくら", "ひまわりストア", "やさいの{店|みせ} あおば"];
  const BUY = [["{牛乳|ぎゅうにゅう}", 198], ["{食|しょく}パン", 158], ["たまご 10{個|こ}", 238], ["にんじん 3{本|ぼん}", 128], ["たまねぎ 3{個|こ}", 158], ["じゃがいも 1ふくろ", 198], ["ぶた{肉|にく}", 398], ["とうふ", 78], ["みそ", 298], ["バナナ", 128], ["ヨーグルト", 98], ["キャベツ", 168]];
  const receipt = figs("t.receipt", [1, 2, 3].map((lv) => ({ lv, make: (rng, p) => {
    const S = st(p);
    const L = Math.min(3, S === 1 ? lv : lv + 1);
    const n = L + 1;
    const items = rng.shuffle(BUY.slice()).slice(0, n).map(([name, price]) => ({ name, price, qty: L >= 2 && rng.next() < 0.4 ? 2 : 1, off: 0 }));
    if (L === 3) items[rng.int(0, n - 1)].off = rng.pick([20, 30, 50]);
    const total = items.reduce((a, x) => a + x.price * x.qty - x.off, 0);
    const paid = [1000, 2000, 5000].find((v) => v > total);
    const qs = [["{合計|ごうけい}は、いくらですか。", yen(total)], [`${yen(paid)}はらいました。おつりはいくらですか。`, yen(paid - total)]];
    if (L >= 2) {
      const top = items.reduce((a, x) => (x.price * x.qty - x.off > a.price * a.qty - a.off ? x : a), items[0]);
      if (items.filter((x) => x.price * x.qty - x.off === top.price * top.qty - top.off).length === 1) qs.push(["いちばん{高|た}かった{買|か}い{物|もの}({品物|しなもの}の{金額|きんがく})は、{何|なん}ですか。", top.name]);
    }
    const mm = rng.int(1, 12), dd = rng.int(1, 28), hh = rng.int(9, 20), mi = rng.int(0, 59);
    return {
      fig: { type: "receipt", shop: rng.pick(SHOP), date: `2026{年|ねん}${mm}{月|がつ}${dd}{日|にち} ${hh}:${String(mi).padStart(2, "0")}`, items, total, hideTotal: true, paid, note: "(ねだんは、{税|ぜい}こみです)" },
      text: "{買|か}い{物|もの}のレシートを{見|み}て、{次|つぎ}の{問|と}いに{答|こた}えましょう。",
      qs, key: `rc${S}${lv}` + items.map((x) => x.name + x.qty + x.off).join(), side: true
    };
  } })));

  // ===== こんだての食品を3つのグループに分ける =====
  // 赤:主に体をつくる 黄:主にエネルギーのもとになる 緑:主に体の調子を整える
  const MENU = [
    ["ごはん", [["{米|こめ}", "{黄|き}"]]], ["{食|しょく}パン", [["パン", "{黄|き}"], ["バター", "{黄|き}"]]], ["うどん", [["うどん", "{黄|き}"], ["ねぎ", "{緑|みどり}"], ["かまぼこ", "{赤|あか}"]]],
    ["やき{魚|さかな}", [["さけ", "{赤|あか}"]]], ["ハンバーグ", [["ひき{肉|にく}", "{赤|あか}"], ["たまねぎ", "{緑|みどり}"], ["パン{粉|こな}", "{黄|き}"]]], ["たまごやき", [["たまご", "{赤|あか}"], ["さとう", "{黄|き}"]]], ["{肉|にく}じゃが", [["ぶた{肉|にく}", "{赤|あか}"], ["じゃがいも", "{黄|き}"], ["にんじん", "{緑|みどり}"], ["たまねぎ", "{緑|みどり}"]]],
    ["{野菜|やさい}いため", [["キャベツ", "{緑|みどり}"], ["にんじん", "{緑|みどり}"], ["ぶた{肉|にく}", "{赤|あか}"], ["{油|あぶら}", "{黄|き}"]]], ["ほうれんそうのおひたし", [["ほうれんそう", "{緑|みどり}"], ["かつおぶし", "{赤|あか}"]]], ["ポテトサラダ", [["じゃがいも", "{黄|き}"], ["きゅうり", "{緑|みどり}"], ["マヨネーズ", "{黄|き}"], ["ハム", "{赤|あか}"]]],
    ["みそしる", [["とうふ", "{赤|あか}"], ["わかめ", "{緑|みどり}"], ["みそ", "{赤|あか}"]]], ["{野菜|やさい}スープ", [["キャベツ", "{緑|みどり}"], ["にんじん", "{緑|みどり}"], ["ベーコン", "{赤|あか}"]]], ["{牛乳|ぎゅうにゅう}", [["{牛乳|ぎゅうにゅう}", "{赤|あか}"]]], ["くだもの", [["みかん", "{緑|みどり}"]]]
  ];
  const STAPLE = ["ごはん", "{食|しょく}パン", "うどん"], MAIN = ["やき{魚|さかな}", "ハンバーグ", "たまごやき", "{肉|にく}じゃが", "{野菜|やさい}いため"], SIDE = ["ほうれんそうのおひたし", "ポテトサラダ"], SOUP = ["みそしる", "{野菜|やさい}スープ"], DRINK = ["{牛乳|ぎゅうにゅう}", "くだもの"];
  const GNAME = Object.fromEntries([["{赤|あか}", "{赤|あか}({主|おも}に{体|からだ}をつくるもとになる)"], ["{黄|き}", "{黄|き}({主|おも}にエネルギーのもとになる)"], ["{緑|みどり}", "{緑|みどり}({主|おも}に{体|からだ}の{調子|ちょうし}を{整|ととの}えるもとになる)"]]);
  const group = figs("t.group", [1, 2, 3].map((lv) => ({ lv, make: (rng, p) => {
    const S = st(p);
    const pick = (a) => rng.pick(a);
    const names = [pick(STAPLE), pick(MAIN), ...(lv >= 2 ? [pick(SIDE)] : []), pick(SOUP), ...(lv === 3 ? [pick(DRINK)] : [])];
    const dishes = names.map((n) => MENU.find((m) => m[0] === n));
    const rows = dishes.map(([n, zs]) => [n, zs.map((z) => z[0]).join("・")]);
    const all = [];
    for (const [, zs] of dishes) for (const [z, g] of zs) if (!all.some((x) => x[0] === z)) all.push([z, g]);
    const qs = [];
    const ask = rng.shuffle(all.slice()).slice(0, S === 1 && lv === 1 ? 2 : 3);
    for (const [z, g] of ask) qs.push([`「${z}」は、{何|なに}{色|いろ}のグループですか。`, g]);
    const gs = lv === 1 ? [rng.pick(["{赤|あか}", "{緑|みどり}"])] : rng.shuffle(["{赤|あか}", "{黄|き}", "{緑|みどり}"]).slice(0, lv === 2 ? 1 : 2);
    for (const g of gs) qs.push([`${GNAME[g]}のグループの{食品|しょくひん}を、{表|ひょう}から{全部|ぜんぶ}{書|か}きましょう。`, join(all.filter((x) => x[1] === g).map((x) => x[0]))]);
    return { fig: table(["{料理|りょうり}", "{材料|ざいりょう}"], rows), text: "1{食分|しょくぶん}のこんだてと、その{材料|ざいりょう}です。{食品|しょくひん}を3つのグループ({赤|あか}・{黄|き}・{緑|みどり})に{分|わ}けて、{次|つぎ}の{問|と}いに{答|こた}えましょう。", qs, key: `gr${S}${lv}` + names.join(), side: false };
  } })));

  // ===== 消費期限・賞味期限 =====
  const FOODS = [["{牛乳|ぎゅうにゅう}", "{消費|しょうひ}{期限|きげん}", 3, 7], ["サンドイッチ", "{消費|しょうひ}{期限|きげん}", 0, 2], ["とうふ", "{消費|しょうひ}{期限|きげん}", 2, 6], ["ぶた{肉|にく}", "{消費|しょうひ}{期限|きげん}", 1, 3], ["ヨーグルト", "{賞味期限|しょうみきげん}", 5, 14], ["たまご", "{賞味期限|しょうみきげん}", 7, 14], ["カップめん", "{賞味期限|しょうみきげん}", 60, 180], ["かんづめ", "{賞味期限|しょうみきげん}", 300, 700], ["ポテトチップス", "{賞味期限|しょうみきげん}", 30, 90]];
  const kigen = figs("t.kigen", [1, 2, 3].map((lv) => ({ lv, make: (rng, p) => {
    const S = st(p);
    const mm = rng.int(1, 10), dd = rng.int(1, 18);
    const today = new Date(2027, mm - 1, dd);
    const fmt = (d) => `${d.getFullYear() !== today.getFullYear() ? `${d.getFullYear()}{年|ねん}` : ""}${d.getMonth() + 1}{月|がつ}${d.getDate()}{日|にち}`;
    const n = (S === 1 ? 3 : 4) + (lv === 3 ? 1 : 0);
    const short = FOODS.filter((f) => f[2] < 10), long = FOODS.filter((f) => f[2] >= 10);
    const picks = rng.shuffle([...rng.shuffle(short.slice()).slice(0, n - 1), rng.pick(long)]);
    const items = picks.map(([nm, k, a, b]) => {
      let days = rng.int(a, b);
      if (k === "{消費|しょうひ}{期限|きげん}" && rng.next() < 0.35) days = -rng.int(1, 2);
      return { nm, k, days, d: new Date(today.getTime() + days * 864e5) };
    });
    if (!items.some((x) => x.days < 0)) items[items.findIndex((x) => x.k === "{消費|しょうひ}{期限|きげん}") >= 0 ? items.findIndex((x) => x.k === "{消費|しょうひ}{期限|きげん}") : 0].days = -1;
    for (const x of items) x.d = new Date(today.getTime() + x.days * 864e5);
    const rows = items.map((x) => [x.nm, x.k, fmt(x.d)]);
    const past = items.filter((x) => x.days < 0 && x.k === "{消費|しょうひ}{期限|きげん}");
    const qs = [];
    if (past.length) qs.push(["{消費|しょうひ}{期限|きげん}がすぎていて、{食|た}べないほうがよい{食品|しょくひん}を{全部|ぜんぶ}{書|か}きましょう。", join(past.map((x) => x.nm))]);
    const ok = items.filter((x) => x.days >= 0).sort((a, b) => a.days - b.days);
    if (ok.length >= 2 && ok[0].days !== ok[1].days) qs.push(["{期限|きげん}がすぎていない{食品|しょくひん}の{中|なか}で、いちばん{早|はや}く{食|た}べたほうがよい{食品|しょくひん}は{何|なん}ですか。", ok[0].nm]);
    if (lv >= 2) {
      const x = rng.pick(ok.filter((y) => y.days <= 14 && y.days >= 1).length ? ok.filter((y) => y.days <= 14 && y.days >= 1) : ok);
      qs.push([`「${x.nm}」の{期限|きげん}まで、きょうから{何|なん}{日|にち}ありますか。`, `${x.days}{日|にち}`]);
    }
    if (lv === 3) qs.push(["「{賞味期限|しょうみきげん}」は、どんな{期限|きげん}ですか。", "おいしく{食|た}べられる{期限|きげん}"]);
    return { fig: table(["{食品|しょくひん}", "{表示|ひょうじ}", "{期限|きげん}"], rows), text: `きょうは${fmt(today)}です。{家|いえ}にある{食品|しょくひん}の{期限|きげん}を{表|ひょう}にしました。{表|ひょう}を{見|み}て、{次|つぎ}の{問|と}いに{答|こた}えましょう。`, qs, key: `kg${S}${lv}` + rows.flat().join(), side: false };
  } })));

  // ===== 栄養成分表示 =====
  const SNACK = [["ポテトチップス", "1ふくろ(60g)あたり", 336, 3.2, 21.6, 32.4, 0.6], ["クッキー", "1まい(10g)あたり", 50, 0.6, 2.5, 6.4, 0.1], ["カップめん", "1{食|しょく}(80g)あたり", 351, 8.0, 14.6, 46.5, 4.9], ["ヨーグルト", "1こ(100g)あたり", 62, 3.6, 3.0, 4.9, 0.1], ["{食|しょく}パン", "1まい(60g)あたり", 149, 5.3, 2.5, 27.8, 0.7], ["{牛乳|ぎゅうにゅう}", "1{本|ぽん}(200mL)あたり", 134, 6.6, 7.6, 9.6, 0.2]];
  const eiyohyo = figs("t.eiyohyo", [1, 2, 3].map((lv) => ({ lv, make: (rng, p) => {
    const [nm, per, kcal, pro, fat, carb, salt] = rng.pick(SNACK);
    const rows = [["エネルギー", `${kcal}kcal`], ["たんぱく{質|しつ}", `${pro}g`], ["{脂質|ししつ}", `${fat}g`], ["{炭水化物|たんすいかぶつ}", `${carb}g`], ["{食塩|しょくえん}{相当量|そうとうりょう}", `${salt}g`]];
    const r1 = (x) => Math.round(x * 10) / 10;
    const k = rng.int(2, 3), cnt = (per.match(/^1([^(]+)\(/) || [0, "つ"])[1];
    const qs = [["エネルギーは、いくらですか。", `${kcal}kcal`]];
    if (lv >= 2) qs.push([`${k}${cnt}{分|ぶん}とると、エネルギーは{何|なん}kcalですか。`, `${kcal * k}kcal`]);
    qs.push([`${lv === 1 ? "{主|おも}に{体|からだ}をつくる" : "{主|おも}に{体|からだ}の{組織|そしき}をつくる"}{栄養素|えいようそ}は{何|なん}ですか。{表|ひょう}から{書|か}きましょう。`, "たんぱく{質|しつ}"]);
    if (lv === 3) qs.push([`${k}${cnt}{分|ぶん}とると、{食塩|しょくえん}{相当量|そうとうりょう}は{何|なん}gですか。`, `${r1(salt * k)}g`]);
    return { fig: table(["{栄養|えいよう}{成分表示|せいぶんひょうじ}", per], rows), text: `「${nm}」の{栄養|えいよう}{成分表示|せいぶんひょうじ}です。{表|ひょう}を{見|み}て、{次|つぎ}の{問|と}いに{答|こた}えましょう。`, qs, key: `ey${lv}${nm}${k}`, side: true };
  } })));

  return [okane, keiryo, bunryo, senzai, tanka, kozukai, receipt, group, kigen, eiyohyo];
})();
