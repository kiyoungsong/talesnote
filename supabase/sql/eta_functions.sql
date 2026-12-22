-- 에타 화면용 조회 함수 (진입·이탈, 에타 돌파)
-- Supabase SQL Editor에서 한 번 실행하세요. 읽기 전용 함수라 공개 키로 불러도 데이터는 바뀌지 않아요.
-- 먼저 collectors.sql 의 ⓪ 순위 뷰(eta_ranking_v2)가 있어야 해요.

-- ───────────── 진입·이탈 ─────────────
-- p_date 와 그 직전 수집일을 비교해서
--   kind = 'in'  : p_date 에 새로 순위에 들어온 사람 (그날 기록)
--   kind = 'out' : 직전 수집일에는 있었는데 p_date 에 사라진 사람 (마지막 기록)
create or replace function eta_moves(p_date date)
returns table (
  kind text, snap_date date, server text, user_ref bigint, user_id text,
  character_code smallint, level smallint, essence int, server_rank int
)
language sql stable security definer set search_path = public
as $$
  with prev as (select max(snap_date) d from eta_collect_log where snap_date < p_date)
  select 'in', r.snap_date, r.server, r.user_ref, r.user_id, r.character_code, r.level, r.essence, r.server_rank
  from eta_ranking_v2 r
  where r.snap_date = p_date
    and (select d from prev) is not null
    and not exists (select 1 from eta_snapshot s where s.snap_date = (select d from prev) and s.user_ref = r.user_ref)
  union all
  select 'out', r.snap_date, r.server, r.user_ref, r.user_id, r.character_code, r.level, r.essence, r.server_rank
  from eta_ranking_v2 r
  where r.snap_date = (select d from prev)
    and exists (select 1 from eta_collect_log where snap_date = p_date)
    and not exists (select 1 from eta_snapshot s where s.snap_date = p_date and s.user_ref = r.user_ref)
$$;

-- ───────────── 에타 돌파 ─────────────
-- p_from ~ p_to 사이에 에타 레벨이 p_level 미만 → p_level 이상으로 넘어간 사람과 그 날짜
create or replace function eta_breakthrough(p_from date, p_to date, p_level int)
returns table (
  crossed_on date, server text, user_ref bigint, user_id text,
  character_code smallint, level smallint, essence int
)
language sql stable security definer set search_path = public
as $$
  with s as (
    select user_ref, snap_date, level, essence,
           lag(level) over (partition by user_ref order by snap_date) as prev_level
    from eta_snapshot
    where snap_date between p_from and p_to
  )
  select s.snap_date, case u.server when 1 then '하이아칸' else '네냐플' end,
         u.id, u.user_id, u.character_code, s.level, s.essence
  from s
  join eta_user u on u.id = s.user_ref
  where s.prev_level < p_level and s.level >= p_level
  order by s.snap_date desc, s.level desc, s.essence desc
$$;

grant execute on function eta_moves(date) to anon, authenticated;
grant execute on function eta_breakthrough(date, date, int) to anon, authenticated;
