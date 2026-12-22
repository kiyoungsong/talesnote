import type { NextRequest } from "next/server";
import { respond } from "@/lib/api";
import { getMoves } from "@/lib/eta";

export async function GET(req: NextRequest) {
  return respond(() => getMoves(req.nextUrl.searchParams.get("date") ?? undefined));
}
