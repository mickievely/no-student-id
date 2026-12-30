import collections
from gr import get
S={'entertainment-best-general-10':'테마파크','entertainment-best-general-14':'동물원','entertainment-best-general-12':'워터파크','entertainment-best-general-13':'아쿠아리움','theme-parks-offer-experience-ko':'테마파크','educational-attractions-families-ko':'배움터','cultural-best-general-8':'박물관','cultural-best-general-9':'미술관','travel-attractions-best-general':'명소','travel-attractions-best-general-2':'실내 명소','travel-attractions-best-general-3':'야경','travel-attractions-best-general-4':'데이트','attractions-families-ko':'명소','sports-best-general-7':'스키장'}
r=get('/questions/results',slugs=','.join(S)); T={}
for x in r['results']:
    s=x['question']['slug']
    for a in x['responses']:
        for e in {e['slug']:e for e in a['entities'] if e.get('role','answer')=='answer'}.values():
            t=T.setdefault(e['slug'],{'name':e['name'],'q':collections.Counter(),'ai':set()}); t['q'][S[s]]+=1; t['ai'].add(a['model_id'])
print('week',r['results'][0]['week_start'],'places',len(T))
for k,v in sorted(T.items(),key=lambda i:-sum(i[1]['q'].values())):
    n=sum(v['q'].values())
    if n>=2: print(n,len(v['ai']),v['name'],dict(v['q']),sep=' | ')
