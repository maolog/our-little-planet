"use client";

import { useRef, useState } from "react";
import { DoorOpen, Password } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/LocaleProvider";

/** 写作台登录表单：用户名 + 密码 + 可选记住设备，一步提交。
 *  服务端算好 next（两人都能进写作台），首登改密的账号会被带去 /account */
export function DeskForm({ next = "/write", demoHint }: { next?: string; demoHint?: string }) {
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
      const res = await fetch("/api/desk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, remember }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; next?: string; mustChange?: boolean; error?: string };
      if (res.ok && data.ok) {
        if (data.mustChange) {
          window.location.href = "/account";
          return;
        }
        window.location.assign(data.next ?? next);
        return;
      }
      setError(data.error ?? t("desk.error.wrong"));
      setShake(true);
      setTimeout(() => setShake(false), 500);
      inputRef.current?.focus();
      inputRef.current?.select();
    } catch {
      setError(t("desk.error.network"));
    } finally {
      setBusy(false);
    }
  }

  const fieldCls = cn(
    "mt-4 w-full rounded-2xl border-2 border-ink/15 bg-paper px-4 py-3 text-center text-lg placeholder:text-ink-soft/50 focus:border-rose"
  );

  return (
    <form
      onSubmit={submit}
      className={cn(
        "card-paper flex w-full max-w-sm flex-col items-center px-8 py-10 text-center",
        shake && "shake",
        busy && "opacity-80"
      )}
      style={{ transition: "opacity .3s" }}
    >
      <p className="text-rose-deep">
        <DoorOpen weight="fill" className="mx-auto size-10" />
      </p>
      <h1 className="mt-4 text-3xl font-bold">{t("desk.title")}</h1>
      <p className="mt-3 text-sm text-ink-soft">{t("desk.sub")}</p>

      <input
        type="text"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder={t("desk.username")}
        aria-label={t("desk.username")}
        autoComplete="username"
        disabled={busy}
        autoFocus
        className={cn(fieldCls, "mt-7")}
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={t("desk.placeholder")}
        aria-label={t("desk.aria")}
        autoComplete="current-password"
        disabled={busy}
        ref={inputRef}
        className={fieldCls}
      />
      {error && <p className="mt-3 text-sm font-bold text-rose-deep">{error}</p>}

      <button
        type="submit"
        disabled={busy || password.length === 0 || username.length === 0}
        className="btn-primary mt-6 w-full justify-center"
      >
        {busy ? t("desk.busy") : t("desk.cta")}
      </button>

      <label className="mt-5 flex cursor-pointer items-center justify-center gap-2 text-sm text-ink-soft">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          disabled={busy}
          className="size-4 accent-rose"
        />
        {t("desk.remember")}
      </label>

      <p className="mt-6 flex items-center gap-1.5 text-xs font-bold text-ink-soft">
        <Password weight="duotone" className="size-4 text-ink-soft/60" />
        {t("desk.psst")}
      </p>
      {demoHint && <p className="mt-2 text-xs text-ink-soft/70">{demoHint}</p>}
    </form>
  );
}
