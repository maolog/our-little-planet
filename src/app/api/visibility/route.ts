import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAuthor, isReader } from "@/lib/auth";
import { canShePublish } from "@/lib/permissions";
import { nowISO } from "@/lib/ids";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ID_RE = /^[a-f0-9]{8,16}$/;

/** 批量设置公开/仅登录可见：「本子里的一切」勾一排历史内容，一次放开或收回 */
export async function POST(req: Request) {
  if (!(await isReader())) {
    return NextResponse.json({ error: "先解锁本子" }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as
    | { entryIds?: unknown; milestoneIds?: unknown; visibility?: unknown }
    | null;
  if (!body) return NextResponse.json({ error: "参数不对" }, { status: 400 });
  const visibility = body.visibility === "public" ? "public" : "private";
  const entryIds = Array.isArray(body.entryIds)
    ? [...new Set(body.entryIds.filter((x): x is string => typeof x === "string" && ID_RE.test(x)))]
    : [];
  const milestoneIds = Array.isArray(body.milestoneIds)
    ? [...new Set(body.milestoneIds.filter((x): x is string => typeof x === "string" && ID_RE.test(x)))]
    : [];
  if (entryIds.length === 0 && milestoneIds.length === 0) {
    return NextResponse.json({ error: "先勾选要改的内容" }, { status: 400 });
  }

  // 没拿着笔（写会话过期）时只拦彩蛋——canShePublish 对等后恒真，其余类型谁都能批量改。
  // 有任何一条是彩蛋就整体 403——别静默剔除后「部分成功」，对方会以为全改了
  if (!(await isAuthor())) {
    if (milestoneIds.length > 0 && !canShePublish("milestone")) {
      return NextResponse.json({ error: "彩蛋只有管理员能动" }, { status: 403 });
    }
    for (const id of entryIds) {
      const row = db.prepare("SELECT type FROM entries WHERE id = ?").get(id) as { type?: string } | undefined;
      if (!row || !canShePublish(row.type ?? "")) {
        return NextResponse.json({ error: "彩蛋只有管理员能动" }, { status: 403 });
      }
    }
  }

  const now = nowISO();
  const apply = db.transaction(() => {
    if (entryIds.length > 0) {
      const stmt = db.prepare("UPDATE entries SET visibility = ?, updated_at = ? WHERE id = ?");
      for (const id of entryIds) stmt.run(visibility, now, id);
    }
    if (milestoneIds.length > 0) {
      const stmt = db.prepare("UPDATE milestones SET visibility = ?, updated_at = ? WHERE id = ?");
      for (const id of milestoneIds) stmt.run(visibility, now, id);
    }
  });
  apply();
  return NextResponse.json({
    ok: true,
    visibility,
    entries: entryIds.length,
    milestones: milestoneIds.length,
  });
}
