/** 默认账号（种子）：用户名 + 密码，两人首登都强制改密。
 *  db.ts 播种、演示站角标展示共用这一份——页面上印的就是能登进去的。
 *  id 沿用老词表：author = 他（管理员）、reader = 她（成员）。 */

export const SEED_ACCOUNTS = [
  { id: "author", username: "Marshall", password: "1121", role: "admin", displayName: "Marshall" },
  { id: "reader", username: "Evelyn", password: "0428", role: "member", displayName: "Evelyn" },
] as const;

/** 演示角标里展示用：`Marshall / 1121` 这样一行 */
export function seedLoginLines(): { admin: string; member: string } {
  const admin = SEED_ACCOUNTS.find((a) => a.role === "admin")!;
  const member = SEED_ACCOUNTS.find((a) => a.role !== "admin")!;
  return {
    admin: `${admin.username} / ${admin.password}`,
    member: `${member.username} / ${member.password}`,
  };
}
