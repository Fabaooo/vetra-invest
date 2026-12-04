import { handleHistory } from "@/lib/market/service";

export const dynamic = "force-dynamic";

/** GET /api/history?id=bitcoin&currency=BRL&period=24h|7d|30d|1y&mode=live|demo */
export async function GET(req: Request) {
  const r = await handleHistory(new URL(req.url).searchParams);
  return Response.json(r.body, { status: r.status, headers: r.headers });
}
