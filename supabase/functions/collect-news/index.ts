/// <reference lib="dom" />
/// <reference lib="deno.ns" />
// 테일즈노트 넥슨 소식 수집기 (Supabase Edge Function, Deno)
//
// 1) 업데이트(패치 안내) 목록 첫 쪽을 읽어 새 글·제목이 바뀐 글의 본문을 patch_post에 저장해요.
// 2) 이벤트 목록 첫 쪽을 읽어 game_event에 저장해요.
//
// 호출
//   POST /functions/v1/collect-news           헤더 x-cron-secret 필요. 바로 202를 돌려주고 뒤에서 수집해요.
//   POST /functions/v1/collect-news?dry=1     저장하지 않고 파싱 결과만 보여줘요(점검용).
//
// 필요한 비밀값: CRON_SECRET

import { createClient } from "npm:@supabase/supabase-js@2";
import { DOMParser } from "npm:linkedom@0.18";

const BASE = "https://tales.nexon.com";
const UA = "TalesNoteBot/1.0 (+https://github.com/kiyoungsong/talesnote)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clean = (t: string | null | undefined) => (t ?? "").replace(/\s+/g, " ").trim();

/** 넥슨이 403·429로 거절하면 우회하지 않고 이번 실행을 멈춰요(다음 예약 실행에서 다시). 일시 오류만 다시 시도해요. */
async function getHtml(url: string) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9", Accept: "text/html" } });
      if (res.ok) return await res.text();
      await res.body?.cancel();
      if (res.status === 403 || res.status === 429) throw new Error(`넥슨이 요청을 거절했어요 (HTTP ${res.status}): ${url}`);
      console.warn(`HTTP ${res.status} ${url}`);
    } catch (e) {
      if (String(e).includes("거절")) throw e;
      console.warn(`요청 실패 ${url}: ${e}`);
    }
    await sleep(3000 * (i + 1));
  }
  throw new Error(`넥슨 페이지를 받지 못했어요: ${url}`);
}
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html") as unknown as Document;

/** 링크를 감싸는 목록 한 줄(li/tr) 또는 가장 가까운 부모 */
function rowOf(a: Element) {
  return a.closest("li, tr") ?? a.parentElement ?? a;
}

/** "2026.12.21 PM 03:38" → ISO (한국 시간) */
export function kstTime(text: string) {
  const m = text.match(/(\d{4})[.-](\d{2})[.-](\d{2})(?:\s*(AM|PM|오전|오후)?\s*(\d{1,2}):(\d{2}))?/i);
  if (!m) return null;
  let h = Number(m[5] ?? 0);
  const ap = (m[4] ?? "").toUpperCase();
  if ((ap === "PM" || ap === "오후") && h < 12) h += 12;
  if ((ap === "AM" || ap === "오전") && h === 12) h = 0;
  return `${m[1]}-${m[2]}-${m[3]}T${String(h).padStart(2, "0")}:${m[6] ?? "00"}:00+09:00`;
}

/** 제목 속 "12/23(수)"를 실제 패치 날짜로. 12월에 올린 1월 패치는 다음 해로 봐요. */
export function patchDate(title: string, postedIso: string | null) {
  const m = title.match(/(\d{1,2})\/(\d{1,2})/);
  if (!m || !postedIso) return null;
  const py = Number(postedIso.slice(0, 4)), pm = Number(postedIso.slice(5, 7));
  const mm = Number(m[1]), dd = Number(m[2]);
  const y = pm === 12 && mm === 1 ? py + 1 : py;
  return `${y}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

/** 글 본문 영역 찾기: 알려진 이름 → 없으면 글자가 가장 많은 본문 후보 */
const BODY_SELECTORS = [".board_view .view_content", ".view_content", ".board_content", ".bbs_view .content", ".board_view", ".view_cont", ".article", "article"];
export function extractBody(html: string) {
  const doc = parse(html);
  for (const sel of BODY_SELECTORS) {
    const el = doc.querySelector(sel);
    if (el && clean(el.textContent).length > 30) return { html: el.innerHTML.trim(), via: sel };
  }
  let best: Element | null = null, score = 0;
  for (const el of Array.from(doc.querySelectorAll("div, section"))) {
    if (el.querySelector("nav, header, footer, form")) continue;
    const s = clean(el.textContent).length;
    if (s > score && s < 60000) { best = el; score = s; }
  }
  return best ? { html: best.innerHTML.trim(), via: "가장 긴 영역" } : { html: null, via: "못 찾음" };
}

async function readUpdates() {
  const doc = parse(await getHtml(`${BASE}/News/Update`));
  const seen = new Set<number>();
  const list: { id: number; title: string; posted: string | null }[] = [];
  for (const a of Array.from(doc.querySelectorAll('a[href*="/News/Update/"]'))) {
    const id = Number(a.getAttribute("href")?.match(/\/News\/Update\/(\d+)/)?.[1]);
    const title = clean(a.textContent);
    if (!id || !title || seen.has(id)) continue;
    seen.add(id);
    list.push({ id, title, posted: kstTime(clean(rowOf(a).textContent)) });
  }
  return list;
}

async function readEvents() {
  const doc = parse(await getHtml(`${BASE}/News/Event`));
  const seen = new Set<number>();
  const list: { id: number; title: string; starts_on: string | null; ends_on: string | null; thumb_url: string | null; url: string }[] = [];
  for (const a of Array.from(doc.querySelectorAll('a[href*="/News/Event/"]'))) {
    const href = a.getAttribute("href") ?? "";
    const id = Number(href.match(/\/News\/Event\/(\d+)/)?.[1]);
    if (!id || seen.has(id)) continue;
    const row = rowOf(a);
    const text = clean(row.textContent);
    const dates = [...text.matchAll(/(\d{4})[.-](\d{2})[.-](\d{2})/g)].map((m) => `${m[1]}-${m[2]}-${m[3]}`);
    const title = clean(row.querySelector("strong, .title, .tit, h3, h4")?.textContent) || clean(a.textContent) || text.slice(0, 80);
    if (!title) continue;
    seen.add(id);
    const img = row.querySelector("img")?.getAttribute("src") ?? null;
    list.push({
      id, title,
      starts_on: dates[0] ?? null, ends_on: dates[1] ?? dates[0] ?? null,
      thumb_url: img ? new URL(img, BASE).href : null,
      url: new URL(href, BASE).href,
    });
  }
  return list;
}

async function collect() {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const out: Record<string, unknown> = {};

  // 업데이트
  const updates = await readUpdates();
  if (!updates.length) throw new Error("업데이트 목록을 읽지 못했어요. 페이지 구조가 바뀌었을 수 있어요.");
  const { data: have } = await db.from("patch_post").select("id, title, html").in("id", updates.map((u) => u.id));
  const known = new Map((have ?? []).map((r) => [r.id, r]));
  let added = 0, changed = 0;
  for (const u of updates) {
    const old = known.get(u.id);
    if (old && old.title === u.title && old.html) continue;
    const body = extractBody(await getHtml(`${BASE}/News/Update/${u.id}`));
    const { error } = await db.from("patch_post").upsert({
      id: u.id, title: u.title,
      kind: u.title.includes("테스트") ? "test" : "live",
      ver: /버전|클라이언트/.test(u.title) ? "client" : null,
      posted_at: old ? undefined : u.posted,
      edited_at: old ? new Date().toISOString() : null,
      patch_date: patchDate(u.title, u.posted),
      html: body.html,
    });
    if (error) throw error;
    old ? changed++ : added++;
    await sleep(3000);
  }
  out.updates = { listed: updates.length, added, changed };

  // 이벤트 (실패해도 업데이트 결과는 남겨요)
  try {
    const events = await readEvents();
    if (events.length) {
      const { error } = await db.from("game_event").upsert(events);
      if (error) throw error;
    }
    out.events = { saved: events.length };
  } catch (e) {
    out.events = { error: String((e as Error)?.message ?? e) };
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);

  if (url.searchParams.has("dry")) {
    const updates = await readUpdates().catch((e) => ({ error: String(e?.message ?? e) }));
    const events = await readEvents().catch((e) => ({ error: String(e?.message ?? e) }));
    const firstId = Array.isArray(updates) ? updates[0]?.id : null;
    const body = firstId ? extractBody(await getHtml(`${BASE}/News/Update/${firstId}`)) : null;
    return Response.json({
      updates: Array.isArray(updates) ? updates.slice(0, 5) : updates,
      body: body && { via: body.via, length: body.html?.length ?? 0, preview: body.html?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 200) },
      events: Array.isArray(events) ? events.slice(0, 5) : events,
    });
  }

  const job = collect()
    .then((r) => console.log("소식 수집 결과", JSON.stringify(r)))
    .catch((e) => console.error("소식 수집 실패", e?.message ?? e));
  if (url.searchParams.has("wait")) { await job; return Response.json({ ok: true, note: "결과는 Logs 탭에서 볼 수 있어요" }); }
  // @ts-ignore: Supabase Edge Runtime 전역
  EdgeRuntime.waitUntil(job);
  return Response.json({ accepted: true }, { status: 202 });
});
