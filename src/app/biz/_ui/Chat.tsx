"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { fmtDay, fmtTime, todayKey, useBiz } from "./store";
import { Avatar } from "./kit";

const QUICK = ["❤️", "😘", "🥺", "😂", "Neredesin?", "Geliyorum 🏃", "Özledim"];

/** Emoji-only messages render big, like every phone does. */
function isEmojiOnly(t: string): boolean {
  return /^(\p{Extended_Pictographic}|\p{Emoji_Component}|\s){1,8}$/u.test(t) && !/\d/.test(t);
}

export default function Chat() {
  const { s, me, partner, act, fast } = useBiz();
  const [text, setText] = useState("");
  const [hearts, setHearts] = useState<number[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  // Poll faster while the chat is open.
  useEffect(() => {
    fast(true);
    return () => fast(false);
  }, [fast]);

  useLayoutEffect(() => {
    end.current?.scrollIntoView({ behavior: first.current ? "auto" : "smooth" });
    first.current = false;
  }, [s.msgs.length]);

  // Mark as read.
  const last = s.msgs[s.msgs.length - 1];
  useEffect(() => {
    if (last && last.by !== me.id && last.at > (s.seen[me.id] ?? 0)) act("seen", { at: last.at });
  }, [last, me.id, s.seen, act]);

  async function send(t: string) {
    const v = t.trim();
    if (!v) return;
    setText("");
    await act("msg.send", { text: v });
  }

  async function ping() {
    setHearts((h) => [...h, Date.now()]);
    setTimeout(() => setHearts((h) => h.slice(1)), 1700);
    await act("msg.ping");
  }

  const partnerSeen = partner ? (s.seen[partner.id] ?? 0) : 0;
  const lastMine = [...s.msgs].reverse().find((m) => m.by === me.id);

  return (
    <div className="flex h-[calc(100svh-env(safe-area-inset-top))] flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
      <header className="flex items-center gap-3 border-b border-line/60 px-1 py-3">
        {partner && <Avatar uid={partner.id} size={42} />}
        <div>
          <p className="font-display text-xl leading-tight font-semibold">{partner?.name}</p>
          <p className="text-xs text-ink-faint">sadece ikiniz 🔒</p>
        </div>
      </header>

      <div className="no-scrollbar flex-1 space-y-1.5 overflow-y-auto py-4">
        {s.msgs.length === 0 && (
          <div className="py-16 text-center text-ink-faint">
            <p className="text-4xl">💌</p>
            <p className="mt-2">İlk mesajı sen at.</p>
          </div>
        )}
        {s.msgs.map((m, i) => {
          const day = todayKey(new Date(m.at));
          const sep = i === 0 || todayKey(new Date(s.msgs[i - 1].at)) !== day;
          const mine = m.by === me.id;
          const big = m.kind === "text" && isEmojiOnly(m.text);
          return (
            <div key={m.id}>
              {sep && <p className="py-3 text-center text-[11px] font-bold text-ink-faint">{day === todayKey() ? "Bugün" : fmtDay(day, { day: "numeric", month: "long" })}</p>}
              {m.kind === "ping" ? (
                <div className="flex justify-center py-1">
                  <span className="rounded-full bg-rose-soft px-4 py-2 text-sm font-bold text-rose">
                    {s.profiles[m.by]?.emoji} {mine ? "Onu düşündüğünü söyledin" : `${s.profiles[m.by]?.name} seni düşünüyor`} 💗 · {fmtTime(m.at)}
                  </span>
                </div>
              ) : (
                <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={
                      big
                        ? "px-1 text-5xl leading-tight"
                        : `max-w-[78%] rounded-3xl px-4 py-2.5 text-[16px] leading-snug break-words whitespace-pre-wrap ${mine ? "rounded-br-lg bg-ink text-paper" : "rounded-bl-lg bg-card shadow-soft"}`
                    }
                  >
                    {m.text}
                    {!big && <span className={`ml-2 align-bottom text-[10px] ${mine ? "text-paper/50" : "text-ink-faint"}`}>{fmtTime(m.at)}</span>}
                  </div>
                </div>
              )}
              {lastMine?.id === m.id && partnerSeen >= m.at && <p className="pt-0.5 pr-2 text-right text-[11px] text-ink-faint">Görüldü</p>}
            </div>
          );
        })}
        <div ref={end} />
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
        {QUICK.map((q) => (
          <button key={q} onClick={() => send(q)} className="h-9 shrink-0 rounded-full bg-card px-3 text-sm font-bold shadow-soft">
            {q}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
        className="relative flex items-end gap-2"
      >
        <button type="button" onClick={ping} className="relative h-12 w-12 shrink-0 rounded-2xl bg-rose-soft text-2xl" aria-label="Seni düşünüyorum gönder">
          💗
          {hearts.map((h) => (
            <span key={h} className="animate-float-heart pointer-events-none absolute inset-0 flex items-center justify-center text-2xl">
              💗
            </span>
          ))}
        </button>
        <textarea
          value={text}
          rows={1}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) {
              e.preventDefault();
              send(text);
            }
          }}
          placeholder="Mesaj…"
          className="max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-2xl border border-line bg-card px-4 py-3 outline-none focus:border-rose"
        />
        <button className="h-12 w-12 shrink-0 rounded-2xl bg-ink text-xl text-paper disabled:opacity-40" disabled={!text.trim()} aria-label="Gönder">
          ↑
        </button>
      </form>
    </div>
  );
}
