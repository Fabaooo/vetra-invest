import { handleAssistantPost, handleAssistantStatus } from "@/lib/ai/handler";

export const dynamic = "force-dynamic";

/** GET: informa se a IA está configurada. A chave nunca sai do servidor. */
export async function GET() {
  const r = handleAssistantStatus();
  return Response.json(r.body, { status: r.status });
}

/** POST { action: "interpret", questionId, text } | { action: "explain", portfolio } */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const r = await handleAssistantPost(body);
  return Response.json(r.body, { status: r.status });
}
