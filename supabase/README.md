# Supabase 설정

## 화면용 조회 함수
`sql/eta_functions.sql`을 SQL Editor에서 한 번 실행하세요. 진입·이탈(`eta_moves`), 에타 돌파(`eta_breakthrough`) 화면이 이 함수를 써요. `collectors.sql`의 ⓪ 순위 뷰가 먼저 있어야 해요.

# 수집기 (Supabase Edge Function + Cron)

| 함수 | 하는 일 | 자동 실행 (한국 시간) |
| --- | --- | --- |
| `collect-eta` | 넥슨 에타 랭킹을 서버별로 끝까지 받아 저장하고, 183일 지난 기록을 정리해요 | 매일 08:00~12:50 사이 10분마다 (다 받으면 그날은 바로 끝나요) |
| `collect-news` | 넥슨 업데이트(패치 안내) 새 글과 이벤트 목록을 저장해요 | 2시간마다 |

- 이미 받은 날짜면 `collect-eta`는 바로 끝나요. 그래서 여러 번 불러도 괜찮아요.
- 넥슨 서버에 부담을 주지 않게 쪽마다 3초 이상 쉬면서 받아요. 한 번(약 100초)에 다 못 받으면 받은 쪽을 `eta_staging`에 모아 두고 다음 실행에서 이어 받아요.
- 넥슨이 403·429로 거절하면 우회하지 않고 그 실행은 멈춰요. 매일 계속 거절된다면 넥슨이 자동 수집을 원하지 않는다는 뜻이니, 수집 방식을 다시 정해야 해요.
- 받은 인원이 지난번보다 20% 넘게 적으면 저장하지 않아요. 중간에 끊긴 데이터가 들어가는 걸 막기 위해서예요.
- 이벤트를 읽다 실패해도 패치 저장 결과는 남아요.

## 설치 순서

### 1. 저장 함수 만들기
SQL Editor에서 `sql/collectors.sql`의 **① 저장 함수** 부분만 실행해요.

### 2. 비밀값 만들기
- PowerShell에서 아무 긴 문자열을 하나 만들어요.
  ```powershell
  [guid]::NewGuid().ToString("N")
  ```
- Supabase **Edge Functions › Secrets**에 `CRON_SECRET`라는 이름으로 넣어요.

### 3. 함수 올리기
**대시보드로 올리기 (설치 필요 없음)**
1. **Edge Functions › Deploy a new function › Via Editor**를 눌러요.
2. 이름을 `collect-eta`로 하고, `functions/collect-eta/index.ts` 내용을 통째로 붙여넣고 Deploy해요.
3. 함수 설정에서 **Verify JWT (Enforce JWT verification)** 를 꺼요. 이 함수는 `x-cron-secret`으로 따로 확인해요.
4. `collect-news`도 같은 방법으로 올려요.

**CLI로 올리기**
```powershell
npx supabase login
npx supabase link --project-ref <프로젝트ID>
npx supabase functions deploy collect-eta --no-verify-jwt
npx supabase functions deploy collect-news --no-verify-jwt
```

### 4. 점검 (저장하지 않고 읽기만)
```powershell
$h = @{ "x-cron-secret" = "<CRON_SECRET>" }
Invoke-RestMethod -Method Post -Headers $h "https://<프로젝트ID>.supabase.co/functions/v1/collect-eta?dry=1" | ConvertTo-Json -Depth 5
Invoke-RestMethod -Method Post -Headers $h "https://<프로젝트ID>.supabase.co/functions/v1/collect-news?dry=1" | ConvertTo-Json -Depth 5
```
- `collect-eta`: `updated`에 넥슨 갱신 시각, `count`가 200, `first`에 1~5위가 맞게 나오면 정상이에요.
- `collect-news`: `updates`에 최근 글 제목과 날짜, `body.length`가 0보다 크면 정상이에요.

### 5. 한 번 직접 실행
```powershell
Invoke-RestMethod -Method Post -Headers $h "https://<프로젝트ID>.supabase.co/functions/v1/collect-eta?wait=1"
```
결과는 **Edge Functions › collect-eta › Logs**에서 봐요. 이미 받은 날이면 "이미 받았어요"가 찍혀요. 다시 받으려면 `?wait=1&force=1`을 써요.

### 6. 자동 실행 등록
`sql/collectors.sql`의 **② 매일 자동 실행** 부분에서 `<프로젝트ID>`와 `<CRON_SECRET>`를 바꿔서 실행해요.
등록 결과는 **Integrations › Cron**이나 `select * from cron.job;`으로 볼 수 있어요.

## 문제가 생기면
- 실행 기록: `select * from cron.job_run_details order by start_time desc limit 20;`
- 함수 로그: Edge Functions › 함수 › Logs
- "Last Update를 찾지 못했어요", "한 명도 읽지 못했어요": 넥슨 페이지 구조가 바뀐 거예요. `?dry=1` 결과를 보고 파싱 부분을 고쳐야 해요.
- 아이디 변경(eta_rename)은 아직 자동으로 잡지 않아요. 아이디를 바꾼 사람은 새 사람으로 기록돼요.
