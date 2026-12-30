# 인용한 공식 페이지의 robots.txt가 읽기를 막는지 확인한다. 페이지 자체는 열지 않는다: python scripts/robots.py
import json,os,urllib.request,urllib.error,urllib.parse,concurrent.futures as F
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R=json.load(open(D+'/src/rules.json',encoding='utf-8')); hosts={}
for r in R:
    for u in (r['url'],r.get('otherUrl')):
        if u: hosts.setdefault('/'.join(u.split('/')[:3]),[]).append((r['name'],u,r['status']))
def rules(text):
    """User-agent: * 묶음만 읽는다. 표준(RFC 9309)대로 가장 길게 맞는 규칙이 이기고, 길이가 같으면 Allow가 이긴다."""
    import re
    out=[]; agents=[]; body=False
    for line in text.splitlines():
        k,_,v=line.split('#')[0].partition(':'); k=k.strip().lower(); v=v.strip()
        if k=='user-agent':
            if body: agents=[]; body=False
            agents.append(v)
        elif k in('allow','disallow'):
            body=True
            if '*' in agents and v: out.append((len(v),k=='allow',re.compile(re.escape(v).replace(r'\*','.*').replace(r'\$','$'))))
    def ok(url):
        u=urllib.parse.urlsplit(url); path=u.path+('?'+u.query if u.query else ''); m=[(n,a) for n,a,r in out if r.match(path)]
        return max(m)[1] if m else True
    return ok
def one(h):
    try:
        q=urllib.request.urlopen(urllib.request.Request(h+'/robots.txt',headers={'User-Agent':'Mozilla/5.0 robots-check'}),timeout=12); b=q.read(200000).decode('utf-8','replace')
        if 'html' in (q.headers.get('content-type') or '') or '<html' in b[:500].lower(): return h,'없음',None
        return h,'있음',rules(b.lstrip('\ufeff'))
    except urllib.error.HTTPError as e: return h,f'없음({e.code})' if e.code in(404,410) else f'확인 못 함({e.code})',None
    except Exception as e: return h,'확인 못 함('+type(e).__name__+')',None
with F.ThreadPoolExecutor(12) as ex: out=list(ex.map(one,hosts))
bad=[(n,u,s) for h,k,p in out if p for n,u,s in hosts[h] if not p(u)]
print('사이트',len(out),'| robots 있음',sum(k=='있음' for _,k,_ in out),'| 없음',sum(k.startswith('없음') for _,k,_ in out)); print('확인 못 함',[(h,k,[x[0] for x in hosts[h]]) for h,k,_ in out if k.startswith('확인')]); print('막힘',len(bad)); [print(' ',*b) for b in bad]
