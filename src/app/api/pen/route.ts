import { NextResponse } from "next/server";
import { verifyCredentials } from "@/lib/users";
import { issueSession, passwordGate } from "@/lib/loginGate";

/** 拿起笔：用户名 + 密码，拿到写手账的权限（同时也算解开本子）。
 *  笔是限时的：默认 AUTHOR_SESSION_HOURS 小时后收回，勾了 remember 才 30 天 */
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
