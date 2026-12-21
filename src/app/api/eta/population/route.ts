import type { NextRequest } from "next/server";
import { respond } from "@/lib/api";
import { getPopulation, type ServerName } from "@/lib/eta";

const BANDS: Record<string, number> = { "1-20": 1, "21-40": 2, "41-60": 3, "61-80": 4, "81-90": 5, "91-100": 6 };
const DAYS: Record<string, number> = { "1주일": 7, "1개월": 30, "3개월": 90, "6개월": 183 };

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const server = (["하이아칸", "네냐플", "통합"].includes(p.get("server") ?? "") ? p.get("server") : "통합") as ServerName;
  return respond(() => getPopulation(server, BANDS[p.get("band") ?? ""] ?? null, DAYS[p.get("per") ?? ""] ?? 90));
}
