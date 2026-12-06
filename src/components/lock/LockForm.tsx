"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Lock, LockKeyOpen } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { BookFlip } from "./BookFlip";
import { useT } from "@/i18n/LocaleProvider";

/** 日记本锁扣：用户名 + 密码进来（两人各用各的账号，权限一样）。
 *  解开的瞬间不急着跳页——锁扣先弹开，然后全屏演一段「翻开本子」，翻页演完再进首页。
 *  还没改过默认密码的账号，登录成功直接带去 /account 改密 */
export function LockForm({ next, demoHint }: { next?: string; demoHint?: string }) {
  const t = useT();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(false);
  const [shake, setShake] = useState(false);
  const [book, setBook] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();

  function goHome() {
    window.location.href = next && next.startsWith("/") ? next : "/";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || opened) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        const data = (await res.json().catch(() => ({}))) as { mustChange?: boolean };
        // 首登还没改过默认密码：直接去 /account（不用演翻页）
        if (data.mustChange) {
          window.location.href = "/account";
          return;
        }
        // 刚设置解锁 cookie，必须全页跳转让服务端重新渲染；客户端路由会撞 RSC 缓存。
        // 跳之前先把「锁扣弹开 + 翻开本子」演完（减少动态偏好的读者直接走）
        if (reduce) {
          goHome();
          return;
        }
        setOpened(true);
        setBook(true);
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      // 服务端会按 cookie 语言返回已本地化的 error；没有时用当前语言兜底
      setError(data.error ?? t("lock.error.wrong"));
      setShake(true);
      setTimeout(() => setShake(false), 500);
      inputRef.current?.focus();
      inputRef.current?.select();
    } catch {
      setError(t("lock.error.network"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-sm [perspective:1200px]">
      <motion.form
        onSubmit={submit}
        style={{ transformOrigin: "left center" }}
        animate={opened ? { rotateY: -26, x: -18, opacity: 0, scale: 1.02 } : { rotateY: 0, x: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className={cn("card-paper w-full px-8 py-10 text-center", shake && "shake")}
      >
        <p className="text-ink-soft/60">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={opened ? "open" : "locked"}
              className={cn("inline-block", opened && "text-rose-deep")}
              initial={{ scale: 0.5, rotate: -24, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.6, rotate: 18, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 17 }}
            >
              {opened ? <LockKeyOpen weight="fill" className="size-9" /> : <Lock weight="fill" className="size-9" />}
            </motion.span>
          </AnimatePresence>
        </p>
        <h1 className="mt-4 text-3xl font-bold">
          {opened ? t("lock.title.opened") : t("lock.title.closed")}
        </h1>
        <p className="mt-3 text-ink-soft">
          {opened ? t("lock.sub.opened") : t("lock.sub.closed")}
        </p>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder={t("lock.username")}
          autoFocus
          autoComplete="username"
          disabled={opened}
          aria-label={t("lock.username.aria")}
          className={cn(
            "mt-7 w-full rounded-2xl border-2 bg-paper px-4 py-3 text-center text-lg placeholder:text-ink-soft/50",
            error ? "border-rose-deep/60" : "border-ink/15 focus:border-rose"
          )}
        />
        <input
          ref={inputRef}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t("lock.placeholder")}
          autoComplete="current-password"
          disabled={opened}
          aria-label={t("lock.aria")}
          className={cn(
            "mt-4 w-full rounded-2xl border-2 bg-paper px-4 py-3 text-center text-lg tracking-[0.3em] placeholder:tracking-normal placeholder:text-ink-soft/50",
            error ? "border-rose-deep/60" : "border-ink/15 focus:border-rose"
          )}
        />
        {error && <p className="mt-3 text-sm font-bold text-rose-deep">{error}</p>}
        {demoHint && (
          <p className="mt-3 rounded-full bg-butter/50 px-3 py-1.5 text-xs font-bold text-ink-soft">🌱 {demoHint}</p>
        )}
        <button
          type="submit"
          disabled={busy || opened || password.length === 0 || username.length === 0}
          className="btn-primary mt-6 w-full justify-center"
        >
          <LockKeyOpen weight="bold" className="size-5" />
          {opened ? t("lock.cta.opened") : busy ? t("lock.cta.busy") : t("lock.cta.closed")}
        </button>
        {/* 不进来也没关系：访客模式随处可以进，看公开的那些就好 */}
        <button
          type="button"
          onClick={goHome}
          disabled={opened}
          className="mt-3 w-full rounded-full border border-ink/15 px-4 py-2.5 text-sm font-bold text-ink-soft transition hover:bg-ink/5 hover:text-ink disabled:opacity-50"
        >
          {t("lock.guest")}
        </button>
        <p className="mt-6 font-script text-xl text-ink-soft/60">{t("lock.psst")}</p>
      </motion.form>
      {book && <BookFlip phase="opening" onDone={goHome} />}
    </div>
  );
}
