import { NextResponse } from "next/server";
import { verifyCredentials } from "@/lib/users";
import { issueSession, logoutResponse, passwordGate } from "@/lib/loginGate";

/** 隐蔽写作入口的登录：用户名 + 密码（不再先选身份）。
 *  两人内容权限对等，登录成功都拿读+写会话，next 统一落写作台。
 *  限流与校验都在 loginGate 里（共用 pw: 失败计数） */
export async function POST(req: Request) {
  const gate = await passwordGate(req, {
    verify: (b) => verifyCredentials(b.username, b.password),
    failMsg: "用户名或密码不对哦，再想想？",
  });
  if (!gate.ok) return gate.res;
  const res = NextResponse.json({
    ok: true,
    next: "/write",
    mustChange: gate.user.must_change_password === 1,
  });
  issueSession(res, { userId: gate.user.id, remember: gate.body.remember });
  return res;
}

/** 从写作台悄悄退出 */
export async function DELETE() {
  return logoutResponse();
}
