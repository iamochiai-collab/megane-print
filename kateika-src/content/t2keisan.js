// 家庭科:計算・表の読みとり(買い物・計量・分量・洗ざいの量・単価・おこづかい帳・レシート・3つのグループ・期限・栄養成分表示)
// p.st … やさしさ(1:中学部などのやさしい形、2:ふつう)。p.max … むずかしさ(1〜3)
// 店の名前は、すべてこのアプリのために作った架空のもの
var t2keisan = (() => {
  const { figs, calc, table } = RK;
  const yen = (n) => `${Number(n).toLocaleString("ja-JP")}円`;
  const st = (p) => (p && p.st) || 2;
  const join = (a) => a.join("・");

  // ===== 買い物の計算(合計・おつり) =====
  const GOODS = [["ノート", 120], ["えんぴつ", 60], ["消しゴム", 80], ["牛乳", 180], ["食パン", 150], ["たまご", 220], ["にんじん", 90], ["たまねぎ", 70], ["じゃがいも", 50], ["バナナ", 130], ["ヨーグルト", 100], ["お茶", 110], ["ハンカチ", 300], ["くつ下", 250], ["ふきん", 200], ["石けん", 140]];
  const okane = calc("t.okane", "次の問いに答えましょう。", (rng, p) => {
    const S = st(p), lv = p.max || 1;
    const kind = S === 1 ? lv : lv + 1; // 1〜4
    if (kind === 1) {
      const [[a, x], [b, y]] = rng.shuffle(GOODS.filter((g) => g[1] % 50 === 0 || g[1] % 10 === 0).slice()).slice(0, 2).map(([n, v]) => [n, Math.round(v / 50) * 50 || 50]);
      return { text: `${x}円の${a}と、${y}円の${b}を買います。合計はいくらですか。`, a: yen(x + y), key: `a${a}${x}${b}${y}` };
    }
    if (kind === 2) {
      const [a, x] = rng.pick(GOODS), pay = [500, 1000].find((v) => v > x);
      return { text: `${x}円の${a}を買って、${pay}円はらいました。おつりはいくらですか。`, a: yen(pay - x), key: `b${a}${x}${pay}` };
    }
    if (kind === 3) {
      const [[a, x], [b, y]] = rng.shuffle(GOODS.slice()).slice(0, 2), n = rng.int(2, 4);
      const tot = x * n + y, pay = [500, 1000, 2000].find((v) => v > tot);
      return { text: `${x}円の${a}を${n}こと、${y}円の${b}を1こ買って、${pay}円はらいました。おつりはいくらですか。`, a: yen(pay - tot), key: `c${a}${n}${b}${pay}`, work: 26 };
    }
    // 予算の中で買えるか・のこり
    const [[a, x], [b, y], [c, z]] = rng.shuffle(GOODS.slice()).slice(0, 3);
    const tot = x + y + z, budget = Math.ceil((tot + rng.int(1, 6) * 50) / 100) * 100;
    return { text: `${budget}円の予算で、${a}(${x}円)・${b}(${y}円)・${c}(${z}円)を買います。予算はいくらのこりますか。`, a: yen(budget - tot), key: `d${a}${b}${c}${budget}`, work: 26 };
  }, { work: 18 });

  // ===== 計量スプーン・カップ =====
  const keiryo = calc("t.keiryo", "次の問いに答えましょう。(大さじ1は15mL、小さじ1は5mL、計量カップ1ぱいは200mLです)", (rng, p) => {
    const S = st(p), lv = p.max || 1;
    const kind = S === 1 ? lv : lv + 1; // 1〜4
    if (kind === 1) {
      const n = rng.int(1, 5), sp = rng.pick([["大さじ", 15], ["小さじ", 5]]);
      return { text: `${sp[0]}${n}ぱいは、何mLですか。`, a: `${sp[1] * n}mL`, key: `a${sp[0]}${n}` };
    }
    if (kind === 2) {
      if (rng.next() < 0.5) {
        const n = rng.int(1, 3);
        return { text: `計量カップ${n}ぱいは、何mLですか。`, a: `${200 * n}mL`, key: `b${n}` };
      }
      const n = rng.int(1, 4);
      return { text: `大さじ1ぱいは、小さじ3ばい分です。大さじ${n}ぱいは、小さじ何ばい分ですか。`, a: `小さじ${3 * n}はい`, key: `c${n}` };
    }
    if (kind === 3) {
      const a = rng.int(1, 3), b = rng.int(1, 3);
      return { text: `しょうゆを大さじ${a}ぱいと小さじ${b}はい入れます。全部で何mLですか。`, a: `${15 * a + 5 * b}mL`, key: `d${a}-${b}` };
    }
    // 半分・人数で
    const k = rng.pick([["大さじ", 15], ["小さじ", 5]]), n = rng.int(1, 3) * 2;
    return { text: `4人分で、さとうを${k[0]}${n}はい使います。2人分なら${k[0]}何ばいで、何mLですか。`, a: `${k[0]}${n / 2}はい(${k[1] * n / 2}mL)`, key: `e${k[0]}${n}`, work: 26 };
  }, { work: 16 });

  // ===== 分量の計算(人数分) =====
  const ZAI = [["米", "g", 80], ["みそしるの水", "mL", 150], ["みそ", "g", 12], ["にんじん", "g", 30], ["じゃがいも", "g", 50], ["キャベツ", "g", 60], ["ほうれんそう", "g", 40], ["ぶた肉", "g", 50], ["とうふ", "g", 40], ["ベーコン", "g", 10]];
  const bunryo = calc("t.bunryo", "次の問いに答えましょう。", (rng, p) => {
    const S = st(p), lv = p.max || 1;
    const kind = S === 1 ? lv : lv + 1; // 1〜4
    const [m, u, one] = rng.pick(ZAI);
    if (kind === 1) {
      const n = rng.int(2, 4);
      return { text: `1人分の${m}は${one}${u}です。${n}人分では何${u}になりますか。`, a: `${one * n}${u}`, key: `a${m}${n}` };
    }
    if (kind === 2) {
      const n = rng.int(3, 6);
      return { text: `1人分の${m}は${one}${u}です。${n}人分では何${u}になりますか。`, a: `${one * n}${u}`, key: `b${m}${n}` };
    }
    if (kind === 3) {
      const n = rng.pick([2, 3, 4]), tot = one * n;
      return { text: `${n}人分の${m}は${tot}${u}です。1人分は何${u}ですか。`, a: `${one}${u}`, key: `c${m}${n}` };
    }
    const [a, b] = rng.pick([[4, 6], [4, 2], [2, 5], [3, 6], [6, 4]]);
    return { text: `${a}人分の${m}は${one * a}${u}です。${b}人分にするには、何${u}にすればよいですか。`, a: `${one * b}${u}`, key: `d${m}${a}-${b}`, work: 26 };
  }, { work: 18 });

  // ===== 洗ざいの量 =====
  const senzai = calc("t.senzai", "次の問いに答えましょう。(洗ざいの量は、水の量に合わせて使います)", (rng, p) => {
    const S = st(p), lv = p.max || 1;
    const kind = S === 1 ? lv : lv + 1; // 1〜4
    if (kind === 1) {
      const w = rng.pick([10, 15, 20, 25, 30]), k = rng.pick([2, 3]);
      return { text: `洗ざいは、水10Lに${w}gです。水${k * 10}Lのときは、何g使いますか。`, a: `${w * k}g`, key: `a${w}-${k}` };
    }
    if (kind === 2) {
      const w = rng.pick([10, 15, 20]), n = rng.int(2, 5);
      return { text: `洗ざいは、水10Lに${w}gです。水${n * 10}Lのときは、何g使いますか。`, a: `${w * n}g`, key: `b${w}-${n}` };
    }
    if (kind === 3) {
      const g = rng.pick([20, 25, 30]), L = rng.pick([60, 90, 15]);
      return { text: `洗ざいは、水30Lに${g}gです。水${L}Lのときは、何g使いますか。`, a: `${g * L / 30}g`, key: `c${g}-${L}` };
    }
    // 液体洗ざい:mL
    const ml = rng.pick([10, 15, 20]), L = rng.pick([20, 30, 40, 50]), base = 10;
    return { text: `液体洗ざいは、水${base * 3}Lに${ml * 3}mLです。水${L}Lのときは、何mL使いますか。`, a: `${ml * L / base}mL`, key: `d${ml}-${L}`, work: 26 };
  }, { work: 18 });

  // ===== どちらがおとく(単価くらべ) =====
  const TK = [["お茶", "mL"], ["牛乳", "mL"], ["米", "g"], ["しょうゆ", "mL"], ["洗ざい", "g"], ["ジュース", "mL"]];
  const tanka = calc("t.tanka", "次の問いに答えましょう。", (rng, p) => {
    const S = st(p), lv = p.max || 1;
    const kind = S === 1 ? lv : lv + 1; // 1〜4
    const [m, u] = rng.pick(TK);
    const bm = rng.pick(["お茶", "ジュース", "スポーツドリンク", "水"]);
    if (kind === 1) {
      const per = rng.pick([80, 90, 100, 120, 150]), n = rng.int(2, 6);
      return { text: `${bm}が${n}本で${per * n}円です。1本あたり、いくらですか。`, a: yen(per), key: `a${bm}${per}${n}` };
    }
    if (kind === 2) {
      const m = bm, a = rng.pick([90, 100, 110, 120]), b = a + rng.pick([10, 20, -10, -20]);
      const nA = rng.pick([2, 4]), nB = rng.pick([3, 5]);
      const cheap = a < b ? "A" : "B";
      if (a === b) return { text: `${m}が、Aは${nA}本で${a * nA}円です。1本あたり、いくらですか。`, a: yen(a), key: `b0${m}${a}${nA}` };
      return { text: `${m}が、Aは${nA}本で${a * nA}円、Bは${nB}本で${b * nB}円です。1本あたりが安いのはどちらですか。`, a: `${cheap}(1本あたり ${yen(Math.min(a, b))})`, key: `b${m}${a}${b}${nA}${nB}`, work: 26 };
    }
    if (kind === 3) {
      const q = rng.pick([500, 1000]), price = rng.pick([150, 200, 250, 300, 400]);
      return { text: `${m}${q}${u}で${price}円です。100${u}あたり、いくらですか。`, a: yen(price * 100 / q), key: `c${m}${q}${price}` };
    }
    const qA = rng.pick([500, 1000]), qB = qA === 500 ? 2000 : 1500;
    const pA = rng.pick([100, 120, 150, 200]) * qA / 500, pB = Math.round(pA / qA * qB * rng.pick([0.8, 0.9, 1.1, 1.2]) / 10) * 10;
    const uA = pA * 100 / qA, uB = pB * 100 / qB, cheap = uA < uB ? "A" : uA > uB ? "B" : "同じ";
    return { text: `${m}が、Aは${qA}${u}で${pA}円、Bは${qB}${u}で${pB}円です。100${u}あたりで安いのはどちらですか。`, a: cheap === "同じ" ? "同じ" : `${cheap}(100${u}あたり ${yen(Math.round(Math.min(uA, uB) * 10) / 10)})`, key: `d${m}${qA}${pA}${pB}`, work: 28 };
  }, { work: 22 });

  // ===== おこづかい帳 =====
  const IN = [["おこづかい", 1000], ["おこづかい", 1500], ["おてつだい", 200], ["おてつだい", 300]];
  const OUT = [["ノート", 120], ["おかし", 150], ["本", 500], ["えんぴつ", 90], ["ジュース", 130], ["シール", 200], ["ハンカチ", 300], ["プレゼント", 400], ["文ぼう具", 250]];
  const kozukai = figs("t.kozukai", [1, 2, 3].map((lv) => ({ lv, make: (rng, p) => {
    const S = st(p);
    const n = (S === 1 ? 3 : 4) + (lv - 1);
    const mm = rng.int(4, 11);
    let have = rng.pick([300, 500, 800]);
    const rows = [[`${mm}/1`, "前の月から", "", "", yen(have)]];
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
    if (lv >= 2) qs.push(["この月に使ったお金(出たお金)は、全部でいくらですか。", yen(sumOut)]);
    if (lv === 3) {
      const top = ev.filter((x) => x.outN).reduce((a, x) => (x.outN > a.outN ? x : a), { outN: 0 });
      if (ev.filter((x) => x.outN === top.outN).length === 1) qs.push(["いちばん多くお金を使ったのは、何を買ったときですか。", top.k]);
    }
    return { fig: table(["月/日", "内よう", "入ったお金", "出たお金", "のこり"], rows), text: "おこづかい帳を見て、次の問いに答えましょう。", qs, key: `kz${S}${lv}` + rows.flat().join(), side: false };
  } })));

  // ===== レシート =====
  const SHOP = ["みどりマート", "スーパーさくら", "ひまわりストア", "やさいの店 あおば"];
  const BUY = [["牛乳", 198], ["食パン", 158], ["たまご 10個", 238], ["にんじん 3本", 128], ["たまねぎ 3個", 158], ["じゃがいも 1ふくろ", 198], ["ぶた肉", 398], ["とうふ", 78], ["みそ", 298], ["バナナ", 128], ["ヨーグルト", 98], ["キャベツ", 168]];
  const receipt = figs("t.receipt", [1, 2, 3].map((lv) => ({ lv, make: (rng, p) => {
    const S = st(p);
    const L = Math.min(3, S === 1 ? lv : lv + 1);
    const n = L + 1;
    const items = rng.shuffle(BUY.slice()).slice(0, n).map(([name, price]) => ({ name, price, qty: L >= 2 && rng.next() < 0.4 ? 2 : 1, off: 0 }));
    if (L === 3) items[rng.int(0, n - 1)].off = rng.pick([20, 30, 50]);
    const total = items.reduce((a, x) => a + x.price * x.qty - x.off, 0);
    const paid = [1000, 2000, 5000].find((v) => v > total);
    const qs = [["合計は、いくらですか。", yen(total)], [`${yen(paid)}はらいました。おつりはいくらですか。`, yen(paid - total)]];
    if (L >= 2) {
      const top = items.reduce((a, x) => (x.price * x.qty - x.off > a.price * a.qty - a.off ? x : a), items[0]);
      if (items.filter((x) => x.price * x.qty - x.off === top.price * top.qty - top.off).length === 1) qs.push(["いちばん高かった買い物(品物の金額)は、何ですか。", top.name]);
    }
    const mm = rng.int(1, 12), dd = rng.int(1, 28), hh = rng.int(9, 20), mi = rng.int(0, 59);
    return {
      fig: { type: "receipt", shop: rng.pick(SHOP), date: `2026年${mm}月${dd}日 ${hh}:${String(mi).padStart(2, "0")}`, items, total, hideTotal: true, paid, note: "(ねだんは、税こみです)" },
      text: "買い物のレシートを見て、次の問いに答えましょう。",
      qs, key: `rc${S}${lv}` + items.map((x) => x.name + x.qty + x.off).join(), side: true
    };
  } })));

  // ===== こんだての食品を3つのグループに分ける =====
  // 赤:主に体をつくる 黄:主にエネルギーのもとになる 緑:主に体の調子を整える
  const MENU = [
    ["ごはん", [["米", "黄"]]], ["食パン", [["パン", "黄"], ["バター", "黄"]]], ["うどん", [["うどん", "黄"], ["ねぎ", "緑"], ["かまぼこ", "赤"]]],
    ["やき魚", [["さけ", "赤"]]], ["ハンバーグ", [["ひき肉", "赤"], ["たまねぎ", "緑"], ["パン粉", "黄"]]], ["たまごやき", [["たまご", "赤"], ["さとう", "黄"]]], ["肉じゃが", [["ぶた肉", "赤"], ["じゃがいも", "黄"], ["にんじん", "緑"], ["たまねぎ", "緑"]]],
    ["野菜いため", [["キャベツ", "緑"], ["にんじん", "緑"], ["ぶた肉", "赤"], ["油", "黄"]]], ["ほうれんそうのおひたし", [["ほうれんそう", "緑"], ["かつおぶし", "赤"]]], ["ポテトサラダ", [["じゃがいも", "黄"], ["きゅうり", "緑"], ["マヨネーズ", "黄"], ["ハム", "赤"]]],
    ["みそしる", [["とうふ", "赤"], ["わかめ", "緑"], ["みそ", "赤"]]], ["野菜スープ", [["キャベツ", "緑"], ["にんじん", "緑"], ["ベーコン", "赤"]]], ["牛乳", [["牛乳", "赤"]]], ["くだもの", [["みかん", "緑"]]]
  ];
  const STAPLE = ["ごはん", "食パン", "うどん"], MAIN = ["やき魚", "ハンバーグ", "たまごやき", "肉じゃが", "野菜いため"], SIDE = ["ほうれんそうのおひたし", "ポテトサラダ"], SOUP = ["みそしる", "野菜スープ"], DRINK = ["牛乳", "くだもの"];
  const GNAME = Object.fromEntries([["赤", "赤(主に体をつくるもとになる)"], ["黄", "黄(主にエネルギーのもとになる)"], ["緑", "緑(主に体の調子を整えるもとになる)"]]);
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
    for (const [z, g] of ask) qs.push([`「${z}」は、何色のグループですか。`, g]);
    const gs = lv === 1 ? [rng.pick(["赤", "緑"])] : rng.shuffle(["赤", "黄", "緑"]).slice(0, lv === 2 ? 1 : 2);
    for (const g of gs) qs.push([`${GNAME[g]}のグループの食品を、表から全部書きましょう。`, join(all.filter((x) => x[1] === g).map((x) => x[0]))]);
    return { fig: table(["料理", "材料"], rows), text: "1食分のこんだてと、その材料です。食品を3つのグループ(赤・黄・緑)に分けて、次の問いに答えましょう。", qs, key: `gr${S}${lv}` + names.join(), side: false };
  } })));

  // ===== 消費期限・賞味期限 =====
  const FOODS = [["牛乳", "消費期限", 3, 7], ["サンドイッチ", "消費期限", 0, 2], ["とうふ", "消費期限", 2, 6], ["ぶた肉", "消費期限", 1, 3], ["ヨーグルト", "賞味期限", 5, 14], ["たまご", "賞味期限", 7, 14], ["カップめん", "賞味期限", 60, 180], ["かんづめ", "賞味期限", 300, 700], ["ポテトチップス", "賞味期限", 30, 90]];
  const kigen = figs("t.kigen", [1, 2, 3].map((lv) => ({ lv, make: (rng, p) => {
    const S = st(p);
    const mm = rng.int(1, 10), dd = rng.int(1, 18);
    const today = new Date(2027, mm - 1, dd);
    const fmt = (d) => `${d.getFullYear() !== today.getFullYear() ? `${d.getFullYear()}年` : ""}${d.getMonth() + 1}月${d.getDate()}日`;
    const n = (S === 1 ? 3 : 4) + (lv === 3 ? 1 : 0);
    const short = FOODS.filter((f) => f[2] < 10), long = FOODS.filter((f) => f[2] >= 10);
    const picks = rng.shuffle([...rng.shuffle(short.slice()).slice(0, n - 1), rng.pick(long)]);
    const items = picks.map(([nm, k, a, b]) => {
      let days = rng.int(a, b);
      if (k === "消費期限" && rng.next() < 0.35) days = -rng.int(1, 2);
      return { nm, k, days, d: new Date(today.getTime() + days * 864e5) };
    });
    if (!items.some((x) => x.days < 0)) items[items.findIndex((x) => x.k === "消費期限") >= 0 ? items.findIndex((x) => x.k === "消費期限") : 0].days = -1;
    for (const x of items) x.d = new Date(today.getTime() + x.days * 864e5);
    const rows = items.map((x) => [x.nm, x.k, fmt(x.d)]);
    const past = items.filter((x) => x.days < 0 && x.k === "消費期限");
    const qs = [];
    if (past.length) qs.push(["消費期限がすぎていて、食べないほうがよい食品を全部書きましょう。", join(past.map((x) => x.nm))]);
    const ok = items.filter((x) => x.days >= 0).sort((a, b) => a.days - b.days);
    if (ok.length >= 2 && ok[0].days !== ok[1].days) qs.push(["期限がすぎていない食品の中で、いちばん早く食べたほうがよい食品は何ですか。", ok[0].nm]);
    if (lv >= 2) {
      const x = rng.pick(ok.filter((y) => y.days <= 14 && y.days >= 1).length ? ok.filter((y) => y.days <= 14 && y.days >= 1) : ok);
      qs.push([`「${x.nm}」の期限まで、きょうから何日ありますか。`, `${x.days}日`]);
    }
    if (lv === 3) qs.push(["「賞味期限」は、どんな期限ですか。", "おいしく食べられる期限"]);
    return { fig: table(["食品", "表示", "期限"], rows), text: `きょうは${fmt(today)}です。家にある食品の期限を表にしました。表を見て、次の問いに答えましょう。`, qs, key: `kg${S}${lv}` + rows.flat().join(), side: false };
  } })));

  // ===== 栄養成分表示 =====
  const SNACK = [["ポテトチップス", "1ふくろ(60g)あたり", 336, 3.2, 21.6, 32.4, 0.6], ["クッキー", "1まい(10g)あたり", 50, 0.6, 2.5, 6.4, 0.1], ["カップめん", "1食(80g)あたり", 351, 8.0, 14.6, 46.5, 4.9], ["ヨーグルト", "1こ(100g)あたり", 62, 3.6, 3.0, 4.9, 0.1], ["食パン", "1まい(60g)あたり", 149, 5.3, 2.5, 27.8, 0.7], ["牛乳", "1パック(200mL)あたり", 134, 6.6, 7.6, 9.6, 0.2]];
  const eiyohyo = figs("t.eiyohyo", [1, 2, 3].map((lv) => ({ lv, make: (rng, p) => {
    const [nm, per, kcal, pro, fat, carb, salt] = rng.pick(SNACK);
    const rows = [["エネルギー", `${kcal}kcal`], ["たんぱく質", `${pro}g`], ["脂質", `${fat}g`], ["炭水化物", `${carb}g`], ["食塩相当量", `${salt}g`]];
    const r1 = (x) => Math.round(x * 10) / 10;
    const k = rng.int(2, 3), cnt = (per.match(/^1([^(]+)\(/) || [0, "つ"])[1];
    const qs = [["エネルギーは、いくらですか。", `${kcal}kcal`]];
    if (lv >= 2) qs.push([`${k}${cnt}分とると、エネルギーは何kcalですか。`, `${kcal * k}kcal`]);
    qs.push([`${lv === 1 ? "主に体をつくる" : "主に体の組織をつくる"}栄養素は何ですか。表から書きましょう。`, "たんぱく質"]);
    if (lv === 3) qs.push([`${k}${cnt}分とると、食塩相当量は何gですか。`, `${r1(salt * k)}g`]);
    return { fig: table(["栄養成分表示", per], rows), text: `「${nm}」の栄養成分表示です。表を見て、次の問いに答えましょう。`, qs, key: `ey${lv}${nm}${k}`, side: true };
  } })));

  return [okane, keiryo, bunryo, senzai, tanka, kozukai, receipt, group, kigen, eiyohyo];
})();
