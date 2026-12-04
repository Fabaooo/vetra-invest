import { handleQuotes } from "@/lib/market/service";

export const dynamic = "force-dynamic";

/** GET /api/market?currency=BRL|USD&mode=live|demo[&ids=bitcoin,ethereum] */
export async function GET(req: Request) {
  const r = await handleQuotes(new URL(req.url).searchParams);
  return Response.json(r.body, { status: r.status, headers: r.headers });
}
