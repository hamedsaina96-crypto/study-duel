import { env } from "cloudflare:workers";
import { NextResponse } from "next/server";

function roomStub(code: string) {
  const id = env.ROOMS.idFromName(code);
  return env.ROOMS.get(id);
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { action?: string; code?: string; playerId?: string; name?: string; score?: number; total?: number };
    const action = body.action;
    if (!["create", "join", "ready", "get", "finish", "next"].includes(action || "")) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });
    const code = action === "create" ? crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase() : String(body.code || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(code)) return NextResponse.json({ error: "کد اتاق معتبر نیست." }, { status: 400 });
    const response = await roomStub(code).fetch("https://room.internal/action", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, action, code })
    });
    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ error: "ارتباط با اتاق برقرار نشد. دوباره تلاش کن." }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = (url.searchParams.get("code") || "").trim().toUpperCase();
  const playerId = url.searchParams.get("playerId") || "";
  if (!/^[A-Z0-9]{8}$/.test(code) || !playerId) return new Response("Invalid room", { status: 400 });
  const target = new URL("https://room.internal/socket");
  target.searchParams.set("playerId", playerId);
  return roomStub(code).fetch(new Request(target, request));
}
