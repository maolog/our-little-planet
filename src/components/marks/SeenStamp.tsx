"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { actorName } from "@/lib/reader";
import type { SeenState } from "@/lib/marks";
import { useT } from "@/i18n/LocaleProvider";

function stampLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

/** 一枚盖好的章（红墨小圆章，微微歪斜，像真的按在纸上） */
function StampedMark({ line1, date, label, className }: { line1: string; date: string; label: string; className?: string }) {
  return (
    <motion.span
      aria-label={label}
      initial={{ scale: 1.8, opacity: 0, rotate: 20 }}
      animate={{ scale: 1, opacity: 1, rotate: 9 }}
      transition={{ type: "spring", stiffness: 320, damping: 15 }}
      className={cn(
        "stamp-blend inline-flex select-none flex-col items-center justify-center rounded-full border-2 border-rose-deep/60 px-3 py-1.5",
        "font-round text-[11px] font-bold leading-tight tracking-widest text-rose-deep/85",
        className
      )}
      style={{ background: "color-mix(in srgb, var(--color-rose-deep) 6%, transparent)" }}
    >
      <span>{line1}</span>
      <span className="text-[10px] opacity-75">{date}</span>
    </motion.span>
  );
}

/** 已阅印章：每人每页一枚——我盖的（可点「啪」地盖实），和对方盖的（只读，标明是谁）。
 *  没盖时是一枚淡淡的虚线章「看过就盖个章」；两人都盖了就并排两枚 */
export function SeenStamp({
  entryId,
  seen,
  className,
}: {
  entryId: string;
  /** 我盖的（mine）+ 对方盖的（theirs），由 seenMap 算好传入；缺省 = 两人都没盖 */
  seen?: SeenState | null;
  className?: string;
}) {
  const t = useT();
  const mine = seen?.mine ?? null;
  const theirs = seen?.theirs ?? null;
  const [myStamp, setMyStamp] = useState<string | null>(mine);
  const [busy, setBusy] = useState(false);

  async function stamp() {
    if (busy || myStamp) return;
    setBusy(true);
    try {
      const res = await fetch("/api/marks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entryId, kind: "seen" }),
      });
      const data = (await res.json().catch(() => ({}))) as { createdAt?: string };
      if (res.ok && data.createdAt) setMyStamp(data.createdAt);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className={cn("inline-flex flex-wrap items-center justify-end gap-2", className)}>
      {/* 对方的章：只读，标明是谁盖的 */}
      {theirs && (
        <StampedMark
          line1={t("stamp.seenBy", { name: actorName(theirs.actor) })}
          date={stampLabel(theirs.at)}
          label={t("stamp.seenByAria", { name: actorName(theirs.actor), date: stampLabel(theirs.at) })}
        />
      )}
      {/* 我的章：盖过就展示，没盖给一枚可点的虚线章 */}
      {myStamp ? (
        <StampedMark
          line1={t("stamp.seen")}
          date={stampLabel(myStamp)}
          label={t("stamp.seenAria", { date: stampLabel(myStamp) })}
        />
      ) : (
        <button
          type="button"
          onClick={stamp}
          disabled={busy}
          className={cn(
            "inline-flex rotate-3 select-none items-center rounded-full border-2 border-dashed border-ink/25 px-3 py-1.5",
            "font-round text-[11px] font-bold tracking-widest text-ink-soft/60 transition",
            "hover:border-rose/60 hover:text-rose-deep/80 disabled:opacity-50"
          )}
        >
          {busy ? t("stamp.busy") : t("stamp.hint")}
        </button>
      )}
    </span>
  );
}
