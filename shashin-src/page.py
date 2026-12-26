"""page.html に、理科シミュレーターと同じ QR の部品と「共通」(ご要望・回数)を入れて ../shashin/index.html を作る。"""
import re, pathlib
d = pathlib.Path(__file__).parent
rika = (d / '../rika-sim/index.html').read_text()
qr = re.search(r'<script>/\* QR Code Generator.*?</script>', rika, re.S).group(0)
common = re.search(r'<!-- ===== メガネプリント教材庫 共通 ===== -->.*?<!-- ===== /メガネプリント教材庫 共通 ===== -->', rika, re.S).group(0)
assert 'site: "理科シミュレーター"' in common
common = common.replace('site: "理科シミュレーター"', 'site: "歴史の写真さがし"')
h = (d / 'page.html').read_text().replace('<!--QR-->', qr).replace('<!--COMMON-->', common)
(d / '../shashin/index.html').write_text(h)
