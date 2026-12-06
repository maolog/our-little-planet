import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { MENU_KEYS, PUBLISHABLE_TYPES } from "@/lib/permissionKeys";
import { saveSettings, type SiteSettings } from "@/lib/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PUT(req: Request) {
  // 站点设置是管理员专属
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "只有管理员能改设置" }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as Partial<SiteSettings> | null;
  if (!body) return NextResponse.json({ error: "内容格式不对" }, { status: 400 });
  if (body.startDate && !/^\d{4}-\d{2}-\d{2}$/.test(body.startDate)) {
    return NextResponse.json({ error: "纪念日日期格式不对" }, { status: 400 });
  }
  if (body.somedayDate && !/^\d{4}-\d{2}-\d{2}$/.test(body.somedayDate)) {
    return NextResponse.json({ error: "Someday 揭晓日期格式不对" }, { status: 400 });
  }
  if (body.bgmMediaId && !/^[a-f0-9]{8,16}$/.test(body.bgmMediaId)) {
    return NextResponse.json({ error: "背景音乐文件不对，重新上传一次" }, { status: 400 });
  }
  if (body.bgmTitle && body.bgmTitle.length > 120) {
    return NextResponse.json({ error: "歌名太长了（120 字以内）" }, { status: 400 });
  }
  if (body.bgmLyrics && body.bgmLyrics.length > 20000) {
    return NextResponse.json({ error: "歌词太长了" }, { status: 400 });
  }
  // 访客模式：栏目开关只认 "0"/"1"，欢迎语限长
  for (const k of ["guestHome", "guestJournal", "guestAlbum", "guestQuotes", "guestLetters", "guestTimeline", "guestScreenings"] as const) {
    if (body[k] !== undefined && body[k] !== "0" && body[k] !== "1") {
      return NextResponse.json({ error: "栏目开关的值不对" }, { status: 400 });
    }
  }
  if (body.guestWelcome && body.guestWelcome.length > 200) {
    return NextResponse.json({ error: "访客欢迎语太长了（200 字以内）" }, { status: 400 });
  }
  // 她的权限 CSV：只认词表里的 key（未知的丢掉，去重），空串 = 全关；长度兜个底
  const sanitizeCsv = (v: string, known: readonly string[]) =>
    [...new Set(v.split(",").map((s) => s.trim()).filter((s) => known.includes(s)))].join(",");
  if (body.shePublishTypes !== undefined) {
    if (typeof body.shePublishTypes !== "string" || body.shePublishTypes.length > 300) {
      return NextResponse.json({ error: "她的发表类型设置不对" }, { status: 400 });
    }
    body.shePublishTypes = sanitizeCsv(body.shePublishTypes, PUBLISHABLE_TYPES);
  }
  if (body.sheMenuKeys !== undefined) {
    if (typeof body.sheMenuKeys !== "string" || body.sheMenuKeys.length > 300) {
      return NextResponse.json({ error: "她的菜单设置不对" }, { status: 400 });
    }
    body.sheMenuKeys = sanitizeCsv(body.sheMenuKeys, MENU_KEYS);
  }
  return NextResponse.json({ settings: saveSettings(body) });
}
