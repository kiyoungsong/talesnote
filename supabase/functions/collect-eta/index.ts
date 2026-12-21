/// <reference lib="dom" />
/// <reference lib="deno.ns" />
// 테일즈노트 에타 랭킹 수집기 (Supabase Edge Function, Deno)
//
// 넥슨 에타 랭킹(tales.nexon.com/Community/Ranking/EtaRank)을 서버별로 200명씩 끝까지 받아
// eta_ingest()로 한 번에 저장하고, eta_after_collect()로 오래된 기록 정리·인구 통계 갱신까지 합니다.
//
// 호출
//   POST /functions/v1/collect-eta            헤더 x-cron-secret 필요. 바로 202를 돌려주고 뒤에서 수집해요.
//   POST /functions/v1/collect-eta?dry=1      저장하지 않고 첫 페이지 파싱 결과만 보여줘요(점검용).
//   POST /functions/v1/collect-eta?force=1    이미 받은 날짜여도 다시 받아요.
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
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

type Row = { s: number; id: string; c: number; r: number; l: number; e: number };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** 칸에서 첫 번째 숫자만 (예: "1 ▲2" → 1, "47,784" → 47784) */
const digits = (t: string | null | undefined) => Number((t ?? "").match(/\d[\d,]*/)?.[0].replace(/,/g, "")) || 0;
const clean = (t: string | null | undefined) => (t ?? "").replace(/\s+/g, " ").trim();

async function getHtml(url: string) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9", Accept: "text/html" } });
      if (res.ok) return await res.text();
      console.warn(`HTTP ${res.status} ${url}`);
    } catch (e) {
      console.warn(`요청 실패 ${url}: ${e}`);
    }
    await sleep(1500 * (i + 1));
  }
  throw new Error(`넥슨 페이지를 받지 못했어요: ${url}`);
}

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

async function collect(force: boolean) {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const started = Date.now();

  // 1) 넥슨 갱신 시각 확인 → 이미 받은 날이면 건너뛰기
  const first = parsePage(await getHtml(pageUrl(SERVERS[0].sc, 1)), SERVERS[0].no);
  if (!first.updated) throw new Error("넥슨 페이지에서 'Last Update' 시각을 찾지 못했어요. 페이지 구조가 바뀌었을 수 있어요.");
  const snapDate = first.updated.date;
  const { data: done } = await db.from("eta_collect_log").select("snap_date, row_count").eq("snap_date", snapDate).maybeSingle();
  if (done && !force) return { skipped: true, reason: `${snapDate}은(는) 이미 받았어요 (${done.row_count}명)` };

  // 2) 서버별로 끝까지 받기
  const all: Row[] = [];
  const perServer: Record<string, number> = {};
  for (const sv of SERVERS) {
    let got = 0;
    for (let page = 1; page <= MAX_PAGES; page++) {
      const parsed = sv === SERVERS[0] && page === 1 ? first : parsePage(await getHtml(pageUrl(sv.sc, page)), sv.no);
      if (parsed.updated && parsed.updated.date !== snapDate) throw new Error(`수집 도중 넥슨 데이터가 갱신됐어요 (${snapDate} → ${parsed.updated.date}). 다시 실행해 주세요.`);
      if (parsed.skipped.length) console.warn(`${sv.name} ${page}쪽: 읽지 못한 줄 ${parsed.skipped.length}개`, parsed.skipped.slice(0, 3));
      all.push(...parsed.rows);
      got += parsed.rows.length;
      if (parsed.rows.length < PAGE_SIZE) break;
      await sleep(400);
    }
    // 넥슨 전체 목록(cc=99)의 순위는 서버 순위예요. DB에는 기존 기록과 같게 "캐릭터 안 순위"로 바꿔 넣어요.
    const perChar = new Map<number, number>();
    for (const row of all.slice(all.length - got)) {
      const n = (perChar.get(row.c) ?? 0) + 1;
      perChar.set(row.c, n);
      row.r = n;
    }
    perServer[sv.name] = got;
  }

  // 3) 너무 적게 받았으면 저장하지 않기 (부분 수집 방지)
  const { data: last } = await db.from("eta_collect_log").select("snap_date, row_count").order("snap_date", { ascending: false }).limit(1).maybeSingle();
  if (last && all.length < last.row_count * 0.8) {
    throw new Error(`받은 인원(${all.length})이 지난번(${last.snap_date}, ${last.row_count}명)보다 너무 적어서 저장하지 않았어요.`);
  }
  if (!all.length) throw new Error("한 명도 읽지 못했어요. 페이지 구조가 바뀌었을 수 있어요.");

  // 4) 저장 + 정리
  const { data: n, error } = await db.rpc("eta_ingest", { p_date: snapDate, p_source: first.updated.at, p_rows: all });
  if (error) throw error;
  const { error: e2 } = await db.rpc("eta_after_collect", { keep_days: 183 });
  if (e2) throw e2;

  return { snapDate, saved: n, perServer, seconds: Math.round((Date.now() - started) / 1000) };
}

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);

  if (url.searchParams.has("dry")) {
    const html = await getHtml(pageUrl(SERVERS[0].sc, 1));
    const p = parsePage(html, SERVERS[0].no);
    return Response.json({ updated: p.updated, count: p.rows.length, first: p.rows.slice(0, 5), skipped: p.skipped.slice(0, 5), htmlBytes: html.length });
  }

  const job = collect(url.searchParams.has("force"))
    .then((r) => console.log("에타 수집 결과", JSON.stringify(r)))
    .catch((e) => console.error("에타 수집 실패", e?.message ?? e));

  if (url.searchParams.has("wait")) { await job; return Response.json({ ok: true, note: "결과는 Logs 탭에서 볼 수 있어요" }); }
  // pg_net은 몇 초만 기다리므로, 바로 응답하고 뒤에서 계속 수집해요
  // @ts-ignore: Supabase Edge Runtime 전역
  EdgeRuntime.waitUntil(job);
  return Response.json({ accepted: true }, { status: 202 });
});
