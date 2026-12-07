import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Users } from "@phosphor-icons/react/dist/ssr";
import { currentUserId, isAdmin, isReader } from "@/lib/auth";
import { listUsers, toClientUser } from "@/lib/users";
import { PenGate } from "@/components/write/PenGate";
import { UserManager } from "@/components/write/UserManager";
import { DoodleDivider } from "@/components/journal/DoodleDivider";
import { getLocale, tWith } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tWith(await getLocale(), "meta.users") };
}

/** 用户管理：新增 / 改名改密 / 删除，只有管理员进。
 *  守衛比照 /write/settings：成员误入回写作台，完全没登录才给口令门 */
export default async function UsersPage() {
  if (!(await isAdmin())) {
    if (await isReader()) redirect("/write");
    return <PenGate />;
  }
  const locale = await getLocale();
  const me = await currentUserId();
  return (
    <div className="mx-auto max-w-3xl py-10">
      <header className="text-center">
        <p className="font-script text-2xl text-rose-deep">user management</p>
        <h1 className="mt-2 flex items-center justify-center gap-2 text-4xl font-bold">
          <Users weight="fill" className="size-8 text-ink-soft" />
          {tWith(locale, "meta.users")}
        </h1>
        <DoodleDivider variant="wave" className="mx-auto mt-6" />
        <Link href="/write" className="link-soft mt-5 text-sm">
          <ArrowLeft weight="bold" className="size-3.5" />
          {tWith(locale, "nav.backToWrite")}
        </Link>
      </header>
      <div className="mt-8">
        <UserManager initialUsers={listUsers().map(toClientUser)} currentUserId={me ?? ""} />
      </div>
    </div>
  );
}
