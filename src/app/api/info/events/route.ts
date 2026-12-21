import { respond } from "@/lib/api";
import { getEvents } from "@/lib/info";

export async function GET() {
  return respond(getEvents);
}
