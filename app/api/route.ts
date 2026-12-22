import { env } from "cloudflare:workers";
import { handler } from "../../lib/server.mjs";
export const dynamic = "force-dynamic";
export function POST(req: Request) {
  return handler(req, env);
}
export function GET(req: Request) {
  return handler(req, env);
}
