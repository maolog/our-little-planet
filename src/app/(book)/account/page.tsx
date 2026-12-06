import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser, isReader } from "@/lib/auth";
import { ChangePasswordForm } from "@/components/account/ChangePasswordForm";
import { Sticker } from "@/components/journal/Sticker";
import { getLocale, tWith } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tWith(await getLocale(), "account.title") };
}

/** 改密码页：登录后才能进。首登（users.must_change_password）由登录接口引导过来，
 *  没改掉之前每次登录都会再被带到这儿 */
export default async function AccountPage() {
  if (!(await isReader())) redirect("/");
  const user = await currentUser();

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-16">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <Sticker name="heart" className="absolute left-[12%] top-[16%] size-10 rotate-[-8deg] text-rose/50" />
        <Sticker name="star" className="absolute right-[14%] top-[18%] size-8 rotate-12 text-butter" />
        <Sticker name="cloud" className="absolute bottom-[18%] left-[16%] size-14 rotate-3 text-mist/70" />
      </div>
      <ChangePasswordForm mustChange={user?.must_change_password === 1} />
    </main>
  );
}
