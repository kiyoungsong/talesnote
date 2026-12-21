import type { NextRequest } from "next/server";
import { respond } from "@/lib/api";
import { getRankPage, type Cmp, type ServerName } from "@/lib/eta";

const SERVERS = ["하이아칸", "네냐플", "통합"];
const CMPS = ["어제", "1주 전", "1달 전"];

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const server = (SERVERS.includes(p.get("server") ?? "") ? p.get("server") : "하이아칸") as ServerName;
  const cmp = (CMPS.includes(p.get("cmp") ?? "") ? p.get("cmp") : "어제") as Cmp;
  return respond(() => getRankPage({
    server, cmp,
    date: p.get("date") ?? undefined,
    ch: p.get("ch") ?? "전체",
    q: (p.get("q") ?? "").slice(0, 40),
    page: Math.min(1000, Math.max(1, Number(p.get("page")) || 1)),
  }));
}
