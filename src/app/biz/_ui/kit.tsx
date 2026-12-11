"use client";

import { useEffect, useRef, useState } from "react";
import { fmtTime, useBiz } from "./store";

export function Avatar({ uid, size = 36 }: { uid: string; size?: number }) {
  const { s } = useBiz();
  const p = s.profiles[uid];
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full ring-2 ring-white"
      style={{ width: size, height: size, background: `${p?.color ?? "#ccc"}22`, fontSize: size * 0.55 }}
      title={p?.name}
    >
      {p?.emoji ?? "🙂"}
    </span>
  );
}

export function Card({ children, className = "", onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag onClick={onClick} className={`block w-full rounded-3xl bg-card p-4 text-left shadow-soft ${onClick ? "transition active:scale-[0.99]" : ""} ${className}`}>
      {children}
    </Tag>
  );
}

export function H({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mt-7 mb-3 flex items-end justify-between px-1">
      <h2 className="font-display text-xl font-semibold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

export function PageTitle({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-3 px-1 pt-4 pb-2">
      <div>
        <h1 className="font-display text-[30px] leading-tight font-semibold tracking-tight">{title}</h1>
        {sub && <p className="mt-0.5 text-[15px] text-ink-soft">{sub}</p>}
      </div>
      {right}
    </header>
  );
}

export function Chip({ active, children, onClick }: { active?: boolean; children: React.ReactNode; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`h-10 shrink-0 rounded-full px-4 text-sm font-bold whitespace-nowrap transition active:scale-95 ${
        active ? "bg-ink text-paper" : "bg-card text-ink-soft shadow-soft"
      }`}
    >
      {children}
    </button>
  );
}

export function Btn({
  children,
  onClick,
  kind = "primary",
  className = "",
  disabled,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  kind?: "primary" | "rose" | "ghost" | "soft";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const k = {
    primary: "bg-ink text-paper shadow-lift",
    rose: "bg-rose text-white shadow-lift",
    ghost: "bg-transparent text-ink-soft",
    soft: "bg-cream text-ink",
  }[kind];
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`h-12 rounded-2xl px-5 font-bold transition active:scale-[0.97] disabled:opacity-50 ${k} ${className}`}>
      {children}
    </button>
  );
}

export function Field(props: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const { label, className = "", ...rest } = props;
  return (
    <label className="block">
      {label && <span className="mb-1.5 block px-1 text-sm font-bold text-ink-soft">{label}</span>}
      <input {...rest} className={`h-12 w-full rounded-2xl border border-line bg-paper px-4 outline-none focus:border-rose ${className}`} />
    </label>
  );
}

export function Area(props: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  const { label, className = "", ...rest } = props;
  return (
    <label className="block">
      {label && <span className="mb-1.5 block px-1 text-sm font-bold text-ink-soft">{label}</span>}
      <textarea {...rest} className={`w-full rounded-2xl border border-line bg-paper px-4 py-3 outline-none focus:border-rose ${className}`} />
    </label>
  );
}

/** A bottom sheet — the one modal pattern used everywhere. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Kapat" className="animate-fade absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="animate-rise pb-safe relative max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-t-[32px] bg-card px-5 pt-3 shadow-lift">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
        {title && <h3 className="mb-4 font-display text-2xl font-semibold tracking-tight">{title}</h3>}
        {children}
        <div className="h-4" />
      </div>
    </div>
  );
}

/** Comment thread on anything with an id: a plan, an event, a place, a list item. */
export function Comments({ target }: { target: string }) {
  const { s, act } = useBiz();
  const [text, setText] = useState("");
  const list = s.comments.filter((c) => c.target === target);
  const end = useRef<HTMLDivElement>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText("");
    await act("comment.add", { target, text: t });
    end.current?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="mt-5">
      <p className="mb-2 px-1 text-sm font-bold text-ink-soft">💬 Yorumlar {list.length > 0 && `(${list.length})`}</p>
      <div className="space-y-2.5">
        {list.map((c) => (
          <div key={c.id} className={`flex gap-2 ${c.by === s.me ? "flex-row-reverse" : ""}`}>
            <Avatar uid={c.by} size={28} />
            <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 ${c.by === s.me ? "bg-rose-soft" : "bg-cream"}`}>
              <p className="text-[15px] break-words whitespace-pre-wrap">{c.text}</p>
              <p className="mt-0.5 text-[11px] text-ink-faint">
                {fmtTime(c.at)}
                {c.by === s.me && (
                  <button className="ml-2 underline" onClick={() => act("comment.delete", { id: c.id })}>
                    sil
                  </button>
                )}
              </p>
            </div>
          </div>
        ))}
        {list.length === 0 && <p className="px-1 text-sm text-ink-faint">Henüz yorum yok. İlk sen yaz.</p>}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="mt-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Bir şey yaz…"
          className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-paper px-4 outline-none focus:border-rose"
        />
        <button className="h-12 w-12 shrink-0 rounded-2xl bg-ink text-lg text-paper" aria-label="Gönder">
          ↑
        </button>
      </form>
    </div>
  );
}

export function useCommentCount(target: string): number {
  const { s } = useBiz();
  return s.comments.filter((c) => c.target === target).length;
}

/** Hearts for both people on an item: mine is a button, theirs an indicator. */
export function LikePair({ id, onToggle }: { id: string; onToggle: () => void }) {
  const { s, me, partner } = useBiz();
  const mine = Boolean(s.likes[me.id]?.[id]);
  const theirs = partner ? Boolean(s.likes[partner.id]?.[id]) : false;
  return (
    <div className="flex items-center gap-1.5">
      {theirs && (
        <span className="flex h-9 items-center gap-1 rounded-full bg-sky-soft px-2.5 text-xs font-bold text-sky" title={`${partner?.name} gitmek istiyor`}>
          {partner?.emoji} ♥
        </span>
      )}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={`flex h-9 items-center gap-1 rounded-full px-3 text-sm font-bold transition active:scale-90 ${mine ? "bg-rose text-white" : "bg-cream text-ink-soft"}`}
        aria-pressed={mine}
      >
        {mine ? "♥ Gidelim" : "♡ Gidelim"}
      </button>
    </div>
  );
}
