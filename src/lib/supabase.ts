import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** 환경변수가 없으면(로컬에서 .env.local 없이 실행 등) 가짜 데이터로 화면을 그립니다. */
export const hasDb = Boolean(url && key);

let client: SupabaseClient | null = null;

/** 읽기 전용 클라이언트. 쓰기 권한은 DB(RLS)에서 막혀 있어요. */
export function db() {
  if (!url || !key) throw new Error("Supabase 환경변수가 없어요");
  client ??= createClient(url, key, { auth: { persistSession: false } });
  return client;
}

/** Supabase 요청은 한 번에 최대 1,000행이라, 그보다 많으면 나눠서 받습니다. */
export async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>, step = 1000) {
  const out: T[] = [];
  for (let from = 0; ; from += step) {
    const { data, error } = await build(from, from + step - 1);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < step) break;
  }
  return out;
}
