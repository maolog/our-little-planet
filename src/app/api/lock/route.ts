import { NextResponse } from "next/server";
import { verifyCredentials } from "@/lib/users";
import { issueSession, logoutResponse, passwordGate } from "@/lib/loginGate";

/** 解锁：用户名 + 密码（两人各用各的账号）。登录成功同时拿到读会话和写会话，
 *  两人对等。mustChange=true 表示这账号还没改过默认密码，前端先带去 /account 改密。
 *  会话与限流细节收在 loginGate 里（与 /api/desk、/api/pen 共用） */
export async function POST(req: Request) {
  const gate = await passwordGate(req, {
    verify: (b) => verifyCredentials(b.username, b.password),
    failMsg: "用户名或密码不对哦，再想想？",
  });
  if (!gate.ok) return gate.res;
  const res = NextResponse.json({ ok: true, mustChange: gate.user.must_change_password === 1 });
  issueSession(res, { userId: gate.user.id, remember: gate.body.remember });
  return res;
}

/** 合上本子 */
export async function DELETE() {
  return logoutResponse();
}
