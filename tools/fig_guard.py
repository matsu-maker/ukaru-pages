#!/usr/bin/env python3
"""図の取り違えを止める道具（全生徒・全科目共通。正本はこの1つ。別名の版を作らない）

図は「形の近さ」や「中の文字」では選ばない。図の番号（化学/Mtk-F-0006 など）と、載っている問いで照らす。
番号は、図の正本（ukaru-library の <科目>/図/）のこれまでの全部の版の形と、ぴったり同じかで決める。

  swap   <ページ> <科目/図の番号>...      番号の図が載っている所（番号のない図は、問いから番号が1つに決まる所）だけを、正本の今の版にする
  check  <直す前> <直した後>              ファイルかフォルダ。別の図が入っていたら止まる（終了コード 1）
  check  --git [前の版] [後の版]          この git の中の全ページ。省くと origin/main と HEAD
  list   [-v] <ページ>...                 載っている図の番号と、問いとの食い違いを見る（読むだけ）
  ledger                                  正本に図を入れたあと、台帳 tools/fig-ledger.json に足す
  ok     <前の印> <後の印> <前の図> <後の図> <理由>   止まったが正しい差し替えを1件だけ通す（図を画像で見比べてから）

図の正本は、このリポジトリの隣の ukaru-library（または環境変数 UKARU_LIBRARY）から読む。check は台帳だけでも動く。
"""
import sys,os,re,html,json,glob,hashlib,subprocess,collections,difflib
HERE=os.path.dirname(os.path.abspath(__file__)); REPO=os.path.dirname(HERE)
LEDGER=os.path.join(HERE,'fig-ledger.json'); OKF=os.path.join(HERE,'fig-ok.json')
LIB=os.environ.get('UKARU_LIBRARY') or os.path.join(os.path.dirname(REPO),'ukaru-library')
PUBLIC={'Mtk','Mys'}   # このリポジトリは公開なので、すでに出ている呼び名のほかは番号を伏せる
CTX=24                 # 図の前後の何文字を、問いの目印にするか
h=lambda s,n=16: hashlib.sha256(s.encode()).hexdigest()[:n]

# ---------- 図を取り出す ----------
OPEN=re.compile(r'<svg\b|<(?:\\/|/)svg\s*>|<img\b(?:[^<>"\']|"[^"]*"|\'[^\']*\')*>')
def raw_figs(s):
    """(種類, 始め, 終わり)。svg の中の svg は外側の1枚にまとめる"""
    out=[];dep=0;st=0
    for m in OPEN.finditer(s):
        t=m.group(0)
        if t.startswith('<img'):
            if dep==0: out.append(('img',m.start(),m.end()))
        elif t.startswith('<svg'):
            if dep==0: st=m.start()
            dep+=1
        elif dep:
            dep-=1
            if dep==0: out.append(('svg',st,m.end()))
    return out
def plain(b):
    """ページの中の書き方（JSON・JS の \\" や \\/）をほどく"""
    for _ in range(2):
        if '\\"' not in b and '\\/' not in b and '\\u003' not in b: break
        b=re.sub(r'\\u([0-9a-fA-F]{4})',lambda m:chr(int(m.group(1),16)),b).replace('\\n','\n').replace('\\"','"').replace('\\/','/')
    return b
def is_math(b):
    """KaTeX の √ や矢印の部品、組み立て途中の文字列は、図ではない"""
    head=b[:b.find('>')+1]
    return bool(re.search(r'width="[\d.]+em"|preserveAspectRatio="[^"]*slice"|viewBox="0 0 400000',head)) or "'+" in b or '${' in b
TAG=re.compile(r'<(/?)([A-Za-z][\w:-]*)((?:[^<>"\']|"[^"]*"|\'[^\']*\')*)>|([^<]+)')
GEO={'x','y','x1','x2','y1','y2','cx','cy','r','rx','ry','width','height','d','points','transform','href','xlink:href'}
def nums(s):
    s=re.sub(r'-?\d*\.?\d+(?:e-?\d+)?',lambda m:' %g '%(round(float(m.group(0)),1)+0),s)
    return re.sub(r'[\s,]+',' ',s).strip()
def mark(b):
    """図の印：形（線・位置）と文字だけから作る。色・書体・大きさの指定・JSON の書き方が違っても同じ図なら同じ印"""
    b=re.sub(r'<!--.*?-->|<\?.*?\?>','',plain(b),flags=re.S)
    b=re.sub(r'<(metadata|style|title|desc|defs)\b.*?</\1>','',b,flags=re.S); out=[];first=True;t=''
    for m in TAG.finditer(b):
        if m.group(4) is not None: t+=re.sub(r'\s+','',html.unescape(m.group(4))); continue
        n=m.group(2)
        if n in('tspan','a'): continue
        if t: out.append('T:'+t); t=''
        if m.group(1): continue
        if n=='svg' and first: first=False; continue
        at=dict(re.findall(r'([\w:-]+)\s*=\s*"([^"]*)"',m.group(3)))
        if n=='g' and 'transform' not in at: continue
        out.append(n+' '+' '.join(k+'='+nums(v) for k,v in sorted(at.items()) if k in GEO))
    return h('\n'.join(out))
def words(b):
    b=plain(b); return [x for x in (re.sub(r'\s+','',html.unescape(re.sub(r'<[^>]+>','',x))) for x in re.findall(r'<text\b[^>]*>(.*?)</text>',b,re.S)) if x]
def clean(t): return re.sub(r'[\s\\\u200b]+','',html.unescape(re.sub(r'<[^<>]*>','',plain(t))))
Fig=collections.namedtuple('Fig','kind start end raw mark left right')
def figs(s):
    R=[]
    for k,a,b in raw_figs(s):
        r=s[a:b]
        if k=='svg' and is_math(plain(r)): continue
        R.append((k,a,b,r))
    gaps=[];last=0
    for k,a,b,r in R: gaps.append(s[last:a]); last=b
    gaps.append(s[last:])
    def strip(t):   # 数式の部品の svg は文字に数えない
        for k,a,b in reversed(raw_figs(t)): t=t[:a]+t[b:]
        return clean(t)
    tail=[strip(g[-4000:]) for g in gaps]; head=[strip(g[:4000]) for g in gaps]
    sg=['◆' if k=='svg' or '.svg' in r[:400] else '◇' for k,a,b,r in R]; out=[]
    for i,(k,a,b,r) in enumerate(R):
        l='';j=i
        while j>=0 and len(l)<CTX: l=(sg[j-1] if j else '')+tail[j]+l; j-=1
        t='';j=i
        while j<len(R) and len(t)<CTX: t+=head[j+1]+(sg[j+1] if j+1<len(R) else ''); j+=1
        out.append(Fig(k,a,b,r,mark(r) if k=='svg' else 'img:'+img_id(r),l[-CTX:],t[:CTX]))
    return out
def img_id(r):
    m=re.search(r'src=\\?["\']([^"\'\\]+)',r); return h(m.group(1)) if m else h(r)

# ---------- 番号 ----------
NAME={}
def pub(i):
    """公開の台帳に書く名前"""
    sub,n=i.split('/',1); p=i if n.split('-')[0] in PUBLIC else sub+'/#'+h(i,8)
    NAME[p]=i; return p
def show_id(p): return NAME.get(p,p)
def load(f,d):
    try: return json.load(open(f,encoding='utf-8'))
    except FileNotFoundError: return d
def lib_ok(): return os.path.isdir(os.path.join(LIB,'化学','図'))
def lib_scan(history=False):
    """正本から {印:[番号]} と {問いの目印:[番号]} を作る。history=True は git の全部の版"""
    marks=collections.defaultdict(set); ctx=collections.defaultdict(set)
    for f in glob.glob(LIB+'/*/図/*.svg'):
        i=f.split(os.sep); marks[mark(open(f,encoding='utf-8').read())].add(pub(i[-3]+'/'+i[-1][:-4]))
    if history:
        o=subprocess.run(['git','-c','core.quotepath=off','-C',LIB,'log','--format=','--raw','--no-renames','--no-abbrev','--diff-filter=AM','--','*.svg'],capture_output=True,text=True,check=True).stdout
        v={(m.group(1),m.group(2)) for m in re.finditer(r'^:\d+ \d+ \w+ (\w+) \w\t(.+)$',o,re.M)}
        sh=sorted({a for a,_ in v}); r=subprocess.run(['git','-C',LIB,'cat-file','--batch'],input='\n'.join(sh).encode(),capture_output=True,check=True).stdout
        mk={};p=0
        while p<len(r):
            q=r.index(b'\n',p); a,_,n=r[p:q].decode().split(); mk[a]=mark(r[q+1:q+1+int(n)].decode('utf-8')); p=q+2+int(n)
        for a,path in v:
            x=path.split('/'); n=x[-1][:-4]
            if re.match(r'F-\d',n): n='Mtk-'+n    # 12/20 に付け直す前の名前
            marks[mk[a]].add(pub(x[0]+'/'+n))
    for f in glob.glob(LIB+'/*/*/[qk]/*.md'):
        s=re.sub(r'^---\n.*?\n---\n','',open(f,encoding='utf-8').read(),flags=re.S); sub=f[len(LIB)+1:].split(os.sep)[0]
        for g in figs(s):
            m=re.search(r'([\w-]+)\.svg',g.raw)
            if m and g.kind=='img' and len(g.left)+len(g.right)>=CTX: ctx[h(g.left+'|'+g.right)].add(pub(sub+'/'+m.group(1)))
    return marks,ctx
def merge(d,m):
    """台帳 d に正本の印 m を足す。前からある番号の図が、別の番号の図と同じ形に変わっていたら足さずに返す（正本の上書き間違い）"""
    known={i for v in d.values() for i in v}; bad=[]
    for k,v in m.items():
        have=set(d.get(k,())); x={i for i in v-have if have and i in known}
        bad+=[(i,have) for i in x]; d[k]=have|(v-x)
    return bad
def warn(bad):
    for i,v in bad: print(f'  × 正本の {show_id(i)} の中身が、{"・".join(sorted(map(show_id,v)))} と同じ図になっている。正本を上書きし間違えていないか確かめる')
class Book:
    def __init__(s,use_lib=True):
        d=load(LEDGER,{'marks':{},'questions':{}}); s.m={k:set(v) for k,v in d['marks'].items()}; s.q={k:set(v) for k,v in d['questions'].items()}
        if use_lib and lib_ok():
            m,q=lib_scan()
            warn(merge(s.m,m)); s.q.update(q)
        s.ok={(x['前'],x['後']) for x in load(OKF,[])}
    def ids(s,g): return s.m.get(g.mark,set())
    def want(s,g): return s.q.get(h(g.left+'|'+g.right),set())

# ---------- 見比べ ----------
def pairs(A,B):
    """前と後で同じ場所の図を組にする。組にならないものは、足した図・消した図"""
    P=[];new=[];gone=[]
    for tag,i1,i2,j1,j2 in difflib.SequenceMatcher(None,[(a.left,a.right) for a in A],[(b.left,b.right) for b in B],autojunk=False).get_opcodes():
        if tag=='equal': P+=zip(A[i1:i2],B[j1:j2]); continue
        O=list(A[i1:i2]);N=list(B[j1:j2])
        for same in (lambda a,b:a.mark==b.mark, lambda a,b:a.left[-12:]==b.left[-12:] or a.right[:12]==b.right[:12]):
            for b in list(N):
                a=next((a for a in O if same(a,b)),None)
                if a: P.append((a,b)); O.remove(a); N.remove(b)
        new+=N; gone+=O
    return P,new,gone
def judge(bk,a,b,past=lambda g:[]):
    """(止めるか, 理由)。None なら変わっていない。past(a) は同じ場所の前の版の番号（新しい順。git の時だけ）"""
    if a and a.mark==b.mark: return None
    if b.kind=='img' or (a and a.kind=='img'): return (False,'画像が変わった。目で見て確かめる') if a else None
    n=bk.ids(b); w=bk.want(b); S=lambda x:'・'.join(sorted(map(show_id,x))) or '番号なし'
    if (a.mark if a else '',b.mark) in bk.ok: return False,'確かめ済みとして通した'
    if n and w and not n&w: return True,f'この問いの図は {S(w)} なのに、{S(n)} が入っている'
    if not a: return (False,f'足した図 {S(n)}') if n else None
    o=bk.ids(a)
    if o&n: return False,f'{S(o&n)} の別の版'+('' if words(a.raw)==words(b.raw) else '（文字が変わった：'+' '.join(words(a.raw))[:40]+' → '+' '.join(words(b.raw))[:40]+'）')
    if n and len(w)==1 and w<=n: return False,f'この問いの図 {S(n)} になった'
    t=past(a) if n else []
    if n and not o and t and t[0]&n: return False,f'この場所の前の版 {S(t[0])} と同じ番号'
    if n and o and t and t[-1]&n and not any(a.mark==y for _,y in bk.ok): return False,f'この場所に最初に入っていた {S(n)} に戻した'
    if o and n: return True,f'別の図：{S(o)} の所に {S(n)} が入っている'
    if n: return True,f'前の図の番号が分からない所に {S(n)} が入っている'
    return True,(f'{S(o)} の所に、' if o else '番号のない図の所に、')+'正本にない図が入っている（正本に先に入れて ledger を実行する）'
def compare(bk,name,x,y,quiet=False,past=lambda g:[]):
    A,B=figs(x),figs(y); P,new,gone=pairs(A,B); stop=[];ok=0
    for a,b in [*P,*((None,b) for b in new)]:
        r=judge(bk,a,b,past)
        if not r: continue
        line=f'{name} 図{B.index(b)+1}「…{b.left[-14:]}[図]{b.right[:14]}…」 {r[1]}'
        if r[0]: stop.append(line+f'\n     印 {a.mark if a else "なし"} → {b.mark}')
        else:
            ok+=1
            if not quiet: print('  通す',line)
    return stop,ok,len(B)
def finish(stop,ok):
    if stop:
        print(f'\n■ 止めました：{len(stop)}か所。公開・push をしないで、番号を先生に報告する。')
        for s in stop: print('  ×',s)
        print('正しい差し替えなら、前と後の図を画像で見比べてから ok で1件ずつ通す（使い方は --help）。')
        return 1
    print(f'図の取り違えなし（変わった図 {ok}か所）'); return 0
def git(*a,ok=False):
    r=subprocess.run(['git','-c','core.quotepath=off','-C',REPO,*a],capture_output=True)
    if r.returncode and not ok: sys.exit('git: '+r.stderr.decode())
    return r.stdout.decode('utf-8','replace') if not r.returncode else ''
PAGE=('.html','.json','.js','.htm')
def past_of(bk,p,rev):
    """ページ p の rev より前の版で、同じ場所（前後の文が同じ）にあった図の番号を新しい順に返す"""
    old=[]; revs=iter(git('log','--format=%H',rev,'--',p).split()); next(revs,None)
    def f(g):
        r=[];i=0
        while True:
            if i==len(old):
                c=next(revs,None)
                if not c: return r
                old.append({(x.left,x.right):x for x in figs(git('show',f'{c}:{p}',ok=True))})
            x=old[i].get((g.left,g.right)); i+=1
            if not x: return r
            if bk.ids(x): r.append(bk.ids(x))
    return f
def check_git(bk,a,b,quiet=False):
    stop=[];ok=0
    if not a or set(a)=={'0'}: a='origin/main'   # 新しい枝の最初の push
    for p in git('diff','--name-only','--diff-filter=M','--no-renames',a,b).split('\n'):
        if p.endswith(PAGE) and not p.startswith('tools/'):
            s,k,_=compare(bk,p,git('show',f'{a}:{p}'),git('show',f'{b}:{p}'),quiet,past_of(bk,p,a)); stop+=s; ok+=k
    return stop,ok
def read(p): return open(p,encoding='utf-8').read()
def main(v):
    if not v or v[0] in('-h','--help'): print(__doc__); return 0
    if os.path.isdir(os.path.join(REPO,'.githooks')): git('config','core.hooksPath','.githooks',ok=True)  # push の前の点検を入れる
    c,v=v[0],v[1:]
    if c=='check' and v[:1]==['--git']:
        a=v[1] if len(v)>1 else 'origin/main'; b=v[2] if len(v)>2 else 'HEAD'
        return finish(*check_git(Book(),a,b))
    if c=='check' and len(v)==2:
        bk=Book();stop=[];ok=0
        if os.path.isdir(v[0]): L=[(os.path.relpath(f,v[1]),os.path.join(v[0],os.path.relpath(f,v[1])),f) for f in sorted(glob.glob(v[1]+'/**/*',recursive=True)) if f.endswith(PAGE)]
        else: L=[(os.path.basename(v[1]),v[0],v[1])]
        if not L: sys.exit('見比べるページがない：'+v[1])
        for n,a,b in L:
            if not os.path.exists(a): print('  前の版なし（新しいファイル）',n); continue
            s,k,_=compare(bk,n,read(a),read(b)); stop+=s; ok+=k
        return finish(stop,ok)
    if c=='list' and v:
        full='-v' in v; v=[x for x in v if x!='-v']
        bk=Book();bad=0
        for p in v:
            F=[g for g in figs(read(p)) if g.kind=='svg']; k=u=0
            for g in F:
                i,w=bk.ids(g),bk.want(g); k+=bool(i&w); u+=not i
                if i and w and not i&w: bad+=1; print('  ×',p,judge(bk,None,g)[1],'…'+g.left[-20:])
                elif full: print('   ',p,'・'.join(sorted(map(show_id,i))) or '番号なし','…'+g.left[-20:])
            print(f'{p}: 図 {len(F)}（番号あり {len(F)-u}、うち問いとも一致 {k}、番号なし {u}）')
        return 1 if bad else 0
    if c=='ledger':
        if not lib_ok(): sys.exit('図の正本（ukaru-library）が見つからない：'+LIB)
        hist=git_full(); m,q=lib_scan(hist); d=load(LEDGER,{'marks':{},'questions':{}}); n0=len(d['marks'])
        bad=merge(d['marks'],m); d['marks']={k:sorted(v) for k,v in d['marks'].items()}
        if bad: warn(bad); print('台帳は書き換えていません。'); return 1
        d['questions']={k:sorted(x) for k,x in q.items()}
        with open(LEDGER,'w',encoding='utf-8') as f:
            f.write('{"marks":{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(d['marks'][k],ensure_ascii=False) for k in sorted(d['marks']))+'\n},"questions":{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(d['questions'][k],ensure_ascii=False) for k in sorted(d['questions']))+'\n}}\n')
        print(f'台帳：図の印 {len(d["marks"])}（{len(d["marks"])-n0} 増えた）、問いの目印 {len(q)}'); return 0
    if c=='swap' and len(v)>=2:
        if not lib_ok(): sys.exit('図の正本（ukaru-library）が見つからない：'+LIB)
        bk=Book(); s=read(v[0]); t=s; cnt=collections.Counter()
        for g in reversed(figs(s)):
            for i in v[1:]:
                if g.kind!='svg' or pub(i) not in bk.ids(g) and (bk.ids(g) or bk.want(g)!={pub(i)}): continue
                sub,n=i.split('/',1); new=re.sub(r'^\s*<\?xml[^>]*>\s*','',read(f'{LIB}/{sub}/図/{n}.svg')).strip()
                new=re.sub(r'<metadata\b.*?</metadata>','',new,flags=re.S)
                old=plain(g.raw); cl=re.search(r'^<svg\b[^>]*?\sclass="([^"]*)"',old)
                if cl: new=re.sub(r'^(<svg\b[^>]*?)\sclass="[^"]*"',r'\1',new); new=new.replace('<svg',f'<svg class="{cl.group(1)}"',1)
                new=re.sub(r'\s*\n\s*',' ',new)
                if '\\"' in g.raw: new=new.replace('\\','\\\\').replace('"','\\"')
                if '<\\/' in g.raw: new=new.replace('</','<\\/')
                t=t[:g.start]+new+t[g.end:]; cnt[i]+=1; break
        for i in v[1:]: print(f'  {i}: {cnt[i]}か所'+('' if cnt[i] else ' ← このページに、この番号の図は見つからない。似た図で代わりにしないで、番号を報告する'))
        r=finish(*compare(bk,os.path.basename(v[0]),s,t)[:2])
        if r: print('ページは書き換えていません。'); return r
        if t!=s: open(v[0],'w',encoding='utf-8').write(t)
        return 0 if all(cnt[i] for i in v[1:]) else 2
    if c=='ok' and len(v)==5:
        bk=Book(); S=lambda k:{show_id(x) for x in bk.m.get(k,())} or {'番号なし'}
        for k,i in((v[0],v[2]),(v[1],v[3])):
            if i not in S(k): sys.exit(f'印 {k} の図は {"・".join(sorted(S(k)))} です。{i} ではありません。図を画像で見直してください。')
        d=load(OKF,[]); d.append({'前':v[0],'後':v[1],'前の図':'・'.join(sorted(map(pub_safe,[v[2]]))),'後の図':'・'.join(map(pub_safe,[v[3]])),'理由':v[4]})
        json.dump(d,open(OKF,'w',encoding='utf-8'),ensure_ascii=False,indent=1); print('1件を通しました。報告に書いてください：',v[2],'→',v[3],v[4]); return 0
    print(__doc__); return 2
def pub_safe(i): return pub(i) if '/' in i and '#' not in i else i
def git_full():
    r=subprocess.run(['git','-C',LIB,'rev-parse','--is-shallow-repository'],capture_output=True,text=True); return r.stdout.strip()=='false'
if __name__=='__main__': sys.exit(main(sys.argv[1:]))
