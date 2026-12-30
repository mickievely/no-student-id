# GenRank API를 읽어 cache/에 저장한다. 키는 .dev.vars에서만 읽고 출력하지 않는다
import json,os,re,hashlib,urllib.request,urllib.parse,urllib.error,time
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); K=re.search(r'GENRANK_API_KEY=(\S+)',open(D+'/.dev.vars',encoding='ascii').read()).group(1)
def get(path,**q):
    q.setdefault('language','ko'); u='https://www.genrank.com/api/v2'+path+'?'+urllib.parse.urlencode(q); f=D+'/cache/'+hashlib.sha1(u.encode()).hexdigest()+'.json'
    if os.path.exists(f): return json.load(open(f,encoding='utf-8'))
    try: r=urllib.request.urlopen(urllib.request.Request(u,headers={'Authorization':'Bearer '+K,'User-Agent':'genrank-contest-client'}),timeout=40)
    except urllib.error.HTTPError as e: return {'_status':e.code,'_body':e.read()[:300].decode('utf-8','replace')}
    j=json.load(r); os.makedirs(D+'/cache',exist_ok=True); json.dump(j,open(f,'w',encoding='utf-8'),ensure_ascii=False); time.sleep(2.1); return j
