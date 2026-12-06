import { NextResponse } from "next/server";
import { currentUserId, isReader } from "@/lib/auth";
import { addReply, repliesFor, stampSeen } from "@/lib/marks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/marks?entryId=xxx：这一页的评论（mine 标出是不是当前登录人留的） */
export async function GET(req: Request) {
  if (!(await isReader())) {
    return NextResponse.json({ error: "先解锁本子" }, { status: 401 });
  }
  const entryId = new URL(req.url).searchParams.get("entryId");
  if (!entryId) {
    return NextResponse.json({ error: "缺 entryId" }, { status: 400 });
  }
  return NextResponse.json({ replies: repliesFor(entryId, await currentUserId()) });
}

/** POST /api/marks：
 *  - 盖「已阅」印章：每页每人一枚，重复盖返回原来那枚的日期（记操作者）；
 *  - 留评论：文字和图片至少有一样 */
export async function POST(req: Request) {
  const viewer = await currentUserId();
  if (!viewer) {
    return NextResponse.json({ error: "先解锁本子" }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as
    | { entryId?: unknown; kind?: unknown; body?: unknown; mediaIds?: unknown }
    | null;
  if (!body || typeof body.entryId !== "string") {
    return NextResponse.json({ error: "格式不对" }, { status: 400 });
  }
  if (body.kind === "seen") {
    return NextResponse.json({ createdAt: stampSeen(body.entryId, viewer) });
  }
  if (body.kind === "reply") {
    try {
      const reply = addReply(
        body.entryId,
        typeof body.body === "string" ? body.body : "",
        Array.isArray(body.mediaIds) ? body.mediaIds.filter((x): x is string => typeof x === "string") : [],
        viewer
      );
      return NextResponse.json({ reply });
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "没寄出去" }, { status: 400 });
    }
  }
  return NextResponse.json({ error: "kind 不对" }, { status: 400 });
}
