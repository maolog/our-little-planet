import { NextResponse } from "next/server";
import { currentUserId, isAdmin } from "@/lib/auth";
import { countAdmins, deleteUser, findUser, toClientUser, updateUser } from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 改用户：用户名 / 显示名 / 角色 / 重设密码（重设后首登强制改密）；仅管理员。
 *  把管理员降为成员时受「最后一个管理员」保护——别把本子锁在门外 */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "只有管理员能改用户" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const target = findUser(id);
  if (!target) return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "参数不对" }, { status: 400 });

  const patch: { username?: string; displayName?: string | null; role?: "admin" | "member"; password?: string } = {};
  if (body.username !== undefined) {
    if (typeof body.username !== "string") return NextResponse.json({ error: "参数不对" }, { status: 400 });
    patch.username = body.username;
  }
  if (body.displayName !== undefined) {
    if (body.displayName !== null && typeof body.displayName !== "string") {
      return NextResponse.json({ error: "参数不对" }, { status: 400 });
    }
    patch.displayName = body.displayName;
  }
  if (body.role !== undefined) {
    if (body.role !== "admin" && body.role !== "member") {
      return NextResponse.json({ error: "参数不对" }, { status: 400 });
    }
    if (target.role === "admin" && body.role === "member" && countAdmins() <= 1) {
      return NextResponse.json({ error: "这是最后一个管理员，不能再降级了" }, { status: 400 });
    }
    patch.role = body.role;
  }
  if (body.password !== undefined) {
    if (typeof body.password !== "string") return NextResponse.json({ error: "参数不对" }, { status: 400 });
    patch.password = body.password;
  }
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "没有要改的字段" }, { status: 400 });

  try {
    const user = updateUser(id, patch);
    return NextResponse.json({ user: toClientUser(user) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "没存上，再试一次？" }, { status: 400 });
  }
}

/** 删用户：发过的内容、留言、浏览记录都保留，只是这个账号不能再登录。
 *  不能删自己，也不能删最后一个管理员；仅管理员 */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "只有管理员能删用户" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const target = findUser(id);
  if (!target) return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  if ((await currentUserId()) === id) {
    return NextResponse.json({ error: "不能删除自己的账号" }, { status: 400 });
  }
  if (target.role === "admin" && countAdmins() <= 1) {
    return NextResponse.json({ error: "这是最后一个管理员，不能删除" }, { status: 400 });
  }
  deleteUser(id);
  return NextResponse.json({ ok: true });
}
