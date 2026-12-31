# ゆうびんばんごう しぼりこみマップ（yubin/）のもと

画面は `yubin/index.html` をそのまま直す。`yubin/data/` は `build.py` が作るので、手で直さない。

## データを新しくするとき

1つのフォルダに、次の3つを入れる。

- `postaldata.db` … 郵便番号（日本郵便のデータ。毎月出る [posuto](https://github.com/polm/posuto) の中の `posuto/postaldata.db`。MIT）
  `pip download --no-deps posuto` で取って、.whl を zip としてひらく
- `m10.json` … 市区町村の形（国土数値情報 N03-21 をスマートニュース メディア研究所が加工）
  https://raw.githubusercontent.com/smartnews-smri/japan-topography/main/data/municipality/topojson/s0010/N03-21_210101.json
- `towns.csv` … 町のだいたいの場所（Geolonia 住所データ、CC BY 4.0）
  https://raw.githubusercontent.com/geolonia/japanese-addresses/master/data/latest.csv

```sh
python3 -I yubin-src/build.py 材料のフォルダ yubin/data
```

出力先のフォルダの中身は、いちど全部消してから書く。
新しくしたら、`yubin/index.html` の下の「2026年12月」も直す。

## おぼえておくこと

- 沖縄県は、画面では日本海の枠の中へずらしてかいている（`OX`・`OY`）
- 地図の形は2021年のもの。浜松市の区は、2024年の3つの区におおよそで合わせている（`HM`）
