import { DurableObject } from "cloudflare:workers";

export type Player = { id: string; name: string; ready: boolean; connected: boolean };
type RoundScore = { score: number; total: number };
type Room = {
  code: string;
  status: "waiting" | "active";
  players: Player[];
  createdAt: number;
  round: number;
  finished: Record<string, RoundScore>;
  next: string[];
};
type Env = { ROOMS: DurableObjectNamespace };

export class StudyRoom extends DurableObject<Env> {
  private state: DurableObjectState;
  constructor(state: DurableObjectState, env: Env) { super(state, env); this.state = state; }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/socket") return this.connect(request, url);
    if (url.pathname !== "/action" || request.method !== "POST") return new Response("Not found", { status: 404 });
    const body = await request.json() as { action: string; code?: string; playerId?: string; name?: string; score?: number; total?: number };
    let room = await this.state.storage.get<Room>("room");

    if (body.action === "create") {
      if (room) return Response.json({ error: "این اتاق قبلاً ساخته شده است." }, { status: 409 });
      if (!body.playerId || !body.name?.trim()) return Response.json({ error: "نام بازیکن لازم است." }, { status: 400 });
      room = { code: body.code || "", status: "waiting", players: [{ id: body.playerId, name: body.name.trim().slice(0, 24), ready: false, connected: false }], createdAt: Date.now(), round: 1, finished: {}, next: [] };
      await this.state.storage.put("room", room);
      return Response.json({ room: this.publicRoom(room, body.playerId) });
    }

    if (!room) return Response.json({ error: "اتاق پیدا نشد یا منقضی شده است." }, { status: 404 });
    if (body.action === "join") {
      if (!body.playerId || !body.name?.trim()) return Response.json({ error: "نام بازیکن لازم است." }, { status: 400 });
      const existing = room.players.find(p => p.id === body.playerId);
      if (!existing && room.players.length >= 2) return Response.json({ error: "ظرفیت این اتاق تکمیل است." }, { status: 409 });
      if (!existing) room.players.push({ id: body.playerId, name: body.name.trim().slice(0, 24), ready: false, connected: false });
      await this.state.storage.put("room", room);
      this.broadcast(room);
      return Response.json({ room: this.publicRoom(room, body.playerId) });
    }

    const player = room.players.find(p => p.id === body.playerId);
    if (!player) return Response.json({ error: "شما عضو این اتاق نیستید." }, { status: 403 });
    if (body.action === "ready") {
      player.ready = true;
      if (room.players.length === 2 && room.players.every(p => p.ready)) room.status = "active";
    } else if (body.action === "finish") {
      if (room.status !== "active" || room.players.length !== 2) return Response.json({ error: "بازی هنوز شروع نشده است." }, { status: 409 });
      if (room.finished[player.id]) return Response.json({ error: "نتیجه این دور قبلاً ثبت شده است." }, { status: 409 });
      const score = Number(body.score), total = Number(body.total);
      if (!Number.isInteger(score) || !Number.isInteger(total) || total < 1 || total > 50 || score < 0 || score > total) return Response.json({ error: "نتیجه نامعتبر است." }, { status: 400 });
      room.finished[player.id] = { score, total };
    } else if (body.action === "next") {
      if (Object.keys(room.finished).length !== 2) return Response.json({ error: "تا پایان هر دو بازیکن نمی‌توان دور بعد را شروع کرد." }, { status: 409 });
      if (!room.next.includes(player.id)) room.next.push(player.id);
      if (room.next.length === 2) {
        room.round += 1;
        room.finished = {};
        room.next = [];
      }
    } else if (body.action !== "get") {
      return Response.json({ error: "عملیات نامعتبر است." }, { status: 400 });
    }

    await this.state.storage.put("room", room);
    this.broadcast(room);
    return Response.json({ room: this.publicRoom(room, player.id) });
  }

  private async connect(request: Request, url: URL): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
    const playerId = url.searchParams.get("playerId") || "";
    const room = await this.state.storage.get<Room>("room");
    if (!room || !room.players.some(p => p.id === playerId)) return new Response("Room or player not found", { status: 404 });
    const pair = new WebSocketPair();
    const client = pair[0], server = pair[1];
    server.serializeAttachment({ playerId });
    this.state.acceptWebSocket(server);
    const player = room.players.find(p => p.id === playerId)!;
    player.connected = true;
    await this.state.storage.put("room", room);
    server.send(JSON.stringify({ type: "room", room: this.publicRoom(room, playerId) }));
    this.broadcast(room);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketClose(_ws: WebSocket): Promise<void> { await this.refreshConnections(); }
  async webSocketError(_ws: WebSocket): Promise<void> { await this.refreshConnections(); }

  private async refreshConnections() {
    const room = await this.state.storage.get<Room>("room");
    if (!room) return;
    for (const p of room.players) p.connected = this.state.getWebSockets().some(ws => (ws.deserializeAttachment() as { playerId?: string } | null)?.playerId === p.id);
    await this.state.storage.put("room", room);
    this.broadcast(room);
  }

  private publicRoom(room: Room, viewerId?: string) {
    const bothFinished = room.players.length === 2 && room.players.every(p => Boolean(room.finished[p.id]));
    const mine = viewerId ? room.finished[viewerId] : undefined;
    const opponent = viewerId ? room.players.find(p => p.id !== viewerId) : undefined;
    return {
      code: room.code, status: room.status, round: room.round,
      players: room.players.map(({ id, name, ready, connected }) => ({ id, name, ready, connected })),
      meFinished: Boolean(mine),
      myScore: mine,
      opponentFinished: Boolean(opponent && room.finished[opponent.id]),
      bothFinished,
      results: bothFinished ? room.players.map(p => ({ playerId: p.id, name: p.name, ...room.finished[p.id] })) : undefined,
      nextReady: viewerId ? room.next.includes(viewerId) : false,
      bothNext: room.next.length === 2
    };
  }

  private broadcast(room: Room) {
    for (const ws of this.state.getWebSockets()) {
      try {
        const playerId = (ws.deserializeAttachment() as { playerId?: string } | null)?.playerId;
        ws.send(JSON.stringify({ type: "room", room: this.publicRoom(room, playerId) }));
      } catch { /* closed socket */ }
    }
  }
}
