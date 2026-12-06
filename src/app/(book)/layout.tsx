import { isAuthor, isReader } from "@/lib/auth";
import { getSettings, sectionVisibility } from "@/lib/settings";
import { TopNav } from "@/components/TopNav";
import { SiteFooter } from "@/components/SiteFooter";
import { BackToTop } from "@/components/BackToTop";

/** 手账本组：不登录也能进（访客模式，只看得到标了公开的栏目和内容）；
 *  两人对等：登录后菜单全开（不再按 sheMenuKeys 过滤），未公开的内容
 *  也只在数据层按访客身份拦——访客查询根本拿不到 */
export default async function BookLayout({ children }: { children: React.ReactNode }) {
  const [reader, author, settings] = [await isReader(), await isAuthor(), getSettings()];

  return (
    <>
      <TopNav title={settings.title} author={author} reader={reader} sections={sectionVisibility(settings)} />
      <main className="relative mx-auto w-full max-w-6xl flex-1 px-4 pb-8 sm:px-6">{children}</main>
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <SiteFooter reader={reader} />
      </div>
      <BackToTop />
    </>
  );
}
