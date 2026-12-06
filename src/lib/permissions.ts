import { MENU_KEYS, PUBLISHABLE_TYPES } from "./permissionKeys";
import type { SiteSettings } from "./settings";

export { MENU_KEYS, PUBLISHABLE_TYPES } from "./permissionKeys";

/* 权限：两人（他/她）内容与互动完全对等——
 *  发布、编辑、已查看、印章、回复谁登录谁就能做，不再按 settings 过滤。
 *  仍留管理员专属的只有：设置页、彩蛋管理、访客记录（走 auth 的 isAdmin）。
 *  原来的 shePublishTypes / sheMenuKeys 设置字段保留但不再生效（管理页里也撤掉）。 */

/** 可发表的内容类型：对等后两人一样——所有内容类型都能发（彩蛋仍只在管理区建） */
export function canShePublish(type: string): boolean {
  return type !== "egg";
}

/** 登录后可见的菜单项：对等后全开 */
export function canSheSee(_key: string): boolean {
  return true;
}

/** 能进写作台（write/list/marks 任一入口）：对等后都能进 */
export function canSheEnterWriteDesk(): boolean {
  return true;
}

/** （旧调用方兼容）可发类型集合：即全部可发类型 */
export function shePublishTypes(_settings?: SiteSettings): Set<string> {
  return new Set(PUBLISHABLE_TYPES);
}

/** （旧调用方兼容）可见菜单集合：即全部菜单 */
export function sheMenuKeys(_settings?: SiteSettings): Set<string> {
  return new Set(MENU_KEYS);
}
