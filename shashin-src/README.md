# 歴史の写真さがし（shashin/）のもと

- `sheet-dekigoto.tsv`・`sheet-site.tsv` … スプレッドシート「歴史的な写真を閲覧できるサイトまとめ」の2まい（2026-12-26 に写した）
- `tuika-dekigoto.tsv` … シートになくて足したできごと
- `dekigoto.txt` … できごとの説明（[ ] がプリントの穴うめ）・問い・先生用の手がかり
- `yomi.txt` … ふりがなの直し。`yomi-report.txt` で目で確かめる
- `page.html` … 画面とプリント

```sh
npm install --no-save kuromoji
node build.js        # shashin/data.js
python3 page.py      # shashin/index.html
```

data.js を変えたら、page.html の `data.js?v=` の数字を上げる。
その場で見せる写真は、英語版 Wikipedia の記事で使われているもの（build.js の `wiki`）→ Wikimedia Commons のカテゴリ（`cats`）の順に、API から読む。
紙に学年は書かない。つらい写真が出やすいもの（data の c:1）は、はじめは QR コードをつけない。

## ほかのページから ひらく
`shashin/?from=shakai&make=quiz&era=0&area=日本`
- `from=shakai`:上のリンクが「社会プリントにもどる」になる
- `make=quiz`:すぐ「なんの写真だろう？」の画面が出る
- `era`:時代の番号(ERAS の順。0〜5)、`area`:日本 / 世界

時代の順番(ERAS)をかえたら、社会プリントの `PHOTO_UNITS`(tools/shakai/patch_photo.py と src/template.html)も直す。
