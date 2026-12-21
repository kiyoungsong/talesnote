import type { NextRequest } from "next/server";
import { respond } from "@/lib/api";
import { getWatch } from "@/lib/eta";

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const server = p.get("server") === "네냐플" ? "네냐플" : "하이아칸";
  const ids = [...new Set((p.get("ids") ?? "").split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 200);
  const days = Number(p.get("days"));
  return respond(() => getWatch(server, ids, p.get("from") ?? "", p.get("to") ?? "9999-12-31", days > 0 ? Math.min(days, 400) : undefined));
}
