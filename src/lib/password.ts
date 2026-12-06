import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/** 用户密码哈希：scrypt 加盐（N=16384, r=8, p=1, 32 字节）。
 *  存储格式 `scrypt$N$r$p$salt$hash`（salt/hash 均为 hex），
 *  参数随哈希一起存，将来调参也不影响老密码验证。 */

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 32;

export const MIN_PASSWORD_LEN = 6;
export const MAX_PASSWORD_LEN = 128;

export function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(plain, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P }).toString("hex");
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${hash}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  try {
    const parts = stored.split("$");
    if (parts.length !== 6 || parts[0] !== "scrypt") return false;
    const [, nRaw, rRaw, pRaw, salt, hashHex] = parts;
    const N = Number(nRaw);
    const r = Number(rRaw);
    const p = Number(pRaw);
    if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p)) return false;
    const expect = Buffer.from(hashHex, "hex");
    if (expect.length === 0) return false;
    const actual = scryptSync(plain, salt, expect.length, { N, r, p });
    // 常量时间比较：别让「差几个字节」这种信息从耗时里漏出去
    return expect.length === actual.length && timingSafeEqual(expect, actual);
  } catch {
    return false;
  }
}
