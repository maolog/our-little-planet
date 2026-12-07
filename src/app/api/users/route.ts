import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { createUser, listUsers, toClientUser } from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 用户列表（管理台用）；仅管理员 */
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "只有管理员能看用户列表" }, { status: 403 });
  }
  return NextResponse.json({ users: listUsers().map(toClientUser) });
}

/** 新增用户：管理员设初始密码，首登强制改密；仅管理员 */
export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "只有管理员能新增用户" }, { status: 403 });
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.username !== "string" || typeof body.password !== "string") {
    return NextResponse.json({ error: "用户名和初始密码都要填" }, { status: 400 });
  }
  const role = body.role === "admin" ? "admin" : "member";
  try {
    const user = createUser({
      username: body.username,
      password: body.password,
      role,
      displayName: typeof body.displayName === "string" ? body.displayName : null,
    });
    return NextResponse.json({ user: toClientUser(user) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "没存上，再试一次？" }, { status: 400 });
  }
}
