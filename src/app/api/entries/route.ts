import { NextResponse } from "next/server";
import { currentUserId, isReader } from "@/lib/auth";
import { canShePublish } from "@/lib/permissions";
import { createEntry, listEntries, type EntryInput } from "@/lib/entries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isReader())) {
    return NextResponse.json({ error: "先解锁本子" }, { status: 401 });
  }
  // 写作台视角：两人对等——草稿和定时未到的互相都能看能编辑
  return NextResponse.json({ entries: listEntries({ includeDrafts: true }) });
}

export async function POST(req: Request) {
  if (!(await isReader())) {
    return NextResponse.json({ error: "先解锁本子" }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as EntryInput | null;
  if (!body || typeof body.body !== "string") {
    return NextResponse.json({ error: "内容格式不对" }, { status: 400 });
  }
  // 越权类型在这拦下（canShePublish 两人对等后恒真，只拦彩蛋）
  if (typeof body.type === "string" && !canShePublish(body.type)) {
    return NextResponse.json({ error: "这类内容只能在管理区建" }, { status: 403 });
  }
  try {
    // 记下是谁发的：登录用户 id（'author'=他 / 'reader'=她，旧数据默认 author）
    const createdBy = ((await currentUserId()) ?? "reader") as "author" | "reader";
    const entry = createEntry({ ...body, createdBy });
    return NextResponse.json({ entry });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "保存失败了" }, { status: 400 });
  }
}
