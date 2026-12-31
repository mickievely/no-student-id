# 학생증 없는데요

매표소에서 "학생증 보여 주세요."라는 말을 들은 순간, 학교에 안 다니는 청소년이 여는 웹페이지입니다. 한 번 누르면 창구 화면이 열리고, 폰을 직원 쪽으로 눕히면 글자가 직원이 읽는 방향으로 뒤집힙니다. "대신 말해 주기"는 화면의 문장을 읽어 줍니다. 청소년증이나 나이 확인으로 청소년 요금이 되는지는 장소별 공식 안내로 보여 주고, AI 답에서 빠진 할인은 `/check`에서 찾습니다.

- 주소: https://no-student-id.a01073352166.workers.dev
- GenRank.com 개발 공모전 2027 개발 트랙 (참가 번호 1054)
- 만든 사람: xdayoungx

## 실행

API 키 없이 됩니다. 저장소에 담긴 자료(`src/seed.json`, `src/rules.json`)로 바로 뜹니다. Node.js 22.15 이상이 필요하고(23 버전은 23.5 이상), npm 의존성은 없습니다.

```sh
npx wrangler dev --port 8790   # http://localhost:8790
npm test
```

새 자료를 읽을 때만 GenRank.com API 키가 필요합니다. 프로젝트 폴더의 `.dev.vars`(커밋하지 않음)에 `GENRANK_API_KEY=발급받은_키`를 적고 `npm run seed`를 실행하면 `src/seed.json`을 다시 만듭니다.

배포(Cloudflare Workers): `npx wrangler login` 뒤 `npx wrangler kv namespace create WEEKLY`로 나온 id를 `wrangler.jsonc`에 넣고, `npx wrangler deploy`와 `npx wrangler secret put GENRANK_API_KEY`를 실행합니다.

## 쓴 GenRank.com API

기준 주소는 `https://www.genrank.com/api/v2`, 인증은 `Authorization: Bearer <키>`, 모든 호출에 `language=ko`를 붙입니다.

| 경로 | 쓰는 곳 |
|---|---|
| `GET /categories/{key}/questions?limit=200` | 10개 분야에서 `status`가 `active`인 질문 slug를 모음 |
| `GET /questions/results?slugs=a,b,…` | 답변과 추천 항목을 읽어 장소별 추천 수, AI, 낱말 수를 셈. 새 주인지 확인할 때도 씀 |

흐름: `GET /questions/results` → `src/genrank.js`의 `reduce()` → KV `latest` → `src/view.js` 화면. `src/seed.json`은 같은 `reduce()`로 만든 예비본입니다. 답변 원문은 저장하지 않습니다.

| GenRank API에서 오는 것 | 공식 누리집에서 오는 것 |
|---|---|
| 질문, 추천된 장소, 답한 AI, 측정 주, 답변에서 센 낱말과 청소년 요금 언급 | 청소년·어른 요금, 나이 조건, 공식 문장과 원문 링크, 확인한 날짜 |

매주 월요일 00:00~06:55(KST)에 Cron이 5분마다 나눠 읽고, 다 읽으면 `latest`를 바꿉니다.

## 빈 결과, 느린 응답, API 오류

| 상황 | 보이는 것 | 처리하는 파일 |
|---|---|---|
| 움직임 센서가 없거나 거절함 | 폰을 눕혀도 그대로이고, "글자 뒤집기" 버튼으로 뒤집음 | `public/app.js`, `public/counter.js` |
| 한국어 목소리가 없음 | "대신 말해 주기" 버튼을 숨김 | `public/app.js` |
| 검색한 이름이 없음 | 첫 화면은 모르는 이름이라고 알리고 물어볼 말을 띄움. `/places`는 "찾는 이름이 목록에 없어요."와 "창구에 물어보기" 버튼 | `public/app.js`, `src/view.js` |
| 붙여넣은 답에 아는 곳이 없음 | "아는 장소를 찾지 못했어요" | `public/app.js` |
| 영수증에 올릴 곳이 없음 | "이번 주 영수증은 비어 있어요" | `src/view.js` |
| 저장소(KV)가 1.5초 넘게 느리거나 못 읽음 | `src/seed.json`으로 화면을 그리고 저장한 자료를 못 읽었다고 알림 | `src/index.js`, `src/view.js` |
| GenRank API 오류(429, 500, 20초 시간 초과) | 새 주 자료가 나왔어야 하는데 못 받았으면 실패한 때와 지금 보여 주는 주를 알림 | `src/genrank.js`, `src/index.js`, `src/view.js` |
| 자료의 주가 14일 넘게 지남 | "GenRank.com에서 새 자료를 못 읽었어요."와 그 자료의 주 | `src/index.js`, `src/view.js` |
| 화면이 늦게 열리거나 인터넷이 끊김 | 0.8초 뒤 "여는 중이에요.", 8초 뒤 "느려요…", 끊기면 "인터넷이 끊겼어요…" | `public/app.js` |
| 화면 생성 실패, 없는 주소 | "잠시 문제가 생겼어요", "없는 주소예요" | `src/index.js`, `src/view.js` |

## 휴대폰 화면

| 첫 화면 | 창구 (내 쪽) | 창구 (직원 쪽) | AI 답 검사 | 할인 영수증 |
|:---:|:---:|:---:|:---:|:---:|
| ![첫 화면](public/screens/home.png) | ![창구 화면, 내 쪽](public/screens/counter.png) | ![창구 화면, 직원 쪽](public/screens/counter-staff.png) | ![AI 답 검사](public/screens/check.png) | ![할인 영수증](public/screens/receipt.png) |

휴대폰 먼저 만들었습니다. 폭 320~1920px에서 가로 넘침이 없고, 누르는 곳은 높이 44px 이상이고, 창구 화면은 폰을 내밀거나 버튼을 눌러 글자를 뒤집습니다.

## 알아낸 것

2026-12-27에 시작한 주의 GenRank 답변과 2026-12-30에 확인한 요금으로 센 값입니다. 출처: [GenRank.com](https://www.genrank.com/ko-kr)

- 청소년이 어른보다 적게 내거나 무료라고 공식 안내로 확인한 곳은 **21곳**이고, 한 번씩 가면 어른보다 합 **74,000원**을 덜 냅니다.
- 이 21곳 중 하나라도 추천한 AI 답변 **45편** 가운데 청소년 요금을 적은 답변은 **1편**입니다. 그 1편이 21곳 중 청소년 값을 적은 곳은 국립과천과학관입니다(어른보다 2,000원 적음).
- 갈 곳을 물은 답변 **78편** 중 청소년 요금을 적은 답변은 **2편**입니다.
- 질문은 모두 갈 곳을 추천해 달라는 것이었고 요금을 따로 묻지 않았습니다.
- 2027년 1월 1일부터는 아르떼뮤지엄 강릉의 새해 표를 확인할 때까지 이곳이 빠져 **20곳 70,000원**이 됩니다. 빛의 시어터는 2027년 표를 12월 31일에 확인해 두었고, 1월 1일 0시에 저절로 바뀝니다.

## 화면 주소

| 주소 | 하는 일 |
|---|---|
| `/` | 창구 장면. 한 번 누르면 창구 화면(`#show`), 장소 찾기, 태어난 해, 청소년 요금이 남은 기간과 달력 파일 |
| `/places` | 살펴본 84곳 목록, 규정 확인 전 장소, AI에게 한 질문 목록 |
| `/check` | AI 답을 붙여넣어 빠진 할인 찾기. 글은 브라우저 안에서만 읽음. 결과는 영수증 그림이나, 장소만 담은 링크로 보냄 |
| `/receipt` | 할인 영수증과 근거가 된 답변 45편 목록 |
| `/p/:slug` | 장소 한 곳의 판정, 요금, 공식 문장, 창구에 보여 주기 |
| `/q/:slug` | AI에게 한 질문 하나와 추천된 장소 |
| `/card` | 청소년증이 없을 때 할 일 |
| `/why` | 낱말과 청소년 요금을 센 결과와 방법 |
| `/demo` | 32초 시연 영상 (소리 없음, 자막 있음) |
| `/sitemap.xml`, `/robots.txt`, `/health` | 검색 색인과 데이터 상태 확인 |

주소마다 제목, 설명, 공유 그림을 따로 답니다(`src/view.js`의 `layout()`, 그림은 `scripts/og.mjs`).

## 한계

- 요금과 규정은 바뀔 수 있습니다. 창구 안내가 다르면 창구가 맞습니다.
- 살펴본 곳은 84곳이고, 그중 8곳은 "확인 못 했어요"입니다. GenRank가 추천한 모든 장소를 본 것은 아닙니다.
- 청소년 요금을 적었는지는 낱말로 셌고, 적힌 값이 맞는지는 세지 않았습니다.
- 한 주 자료입니다. 다른 주에는 다를 수 있고, 요금을 물으면 AI가 알려 줄 수도 있습니다.
- 민간 시설은 청소년 할인 의무가 없어 청소년증이 있어도 할인되지 않는 곳이 있습니다.

## AI 사용 공개

기획, 코드, 조사, 검토를 Claude Code의 Opus 5.6, Sonnet, Haiku, Fable 모델이 했습니다. 만든 사람은 주제와 방향을 정했습니다.

## 글꼴과 라이선스

제목과 버튼은 [Black Han Sans](https://fonts.google.com/specimen/Black+Han+Sans), 본문은 [IBM Plex Sans KR](https://fonts.google.com/specimen/IBM+Plex+Sans+KR)입니다. 둘 다 SIL Open Font License 1.1이고 Google Fonts에서 불러옵니다.

## 자세한 방법

센 방법, 데이터 표, 규정을 모은 방법, 디자인 근거, 스크립트 설명은 [METHOD.md](METHOD.md)에 있습니다.
