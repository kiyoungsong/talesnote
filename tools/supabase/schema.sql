-- 테일즈DB 재구축 — Supabase 스키마
-- 원칙: 마스터 데이터(장비·스킬·버프·몬스터·CSV)는 정적 파일로 프런트에 두고,
--       DB에는 매일 쌓이는 것(에타 랭킹)과 사용자가 쓰는 것(게시판 등)만 넣는다.
-- 에타 스냅샷은 최근 183일만 보관한다(아래 retention).

-- ───────────────────────── 에타 ─────────────────────────

-- 사람 = 서버 + 아이디 + 캐릭터. 아이디가 바뀌면 이 행의 user_id만 고쳐 기록을 잇는다.
create table if not exists eta_user (
  id             int generated always as identity primary key,
  server         smallint not null check (server in (1, 2)),   -- 1 하이아칸, 2 네냐플
  user_id        text     not null,
  character_code smallint not null,                            -- 0 루시안 … (원본 CharacterCode 그대로)
  first_seen     date     not null,
  last_seen      date     not null,
  unique (server, user_id, character_code)
);

-- 일별 스냅샷: 행 하나 16바이트 데이터(정렬 맞춤 순서 유지)
create table if not exists eta_snapshot (
  snap_date date     not null,
  user_ref  int      not null references eta_user(id) on delete cascade,
  essence   int      not null,
  rank      smallint not null,      -- 서버 내 순위
  level     smallint not null,
  primary key (snap_date, user_ref)
);
create index if not exists eta_snapshot_user_idx on eta_snapshot (user_ref, snap_date);

create table if not exists eta_collect_log (
  snap_date    date primary key,
  collected_at timestamptz not null default now(),
  source_updated_at timestamptz,
  row_count    int not null
);

create table if not exists eta_rename (
  server      smallint not null,
  old_id      text not null,
  new_id      text not null,
  detected_on date not null,
  user_ref    int references eta_user(id) on delete set null,
  primary key (server, old_id, new_id, detected_on)
);

-- 화면용 뷰: 날짜별 순위표 (에타 순위·진입/이탈·성장 추적이 이걸 읽는다)
create or replace view eta_ranking as
select s.snap_date,
       case u.server when 1 then '하이아칸' else '네냐플' end as server,
       s.rank, u.user_id, u.character_code, s.level, s.essence, u.id as user_ref
from eta_snapshot s
join eta_user u on u.id = s.user_ref;

-- 인구 통계: 날짜 × 서버 × 캐릭터 × 레벨 구간(1-20, 21-40, 41-60, 61-80, 81-90, 91-100)
create materialized view if not exists eta_population_daily as
select s.snap_date, u.server, u.character_code,
       width_bucket(s.level, array[1, 21, 41, 61, 81, 91]) as band,
       count(*)::int as cnt
from eta_snapshot s
join eta_user u on u.id = s.user_ref
group by 1, 2, 3, 4;
create unique index if not exists eta_population_daily_pk
  on eta_population_daily (snap_date, server, character_code, band);

-- 보관 기간 정리 + 집계 갱신 (수집 직후 한 번 호출)
create or replace function eta_after_collect(keep_days int default 183)
returns void language plpgsql security definer as $$
begin
  delete from eta_snapshot where snap_date < current_date - keep_days;
  delete from eta_user u
   where u.last_seen < current_date - keep_days
     and not exists (select 1 from eta_snapshot s where s.user_ref = u.id);
  refresh materialized view concurrently eta_population_daily;
end $$;

-- ───────────────────────── 정보 ─────────────────────────

create table if not exists patch_post (
  id         int primary key,
  title      text not null,
  kind       text,            -- live / test
  ver        text,
  posted_at  timestamptz,
  edited_at  timestamptz,
  patch_date date,
  html       text
);

create table if not exists game_event (
  id              int primary key,
  title           text not null,
  starts_on       date,
  ends_on         date,
  thumb_url       text,
  url             text
);

-- ───────────────────────── 게시판 (익명) ─────────────────────────

create table if not exists board_post (
  id              bigint generated always as identity primary key,
  board           text not null check (board in ('qna', 'gallery', 'notice')),
  category        text,
  title           text not null,
  content         text,
  images          text[] not null default '{}',
  coordi          jsonb,                 -- 코디 게시판: 아바타 시뮬레이터 상태
  nickname        text not null,         -- 자동 부여 별명
  author_key_hash text not null,         -- 브라우저 무작위 키의 해시 (본인 확인)
  ip_hash         text,                  -- 서버 비밀키로 만든 IP 해시, 90일 후 지움
  is_secret       boolean not null default false,
  answered        boolean not null default false,
  likes           int not null default 0,
  hidden          boolean not null default false,
  created_at      timestamptz not null default now()
);
create index if not exists board_post_list_idx on board_post (board, created_at desc) where not hidden;

create table if not exists board_comment (
  id              bigint generated always as identity primary key,
  post_id         bigint not null references board_post(id) on delete cascade,
  content         text not null,
  nickname        text not null,
  author_key_hash text not null,
  ip_hash         text,
  hidden          boolean not null default false,
  created_at      timestamptz not null default now()
);

create table if not exists board_block (
  ip_hash       text primary key,
  reason        text,
  blocked_until timestamptz
);

-- 공개용 뷰: 해시·숨김·비밀글 본문을 뺀다
create or replace view board_post_public as
select id, board, category, title,
       case when is_secret then null else content end as content,
       case when is_secret then '{}'::text[] else images end as images,
       coordi, nickname, is_secret, answered, likes, created_at,
       (select count(*) from board_comment c where c.post_id = p.id and not c.hidden)::int as comment_count
from board_post p
where not hidden;

-- ───────────────────────── 기타 ─────────────────────────

create table if not exists visit_daily (
  day   date primary key,
  count int not null default 0
);

create table if not exists sim_result (
  id         bigint generated always as identity primary key,
  sim        text not null,       -- encrypt, core, relic, enhance, siena, sienaaura, hammer, kit
  params     jsonb,
  outcome    jsonb,
  created_at timestamptz not null default now()
);

create table if not exists share_link (
  code       text primary key,
  kind       text not null,       -- avatar, damage …
  payload    jsonb not null,
  created_at timestamptz not null default now()
);

-- ───────────────────────── RLS ─────────────────────────
-- 읽기는 공개, 쓰기는 전부 Edge Function(service role)만.

alter table eta_user        enable row level security;
alter table eta_snapshot    enable row level security;
alter table eta_collect_log enable row level security;
alter table eta_rename      enable row level security;
alter table patch_post      enable row level security;
alter table game_event      enable row level security;
alter table board_post      enable row level security;
alter table board_comment   enable row level security;
alter table board_block     enable row level security;
alter table visit_daily     enable row level security;
alter table sim_result      enable row level security;
alter table share_link      enable row level security;

do $$
declare t text;
begin
  foreach t in array array['eta_user','eta_snapshot','eta_collect_log','eta_rename',
                           'patch_post','game_event','visit_daily','share_link']
  loop
    execute format('drop policy if exists public_read on %I', t);
    execute format('create policy public_read on %I for select using (true)', t);
  end loop;
end $$;
-- board_post / board_comment 원본 테이블은 정책 없음 = anon 직접 조회 불가.
-- 화면은 board_post_public 뷰(소유자 권한으로 실행)만 읽는다.
