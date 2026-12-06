import { db } from "./db";

/** 已查看（阅读回执）：登录的人打开手账/信箱这类阅读页时给每页记一笔，
 *  对方在写作台的条目列表里能看到「TA 已查看」。
 *  每人每页一行（entry_views 主键），重复访问只更新时间。
 *  viewer 沿用老词表：'author'=他 / 'reader'=她。 */

export function markViews(entryIds: string[], viewer: string): void {
  if (entryIds.length === 0) return;
  const stmt = db.prepare(
    `INSERT INTO entry_views (entry_id, viewer, seen_at) VALUES (?, ?, ?)
     ON CONFLICT(entry_id, viewer) DO UPDATE SET seen_at = excluded.seen_at`
  );
  const now = new Date().toISOString();
  for (const id of entryIds) {
    try {
      stmt.run(id, viewer, now);
    } catch {
      /* 条目刚被删掉就算了 */
    }
  }
}

export type ViewsState = { author: string | null; reader: string | null };

/** 一批条目各自的已查看状态（给写作台列表展示用） */
export function viewsFor(entryIds: string[]): Record<string, ViewsState> {
  const out: Record<string, ViewsState> = {};
  if (entryIds.length === 0) return out;
  const rows = db
    .prepare(
      `SELECT entry_id, viewer, seen_at FROM entry_views WHERE entry_id IN (${entryIds.map(() => "?").join(",")})`
    )
    .all(...entryIds) as { entry_id: string; viewer: string; seen_at: string }[];
  for (const r of rows) {
    const state = (out[r.entry_id] ??= { author: null, reader: null });
    if (r.viewer === "author") state.author = r.seen_at;
    else if (r.viewer === "reader") state.reader = r.seen_at;
  }
  return out;
}
