import { db } from "./db";
import { MAX_PASSWORD_LEN, MIN_PASSWORD_LEN, hashPassword, verifyPassword } from "./password";

/** 用户账号（用户名+密码登录，取代双口令）。id 沿用老词表：
 *  'author' = 他（管理员）、'reader' = 她——entries.created_by /
 *  marks.actor / entry_views.viewer 同值，老数据天然对得上。 */

export type UserRow = {
  id: string;
  username: string;
  password_hash: string;
  role: "admin" | "member";
  display_name: string | null;
  must_change_password: number;
  created_at: string;
  updated_at: string;
};

export function findUser(id: string): UserRow | null {
  return (db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined) ?? null;
}

/** 按登录名找人（大小写不敏感） */
export function findUserByUsername(username: string): UserRow | null {
  return (db.prepare("SELECT * FROM users WHERE LOWER(username) = LOWER(?)").get(username) as UserRow | undefined) ?? null;
}

/** 验用户名密码：对了返回用户行，不对返回 null（不区分「用户不存在」和「密码错」） */
export function verifyCredentials(username: unknown, password: unknown): UserRow | null {
  if (typeof username !== "string" || username.length === 0 || username.length > 64) return null;
  if (typeof password !== "string" || password.length === 0 || password.length > MAX_PASSWORD_LEN) return null;
  const user = findUserByUsername(username.trim());
  if (!user) return null;
  return verifyPassword(password, user.password_hash) ? user : null;
}

/** 改密码：写新哈希并清掉「首登必须改密」标记 */
export function setPassword(userId: string, plain: string): void {
  if (plain.length < MIN_PASSWORD_LEN || plain.length > MAX_PASSWORD_LEN) {
    throw new Error(`密码要 ${MIN_PASSWORD_LEN}~${MAX_PASSWORD_LEN} 位`);
  }
  db.prepare("UPDATE users SET password_hash = ?, must_change_password = 0, updated_at = ? WHERE id = ?").run(
    hashPassword(plain),
    new Date().toISOString(),
    userId
  );
}
