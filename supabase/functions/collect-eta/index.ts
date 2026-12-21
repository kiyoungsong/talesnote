/// <reference lib="dom" />
/// <reference lib="deno.ns" />
// 테일즈노트 에타 랭킹 수집기 (Supabase Edge Function, Deno)
//
// 넥슨 에타 랭킹(tales.nexon.com/Community/Ranking/EtaRank)을 서버별로 200명씩 끝까지 받아 저장해요.
// 넥슨 서버에 부담을 주지 않게 천천히(쪽마다 3초 이상 쉬며) 받고, 한 번에 다 못 받으면
// 받은 쪽(page)을 eta_staging 에 모아 두었다가 다음 예약 실행에서 이어 받아요. 다 모이면 eta_ingest()로 저장해요.
//
// 호출
//   POST /functions/v1/collect-eta            헤더 x-cron-secret 필요. 바로 202를 돌려주고 뒤에서 수집해요.
//   POST /functions/v1/collect-eta?wait=1     끝날 때까지 기다렸다가 결과를 돌려줘요.
//   POST /functions/v1/collect-eta?dry=1      저장하지 않고 첫 쪽 파싱 결과만 보여줘요(점검용).
//   POST /functions/v1/collect-eta?force=1    이미 저장된 날짜여도 처음부터 다시 받아요.
//
// 필요한 비밀값(Edge Functions › Secrets): CRON_SECRET
// SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY는 Supabase가 자동으로 넣어줘요.

import { createClient } from "npm:@supabase/supabase-js@2";
import { DOMParser } from "npm:linkedom@0.18";

const SERVERS = [
  { name: "하이아칸", sc: 7, no: 1 },
  { name: "네냐플", sc: 16, no: 2 },
];
// 넥슨 cc 값 순서 그대로 (cc=0 루시안 … cc=18 예프넨)
const CHARS = ["루시안", "보리스", "막시민", "시벨린", "조슈아", "란지에", "이자크", "밀라", "티치엘", "이스핀",
  "나야트레이", "아나이스", "클로에", "벤야", "이솔렛", "로아미니", "녹턴", "리체", "예프넨"];
const BY_LENGTH = [...CHARS].sort((a, b) => b.length - a.length);
const PAGE_SIZE = 200;
const MAX_PAGES = 80;
const BUDGET_MS = 100_000; // 한 번 실행에 쓰는 시간 (Edge Function 제한 150초보다 넉넉히 작게)

type Row = { s: number; id: string; c: number; r: number; l: number; e: number };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const jitter = (ms: number) => ms + Math.floor(Math.random() * ms * 0.5);
/** 칸에서 첫 번째 숫자만 (예: "1 ▲2" → 1, "47,784" → 47784) */
const digits = (t: string | null | undefined) => Number((t ?? "").match(/\d[\d,]*/)?.[0].replace(/,/g, "")) || 0;
const clean = (t: string | null | undefined) => (t ?? "").replace(/\s+/g, " ").trim();

// ───────────── 넥슨 요청 ─────────────
// 넥슨이 403(거절)을 돌려주면 우회하지 않고 이번 실행을 멈춰요. 받은 쪽까지는 남겨 두고, 다음 예약 실행에서 이어 받아요.
// 네트워크 오류·5xx(넥슨 쪽 일시 오류)만 잠깐 쉬고 다시 시도해요.
const HEADERS = {
  "User-Agent": "TalesNoteBot/1.0 (+https://github.com/kiyoungsong/talesnote)",
  Accept: "text/html",
  "Accept-Language": "ko-KR,ko;q=0.9",
};

class Refused extends Error {}

async function getHtml(url: string, deadline: number) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: HEADERS });
      if (res.ok) return await res.text();
      await res.body?.cancel();
      if (res.status === 403 || res.status === 429) {
        console.warn(`넥슨이 요청을 거절했어요 (HTTP ${res.status}) ${url}`);
        throw new Refused(String(res.status));
      }
      console.warn(`HTTP ${res.status} ${url}`);
    } catch (e) {
      if (e instanceof Refused) return null;
      console.warn(`요청 실패 ${url}: ${e}`);
    }
    const wait = jitter(3000 * (i + 1));
    if (Date.now() + wait > deadline) break;
    await sleep(wait);
  }
  return null;
}

// ───────────── 파싱 ─────────────
/** 캐릭터 칸에서 (캐릭터 코드, 아이디)를 뽑아요. 이미지 alt → 글자 앞부분 순서로 찾아요. */
export function parseCharCell(td: Element): { c: number; id: string } | null {
  const text = clean(td.textContent);
  for (const img of Array.from(td.querySelectorAll("img"))) {
    const alt = clean(img.getAttribute("alt"));
    const c = CHARS.indexOf(alt);
    if (c >= 0) {
      const id = clean(text.startsWith(alt) ? text.slice(alt.length) : text);
      if (id) return { c, id };
    }
  }
  for (const name of BY_LENGTH) {
    if (text.startsWith(name)) {
      const id = clean(text.slice(name.length));
      if (id) return { c: CHARS.indexOf(name), id };
    }
  }
  return null;
}

export function parsePage(html: string, server: number) {
  const doc = new DOMParser().parseFromString(html, "text/html") as unknown as Document;
  const rows: Row[] = [];
  const skipped: string[] = [];
  for (const tr of Array.from(doc.querySelectorAll("tr"))) {
    const tds = Array.from(tr.querySelectorAll("td"));
    if (tds.length < 4) continue;
    const r = digits(tds[0].textContent);
    const who = parseCharCell(tds[1]);
    const l = digits(tds[2].textContent);
    const e = digits(tds[3].textContent);
    if (!r || !who || !l) { skipped.push(clean(tr.textContent).slice(0, 80)); continue; }
    rows.push({ s: server, id: who.id, c: who.c, r, l, e });
  }
  const m = clean(doc.body?.textContent).match(/Last Update\s*:?\s*(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(?::\d{2})?)/i);
  const updated = m ? { date: m[1], at: `${m[1]}T${m[2].length === 5 ? m[2] + ":00" : m[2]}+09:00` } : null;
  return { rows, skipped, updated };
}

const pageUrl = (sc: number, page: number) =>
  `https://tales.nexon.com/Community/Ranking/EtaRank?sc=${sc}&cc=99&pagesize=${PAGE_SIZE}&page=${page}`;

// ───────────── 수집 ─────────────
async function collect(force: boolean) {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const started = Date.now();
  const deadline = started + BUDGET_MS;

  // 1) 넥슨 갱신 날짜 확인 → 이미 저장했으면 끝
  const firstHtml = await getHtml(pageUrl(SERVERS[0].sc, 1), deadline);
  if (!firstHtml) return { status: "refused", note: "넥슨이 요청을 거절했어요(403). 다음 예약 실행에서 다시 시도해요." };
  const first = parsePage(firstHtml, SERVERS[0].no);
  if (!first.updated) throw new Error("넥슨 페이지에서 'Last Update' 시각을 찾지 못했어요. 페이지 구조가 바뀌었을 수 있어요.");
  const snapDate = first.updated.date;

  const { data: done } = await db.from("eta_collect_log").select("row_count").eq("snap_date", snapDate).maybeSingle();
  if (done && !force) return { status: "skip", note: `${snapDate}은(는) 이미 저장했어요 (${done.row_count}명)` };

  // 지난 날짜 임시 기록은 지우고, force면 오늘 것도 처음부터
  await db.from("eta_staging").delete().lt("snap_date", snapDate);
  if (force) await db.from("eta_staging").delete().eq("snap_date", snapDate);

  const { data: staged0, error: se } = await db.from("eta_staging").select("server, page, last").eq("snap_date", snapDate);
  if (se) throw se;
  const staged = staged0 ?? [];

  // 2) 서버별로 이어 받기
  const progress: Record<string, string> = {};
  let complete = true;
  for (const sv of SERVERS) {
    const mine = staged.filter((x) => x.server === sv.no);
    if (mine.some((x) => x.last)) { progress[sv.name] = `완료 (${mine.length}쪽)`; continue; }
    let page = mine.length ? Math.max(...mine.map((x) => x.page)) + 1 : 1;
    let finished = false;
    while (page <= MAX_PAGES) {
      if (Date.now() > deadline) break;
      const html = sv === SERVERS[0] && page === 1 ? firstHtml : await getHtml(pageUrl(sv.sc, page), deadline);
      if (!html) break;
      const p = parsePage(html, sv.no);
      if (p.updated && p.updated.date !== snapDate) {
        // 받는 도중 넥슨이 갱신됨 → 처음부터
        await db.from("eta_staging").delete().eq("snap_date", snapDate);
        return { status: "restart", note: `받는 도중 넥슨 데이터가 갱신됐어요 (${snapDate} → ${p.updated.date}). 다음 실행에서 새로 받아요.` };
      }
      if (p.skipped.length) console.warn(`${sv.name} ${page}쪽: 읽지 못한 줄 ${p.skipped.length}개`, p.skipped.slice(0, 3));
      const last = p.rows.length < PAGE_SIZE;
      const { error } = await db.from("eta_staging").upsert({ snap_date: snapDate, server: sv.no, page, rows: p.rows, last });
      if (error) throw error;
      if (last) { finished = true; break; }
      page++;
      await sleep(jitter(3000));
    }
    progress[sv.name] = finished ? `완료 (${page}쪽)` : `${page - 1}쪽까지`;
    if (!finished) complete = false;
  }
  if (!complete) {
    return { status: "partial", snapDate, progress, note: "시간이 다 됐거나 넥슨이 거절해서 받은 데까지만 모아 뒀어요. 다음 예약 실행에서 이어 받아요.", seconds: Math.round((Date.now() - started) / 1000) };
  }

  // 3) 모인 쪽을 합쳐서 저장
  const { data: pages, error: pe } = await db.from("eta_staging").select("server, page, rows").eq("snap_date", snapDate).order("server").order("page");
  if (pe) throw pe;
  const all: Row[] = [];
  const perServer: Record<string, number> = {};
  for (const sv of SERVERS) {
    const list = (pages ?? []).filter((p) => p.server === sv.no);
    // 쪽이 빠짐없이 1, 2, 3 … 으로 이어지는지 확인
    if (list.some((p, i) => p.page !== i + 1)) {
      await db.from("eta_staging").delete().eq("snap_date", snapDate);
      throw new Error(`${sv.name} 쪽 번호가 이어지지 않아요. 처음부터 다시 받아요.`);
    }
    const rows = list.flatMap((p) => p.rows as Row[]);
    // 넥슨 전체 목록(cc=99)의 순위는 서버 순위예요. DB에는 기존 기록과 같게 "캐릭터 안 순위"로 바꿔 넣어요.
    const perChar = new Map<number, number>();
    for (const row of rows) {
      const n = (perChar.get(row.c) ?? 0) + 1;
      perChar.set(row.c, n);
      row.r = n;
    }
    perServer[sv.name] = rows.length;
    all.push(...rows);
  }

  // 너무 적게 받았으면 저장하지 않기 (부분 수집 방지)
  const { data: lastLog } = await db.from("eta_collect_log").select("snap_date, row_count").neq("snap_date", snapDate).order("snap_date", { ascending: false }).limit(1).maybeSingle();
  if (!all.length) throw new Error("한 명도 읽지 못했어요. 페이지 구조가 바뀌었을 수 있어요.");
  if (lastLog && all.length < lastLog.row_count * 0.8) {
    await db.from("eta_staging").delete().eq("snap_date", snapDate);
    throw new Error(`받은 인원(${all.length})이 지난번(${lastLog.snap_date}, ${lastLog.row_count}명)보다 너무 적어서 저장하지 않았어요.`);
  }

  const { data: n, error } = await db.rpc("eta_ingest", { p_date: snapDate, p_source: first.updated.at, p_rows: all });
  if (error) throw error;
  const { error: e2 } = await db.rpc("eta_after_collect", { keep_days: 183 });
  if (e2) throw e2;
  await db.from("eta_staging").delete().eq("snap_date", snapDate);

  return { status: "saved", snapDate, saved: n, perServer, seconds: Math.round((Date.now() - started) / 1000) };
}

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);

  if (url.searchParams.has("dry")) {
    const html = await getHtml(pageUrl(SERVERS[0].sc, 1), Date.now() + 60_000);
    if (!html) return Response.json({ error: "넥슨이 요청을 거절했어요(403). 잠시 뒤 다시 해 보세요." }, { status: 502 });
    const p = parsePage(html, SERVERS[0].no);
    return Response.json({ updated: p.updated, count: p.rows.length, first: p.rows.slice(0, 5), skipped: p.skipped.slice(0, 5), htmlBytes: html.length });
  }

  const job = collect(url.searchParams.has("force"))
    .then((r) => { console.log("에타 수집 결과", JSON.stringify(r)); return r; })
    .catch((e) => { console.error("에타 수집 실패", e?.message ?? e); return { status: "error", error: String(e?.message ?? e) }; });

  if (url.searchParams.has("wait")) return Response.json(await job);
  // pg_net은 몇 초만 기다리므로, 바로 응답하고 뒤에서 계속 수집해요
  // @ts-ignore: Supabase Edge Runtime 전역
  EdgeRuntime.waitUntil(job);
  return Response.json({ accepted: true }, { status: 202 });
});
