"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { PenNib } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/LocaleProvider";

/** /write 的登录门：用户名 + 密码（两人对等，谁登录谁就能写）。
 *  笔是限时的：不勾「这台设备是我自己的」，
 *  默认几小时后自动收回（在别人手机上拿过一次笔也不会一直挂着） */
export function PenGate({ demoHint }: { demoHint?: string }) {
  const t = useT();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      // /api/lock：用户名+密码，登录成功同时拿到读会话和写会话
      const res = await fetch("/api/lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, remember }),
      });
      if (res.ok) {
        const data = (await res.json().catch(() => ({}))) as { mustChange?: boolean };
        // 还没改过默认密码：先带去 /account 改密；否则重新加载拿写作台
        if (data.mustChange) {
          window.location.href = "/account";
          return;
        }
        window.location.reload();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      // 服务端会按 cookie 语言返回已本地化的 error（口令不对 / 限流 429）；没有时用当前语言兜底
      setError(data.error ?? t("gate.error.wrong"));
      setShake(true);
      setTimeout(() => setShake(false), 500);
      inputRef.current?.focus();
      inputRef.current?.select();
    } catch {
      setError(t("gate.error.network"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center py-16">
      <form onSubmit={submit} className={cn("card-paper w-full max-w-sm px-8 py-10 text-center", shake && "shake")}>
        <p className="text-rose-deep">
          <PenNib weight="fill" className="mx-auto size-9" />
        </p>
        <h1 className="mt-4 text-3xl font-bold">{t("gate.title")}</h1>
        <p className="mt-3 text-ink-soft">{t("gate.sub")}</p>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder={t("gate.username")}
          autoFocus
          autoComplete="username"
          aria-label={t("gate.username")}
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
          placeholder={t("gate.placeholder")}
          autoComplete="current-password"
          aria-label={t("gate.aria")}
          className={cn(
            "mt-4 w-full rounded-2xl border-2 bg-paper px-4 py-3 text-center text-lg tracking-[0.2em] placeholder:tracking-normal placeholder:text-ink-soft/50",
            error ? "border-rose-deep/60" : "border-ink/15 focus:border-rose"
          )}
        />
        {error && <p className="mt-3 text-sm font-bold text-rose-deep">{error}</p>}
        {demoHint && (
          <p className="mt-3 rounded-full bg-butter/50 px-3 py-1.5 text-xs font-bold text-ink-soft">🌱 {demoHint}</p>
        )}
        <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 text-sm text-ink-soft">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="size-4 accent-rose-deep"
          />
          {t("gate.remember")}
        </label>
        <button
          type="submit"
          disabled={busy || password.length === 0 || username.length === 0}
          className="btn-primary mt-5 w-full justify-center"
        >
          {busy ? t("gate.busy") : t("gate.submit")}
        </button>
        <Link href="/" className="link-soft mt-5 text-sm">
          {t("gate.leave")}
        </Link>
      </form>
    </div>
  );
}
