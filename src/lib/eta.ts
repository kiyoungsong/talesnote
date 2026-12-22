import { cacheLife, cacheTag } from "next/cache";
import { db, fetchAll } from "./supabase";
import { charCode, charName } from "./chars";

/**
 * 에타 데이터 조회. 모두 서버에서만 실행되고, 결과는 1시간 캐시합니다.
 * 순위는 하루 한 번(아침) 바뀌므로 수집기가 끝나면 revalidateTag("eta")로 바로 갱신할 수 있어요.
 */

export type ServerName = "하이아칸" | "네냐플" | "통합";
export type Cmp = "어제" | "1주 전" | "1달 전";
export type RankRow = { ref: number; rank: number; id: string; ch: string; lv: number; ess: number; gain: number | null; move: number | null };

const SERVER_NO = { 하이아칸: 1, 네냐플: 2 } as const;
const DAY = 864e5;
const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);

function cached() {
  cacheLife("hours");
  cacheTag("eta");
}

/** 수집된 날짜 목록 (최신순) */
export async function getDates(): Promise<string[]> {
  "use cache";
  cached();
  const rows = await fetchAll<{ snap_date: string }>((a, b) =>
    db().from("eta_collect_log").select("snap_date").order("snap_date", { ascending: false }).range(a, b));
  return rows.map((r) => r.snap_date);
}

/** 기준 날짜와 같거나 그보다 이전인 가장 가까운 수집일 */
function nearest(dates: string[], target: string) {
  return dates.find((d) => d <= target) ?? null;
}

function compareDate(dates: string[], date: string, cmp: Cmp) {
  if (cmp === "어제") return dates[dates.indexOf(date) + 1] ?? null;
  return nearest(dates, addDays(date, cmp === "1주 전" ? -7 : -30));
}

type RankKey = "server_rank" | "total_rank" | "char_rank";

/** 특정 날짜의 사람들 이전 기록 (정수·순위) */
async function prevOf(date: string | null, refs: number[], key: RankKey) {
  const map = new Map<number, { essence: number; rank: number }>();
  if (!date || !refs.length) return map;
  const { data, error } = await db().from("eta_ranking_v2").select(`user_ref, essence, ${key}`).eq("snap_date", date).in("user_ref", refs);
  if (error) throw error;
  for (const r of (data ?? []) as unknown as Record<string, number>[]) map.set(r.user_ref, { essence: r.essence, rank: r[key] });
  return map;
}

type RankQuery = { server: ServerName; date?: string; cmp: Cmp; ch: string; q: string; page: number; per?: number };

export async function getRankPage({ server, date, cmp, ch, q, page, per = 20 }: RankQuery) {
  "use cache";
  cached();
  const dates = await getDates();
  const d = date && dates.includes(date) ? date : dates[0];
  if (!d) return { date: null, dates, cmpDate: null, total: 0, serverTotal: 0, rows: [] as RankRow[] };

  // 순위 기준: 캐릭터를 고르면 캐릭터 안 순위, 아니면 서버 순위(통합이면 전체 순위)
  const key: RankKey = ch !== "전체" ? "char_rank" : server === "통합" ? "total_rank" : "server_rank";
  let query = db().from("eta_ranking_v2")
    .select("user_ref, server_rank, total_rank, char_rank, user_id, character_code, level, essence", { count: "exact" })
    .eq("snap_date", d);
  if (server !== "통합") query = query.eq("server", server);
  if (ch !== "전체" && charCode(ch) >= 0) query = query.eq("character_code", charCode(ch));
  if (q.trim()) query = query.ilike("user_id", `%${q.trim().replace(/[%_\\]/g, (m) => "\\" + m)}%`);
  query = query.order(key).order("user_ref");

  const from = (Math.max(1, page) - 1) * per;
  const { data, count, error } = await query.range(from, from + per - 1);
  if (error) throw error;
  const list = (data ?? []) as { user_ref: number; server_rank: number; total_rank: number; char_rank: number; user_id: string; character_code: number; level: number; essence: number }[];

  let serverTotal = count ?? 0;
  if (ch !== "전체" || q.trim()) {
    let t = db().from("eta_ranking").select("user_ref", { count: "exact", head: true }).eq("snap_date", d);
    if (server !== "통합") t = t.eq("server", server);
    serverTotal = (await t).count ?? serverTotal;
  }

  const cmpDate = compareDate(dates, d, cmp);
  const prev = await prevOf(cmpDate, list.map((r) => r.user_ref), key);
  const rows: RankRow[] = list.map((r) => {
    const p = prev.get(r.user_ref);
    return {
      ref: r.user_ref,
      rank: r[key],
      id: r.user_id,
      ch: charName(r.character_code),
      lv: r.level,
      ess: r.essence,
      gain: p ? r.essence - p.essence : null,
      move: p ? p.rank - r[key] : null,
    };
  });
  return { date: d, dates: dates.slice(0, 60), cmpDate, total: count ?? 0, serverTotal, rows };
}

/** 한 사람의 최근 기록 (그래프용) */
export async function getUserHistory(ref: number, days = 30) {
  "use cache";
  cached();
  const dates = await getDates();
  if (!dates[0]) return [];
  const { data, error } = await db().from("eta_snapshot").select("snap_date, essence, rank, level")
    .eq("user_ref", ref).gte("snap_date", addDays(dates[0], -days)).order("snap_date");
  if (error) throw error;
  return (data ?? []).map((r) => ({ d: r.snap_date, ess: r.essence, rank: r.rank, lv: r.level }));
}

/** 서버별 인원 요약: 최신, 하루 전, 일주일 전 */
export async function getPopulationSummary() {
  "use cache";
  cached();
  const dates = await getDates();
  const d0 = dates[0], d1 = dates[1], d7 = d0 ? nearest(dates, addDays(d0, -7)) : null;
  const pick = [d0, d1, d7].filter(Boolean) as string[];
  if (!pick.length) return null;
  const rows = await fetchAll<{ snap_date: string; server: number; cnt: number }>((a, b) =>
    db().from("eta_population_daily").select("snap_date, server, cnt").in("snap_date", pick).range(a, b));
  const sum = (d: string | null | undefined, s?: number) =>
    d ? rows.filter((r) => r.snap_date === d && (s === undefined || r.server === s)).reduce((a, r) => a + r.cnt, 0) : 0;
  const one = (s?: number) => ({ now: sum(d0, s), day: sum(d0, s) - sum(d1, s), week: d7 ? sum(d0, s) - sum(d7, s) : 0 });
  const log = await db().from("eta_collect_log").select("collected_at").eq("snap_date", d0).maybeSingle();
  return { date: d0, collectedAt: log.data?.collected_at ?? null, all: one(), hai: one(1), nen: one(2) };
}

/** 성장 추적: 아이디 목록의 두 날짜 비교 */
export async function getWatch(server: "하이아칸" | "네냐플", ids: string[], fromDate: string, toDate: string, days?: number) {
  "use cache";
  cached();
  const dates = await getDates();
  if (days && dates[0]) { toDate = dates[0]; fromDate = addDays(dates[0], -days); }
  const to = nearest(dates, toDate) ?? dates[0];
  const from = nearest(dates, fromDate) ?? dates.at(-1);  // 보관 기간보다 앞이면 가장 오래된 날
  if (!to || !from || !ids.length) return { from, to, rows: [] };
  const { data, error } = await db().from("eta_ranking_v2").select("snap_date, user_id, character_code, level, essence, rank:server_rank")
    .eq("server", server).in("user_id", ids.slice(0, 200)).in("snap_date", [from, to]);
  if (error) throw error;
  const rows = ids.map((id) => {
    const a = data?.find((r) => r.user_id === id && r.snap_date === from);
    const b = data?.find((r) => r.user_id === id && r.snap_date === to);
    const x = b ?? a;
    return {
      id,
      ch: x ? charName(x.character_code) : null,
      lv0: a?.level ?? null, lv1: b?.level ?? null,
      e0: a?.essence ?? null, e1: b?.essence ?? null,
      r0: a?.rank ?? null, r1: b?.rank ?? null,
    };
  });
  return { from, to, rows };
}

/** 인구 추이: 캐릭터별 날짜별 인원 (기간이 길면 날짜를 골고루 60개만 뽑아요) */
export async function getPopulation(server: ServerName, band: number | null, days: number) {
  "use cache";
  cached();
  const dates = await getDates();
  if (!dates[0]) return { dates: [], series: {} as Record<string, number[]> };
  const inRange = dates.filter((d) => d >= addDays(dates[0], -days)).reverse();
  const step = Math.max(1, Math.ceil(inRange.length / 60));
  const sample = inRange.filter((_, i) => i % step === 0 || i === inRange.length - 1);

  const rows = await fetchAll<{ snap_date: string; character_code: number; cnt: number }>((a, b) => {
    let q = db().from("eta_population_daily").select("snap_date, character_code, cnt").in("snap_date", sample);
    if (server !== "통합") q = q.eq("server", SERVER_NO[server]);
    if (band) q = q.eq("band", band);
    return q.range(a, b);
  });
  const idx = new Map(sample.map((d, i) => [d, i]));
  const series: Record<string, number[]> = {};
  for (const r of rows) {
    const name = charName(r.character_code);
    (series[name] ??= Array(sample.length).fill(0))[idx.get(r.snap_date)!] += r.cnt;
  }
  return { dates: sample, series };
}

export type MoveRow = { ref: number; id: string; ch: string; lv: number; ess: number; rank: number };

/** 진입·이탈: 기준 날짜와 직전 수집일 비교 (eta_moves 함수) */
export async function getMoves(date?: string) {
  "use cache";
  cached();
  const dates = await getDates();
  const d = date && dates.includes(date) ? date : dates[0];
  if (!d) return { date: null, prev: null, dates, rows: [] as (MoveRow & { kind: "in" | "out"; server: string })[] };
  const rows = await fetchAll<{ kind: "in" | "out"; server: string; user_ref: number; user_id: string; character_code: number; level: number; essence: number; server_rank: number }>((a, b) =>
    db().rpc("eta_moves", { p_date: d }).range(a, b));
  return {
    date: d,
    prev: dates[dates.indexOf(d) + 1] ?? null,
    dates: dates.slice(0, 60),
    rows: rows.map((r) => ({ kind: r.kind, server: r.server, ref: r.user_ref, id: r.user_id, ch: charName(r.character_code), lv: r.level, ess: r.essence, rank: r.server_rank })),
  };
}

/** 에타 돌파: 기간 안에 p_level 을 넘은 사람 (eta_breakthrough 함수) */
export async function getBreakthrough(level: number, days: number) {
  "use cache";
  cached();
  const dates = await getDates();
  if (!dates[0]) return { from: null, to: null, rows: [] };
  const to = dates[0];
  const from = nearest(dates, addDays(to, -days)) ?? dates.at(-1)!;
  const rows = await fetchAll<{ crossed_on: string; server: string; user_ref: number; user_id: string; character_code: number; level: number; essence: number }>((a, b) =>
    db().rpc("eta_breakthrough", { p_from: from, p_to: to, p_level: level }).range(a, b));
  return {
    from, to,
    rows: rows.map((r) => ({ d: r.crossed_on, server: r.server, ref: r.user_ref, id: r.user_id, ch: charName(r.character_code), lv: r.level, ess: r.essence })),
  };
}
