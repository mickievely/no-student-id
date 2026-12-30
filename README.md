# 학생증 없는데요

학교에 안 다니는 청소년이 매표소 앞에서 여는 웹페이지입니다. 학생증 대신 청소년증(또는 나이 확인)으로 청소년 요금을 받을 수 있는지 장소별 공식 안내를 보여 주고, 창구에 내밀 큰 글씨 화면을 띄웁니다.

- 주소: https://no-student-id.a01073352166.workers.dev
- GenRank.com 개발 공모전 2027 개발 트랙 (참가 번호 1054)
- 만든 사람: xdayoungx

## 화면

| 주소 | 하는 일 |
|---|---|
| `/` | 살펴본 곳 84곳 목록. 이름·종류로 거르고, 태어난 해를 고르면 대상인지 표시. 규정 확인 안 한 곳은 아래에 접어 둠 |
| `/p/:slug` | 장소 한 곳의 판정, 청소년·어른 요금, 공식 문장과 원문 링크, 확인한 날짜, 그곳을 추천한 AI와 질문, 창구에 보여 주기 |
| `/q/:slug` | AI에게 한 질문 하나와 거기서 추천된 장소. 규정을 살펴본 곳과 아직 안 본 곳을 나눠 표시 |
| `/card` | 청소년증이 없을 때 물어볼 문장, 청소년증 발급 공식 안내, 무료이거나 나이만 적힌 곳 |
| `/why` | GenRank 답변에서 낱말을 센 결과와 센 방법 |
| `/demo` | 실제 화면을 눌러 본 42초 시연 영상 (소리 없음, 자막 있음) |
| `/sitemap.xml`, `/robots.txt`, `/health` | 검색 색인용, 데이터 상태 확인용 |

규정을 확인하지 않은 곳의 `/p/:slug`는 "규정은 아직 안 봤어요"라고 표시합니다. 된다고도 안 된다고도 하지 않고, 창구에 물어보는 화면과 AI 추천 수, 규정을 확인한 비슷한 곳을 보여 줍니다. 공식 문장과 요금은 없고 사이트맵에도 넣지 않습니다.

화면은 서버에서 완성된 HTML로 만듭니다. 고른 태어난 해는 기기(localStorage)에만 저장하고 서버로 보내지 않습니다.

## GenRank 데이터로 알아낸 것

2026-12-27에 시작한 주, 2026-12-30에 읽은 `src/seed.json`의 값입니다. 출처: [GenRank.com](https://www.genrank.com/ko-kr)

| 범위 | 질문 | 답변 | 청소년증을 말한 답변 | "학교 밖"을 말한 답변 |
|---|---:|---:|---:|---:|
| 센 분야 전체 | 216 | 1,295 | 0 | 0 |
| 그중 갈 곳을 물은 질문 | 13 | 78 | 0 | 0 |

- 중학생·고등학생을 말한 답변은 82편입니다.
- **1,295편은 모두 장소에 관한 답이 아닙니다.** 학원·교육 서비스, 여행 서비스, OTT 같은 소프트웨어 질문의 답변도 들어 있습니다. 장소만 보려면 78편 쪽을 보세요.
- 낱말만 찾았습니다. 다른 말로 풀어 쓴 답은 빠질 수 있습니다.

## 살펴본 결과

`src/rules.json`의 84곳을 화면 판정별로 센 수입니다.

| 판정 | 곳 |
|---|---:|
| 학생증이 있어도 같은 값 | 27 |
| 나이로 정함 | 21 |
| 무료 | 12 |
| 안내가 분명하지 않음 | 12 |
| 확인 못 함 (공식 안내를 읽지 못했거나 옮기지 않음) | 8 |
| 청소년증이 적혀 있음 | 2 |
| 학생증만 적혀 있음 | 1 |
| 어린이와 함께여야 입장 | 1 |

- 84곳 중 33곳은 무료이거나 나이로 정합니다. 학생증이 있어야 하는지보다 나이를 보여 줄 수 있는지가 중요합니다.
- 27곳은 학생증이 있어도 어른과 같은 값입니다.
- 학생증만 적어 둔 곳은 1곳, 청소년증을 적어 "됩니다"로 판정한 곳은 2곳(서울식물원, 순천만 습지)입니다.

- 공식 누리집은 장소마다 요금 안내 쪽만 열어 읽었습니다. `robots.txt`가 읽기를 막은 곳(N서울타워, 국립경주박물관, 전쟁기념관, 국립부여박물관)은 내용을 옮기지 않고 "확인 못 함"으로 둡니다. `python scripts/robots.py`로 다시 확인할 수 있습니다.

## 장소 이름 정리

GenRank 답변에는 같은 곳이 다른 이름으로 나오고, 장소가 아닌 것도 섞여 있습니다. `src/tidy.js`에서 정리합니다.

- 이름이 갈린 같은 곳은 하나로 합칩니다 (예: `하이원`, `정선 스키장` → `하이원리조트`).
- 표를 사지 않는 거리·해변·쇼핑몰, 앱, 해외 장소, 전시 제목은 뺍니다. 지점을 알 수 없는 묶음 이름 일부도 뺍니다.

그래서 이 사이트의 장소 수는 GenRank 목록과 다릅니다. 2026-12-27 주에는 238곳(살펴본 곳 84곳, 확인 전 154곳)입니다.

## 쓴 GenRank.com API

기준 주소는 `https://www.genrank.com/api/v2`, 인증은 `Authorization: Bearer <키>`, 모든 호출에 `language=ko`를 붙입니다. 코드는 `src/genrank.js`에 있습니다.

| 경로 | 쓰는 곳 |
|---|---|
| `GET /categories/{key}/questions?limit=200` | 아래 10개 분야에서 `status`가 `active`인 질문 slug를 모읍니다 |
| `GET /questions/results?slugs=a,b,…` | 답변 원문과 추천 항목을 읽어 장소별 추천 수, 추천한 AI, 낱말 수를 셉니다. 새 주가 나왔는지 확인할 때도 씁니다 |

분야: `places-entertainment`, `places-cultural`, `places-travel-attractions`, `places-sports`, `places-study-cafes`, `events-entertainment`, `software-education`, `software-entertainment`, `services-education`, `services-travel`

답변 원문은 저장하지 않고 센 결과만 남깁니다. 데이터를 보여 주는 화면에는 출처, 측정 주, GenRank 원래 페이지 링크를 붙입니다.

## 매주 갱신

1. Cloudflare Cron이 월요일 00:00~06:55(KST)에 5분 간격으로 실행됩니다 (`wrangler.jsonc`의 `*/5 15-21 * * SUN`, UTC 기준).
2. 질문 하나를 먼저 읽어 새 주인지 확인합니다. 같은 주면 끝냅니다.
3. 새 주면 한 번 실행할 때 질문 6개씩 읽고, 중간 결과는 KV `WEEKLY`의 `job`에 둡니다.
4. 다 읽으면 `latest`를 바꾸고 지난주 요약을 `prev`에 남깁니다. 답변 수가 지난번의 절반에 못 미치면 바꾸지 않습니다.
5. KV에 `latest`가 없으면 저장소의 `src/seed.json`을 보여 줍니다. 자료의 주가 14일 넘게 지나면 화면에 알립니다.

지난주 자료(`prev`)가 생기면 첫 화면에 "지난주와 달라진 것"이 나옵니다. 청소년증을 말한 답변 수를 견주고, 새로 추천된 곳을 8곳까지 보여 줍니다. 이름 정리 규칙이 바뀐 주에는 새로 추천된 곳을 숨깁니다. 첫 배포 직후에는 견줄 자료가 없어 나오지 않습니다.

## 규정을 모으고 대조한 방법

- 장소의 공식 요금 안내를 읽어 문장을 그대로 옮겼습니다 (`rules/paid.json`, `rules/public.json`, `rules/more_a.json`, `rules/more_b.json`).
- 다른 AI 에이전트가 같은 페이지를 다시 대조했습니다 (대조 결과 `rules/verdict_*.json`).
- 고친 값은 `rules/fix.json`에 두고, `scripts/build.mjs`가 합쳐 `src/rules.json`을 만듭니다. 청소년증 문장이 없는 곳을 "청소년증 됨"으로 표시하면 빌드가 실패합니다.
- 청소년증·이용료 법령 문장은 국가법령정보센터 등에서 옮겨 `rules/law.json`에 출처와 함께 두었습니다.
- 읽지 못한 곳은 "확인 못 했어요"로 표시합니다.
- 장소 화면에 확인한 날짜와 원문 링크를 보여 줍니다. 현재 규정은 2026-12-30에 확인한 것입니다.

## 실행

필요한 것: Node.js 22.15 이상 (시험이 `node:module`의 `registerHooks`를 씁니다. 23 버전은 23.5 이상), GenRank.com API 키. npm 의존성은 없고, wrangler는 `npx wrangler`로 부릅니다.

프로젝트 폴더에 `.dev.vars` 파일을 만듭니다. 이 파일은 `.gitignore`에 있으니 커밋하지 마세요.

```
GENRANK_API_KEY=발급받은_키
```

```sh
npm run seed                  # GenRank API를 읽어 src/seed.json 다시 만들기
node scripts/from-cache.mjs   # 받아 둔 API 원본으로 src/seed.json 다시 계산. API를 부르지 않음
node scripts/build.mjs        # rules/ 를 합쳐 src/rules.json 만들기
npx wrangler dev --port 8790  # http://localhost:8790
npm test
```

`from-cache.mjs`는 API 원본 응답을 받아 둔 PC에서만 쓸 수 있습니다. 원본은 저장소에 없습니다.

저장소에 `src/seed.json`과 `src/rules.json`이 있으므로 화면만 볼 때는 `npx wrangler dev --port 8790`으로 충분합니다.

공유 그림(`public/og/`)은 `node scripts/og.mjs`로 다시 만듭니다. Chrome(Windows 기본 설치 위치)과 인터넷(글꼴 내려받기)이 필요합니다.

시험(`test/`)은 서버 화면과 헤더, 크론, 규정 데이터, 비밀값 노출 4가지입니다.

## 배포 (Cloudflare Workers)

```sh
npx wrangler login
npx wrangler kv namespace create WEEKLY       # 출력된 id를 wrangler.jsonc의 kv_namespaces에 넣기
npx wrangler deploy
npx wrangler secret put GENRANK_API_KEY
```

## 폴더

```
src/
  index.js      Worker 진입점, 주소 처리, 보안 헤더, 크론
  view.js       화면 HTML
  genrank.js    GenRank API 읽기와 집계
  seed.json     첫 배포용 GenRank 집계
  rules.json    장소별 규정 (build.mjs가 생성)
  law.json      법령 문장
  tidy.js       장소 이름 정리
public/         style.css, app.js, favicon.svg, og/
rules/          규정 조사와 대조 기록
scripts/        seed.mjs, build.mjs, og.mjs, 조사용 Python 스크립트
test/           서버, 크론, 비밀값 노출 검사
```

## 한계

- 요금과 규정은 바뀔 수 있습니다. 창구 안내가 다르면 창구가 맞습니다.
- 민간 시설은 청소년 할인 의무가 없습니다. 청소년증이 있어도 할인되지 않는 곳이 있습니다.
- GenRank가 추천한 모든 장소의 규정을 본 것은 아닙니다. 살펴본 곳은 84곳이고, 그중 5곳은 공식 안내를 읽지 못했습니다.
- 일부 공식 페이지는 읽지 못했습니다. 해당 장소는 "확인 못 했어요"로 표시합니다.

## AI 사용 공개

기획, 코드, 조사, 검토를 Claude Code의 Opus 5.6, Sonnet, Haiku, Fable 모델이 했습니다. 만든 사람은 주제와 방향을 정했습니다.

## 글꼴과 라이선스

| 쓰는 곳 | 글꼴 | 라이선스 |
|---|---|---|
| 제목, 버튼 | [Black Han Sans](https://fonts.google.com/specimen/Black+Han+Sans) | SIL Open Font License 1.1 |
| 본문 | [IBM Plex Sans KR](https://fonts.google.com/specimen/IBM+Plex+Sans+KR) | SIL Open Font License 1.1 |

두 글꼴은 Google Fonts에서 불러옵니다. 없으면 기기의 기본 한글 글꼴을 씁니다.
