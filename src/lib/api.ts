import { hasDb } from "./supabase";

/** API 응답 공통 처리: DB 설정이 없으면 { nodb: true }, 실패하면 500 */
export async function respond<T>(fn: () => Promise<T>) {
  if (!hasDb) return Response.json({ nodb: true });
  try {
    return Response.json(await fn());
  } catch (e) {
    console.error(e);
    return Response.json({ error: "데이터를 불러오지 못했어요" }, { status: 500 });
  }
}
