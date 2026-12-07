"use client";

import { useState } from "react";
import {
  Check,
  Key,
  PencilSimple,
  ShieldCheck,
  SpinnerGap,
  TrashSimple,
  UserPlus,
  X,
} from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { useToast } from "@/components/Toast";
import { useT } from "@/i18n/LocaleProvider";
import type { ClientUser } from "@/lib/users";

const inputCls =
  "w-full rounded-xl border-2 border-ink/15 bg-paper px-3 py-2 text-sm outline-none placeholder:text-ink-soft/50 focus:border-rose";

/** ISO 时间 → 「YYYY.MM.DD」（固定东八区，服务端/客户端渲染一致） */
function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const t = new Date(d.getTime() + 8 * 3600_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}.${p(t.getUTCMonth() + 1)}.${p(t.getUTCDate())}`;
}

/** 用户管理（/write/users）：新增用户、改用户名/显示名/角色、重设密码、删除。
 *  保护规则在服务端也有一份：不能删自己、不能删/降级最后一个管理员 */
export function UserManager({ initialUsers, currentUserId }: { initialUsers: ClientUser[]; currentUserId: string }) {
  const toast = useToast();
  const t = useT();
  const [users, setUsers] = useState<ClientUser[]>(initialUsers);
  const adminCount = users.filter((u) => u.role === "admin").length;

  /* ---- 新增 ---- */
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "member">("member");
  const [adding, setAdding] = useState(false);

  async function addUser(e: React.FormEvent) {
    e.preventDefault();
    if (adding) return;
    setAdding(true);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, role, displayName: displayName || null }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) as { user?: ClientUser; error?: string };
    setAdding(false);
    if (res?.ok && data.user) {
      setUsers((prev) => [...prev, data.user!]);
      setUsername("");
      setDisplayName("");
      setPassword("");
      setRole("member");
      toast(t("wu.addOk", { name: data.user.username }));
    } else {
      toast(data.error ?? t("wu.saveFail"), "error");
    }
  }

  /* ---- 编辑 ---- */
  const [editingId, setEditingId] = useState<string | null>(null);

  function onSaved(user: ClientUser) {
    setUsers((prev) => prev.map((u) => (u.id === user.id ? user : u)));
    setEditingId(null);
  }

  async function onDelete(user: ClientUser) {
    if (!window.confirm(t("wu.delConfirm", { name: user.username }))) return;
    const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" }).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) as { error?: string };
    if (res?.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      if (editingId === user.id) setEditingId(null);
      toast(t("wu.delOk", { name: user.username }));
    } else {
      toast(data.error ?? t("wu.saveFail"), "error");
    }
  }

  return (
    <div className="space-y-6">
      {/* 新增用户 */}
      <form onSubmit={addUser} className="card-paper px-5 py-5">
        <p className="flex items-center gap-2 font-bold">
          <UserPlus weight="fill" className="size-5 text-rose-deep" />
          {t("wu.addTitle")}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">{t("wu.addHint")}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-bold text-ink-soft">
            {t("wu.username")}
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="off"
              required
              className={cn(inputCls, "mt-1.5")}
            />
          </label>
          <label className="block text-sm font-bold text-ink-soft">
            {t("wu.displayName")}
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              autoComplete="off"
              placeholder={t("wu.displayNamePh")}
              className={cn(inputCls, "mt-1.5")}
            />
          </label>
          <label className="block text-sm font-bold text-ink-soft">
            {t("wu.initPassword")}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
              className={cn(inputCls, "mt-1.5")}
            />
          </label>
          <label className="block text-sm font-bold text-ink-soft">
            {t("wu.role")}
            <select
              value={role}
              onChange={(e) => setRole(e.target.value === "admin" ? "admin" : "member")}
              className={cn(inputCls, "mt-1.5")}
            >
              <option value="member">{t("wu.roleMember")}</option>
              <option value="admin">{t("wu.roleAdmin")}</option>
            </select>
          </label>
        </div>
        <button type="submit" disabled={adding || !username.trim() || !password} className="btn-primary mt-4 px-5 py-2 text-sm">
          {adding ? <SpinnerGap className="size-4 animate-spin" /> : <UserPlus weight="bold" className="size-4" />}
          {adding ? t("wu.addBusy") : t("wu.add")}
        </button>
      </form>

      {/* 用户列表 */}
      <div className="space-y-2.5">
        {users.map((u) => (
          <UserRow
            key={u.id}
            user={u}
            isSelf={u.id === currentUserId}
            isLastAdmin={u.role === "admin" && adminCount <= 1}
            editing={editingId === u.id}
            onEdit={() => setEditingId(editingId === u.id ? null : u.id)}
            onCancel={() => setEditingId(null)}
            onSaved={onSaved}
            onDelete={() => void onDelete(u)}
          />
        ))}
      </div>
    </div>
  );
}

function UserRow({
  user,
  isSelf,
  isLastAdmin,
  editing,
  onEdit,
  onCancel,
  onSaved,
  onDelete,
}: {
  user: ClientUser;
  isSelf: boolean;
  isLastAdmin: boolean;
  editing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSaved: (user: ClientUser) => void;
  onDelete: () => void;
}) {
  const toast = useToast();
  const t = useT();
  const [username, setUsername] = useState(user.username);
  const [displayName, setDisplayName] = useState(user.displayName ?? "");
  const [role, setRole] = useState<"admin" | "member">(user.role);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  // 进入编辑时把草稿重置成当前值（取消后重进不残留）
  function startEdit() {
    setUsername(user.username);
    setDisplayName(user.displayName ?? "");
    setRole(user.role);
    setPassword("");
    onEdit();
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    const body: Record<string, unknown> = { username, displayName: displayName || null, role };
    if (password) body.password = password;
    const res = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) as { user?: ClientUser; error?: string };
    setBusy(false);
    if (res?.ok && data.user) {
      onSaved(data.user);
      toast(t("wu.saveOk", { name: data.user.username }));
    } else {
      toast(data.error ?? t("wu.saveFail"), "error");
    }
  }

  const noDelete = isSelf || isLastAdmin;

  return (
    <div className="card-paper px-5 py-4">
      <div className="flex items-center gap-4">
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-xl",
            user.role === "admin" ? "bg-butter text-ink" : "bg-mist text-ink"
          )}
        >
          {user.role === "admin" ? <ShieldCheck weight="fill" className="size-5" /> : <Key weight="fill" className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-bold">
            <span className="truncate">{user.displayName || user.username}</span>
            {user.displayName && <span className="truncate font-round text-xs font-normal tracking-wider text-ink-soft">@{user.username}</span>}
            {isSelf && <span className="rounded-full bg-rose-soft px-2 py-0.5 font-round text-[11px] font-bold text-rose-deep">{t("wu.you")}</span>}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 font-round text-xs tracking-wider text-ink-soft">
            <span>{user.role === "admin" ? t("wu.roleAdmin") : t("wu.roleMember")}</span>
            {user.mustChangePassword && (
              <span className="rounded-full bg-butter/60 px-2 py-0.5 font-bold text-ink">{t("wu.mustChange")}</span>
            )}
            <span>{t("wu.createdAt", { date: fmtDate(user.createdAt) })}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={editing ? onCancel : startEdit}
          aria-label={editing ? t("action.cancel") : t("action.edit")}
          className="grid size-9 place-items-center rounded-full text-ink-soft transition hover:bg-ink/5 hover:text-ink"
        >
          {editing ? <X className="size-4" weight="bold" /> : <PencilSimple className="size-4" />}
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={noDelete}
          aria-label={t("action.delete")}
          title={isSelf ? t("wu.selfNoDelete") : isLastAdmin ? t("wu.lastAdminNoDelete") : undefined}
          className={cn(
            "grid size-9 place-items-center rounded-full transition",
            noDelete ? "cursor-not-allowed text-ink/20" : "text-ink-soft hover:bg-rose-soft hover:text-rose-deep"
          )}
        >
          <TrashSimple className="size-4" />
        </button>
      </div>

      {editing && (
        <div className="mt-4 border-t border-ink/10 pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-bold text-ink-soft">
              {t("wu.username")}
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="off" className={cn(inputCls, "mt-1.5")} />
            </label>
            <label className="block text-sm font-bold text-ink-soft">
              {t("wu.displayName")}
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                autoComplete="off"
                placeholder={t("wu.displayNamePh")}
                className={cn(inputCls, "mt-1.5")}
              />
            </label>
            <label className="block text-sm font-bold text-ink-soft">
              {t("wu.newPassword")}
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                placeholder={t("wu.newPasswordPh")}
                className={cn(inputCls, "mt-1.5")}
              />
            </label>
            <label className="block text-sm font-bold text-ink-soft">
              {t("wu.role")}
              <select
                value={role}
                onChange={(e) => setRole(e.target.value === "admin" ? "admin" : "member")}
                disabled={isLastAdmin && role === "admin"}
                title={isLastAdmin && role === "admin" ? t("wu.lastAdminNoDemote") : undefined}
                className={cn(inputCls, "mt-1.5 disabled:cursor-not-allowed disabled:opacity-60")}
              >
                <option value="member">{t("wu.roleMember")}</option>
                <option value="admin">{t("wu.roleAdmin")}</option>
              </select>
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => void save()} disabled={busy || !username.trim()} className="btn-primary px-5 py-2 text-sm">
              {busy ? <SpinnerGap className="size-4 animate-spin" /> : <Check weight="bold" className="size-4" />}
              {busy ? t("wu.saveBusy") : t("wu.save")}
            </button>
            <button type="button" onClick={onCancel} className="btn-ghost px-5 py-2 text-sm">
              {t("action.cancel")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
