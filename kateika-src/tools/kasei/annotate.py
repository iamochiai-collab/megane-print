"""content/*.js に ふりがな {漢字|かな} をつけて src/generators/<名前>/part1.js に書き出す(家庭科プリント用)。
  python3 tools/kasei/annotate.py           → すべて
  python3 tools/kasei/annotate.py t1kotoba  → 指定したファイルだけ
tools/rika/annotate.js(kuromoji)と同じ書き方で、読みは pykakasi(pip install pykakasi)を使う。
読みのまちがいは tools/rika/yomi.txt(1行に「ことば=かきかた」)で直す。
"""
import re, sys, pathlib
import pykakasi

root = pathlib.Path(__file__).resolve().parent.parent.parent
kk = pykakasi.kakasi()
KAN = '一-鿿々〆'
has_kanji = lambda s: re.search(f'[{KAN}]', s) is not None
k2h = lambda s: ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)

yomi = []
for l in [*(root / 'tools' / 'rika' / 'yomi.txt').read_text(encoding='utf-8').splitlines(), *(root / 'tools' / 'kasei' / 'yomi.txt').read_text(encoding='utf-8').splitlines()]:
    l = l.strip()
    if not l or l.startswith('#'):
        continue
    i = l.index('=')
    yomi.append((l[:i], l[i + 1:]))
yomi.sort(key=lambda x: -len(x[0]))
report, problems = {}, set()


def align(surface, reading):
    parts = re.findall(f'[{KAN}]+|[^{KAN}]+', surface)
    pat = '^' + ''.join('(.+?)' if has_kanji(p) else '(' + re.escape(k2h(p)) + ')' for p in parts) + '$'
    m = re.match(pat, k2h(reading))
    if not m:
        return None
    return ''.join(f'{{{p}|{m.group(i + 1)}}}' if has_kanji(p) else p for i, p in enumerate(parts))


def ann_plain(s):
    out = ''
    for t in kk.convert(s):
        sf, rd = t['orig'], t['hira']
        if not has_kanji(sf):
            out += sf
            continue
        a = align(sf, rd)
        if not a:
            problems.add(f'{sf}({rd})')
            out += sf
            continue
        report[sf] = rd
        out += a
    return out


def ann_run(run):
    if not has_kanji(run):
        return run
    pieces = [(run, False)]
    for k, v in yomi:
        nxt = []
        for s, done in pieces:
            if done or k not in s:
                nxt.append((s, done))
                continue
            seg = s.split(k)
            for j, x in enumerate(seg):
                if x:
                    nxt.append((x, False))
                if j < len(seg) - 1:
                    nxt.append((v, True))
        pieces = nxt
    return ''.join(s if done else ann_plain(s) for s, done in pieces)


def ann_text(src):
    lines = []
    for line in src.split('\n'):
        if re.match(r'^\s*//', line):
            lines.append(line)
            continue
        segs = re.split(r'(\{[^{}|]+\|[^{}]*\})', line)
        lines.append(''.join(seg if i % 2 else re.sub(f'[ぁ-ゖァ-ヶー{KAN}0-9０-９]+', lambda m: ann_run(m.group(0)), seg) for i, seg in enumerate(segs)))
    out = '\n'.join(lines)
    out = re.sub(r'(^|[^き])\{間\|ま\}', r'\1{間|あいだ}', out)
    # ${…}月 ${…}日 ${…}時 は がつ・にち・じ
    out = out.replace('}{月|つき}', '}{月|がつ}').replace('}{日|ひ}', '}{日|にち}').replace('}{時|とき}', '}{時|じ}')
    # 何+数のことば(何mL・何円・何ばい …)は なん。かなのあとの 方 は かた、分 は ぶん
    out = re.sub(r'\{何\|なに\}(?=[$A-Za-z0-9ばはぱ円日本人時分回倍こ]|\{(円|日|本|人|時|分|回|倍|個)\|)', '{何|なん}', out)
    out = out.replace('{小|ちー}', '{小|ちい}')
    out = re.sub(r'(?<=[ぁ-ん])\{方\|ほう\}', '{方|かた}', out)
    out = re.sub(r'(?<=[ぁ-ん}])\{分\|ふん\}', '{分|ぶん}', out)
    # かなのあとの 人 は ひと。1人 は ひとり、2人 は ふたり
    out = re.sub(r'(?<=[ぁ-んァ-ヶー、。「|（(\s［・])\{人\|にん\}', '{人|ひと}', out)
    out = re.sub(r'(?<![0-9])1\{人\|にん\}', '{1人|ひとり}', out)
    out = re.sub(r'(?<![0-9])2\{人\|にん\}', '{2人|ふたり}', out)
    return out


only = sys.argv[1:] or [f.stem for f in (root / 'content').glob('t*.js')]  # r0lib は 職業プリントで作ったものをそのまま使う
for f in sorted((root / 'content').glob('*.js')):
    name = f.stem
    if only and name not in only:
        continue
    od = root / 'src' / 'generators' / name
    od.mkdir(parents=True, exist_ok=True)
    (od / 'part1.js').write_text(f'// このファイルは tools/kasei/annotate.py が content/{f.name} から作ったもの。直すときは content/{f.name} を直して作りなおす。\n' + ann_text(f.read_text(encoding='utf-8')), encoding='utf-8')
    print('wrote', name)
(root / 'tools' / 'kasei' / 'yomi-report.txt').write_text('\n'.join(f'{k}\t{v}' for k, v in sorted(report.items())) + '\n', encoding='utf-8')
if problems:
    print('読めなかったことば:', ' '.join(sorted(problems)))
