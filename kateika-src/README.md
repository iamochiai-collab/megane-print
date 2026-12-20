# 家庭科プリント

小学5・6年の「家庭」、中学 技術・家庭の「家庭分野」、特別支援学校(知的障害)中学部「職業・家庭」(家庭分野)・高等部「家庭」の学習プリントを作る 1 ファイルの Web アプリです。
「職業プリント」(Vocational-worksheet-generator)と同じしくみ・同じ見た目で作っています。

- 公開ページ: https://iamochiai-collab.github.io/megane-print/kateika/
- いまは メガネプリント教材庫(megane-print)の中に置いています。`kateika-src/` が もと、`kateika/` が 公開用
- 作った人: 落合聡一

## できること

- **学年べつ**: 小学5年(7単元)・小学6年(6単元)・中学 家庭(10単元)。教科書の単元の順
- **特別支援(段階べつ)**: 中学部1段階・2段階、高等部1段階・2段階。内容(A 家族・家庭生活、B 衣食住の生活、C 消費生活・環境)と「めあて」つき
- **種類**: 基本問題(えらぶ・○×・穴うめ・ならべかえ・書く)、計算問題、表・資料、練習プリント、まとめテスト(100点)
- 計算・表:計量スプーン・カップ、人数分の分量、洗ざいの量、1つあたりのねだん、買い物の計算、おこづかい帳、レシート、3つのグループ、消費期限・賞味期限、栄養成分表示
- 人の名前・店の名前は、すべて架空のもの

## フォルダ

- `content/*.js` … 問題のもと(ふつうの日本語で書く)。ここを直す
  - `r0lib.js` … 共通の道具 `RK`(職業プリントと同じもの。ふりがなつきの `src/generators/r0lib/part1.js` は職業プリントのものをそのまま使う)
  - `t1kotoba.js` … ことばの問題(25の部品 t.○○)
  - `t2keisan.js` … 計算・表の問題(`p.st` でやさしさ:1 やさしい・2 ふつう)
  - `t5grade.js` … 小学5年・6年・中学の単元
  - `t9stage.js` … 特別支援の段階と単元(めあて)
- `tools/kasei/annotate.py` … content に ふりがなをつけて `src/generators/<名前>/part1.js` を作る(`pip install pykakasi`)。読みのまちがいは `tools/kasei/yomi.txt` と `tools/rika/yomi.txt`
- `tools/kasei/patch_template.py` … 職業プリントの `src/template.html` を家庭科用にした書きかえ(1回だけ使った)
- `tools/build.py` … 1 ファイルにまとめて `../kateika/index.html`(公開用)と `build/test.html`(検査用)を作る

## 作りなおしと検査

```sh
python3 tools/kasei/annotate.py        # content → src/generators(ふりがなつけ)
python3 tools/build.py                 # ../kateika/index.html を作る
JSDOM=/どこか/node_modules/jsdom node tools/kasei/check-jsdom.js build/test.html   # 全単元を作って例外・ふりがなのない漢字をさがす
```

## ライセンス

プログラムは MIT ライセンスです(LICENSE)。`assets/chara/`(キャラクター)、`assets/pic/`、`assets/icon/`、`assets/ui/` は MIT の外です。
