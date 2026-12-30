import re,collections,concurrent.futures as F
from gr import get
C=['places-entertainment','places-cultural','places-travel-attractions','places-sports','places-study-cafes','events-entertainment','software-education','software-entertainment','services-education','services-travel']
Q={}
for k in C:
    for x in get(f'/categories/{k}/questions',limit=100)['questions']:
        if x['status']=='active': Q.setdefault(x['slug'],(k,x['text']))
S=list(Q); ans=[]
for i in range(0,len(S),25):
    r=get('/questions/results',slugs=','.join(S[i:i+25]))
    if '_status' in r: print(r); break
    for x in r['results']:
        for a in x['responses']:
            if a.get('response_text'): ans.append((x['question']['slug'],a['model_id'],a['response_text'],[e['name'] for e in a['entities']]))
P={'학생증':'학생증','청소년증':'청소년증','학교 밖':'학교 ?밖','학생 할인/요금':'(대?학생|학생)[^.\n]{0,12}(할인|요금|요금제|우대|무료|가격)','청소년 할인/요금':'청소년[^.\n]{0,12}(할인|요금|우대|무료|가격)','검정고시':'검정고시','중고등학생/고등학생':'고등학생|중학생|중고생|중·고'}
print('questions',len(S),'answers',len(ans)); t=collections.Counter()
for n,p in P.items():
    h=[a for a in ans if re.search(p,a[2])]; print(n,len(h),collections.Counter(Q[a[0]][0] for a in h).most_common(5))
    for a in h[:6]:
        m=re.search(p,a[2]); print('    -',Q[a[0]][1],'|',a[1],'|',a[2][max(0,m.start()-60):m.end()+60].replace('\n',' '))
