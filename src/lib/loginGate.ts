import { NextResponse } from "next/server";
import { AUTHOR_COOKIE, COOKIE_OPTS, READER_COOKIE, authorCookieOpts, authorToken, readerToken } from "@/lib/auth";
import type { UserRow } from "@/lib/users";
import { clientIp, rateLimitFail, rateLimitOk, rateLimited } from "@/lib/rateLimit";

/** 登录请求体：三个门都收同一套（用户名 + 密码 + 可选记住设备） */
export type LoginBody = { username?: string; password?: string; remember?: boolean };

export type GateResult = { ok: true; body: LoginBody; user: UserRow } | { ok: false; res: NextResponse };

/** 三个登录接口（/api/lock、/api/desk、/api/pen）共用的门：
 *  限流 → 读 body → 前置校验（400 级，不计失败）→ 验用户名密码。
 *  失败计数共用一把 `pw:${ip}`——分开算会让同一 IP 的总试错配额翻倍。
 *  验证失败记一次失败并回 401；通过则清零，不会误忘了密码多试几次的真人。 */
export async function passwordGate(
  req: Request,
  opts: {
    /** 验用户名密码；返回用户行表示通过，null 记一次失败并回 401（error 文案由调用方按各门口径给） */
    verify: (body: LoginBody) => UserRow | null;
    failMsg: string;
    /** 前置校验：返回响应就直接回，不消耗失败配额 */
    preCheck?: (body: LoginBody) => NextResponse | null;
  }
): Promise<GateResult> {
  const rlKey = `pw:${clientIp(req)}`;
  if (rateLimited(rlKey)) {
    return { ok: false, res: NextResponse.json({ error: "试得有点多，歇 10 分钟再来吧" }, { status: 429 }) };
  }
  const body = (await req.json().catch(() => ({}))) as LoginBody;
  const pre = opts.preCheck?.(body);
  if (pre) return { ok: false, res: pre };
  const user = opts.verify(body);
  if (!user) {
    rateLimitFail(rlKey);
    return { ok: false, res: NextResponse.json({ error: opts.failMsg }, { status: 401 }) };
  }
  rateLimitOk(rlKey);
  return { ok: true, body, user };
}

/** 下发会话：登录成功两把 cookie 一起发——
 *  读会话长期有效（一年），写会话按 remember 定（默认 AUTHOR_SESSION_HOURS 小时，勾了 30 天） */
export function issueSession(res: NextResponse, opts: { userId: string; remember?: boolean }): void {
  res.cookies.set(READER_COOKIE, readerToken(opts.userId), COOKIE_OPTS);
  res.cookies.set(AUTHOR_COOKIE, authorToken(opts.userId), authorCookieOpts(opts.remember === true));
}

/** 退出：/api/lock 和 /api/desk 的 DELETE 共用——两把 cookie 一起收走 */
export function logoutResponse(): NextResponse {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(READER_COOKIE);
  res.cookies.delete(AUTHOR_COOKIE);
  return res;
}
