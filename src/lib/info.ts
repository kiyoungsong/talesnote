import { cacheLife, cacheTag } from "next/cache";
import { db, fetchAll } from "./supabase";

export type PatchKind = "정식" | "테스트" | "버전";
export type PatchItem = { id: number; t: string; k: PatchKind; d: string };
export type EventItem = { id: number; n: string; s: string | null; e: string | null; url: string | null; thumb: string | null };

const kindOf = (kind: string | null, ver: string | null): PatchKind => (kind === "test" ? "테스트" : ver ? "버전" : "정식");
const ymd = (iso: string | null) => (iso ? iso.slice(0, 10).replaceAll("-", ".") : "");

export async function getPatches(): Promise<PatchItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("info");
  const rows = await fetchAll<{ id: number; title: string; kind: string | null; ver: string | null; posted_at: string | null; patch_date: string | null }>((a, b) =>
    db().from("patch_post").select("id, title, kind, ver, posted_at, patch_date").order("posted_at", { ascending: false, nullsFirst: false }).range(a, b));
  return rows.map((r) => ({ id: r.id, t: r.title, k: kindOf(r.kind, r.ver), d: ymd(r.posted_at ?? r.patch_date) }));
}

/** 패치 본문 HTML. 스크립트·이벤트 속성은 지우고 보여줘요. */
export async function getPatchHtml(id: number) {
  "use cache";
  cacheLife("days");
  cacheTag("info");
  const { data, error } = await db().from("patch_post").select("html").eq("id", id).maybeSingle();
  if (error) throw error;
  return (data?.html ?? "")
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|iframe|object|embed)[^>]*\/?>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "$1=$2#$2");
}

export async function getEvents(): Promise<EventItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("info");
  const rows = await fetchAll<{ id: number; title: string; starts_on: string | null; ends_on: string | null; url: string | null; thumb_url: string | null }>((a, b) =>
    db().from("game_event").select("id, title, starts_on, ends_on, url, thumb_url").order("starts_on", { ascending: false }).range(a, b));
  return rows.map((r) => ({ id: r.id, n: r.title, s: r.starts_on, e: r.ends_on, url: r.url, thumb: r.thumb_url }));
}
