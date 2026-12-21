import { respond } from "@/lib/api";
import { getPatchHtml } from "@/lib/info";

export async function GET(_req: Request, ctx: RouteContext<"/api/info/patch/[id]">) {
  const { id } = await ctx.params;
  return respond(async () => ({ html: await getPatchHtml(Number(id) || 0) }));
}
