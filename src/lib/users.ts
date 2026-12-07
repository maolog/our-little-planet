import { db } from "./db";
import { newId, nowISO } from "./ids";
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

/* ---- 用户管理（/write/users，仅管理员） ---- */

/** 用户名规则：1~64 字符，大小写不敏感唯一（DB 的 UNIQUE 是大小写敏感的，这里再挡一次） */
export const MAX_USERNAME_LEN = 64;

function assertUsername(username: string): string {
  const name = username.trim();
  if (name.length === 0 || name.length > MAX_USERNAME_LEN) {
    throw new Error(`用户名要 1~${MAX_USERNAME_LEN} 个字符`);
  }
  return name;
}

export function listUsers(): UserRow[] {
  return db.prepare("SELECT * FROM users ORDER BY created_at, id").all() as UserRow[];
}

export function countAdmins(): number {
  return (db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").get() as { n: number }).n;
}

/** 新增用户：管理员设初始密码，must_change_password=1（首登强制改密，跟种子账号一致） */
export function createUser(input: {
  username: string;
  password: string;
  role: "admin" | "member";
  displayName?: string | null;
}): UserRow {
  const username = assertUsername(input.username);
  if (input.password.length < MIN_PASSWORD_LEN || input.password.length > MAX_PASSWORD_LEN) {
    throw new Error(`密码要 ${MIN_PASSWORD_LEN}~${MAX_PASSWORD_LEN} 位`);
  }
  if (findUserByUsername(username)) throw new Error("这个用户名已经有人用了");
  const now = nowISO();
  const id = newId();
  db.prepare(
    `INSERT INTO users (id, username, password_hash, role, display_name, must_change_password, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(id, username, hashPassword(input.password), input.role, input.displayName?.trim() || null, now, now);
  return findUser(id)!;
}

/** 改用户资料：用户名 / 显示名 / 角色 / 重设密码（重设后同样首登强制改密）。
 *  角色变动与删除一样受「最后一个管理员」保护（在路由层判断，这里只管写） */
export function updateUser(
  userId: string,
  patch: { username?: string; displayName?: string | null; role?: "admin" | "member"; password?: string }
): UserRow {
  const user = findUser(userId);
  if (!user) throw new Error("用户不存在");
  const sets: string[] = [];
  const args: unknown[] = [];
  if (patch.username !== undefined) {
    const username = assertUsername(patch.username);
    const dup = findUserByUsername(username);
    if (dup && dup.id !== userId) throw new Error("这个用户名已经有人用了");
    sets.push("username = ?");
    args.push(username);
  }
  if (patch.displayName !== undefined) {
    sets.push("display_name = ?");
    args.push(patch.displayName?.trim() || null);
  }
  if (patch.role !== undefined) {
    sets.push("role = ?");
    args.push(patch.role);
  }
  if (patch.password !== undefined) {
    if (patch.password.length < MIN_PASSWORD_LEN || patch.password.length > MAX_PASSWORD_LEN) {
      throw new Error(`密码要 ${MIN_PASSWORD_LEN}~${MAX_PASSWORD_LEN} 位`);
    }
    sets.push("password_hash = ?", "must_change_password = 1");
    args.push(hashPassword(patch.password));
  }
  if (sets.length > 0) {
    args.push(nowISO(), userId);
    db.prepare(`UPDATE users SET ${sets.join(", ")}, updated_at = ? WHERE id = ?`).run(...args);
  }
  return findUser(userId)!;
}

/** 删用户：发过的内容、留言、浏览记录都保留，只是这个账号不能再登录 */
export function deleteUser(userId: string): void {
  db.prepare("DELETE FROM users WHERE id = ?").run(userId);
}

/** 给客户端的用户形状：绝不带 password_hash（route 文件只能导出 HTTP 方法，所以放这里） */
export type ClientUser = {
  id: string;
  username: string;
  role: "admin" | "member";
  displayName: string | null;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt: string;
};

export function toClientUser(u: UserRow): ClientUser {
  return {
    id: u.id,
    username: u.username,
    role: u.role,
    displayName: u.display_name,
    mustChangePassword: u.must_change_password === 1,
    createdAt: u.created_at,
    updatedAt: u.updated_at,
  };
}
