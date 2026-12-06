/** 界面上的称呼：
 *  读者（这本手账要送给的那个人）——「仅她可见」「她的专属入口」……
 *  在 .env.local 里设 NEXT_PUBLIC_READER_NAME 换成对方的昵称；
 *  他（写手账的管理员）默认叫「他」，NEXT_PUBLIC_WRITER_NAME 可换。
 *  NEXT_PUBLIC_ 变量在构建时写进页面，改了要重新 build */
const fromEnv = process.env.NEXT_PUBLIC_READER_NAME;
const writerEnv = process.env.NEXT_PUBLIC_WRITER_NAME;

export const READER_NAME = fromEnv && fromEnv.trim() ? fromEnv.trim() : "她";
export const WRITER_NAME = writerEnv && writerEnv.trim() ? writerEnv.trim() : "他";

/** 痕迹操作者 id -> 称呼（'author'=他 / 'reader'=她）；客户端服务端都能用 */
export function actorName(actor: string): string {
  return actor === "author" ? WRITER_NAME : READER_NAME;
}
