-- 테일즈노트 수집기 설정
-- Supabase SQL Editor에서 ⓪·①을 한 번 실행하고, Edge Function 두 개를 올린 뒤 ②를 실행하세요.

-- ───────────────────────── ⓪ 순위 뷰 ─────────────────────────
-- eta_snapshot.rank 는 "캐릭터 안에서의 순위"예요. (캐릭터마다 1위가 있어요)
-- 서버 순위·통합 순위는 넥슨과 같은 기준(레벨 높은 순 → 정수 많은 순)으로 여기서 계산해요.
create or replace view eta_ranking_v2 as
select s.snap_date,
       u.server as server_no,
       case u.server when 1 then '하이아칸' else '네냐플' end as server,
       rank() over (partition by s.snap_date, u.server order by s.level desc, s.essence desc)::int as server_rank,
       rank() over (partition by s.snap_date order by s.level desc, s.essence desc)::int as total_rank,
       s.rank::int as char_rank,
       u.user_id, u.character_code, s.level, s.essence, u.id as user_ref
from eta_snapshot s
join eta_user u on u.id = s.user_ref;
grant select on eta_ranking_v2 to anon, authenticated;


-- ───────────────────────── ① 저장 함수 ─────────────────────────
-- 수집기가 받은 하루치 순위를 한 번에 넣어요.
-- p_rows: [{ "s": 서버(1 하이아칸, 2 네냐플), "id": 아이디, "c": 캐릭터 코드, "r": 캐릭터 안 순위, "l": 레벨, "e": 정수 }, …]
create or replace function eta_ingest(p_date date, p_source timestamptz, p_rows jsonb)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  -- 사람: 처음 보는 사람은 추가, 이미 있으면 마지막으로 본 날만 고쳐요
  insert into eta_user (server, user_id, character_code, first_seen, last_seen)
  select distinct (x->>'s')::smallint, x->>'id', (x->>'c')::smallint, p_date, p_date
  from jsonb_array_elements(p_rows) x
  on conflict (server, user_id, character_code)
  do update set last_seen = greatest(eta_user.last_seen, excluded.last_seen);

  -- 그날 스냅샷 (다시 받으면 덮어써요)
  delete from eta_snapshot where snap_date = p_date;
  insert into eta_snapshot (snap_date, user_ref, essence, rank, level)
  select p_date, u.id, (x->>'e')::int, (x->>'r')::smallint, (x->>'l')::smallint
  from jsonb_array_elements(p_rows) x
  join eta_user u
    on u.server = (x->>'s')::smallint and u.user_id = x->>'id' and u.character_code = (x->>'c')::smallint
  on conflict do nothing;
  get diagnostics n = row_count;

  insert into eta_collect_log (snap_date, collected_at, source_updated_at, row_count)
  values (p_date, now(), p_source, n)
  on conflict (snap_date) do update
    set collected_at = now(), source_updated_at = excluded.source_updated_at, row_count = excluded.row_count;
  return n;
end $$;

-- 수집 중간 결과(쪽 단위). 한 번에 다 못 받으면 여기 모아 두고 다음 실행에서 이어 받아요.
create table if not exists eta_staging (
  snap_date  date     not null,
  server     smallint not null,
  page       int      not null,
  rows       jsonb    not null,
  last       boolean  not null,
  fetched_at timestamptz not null default now(),
  primary key (snap_date, server, page)
);
alter table eta_staging enable row level security;  -- 정책 없음 = 공개 키로는 못 읽어요

-- 공개 키(anon)로는 못 부르게 막아요. 수집기는 서버 전용 키로 불러요.
revoke execute on function eta_ingest(date, timestamptz, jsonb) from public, anon, authenticated;
revoke execute on function eta_after_collect(int) from public, anon, authenticated;
grant execute on function eta_ingest(date, timestamptz, jsonb) to service_role;
grant execute on function eta_after_collect(int) to service_role;


-- ───────────────────────── ② 매일 자동 실행 ─────────────────────────
-- 먼저 아래 두 값을 바꿔서 실행하세요.
--   <프로젝트ID> : 프로젝트 주소 https://<프로젝트ID>.supabase.co 의 그 부분
--   <CRON_SECRET>: Edge Functions › Secrets 에 넣은 CRON_SECRET 과 같은 값

create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret('https://<프로젝트ID>.supabase.co', 'project_url');
select vault.create_secret('<CRON_SECRET>', 'cron_secret');

-- 수집 함수를 부르는 공통 함수
create or replace function call_collector(fn text)
returns bigint
language sql
security definer
set search_path = public
as $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/' || fn,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 10000
  );
$$;
revoke execute on function call_collector(text) from public, anon, authenticated;

-- 시간은 UTC 기준이에요. (한국 시간 = UTC + 9)
-- 에타: 넥슨이 08:13쯤 갱신 → 한국 08:20~12:50 사이 10분마다 실행.
--       이미 저장한 날이면 바로 끝나고, 덜 받았으면 이어 받아요.
select cron.schedule('collect-eta-am',  '*/10 23 * * *',  $$ select call_collector('collect-eta') $$);  -- 08:00~08:50
select cron.schedule('collect-eta-day', '*/10 0-3 * * *', $$ select call_collector('collect-eta') $$);  -- 09:00~12:50
-- 소식(패치·이벤트): 2시간마다
select cron.schedule('collect-news',    '7 */2 * * *',    $$ select call_collector('collect-news') $$);

-- 등록된 작업 보기:   select * from cron.job;
-- 실행 기록 보기:     select * from cron.job_run_details order by start_time desc limit 20;
-- 작업 지우기:        select cron.unschedule('collect-news');
-- 지금 바로 한 번:    select call_collector('collect-eta');
