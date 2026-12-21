import { respond } from "@/lib/api";
import { getPatches } from "@/lib/info";

export async function GET() {
  return respond(getPatches);
}
