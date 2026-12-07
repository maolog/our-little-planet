import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { findUser, type UserRow } from "./users";

export const READER_COOKIE = "journal_key"; // 读者会话：能翻开本子（长期有效）
export const AUTHOR_COOKIE = "journal_pen"; // 作者会话：拿着笔、能写（限时）
export const SOMEDAY_COOKIE = "journal_someday"; // Someday 彩蛋：揭晓后解锁

/** 常量时间字符串比较：口令、签名、cookie 摘要都走这里，
 *  避免 `===` 按字节提前返回被时序侧信道逐位猜出内容 */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

export function authSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret) return secret;
  // 构建期也会加载本模块（NEXT_PHASE 兜底），只有真正跑生产请求才拒绝：
  // 没有密钥 = 所有 cookie 签名都用同一个公开兜底值，等于没有鉴权
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error(
      "AUTH_SECRET 未设置：生产环境必须配置随机长字符串（见 .env.example），否则等于没有鉴权"
    );
  }
  return "insecure-dev-secret-change-me";
}

/** 彩蛋类 cookie 的静态令牌（someday / 单个彩蛋）：内容不变就永不过期 */
export function tokenFor(role: "someday" | (`egg:${string}`)): string {
  return createHash("sha256").update(`${authSecret()}:${role}`).digest("hex");
}

/* ---- 登录会话：cookie 里带用户 id ----
 *  用户名+密码登录后两把 cookie 一起发：
 *  - 读者会话 `<userId>.<签名>`：长期有效（一年），代表「登录了」；
 *  - 作者会话 `<签名>.<签发ms>.<userId>`：限时（AUTHOR_SESSION_HOURS 小时，
 *    勾「记住这台设备」30 天），代表「拿着笔」——写作、管理区按它。
 *  两人会话格式相同，身份与角色都以 users 表为准。
 *  旧格式（不带 userId）一律视为过期：换登录方式时线上旧会话全部登出。 */

export function authorSessionHours(): number {
  const n = Number(process.env.AUTHOR_SESSION_HOURS);
  return Number.isFinite(n) && n > 0 ? n : 6;
}

export function readerToken(userId: string): string {
  const sig = createHash("sha256").update(`${authSecret()}:reader:${userId}`).digest("hex");
  return `${userId}.${sig}`;
}

function validReaderToken(raw: string | undefined): string | null {
  if (!raw) return null;
  const dot = raw.indexOf(".");
  if (dot <= 0) return null;
  const userId = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expect = createHash("sha256").update(`${authSecret()}:reader:${userId}`).digest("hex");
  return safeEqual(expect, sig) ? userId : null;
}

export function authorToken(userId: string, issuedAt = Date.now()): string {
  const sig = createHash("sha256")
    .update(`${authSecret()}:author:${userId}:${issuedAt}`)
    .digest("hex");
  return `${sig}.${issuedAt}.${userId}`;
}

function validAuthorToken(raw: string | undefined): string | null {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  const [sig, issuedRaw, userId] = parts;
  const issuedAt = Number(issuedRaw);
  if (!userId || !Number.isFinite(issuedAt) || issuedAt <= 0) return null;
  if (Date.now() - issuedAt > authorSessionHours() * 3600_000) return null;
  if (issuedAt - Date.now() > 60_000) return null; // 容忍 1 分钟时钟偏差
  const expect = createHash("sha256")
    .update(`${authSecret()}:author:${userId}:${issuedAt}`)
    .digest("hex");
  return safeEqual(expect, sig) ? userId : null;
}

/** 作者 cookie 的时效：勾了「记住这台设备」给 30 天，否则按 AUTHOR_SESSION_HOURS */
export function authorCookieOpts(remember: boolean) {
  const hours = remember ? 24 * 30 : authorSessionHours();
  return { ...COOKIE_OPTS, maxAge: hours * 3600 };
}

/** 当前登录的用户 id（'author' | 'reader' 或管理台新建用户的随机 id）；没登录返回 null。
 *  作者会话优先（拿着笔的一定是登录状态），其次读者会话。
 *  签名对了还要 users 表里查得到人：账号被删后旧 cookie 立即失效，不等过期 */
export async function currentUserId(): Promise<string | null> {
  const c = await cookies();
  const uid = validAuthorToken(c.get(AUTHOR_COOKIE)?.value) ?? validReaderToken(c.get(READER_COOKIE)?.value);
  return uid && findUser(uid) ? uid : null;
}

/** 登录了就能翻开本子（两人都算） */
export async function isReader(): Promise<boolean> {
  return (await currentUserId()) !== null;
}

/** 拿着笔（任一用户的限时写作会话）：发内容、编辑内容靠它。
 *  同 currentUserId：账号被删后旧作者会话立即失效 */
export async function isAuthor(): Promise<boolean> {
  const c = await cookies();
  const uid = validAuthorToken(c.get(AUTHOR_COOKIE)?.value);
  return uid !== null && findUser(uid) !== null;
}

/** 当前登录用户行（读者或作者会话都认）；没登录返回 null */
export async function currentUser(): Promise<UserRow | null> {
  const uid = await currentUserId();
  return uid ? findUser(uid) : null;
}

/** 管理员 = 拿着笔 + users.role 为 admin。设置、彩蛋、访客记录、管理区只放他进 */
export async function isAdmin(): Promise<boolean> {
  const c = await cookies();
  const uid = validAuthorToken(c.get(AUTHOR_COOKIE)?.value);
  if (!uid) return false;
  return findUser(uid)?.role === "admin";
}

/** Someday 彩蛋是否已解锁：输过彩蛋密码，或管理员预览 */
export async function isSomedayUnlocked(): Promise<boolean> {
  if (await isAdmin()) return true;
  const c = await cookies();
  return safeEqual(c.get(SOMEDAY_COOKIE)?.value ?? "", tokenFor("someday"));
}

/** 单个彩蛋是否已解锁（每个彩蛋独立 cookie）；管理员随时可预览 */
export async function isEggUnlocked(eggId: string): Promise<boolean> {
  if (await isAdmin()) return true;
  const c = await cookies();
  return safeEqual(c.get(`egg_${eggId}`)?.value ?? "", tokenFor(`egg:${eggId}`));
}

/** 彩蛋解锁 cookie 名 */
export function eggCookieName(eggId: string): string {
  return `egg_${eggId}`;
}

export const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
  secure: process.env.NODE_ENV === "production",
};
