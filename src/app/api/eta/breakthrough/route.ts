import type { NextRequest } from "next/server";
import { respond } from "@/lib/api";
import { getBreakthrough } from "@/lib/eta";

const LEVELS = [21, 41, 61, 81, 91];
const DAYS: Record<string, number> = { "1주일": 7, "1개월": 30, "3개월": 90, 전체: 400 };

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const level = LEVELS.includes(Number(p.get("level"))) ? Number(p.get("level")) : 81;
  return respond(() => getBreakthrough(level, DAYS[p.get("per") ?? ""] ?? 30));
}
