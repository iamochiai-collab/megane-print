# 職業プリントの template.html を 家庭科プリント 用に書きかえる(1回だけ使う)
import pathlib, re
p = pathlib.Path('src/template.html')
s = p.read_text(encoding='utf-8')


def R(a, b, n=None):
    global s
    c = s.count(a)
    assert c >= 1 and (n is None or c == n), (c, a[:90])
    s = s.replace(a, b)


URL = 'https://iamochiai-collab.github.io/megane-print/kateika/'
DESC = '小学5・6年の家庭、中学 技術・家庭(家庭分野)、特別支援学校の段階ごとに、家庭科の学習プリントを作って印刷できます。'
COL = '#C8507A'
R('第1版(2026-12-08)', '第1版(2026-12-20)')
R('<title>職業プリント</title>', '<title>家庭科プリント</title>')
R('特別支援学校(知的障害)高等部の「職業」の学習プリントを、学習指導要領の段階・内容ごとに作って印刷できます。', DESC)
R('content="職業プリント"', 'content="家庭科プリント"')
R('https://iamochiai-collab.github.io/Vocational-worksheet-generator/ogp.jpg', URL + 'ogp.jpg')
R('<meta property="og:url" content="https://iamochiai-collab.github.io/Vocational-worksheet-generator/">', f'<meta property="og:url" content="{URL}">')
R('var SITE_URL = "https://iamochiai-collab.github.io/Vocational-worksheet-generator/";', f'var SITE_URL = "{URL}";')
R('alt="職業プリント"', 'alt="家庭科プリント"')
R('<h1>職業プリント</h1>', '<h1>家庭科プリント</h1>')
R('<span class="subtitle" id="subtitle">特別支援学校 高等部 職業</span>', '<span class="subtitle" id="subtitle">小学5・6年 家庭</span>')
R('職業プリント.html を長押し', '家庭科プリント.html を長押し')
R('<footer class="site-footer">職業プリント', '<footer class="site-footer">家庭科プリント')
R('(職業プリントでは、まだヒントのある問題はほとんどありません)', '(家庭科プリントでは、まだヒントのある問題はほとんどありません)')
R('site: "職業プリント",', 'site: "家庭科プリント",')
# 色(家庭科はローズ)
R(':root { --hwc: #7A4EA8; --hwc-soft: #F6EFFF; }', f':root {{ --hwc: {COL}; --hwc-soft: #FFF0F5; }}')
R('border: 0.3mm solid #b9a6d6; border-radius: 1.6mm; background: #f6f1fb; font-size: 3.4mm; line-height: 1.45; color: #3b2a55;', 'border: 0.3mm solid #e3a9bd; border-radius: 1.6mm; background: #fdf1f5; font-size: 3.4mm; line-height: 1.45; color: #55263a;')
R('.uaim { font-size: 12px; line-height: 1.45; color: #5b4a78;', '.uaim { font-size: 12px; line-height: 1.45; color: #7a3f56;')
R('.hd-aim b { color: #7A4EA8;', f'.hd-aim b {{ color: {COL};')
R('.lbl-no { font-weight: 700; font-size: 4.4mm; color: #7A4EA8; }', f'.lbl-no {{ font-weight: 700; font-size: 4.4mm; color: {COL}; }}')
# 教科のボタン:職業を リンクに して、家庭科を いまの ページに
R('<span class="xsite-a on" style="--xc:#7A4EA8" aria-current="page">職業</span>',
  f'<a class="xsite-a" style="--xc:#7A4EA8" href="https://iamochiai-collab.github.io/Vocational-worksheet-generator/">職業</a><span class="xsite-a on" style="--xc:{COL}" aria-current="page">家庭科</span>')
# 使い方
i = s.index('    <li><b>段階と内容</b>')
j = s.index('</li>', i)
s = s[:i] + '    <li><b>学年と段階</b> 小学5・6年の家庭と中学 技術・家庭(家庭分野)は、教科書の単元の順にならべています。「特別支援(段階べつ)」は、知的障害の特別支援学校 中学部「職業・家庭」(家庭分野)と高等部「家庭」の学習指導要領の段階と内容(A 家族・家庭生活、B 衣食住の生活、C 消費生活・環境)にそってならべ、プリントの上に「めあて」が出ます。人の名前や店の名前は、すべて架空のものです。' + s[j:]

# 学年:小学5年(5)・小学6年(6)・中学 家庭(7)、特別支援の段階(24〜27)
R('  var GRADES = {};', '  var GRADES = Object.fromEntries(Object.entries({ 5: typeof k5Grade !== "undefined" ? k5Grade : null, 6: typeof k6Grade !== "undefined" ? k6Grade : null, 7: typeof kcGrade !== "undefined" ? kcGrade : null }).filter(([, v]) => v));')
R('var CHU_NAMES = { 7: "中学 地理", 8: "中学 歴史", 9: "中学 公民" };', 'var CHU_NAMES = { 7: "中学 家庭" };')
R('var CHU_SHORT = { 7: "地理", 8: "歴史", 9: "公民" };', 'var CHU_SHORT = { 7: "中学" };')
i = s.index('    $("subtitle").textContent = gN >= 21 ?')
j = s.index('\n', i)
s = s[:i] + '    $("subtitle").textContent = gN >= 21 ? `特別支援学校(知的障害) ${gN <= 25 ? "中学部 職業・家庭(家庭分野)" : "高等部 家庭"} ・ 学習指導要領の段階と内容` : gN >= 7 ? "中学 技術・家庭(家庭分野) ・ 教科書の単元順" : `小学${gN}年 家庭 ・ 教科書の単元順`;' + s[j:]
R('GRADES[Number(store.get("grade"))] ? Number(store.get("grade")) : 26;', 'GRADES[Number(store.get("grade"))] ? Number(store.get("grade")) : 5;')
R('homeGrade = GRADES[st] && isStage(st) ? st : 21;', 'homeGrade = GRADES[st] && isStage(st) ? st : 24;')
R('"shokugyo-print:', '"kateika-print:')
# プリントの左下の 学年・教科は 出さない(ユーザーの希望 2026-12-20)
i = s.index('      subLabel: gradeData.stage ?')
j = s.index('\n', i)
s = s[:i] + '      subLabel: "",' + s[j:]
R('// 職業:ふだんは中学以上の漢字も使う', '// 高等部:ふだんは中学以上の漢字も使う')

# ホームのタブ:学年べつ・特別支援(段階べつ)・内容べつ
i = s.index('  var HOME_TABS = [')
j = s.index('  ];', i)
s = s[:i] + '''  var HOME_TABS = [
    { id: "grade", label: "学年べつ", sub: "小学5・6年・中学", icon: "{{UI:tab_grade}}" },
    { id: "stage", label: "特別支援(段階べつ)", short: "特別支援", sub: "中学部・高等部", icon: "{{UI:tab_stage}}" },
    { id: "domain", label: "内容べつ", sub: "特別支援の内容ごとに", icon: "{{UI:tab_domain}}" }
''' + s[j:]
R('var DOMAINS = ["勤労の意義", "職業", "情報機器の活用", "産業現場等における実習"];', 'var DOMAINS = ["家族・家庭生活", "衣食住の生活", "消費生活・環境"];')
i = s.index('  var DOMAIN_ICON = {')
j = s.index('\n', i)
s = s[:i] + '  var DOMAIN_ICON = {};' + s[j:]
R('$("homeQ").placeholder = "単元・小単元をさがす(れい:タイムカード、給料、報告)";', '$("homeQ").placeholder = "単元・小単元をさがす(れい:ごはん、手ぬい、洗たく、買い物)";')
R('こんにちは！<br>段階と むずかしさを<br>えらんでね', 'こんにちは！<br>学年と むずかしさを<br>えらんでね')

# あたらしく なったこと
i = s.index('  var CHANGES = [')
j = s.index('  ].slice(0, 10);', i)
s = s[:i] + '''  var CHANGES = [
    { d: "26/12/20", t: "家庭科プリント 第1版(小学5・6年 家庭、中学 家庭分野、特別支援 中学部・高等部:ごはんとみそしる・栄養・手ぬい・洗たく・買い物・消費生活 など)", g: 5, unit: "k5-03", sub: 1, kind: "word" },
    { d: "26/12/20", t: "計算と表の問題:計量スプーン・人数分の分量・洗ざいの量・1つあたりのねだん・おこづかい帳・レシート・3つのグループ・消費期限・栄養成分表示", g: 5, unit: "k5-04", sub: 2, kind: "figure" }
''' + s[j:]
p.write_text(s, encoding='utf-8')
print('ok')

# ===== 2回目(公開ページを見て):中学のボタンは「中学」、ヒントの「地図・資料」を「表・資料」に =====
s = p.read_text(encoding='utf-8')
if '<small>中</small>${g3 - 6}' in s:
    R('g3 >= 7 ? `<small>中</small>${g3 - 6}`', 'g3 >= 7 ? `中学`')
    s = s.replace('単元の「基本問題」「地図・資料」などをおすと作れます', '単元の「基本問題」「表・資料」「計算問題」などをおすと作れます')
    p.write_text(s, encoding='utf-8')
    print('ok 2')

# ===== 3回目:「ご要望」の アップデートの おしらせ は、新しい サイトなので 出さない =====
s = p.read_text(encoding='utf-8')
if 'var NOTICE = { id: "voice-2612"' in s:
    s = s.replace('var NOTICE = { id: "voice-2612", until: "2027-01-31T23:59:59+09:00" };', 'var NOTICE = { id: "none", until: "2000-01-01T00:00:00+09:00" };')
    p.write_text(s, encoding='utf-8')
    print('ok 3')
