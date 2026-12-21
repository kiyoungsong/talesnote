import { respond } from "@/lib/api";
import { getUserHistory } from "@/lib/eta";

export async function GET(_req: Request, ctx: RouteContext<"/api/eta/user/[ref]">) {
  const { ref } = await ctx.params;
  return respond(() => getUserHistory(Number(ref) || 0));
}
