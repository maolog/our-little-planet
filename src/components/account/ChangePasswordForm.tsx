"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Key } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/LocaleProvider";

/** 改密码表单（/account）：首登被引导到这儿改掉默认密码，改完才放行去写作台；
 *  之后想换密码也是这个表单（改完停在本页显示成功） */
export function ChangePasswordForm({ mustChange }: { mustChange: boolean }) {
  const t = useT();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function shakeAndFocus() {
    setShake(true);
    setTimeout(() => setShake(false), 500);
    inputRef.current?.focus();
    inputRef.current?.select();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirm }),
      });
      if (res.ok) {
        if (mustChange) {
          // 首登强制改密：改完直接进写作台（cookie 不绑密码，不用重新登录）
          window.location.href = "/write";
          return;
        }
        setDone(true);
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? t("account.network"));
      shakeAndFocus();
    } catch {
      setError(t("account.network"));
    } finally {
      setBusy(false);
    }
  }

  const inputCls = (bad: boolean) =>
    cn(
      "mt-3 w-full rounded-2xl border-2 bg-paper px-4 py-3 text-center text-lg placeholder:text-ink-soft/50",
      bad ? "border-rose-deep/60" : "border-ink/15 focus:border-rose"
    );

  return (
    <div className="w-full max-w-sm">
      <form onSubmit={submit} className={cn("card-paper w-full px-8 py-10 text-center", shake && "shake")}>
        <p className="text-rose-deep">
          <Key weight="fill" className="mx-auto size-9" />
        </p>
        <h1 className="mt-4 text-3xl font-bold">{t("account.heading")}</h1>
        <p className="mt-3 text-sm text-ink-soft">{mustChange ? t("account.forced") : t("account.sub")}</p>
        {done ? (
          <>
            <p className="mt-7 rounded-full bg-matcha/20 px-4 py-3 font-bold text-ink">{t("account.success")}</p>
            <Link href="/" className="btn-primary mt-6 inline-flex w-full justify-center">
              {t("account.done")}
            </Link>
          </>
        ) : (
          <>
            <label className="mt-6 block text-left text-sm font-bold text-ink-soft" htmlFor="new-pw">
              {t("account.new")}
            </label>
            <input
              id="new-pw"
              ref={inputRef}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("account.hint")}
              autoFocus
              autoComplete="new-password"
              disabled={busy}
              className={inputCls(Boolean(error))}
            />
            <label className="mt-4 block text-left text-sm font-bold text-ink-soft" htmlFor="confirm-pw">
              {t("account.confirm")}
            </label>
            <input
              id="confirm-pw"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={t("account.hint")}
              autoComplete="new-password"
              disabled={busy}
              className={inputCls(Boolean(error))}
            />
            {error && <p className="mt-3 text-sm font-bold text-rose-deep">{error}</p>}
            <button
              type="submit"
              disabled={busy || password.length === 0 || confirm.length === 0}
              className="btn-primary mt-6 w-full justify-center"
            >
              {busy ? t("account.busy") : t("account.cta")}
            </button>
            {!mustChange && (
              <Link href="/" className="link-soft mt-5 block text-sm text-ink-soft">
                {t("account.done")}
              </Link>
            )}
          </>
        )}
      </form>
    </div>
  );
}
