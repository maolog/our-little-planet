import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { MAX_PASSWORD_LEN, MIN_PASSWORD_LEN } from "@/lib/password";
import { setPassword } from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 改自己的密码（登录后可用；首登被引导到 /account 的也是走这里）。
 *  会话 cookie 不绑密码，改完不用重新登录，旧设备上的会话也不受影响 */
export async function POST(req: Request) {
  const uid = await currentUserId();
  if (!uid) {
    return NextResponse.json({ error: "先登录再改密码" }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as { password?: unknown; confirm?: unknown };
  const { password, confirm } = body;
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LEN || password.length > MAX_PASSWORD_LEN) {
    return NextResponse.json({ error: `密码要 ${MIN_PASSWORD_LEN}~${MAX_PASSWORD_LEN} 位` }, { status: 400 });
  }
  if (password !== confirm) {
    return NextResponse.json({ error: "两次输入的密码不一样，再核对一下" }, { status: 400 });
  }
  try {
    setPassword(uid, password);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "没存上，再试一次？" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
