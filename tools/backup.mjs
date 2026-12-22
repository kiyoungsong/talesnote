#!/usr/bin/env node
// 테일즈DB 공개 데이터 백업 — 2026-12-31 서비스 종료 전에 한 번(또는 매일) 돌린다.
// 사용: node backup.mjs [저장 폴더=./talesdb-backup]
// Node 18 이상. 외부 패키지 없음. 이미 받은 파일은 건너뛰므로 중간에 끊겨도 다시 돌리면 이어서 받는다.
// 예외: 매일 바뀌는 파일(LIVE)은 매번 새로 받는다.

import { mkdir, writeFile, access, stat } from "node:fs/promises";
import { dirname, join } from "node:path";

const BASE = process.env.TALESDB_BASE || "https://talesdb.xyz";
const OUT = process.argv[2] || "./talesdb-backup";
const CONCURRENCY = 4;
const UA = "talesdb-backup/1.0 (personal archive before shutdown)";

// 매번 새로 받는 파일 (내용이 매일 바뀜)
const LIVE = [
  "/data/eta/ranking_index.json",
  "/data/eta/eta_meta.json",
  "/data/eta/eta_ranking.json",
  "/data/eta/eta-renames.json",
  "/data/eta/eta-moves.json",
  "/data/eta/eta-people.json",
  "/data/eta/eta-population.json",
  "/data/eta/eta-lapis-ids.json",
  "/data/eta/eta-history/index.json",
  "/data/patch/index.json",
  "/data/event/index.json",
  "/data/sheets/version.json",
  "/data/sheets/labels.json",
  "/data/sheets/sim-stats.json",
  // 테일즈DB 게시판 글·외치기는 다른 사람이 쓴 내용이라 받지 않아요.
];

// 한 번만 받으면 되는 파일
const STATIC = [
  ...["equipment", "ability", "avatar", "weapon", "costume", "hair", "bonus"].map((s) => `/data/sheets/${s}.csv`),
  ...["skills", "skill-info", "mastery-info", "buffs", "monsters", "eta_info", "route-meta"].map((s) => `/assets/${s}.json`),
  // 소울 링크·주간 시드·전투/경험치/레어 버프 표와 계산기 공식은 앱 코드 안에 들어 있어요
  "/assets/app.js",
  "/assets/app.css",
];

const exists = (p) => access(p).then(() => true, () => false);

function localPath(urlPath) {
  // /api/boards/qna/posts → api/boards/qna/posts.json
  let p = urlPath.replace(/^\//, "");
  if (!/\.[a-z]+$/i.test(p)) p += ".json";
  return join(OUT, p);
}

async function fetchText(urlPath, tries = 4) {
  for (let i = 1; i <= tries; i += 1) {
    try {
      const res = await fetch(BASE + urlPath, { headers: { "user-agent": UA } });
      const text = await res.text();
      // 없는 경로는 404 + SPA HTML로 온다
      if (!res.ok || text.trimStart().toLowerCase().startsWith("<!doctype")) {
        throw new Error(`HTTP ${res.status}${res.ok ? " (HTML)" : ""}`);
      }
      return text;
    } catch (err) {
      if (i === tries) throw err;
      await new Promise((r) => setTimeout(r, 800 * i));
    }
  }
}

const stats = { ok: 0, skipped: 0, failed: [] };

async function save(urlPath, { force = false } = {}) {
  const file = localPath(urlPath);
  if (!force && (await exists(file)) && (await stat(file)).size > 0) {
    stats.skipped += 1;
    return;
  }
  try {
    const text = await fetchText(urlPath);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, text);
    stats.ok += 1;
  } catch (err) {
    stats.failed.push(`${urlPath} — ${err.message}`);
  }
}

async function pool(items, fn) {
  let next = 0;
  let done = 0;
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (next < items.length) {
      const item = items[next++];
      await fn(item);
      done += 1;
      if (done % 50 === 0 || done === items.length) process.stdout.write(`  ${done}/${items.length}\r`);
    }
  });
  await Promise.all(workers);
  process.stdout.write("\n");
}

async function readJson(urlPath) {
  const { readFile } = await import("node:fs/promises");
  return JSON.parse(await readFile(localPath(urlPath), "utf8"));
}

console.log(`저장 위치: ${OUT}`);

console.log("1/4 목록·집계 파일");
await pool(LIVE, (p) => save(p, { force: true }));

console.log("2/4 정적 데이터 (CSV·마스터 JSON)");
await pool(STATIC, (p) => save(p));

console.log("3/4 에타 랭킹 일별 스냅샷");
const index = await readJson("/data/eta/ranking_index.json");
const dates = Object.values(index);
// 가장 최근 날짜는 당일 갱신될 수 있으니 매번 새로 받는다
const latest = dates.at(-1);
await pool(dates, (d) => save(`/data/eta/ranking/${d}.json`, { force: d === latest }));

console.log("4/4 패치 안내 본문");
const patch = await readJson("/data/patch/index.json");
await pool(patch.posts.map((p) => p.id), (id) => save(`/data/patch/posts/${id}.json`));

console.log(`\n받음 ${stats.ok} · 이미 있음 ${stats.skipped} · 실패 ${stats.failed.length}`);
if (stats.failed.length) {
  console.log("실패 목록 (다시 돌리면 실패한 것만 다시 받습니다):");
  for (const f of stats.failed) console.log("  " + f);
  process.exitCode = 1;
}
