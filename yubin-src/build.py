import json,glob,re,csv,collections,unicodedata,os
import sys
# 使い方: python3 build.py 材料のフォルダ 出力先フォルダ（README.md を見る）
D=sys.argv[1].rstrip('/')+'/';O=sys.argv[2].rstrip('/')+'/'
PREF="北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県".split()
def kan(k):
    d='一二三四五六七八九';v=lambda c:d.index(c)+1 if c else 1
    if '十' in k:
        a,b=k.split('十',1);return str(v(a)*10+(v(b) if b else 0))
    return ''.join(str(v(c)) for c in k)
def nz(s):
    s=unicodedata.normalize('NFKC',s).replace('檮','梼').replace('惠','恵')
    s=re.sub('([一二三四五六七八九十]+)(?=条)',lambda m:kan(m[1]),s).replace('ヶ','ケ').replace('ケ','ケ').replace('ノ','の').replace('之','の').replace('ッ','ツ').replace('ヵ','カ')
    s=re.sub(r'^(大字|字)','',s); return s.replace('大字','').replace('字','')
HM={'中区':'中央区','東区':'中央区','西区':'中央区','南区':'中央区','北区':'浜名区','浜北区':'浜名区'}
t=json.load(open(D+'m10.json'));gs=t['objects']['N03-21_210101']['geometries']
munis={};lst=[]
for g in gs:
    p=g['properties'];a=p.get('N03_003') or '';b=p.get('N03_004') or ''
    if a=='浜松市': b=HM.get(b,b)
    if a.endswith('支庁'): a=''
    n=a+b; pr=PREF.index(p['N03_001'])+1
    k=(pr,n)
    if not n or n=='所属未定地': g['properties']={'m':-1,'p':pr};continue
    if k not in munis: munis[k]=len(lst);lst.append([pr,n])
    g['properties']={'m':munis[k],'p':pr}
short=collections.defaultdict(list)
for (p,n),i in munis.items(): short[(p,nz(re.sub(r'^.+?郡(?=.)','',n)))].append(i); short[(p,nz(n))].append(i)
def find(p,n):
    if p==13: n=re.sub('^(八丈島|三宅島)(?=.)','',n)
    if (p,n) in munis:return munis[(p,n)]
    for q in (nz(n),nz(re.sub(r'^.+?郡(?=.)','',n))):
        c=short.get((p,q))
        if c:return c[0]
kana={};H=lambda k:''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in k)
pts=collections.defaultdict(list);miss=collections.Counter()
for r in csv.DictReader(open(D+'towns.csv')):
    c=r['市区町村名']
    if c.startswith('浜松市'): c='浜松市'+HM.get(c[3:],c[3:])
    m=find(int(r['都道府県コード']),c)
    if m is None: miss[r['都道府県名']+r['市区町村名']]+=1;continue
    kana.setdefault(m,H(re.sub('^.+?グン(?=.)','',r['市区町村名カナ']) if '郡' in r['市区町村名'][:6] else r['市区町村名カナ']))
    try:xy=(float(r['経度']),float(r['緯度']))
    except:continue
    n=nz(r['大字町丁目名']);b=re.sub(r'[一二三四五六七八九十0-9]+(丁目|番町)$','',n)
    pts[(m,n)].append(xy)
    if b!=n and b: pts[(m,b)].append(xy)
print('csv miss',miss)
bycity=collections.defaultdict(list)
for (m,n) in pts: bycity[m].append(n)
import sqlite3
db=sqlite3.connect('file:'+os.path.abspath(D+'postaldata.db')+'?mode=ro',uri=True)
hk=lambda s:H(unicodedata.normalize('NFKC',s))
out=collections.defaultdict(list);bad=collections.Counter();no=0;codes=set();mk={};seen=set()
def add(v,office):
    global no
    p=PREF.index(v['prefecture'])+1;m=find(p,v['city']);town=unicodedata.normalize('NFKC',v['neighborhood']) if re.search('[０-９]',v['neighborhood']) else v['neighborhood']
    if m is None: bad[v['prefecture']+v['city']]+=1;return
    z=v['postal_code'];name=re.sub(r'\s+',' ',v['name']).strip() if office else ''
    if (z,m,town,name) in seen:return
    seen.add((z,m,town,name));codes.add(z)
    if not office: mk.setdefault(m,re.sub('^.+?ぐん(?=.)','',hk(v['city_kana'])) if '郡' in v['city'][:6] else hk(v['city_kana']))
    n=nz(town);l=pts.get((m,n))
    if not l and n:
        c=[x for x in bycity[m] if x.startswith(n)] or [x for x in bycity[m] if len(x)>1 and n.startswith(x)]
        if c: l=[q for x in c for q in pts[(m,x)]]
    row=[z[1:],m,town,hk(v['neighborhood_kana'])]
    if l: row+=[round(sum(q[0] for q in l)/len(l),3),round(sum(q[1] for q in l)/len(l),3)]
    elif town: no+=1
    if office: row+=[None]*(6-len(row))+[name]
    out[z[0]].append(row)
for tb,o in (('postal_data',0),('office_data',1)):
    for (d,) in db.execute(f'select data from {tb}'):
        v=json.loads(d);add(v,o)
        for a in v['alternates']: add({**v,**a},o)
for r in out.values(): r.sort(key=lambda x:(x[0],len(x)>6))
print('codes',len(codes),'rows',sum(map(len,out.values())),'bad',bad,'nopoint',no)
idx={}
for a in out:
    for r in out[a]:
        for k in (a,a+r[0][0]):
            e=idx.setdefault(k,[set(),set()]);e[0].add(r[0]);e[1].add(r[1])
for f in glob.glob(O+'*'): os.remove(f)
J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
for a,r in out.items(): open(O+f'z{a}.json','w').write('[\n'+',\n'.join(map(J,r))+'\n]')
idx['']=[codes,{r[1] for a in out.values() for r in a}]
t['objects']={'m':t['objects']['N03-21_210101']}
open(O+'map.json','w').write(J(t))
for i,x in enumerate(lst): x.append({'利島村':'としまむら','浜松市中央区':'はままつしちゅうおうく','浜松市浜名区':'はままつしはまなく','球磨郡湯前町':'ゆのまえまち'}.get(x[1]) or mk.get(i,''))
print('nokana',[x for x in lst if not x[2]][:20])
open(O+'index.json','w').write(J({'pref':PREF,'muni':lst,'pre':{k:[len(v[0]),sorted(v[1])] for k,v in sorted(idx.items())}}))
print(len(lst),len(idx))
