#!/usr/bin/env node
// 백업 폴더 → Supabase(Postgres) 가져오기. schema.sql을 먼저 적용한 빈 DB에 한 번 돌린다.
// 사용:
//   npm i pg
//   DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres" \
//     node import.mjs ./talesdb-backup [--keep-days 183] [--from 2026-08-12]
//
// 에타 랭킹:
//  - 최근 keep-days일(마지막 스냅샷 기준)만 넣는다.
//  - 2026-08-11 이전 파일은 서버 구분이 없는 예전 형식(캐릭터별 순위)이라 기본값으로 건너뛴다.
//    6개월 보관이면 2027년 2월 초에 어차피 보관 기간 밖으로 나간다. 원본 파일은 백업 폴더에 남는다.
//  - eta-renames.json(넥슨 캐릭터명 변경 내역으로 확인된 변경)으로 이름 바꾼 사람의 기록을 한 사람으로 잇는다.

import { readFile, access } from "node:fs/promises";
import { join } from "node:path";
import pg from "pg";

const args = process.argv.slice(2);
const DIR = args.find((a) => !a.startsWith("--")) || "./talesdb-backup";
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const KEEP_DAYS = Number(opt("keep-days", 183));
const FROM = opt("from", "2026-08-12");
const SERVER_CODE = { 하이아칸: 1, 네냐플: 2 };

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL 환경변수가 필요합니다 (Supabase › Project Settings › Database › Session pooler).");
  process.exit(1);
}

const readJson = async (rel) => JSON.parse(await readFile(join(DIR, rel), "utf8"));
const exists = (rel) => access(join(DIR, rel)).then(() => true, () => false);
const addDays = (d, n) => {
  const t = new Date(d + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};
const kst = (s) => (s ? `${s.replace(" ", "T")}:00+09:00` : null);

// ───────── 1. 에타 스냅샷을 메모리에서 사람 단위로 정리 ─────────
const index = await readJson("data/eta/ranking_index.json");
const allDates = Object.values(index).sort();
const last = allDates.at(-1);
const cutoff = addDays(last, -KEEP_DAYS);
const dates = allDates.filter((d) => d >= FROM && d > cutoff);
console.log(`에타: ${dates[0]} ~ ${last} (${dates.length}일), 보관 ${KEEP_DAYS}일`);

const renamesBySeen = new Map(); // 수집일 → [[server, old, new, nexonDate]]
if (await exists("data/eta/eta-renames.json")) {
  const rn = await readJson("data/eta/eta-renames.json");
  for (const [server, list] of Object.entries(rn.servers || {})) {
    for (const [oldId, newId, seen, nexon] of list) {
      if (!renamesBySeen.has(seen)) renamesBySeen.set(seen, []);
      renamesBySeen.get(seen).push([SERVER_CODE[server], oldId, newId, nexon]);
    }
  }
}

const people = []; // { id, server, userId, code, first, last }
const byKey = new Map(); // `${server}|${userId}|${code}` → person
const snap = { date: [], ref: [], essence: [], rank: [], level: [] };
const collectLog = [];
const renameRows = [];
let prevDate = "0000-00-00";

for (const d of dates) {
  // 지난 처리일 다음 날부터 오늘까지 확인된 이름 변경을 반영
  for (const [seen, list] of renamesBySeen) {
    if (seen <= prevDate || seen > d) continue;
    for (const [server, oldId, newId, nexon] of list) {
      for (const [key, person] of [...byKey]) {
        if (person.server !== server || person.userId !== oldId) continue;
        const newKey = `${server}|${newId}|${person.code}`;
        if (byKey.has(newKey)) continue; // 새 이름이 이미 다른 사람 → 잇지 않음
        byKey.delete(key);
        person.userId = newId;
        byKey.set(newKey, person);
        renameRows.push([server, oldId, newId, seen, person.id]);
      }
      if (!renameRows.some((r) => r[0] === server && r[1] === oldId && r[2] === newId && r[3] === seen)) {
        renameRows.push([server, oldId, newId, seen, null]);
      }
    }
  }

  const file = await readJson(`data/eta/ranking/${d}.json`);
  if (!file.Servers) {
    console.warn(`  ${d}: 예전 형식(서버 구분 없음)이라 건너뜀`);
    continue;
  }
  let count = 0;
  for (const [serverName, rows] of Object.entries(file.Servers)) {
    const server = SERVER_CODE[serverName];
    if (!server) continue;
    for (const r of rows) {
      const key = `${server}|${r.UserId}|${r.CharacterCode}`;
      let person = byKey.get(key);
      if (!person) {
        person = { id: people.length + 1, server, userId: r.UserId, code: r.CharacterCode, first: d, last: d };
        people.push(person);
        byKey.set(key, person);
      }
      person.last = d;
      snap.date.push(d);
      snap.ref.push(person.id);
      snap.essence.push(r.Essence);
      snap.rank.push(r.Rank);
      snap.level.push(r.Level);
      count += 1;
    }
  }
  collectLog.push([d, file.LastUpdate ? kst(file.LastUpdate.slice(0, 16)) : null, count]);
  prevDate = d;
}

// 최종 이름이 겹치면(드묾) 오래 안 보인 쪽 아이디 뒤에 #번호를 붙여 unique를 지킨다
const finalKeys = new Map();
for (const p of [...people].sort((a, b) => b.last.localeCompare(a.last))) {
  const k = `${p.server}|${p.userId}|${p.code}`;
  if (finalKeys.has(k)) p.userId = `${p.userId}#${p.id}`;
  finalKeys.set(`${p.server}|${p.userId}|${p.code}`, p);
}
console.log(`  사람 ${people.length.toLocaleString()}명, 스냅샷 ${snap.date.length.toLocaleString()}행, 이름 변경 ${renameRows.length}건`);

// ───────── 2. DB에 넣기 ─────────
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const CHUNK = 20000;
const slice = (arr, i) => arr.slice(i, i + CHUNK);

try {
  await client.query("begin");
  await client.query("truncate eta_snapshot, eta_rename, eta_collect_log, eta_user restart identity cascade");

  for (let i = 0; i < people.length; i += CHUNK) {
    const part = people.slice(i, i + CHUNK);
    await client.query(
      `insert into eta_user (id, server, user_id, character_code, first_seen, last_seen)
       overriding system value
       select * from unnest($1::int[], $2::smallint[], $3::text[], $4::smallint[], $5::date[], $6::date[])`,
      [part.map((p) => p.id), part.map((p) => p.server), part.map((p) => p.userId),
       part.map((p) => p.code), part.map((p) => p.first), part.map((p) => p.last)],
    );
  }
  await client.query(`select setval(pg_get_serial_sequence('eta_user','id'), (select coalesce(max(id),1) from eta_user))`);

  for (let i = 0; i < snap.date.length; i += CHUNK) {
    await client.query(
      `insert into eta_snapshot (snap_date, user_ref, essence, rank, level)
       select * from unnest($1::date[], $2::int[], $3::int[], $4::smallint[], $5::smallint[])`,
      [slice(snap.date, i), slice(snap.ref, i), slice(snap.essence, i), slice(snap.rank, i), slice(snap.level, i)],
    );
    process.stdout.write(`  스냅샷 ${Math.min(i + CHUNK, snap.date.length).toLocaleString()}행\r`);
  }
  process.stdout.write("\n");

  for (const [d, at, n] of collectLog) {
    await client.query(
      "insert into eta_collect_log (snap_date, source_updated_at, row_count) values ($1, $2, $3)", [d, at, n]);
  }
  for (const [server, oldId, newId, seen, ref] of renameRows) {
    await client.query(
      `insert into eta_rename (server, old_id, new_id, detected_on, user_ref) values ($1,$2,$3,$4,$5)
       on conflict do nothing`, [server, oldId, newId, seen, ref]);
  }

  // ───────── 3. 패치 안내 · 이벤트 ─────────
  if (await exists("data/patch/index.json")) {
    const pidx = await readJson("data/patch/index.json");
    let n = 0;
    for (const p of pidx.posts) {
      const rel = `data/patch/posts/${p.id}.json`;
      const html = (await exists(rel)) ? (await readJson(rel)).html : null;
      await client.query(
        `insert into patch_post (id, title, kind, ver, posted_at, edited_at, patch_date, html)
         values ($1,$2,$3,$4,$5,$6,$7,$8)
         on conflict (id) do update set title=excluded.title, kind=excluded.kind, ver=excluded.ver,
           posted_at=excluded.posted_at, edited_at=excluded.edited_at, patch_date=excluded.patch_date,
           html=coalesce(excluded.html, patch_post.html)`,
        [p.id, p.title, p.kind || null, p.ver || null, kst(p.posted), kst(p.edited), p.date || null, html]);
      n += 1;
    }
    console.log(`패치 안내 ${n}건`);
  }
  if (await exists("data/event/index.json")) {
    const eidx = await readJson("data/event/index.json");
    for (const e of eidx.events) {
      await client.query(
        `insert into game_event (id, title, starts_on, ends_on, thumb_url, url) values ($1,$2,$3,$4,$5,$6)
         on conflict (id) do update set title=excluded.title, starts_on=excluded.starts_on,
           ends_on=excluded.ends_on, thumb_url=excluded.thumb_url, url=excluded.url`,
        [e.id, e.title, e.start || null, e.end || null, e.thumb || null,
         e.url || `https://tales.nexon.com/News/Event/${e.id}`]);
    }
    console.log(`이벤트 ${eidx.events.length}건`);
  }

  await client.query("commit");
} catch (err) {
  await client.query("rollback");
  console.error("실패, 전부 되돌렸습니다:", err.message);
  process.exitCode = 1;
  await client.end();
  process.exit();
}

await client.query("refresh materialized view eta_population_daily");
const { rows } = await client.query(
  `select pg_size_pretty(pg_total_relation_size('eta_snapshot')) as snapshot,
          pg_size_pretty(pg_database_size(current_database())) as db`);
console.log(`완료 — eta_snapshot ${rows[0].snapshot}, DB 전체 ${rows[0].db}`);
await client.end();
