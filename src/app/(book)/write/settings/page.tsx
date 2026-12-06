import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, GearSix } from "@phosphor-icons/react/dist/ssr";
import { isAdmin, isReader } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PenGate } from "@/components/write/PenGate";
import { SettingsForm } from "@/components/write/SettingsForm";
import { DoodleDivider } from "@/components/journal/DoodleDivider";
import { getLocale, tWith } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tWith(await getLocale(), "meta.settings") };
}

/** 本子信息（站点设置）：独立成页，只有管理员进。
 *  成员误入直接回写作台（避免非管理员卡 PenGate 循环），完全没登录才给口令门 */
export default async function SettingsPage() {
  if (!(await isAdmin())) {
    if (await isReader()) redirect("/write");
    return <PenGate />;
  }
  const locale = await getLocale();
  return (
    <div className="mx-auto max-w-3xl py-10">
      <header className="text-center">
        <p className="font-script text-2xl text-rose-deep">book settings</p>
        <h1 className="mt-2 flex items-center justify-center gap-2 text-4xl font-bold">
          <GearSix weight="fill" className="size-8 text-ink-soft" />
          {tWith(locale, "meta.settings")}
        </h1>
        <DoodleDivider variant="wave" className="mx-auto mt-6" />
        <Link href="/write" className="link-soft mt-5 text-sm">
          <ArrowLeft weight="bold" className="size-3.5" />
          {tWith(locale, "nav.backToWrite")}
        </Link>
      </header>
      <div className="mt-8">
        <SettingsForm initial={getSettings()} />
      </div>
    </div>
  );
}
