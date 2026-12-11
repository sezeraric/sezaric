"use client";

import { useMemo, useState } from "react";
import type { State, TasteItem, Vote } from "@/lib/biz/types";
import { TASTES, TASTE_CATS } from "@/lib/biz/seeds";
import { useBiz } from "./store";
import { Btn, Chip, Comments, Sheet } from "./kit";

const VOTES: { v: Vote; label: string; emoji: string; cls: string }[] = [
  { v: "hate", label: "Asla", emoji: "🤢", cls: "bg-ink text-paper" },
  { v: "ok", label: "Olur", emoji: "😐", cls: "bg-cream text-ink" },
  { v: "love", label: "Bayılırım", emoji: "😍", cls: "bg-rose text-white" },
];

function allItems(s: State): TasteItem[] {
  return [...TASTES, ...s.tasteCustom];
}

export function tasteSummary(s: State, me: string, partner?: string) {
  const items = allItems(s);
  const a = s.taste[me] ?? {};
  const b = partner ? (s.taste[partner] ?? {}) : {};
  let agree = 0;
  let both = 0;
  let bothLove = 0;
  let bothHate = 0;
  for (const it of items) {
    const x = a[it.id];
    const y = b[it.id];
    if (!x || !y) continue;
    both++;
    if (x === y) agree += 1;
    else if (x === "ok" || y === "ok") agree += 0.5;
    if (x === "love" && y === "love") bothLove++;
    if (x === "hate" && y === "hate") bothHate++;
  }
  return {
    percent: both ? Math.round((agree / both) * 100) : 0,
    bothLove,
    bothHate,
    todo: items.filter((it) => !a[it.id]).length,
  };
}

export default function Taste() {
  const { s, me, partner, act, toast } = useBiz();
  const [cat, setCat] = useState<TasteItem["cat"]>("yemek");
  const [view, setView] = useState<"oyla" | "sonuc">("oyla");
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("");
  const [talk, setTalk] = useState<TasteItem | null>(null);
  const [burst, setBurst] = useState<string | null>(null);

  const mine = s.taste[me.id] ?? {};
  const theirs = partner ? (s.taste[partner.id] ?? {}) : {};
  const items = useMemo(() => allItems(s).filter((i) => i.cat === cat), [s, cat]);
  const queue = items.filter((i) => !mine[i.id]);
  const current = queue[0];
  const sum = tasteSummary(s, me.id, partner?.id);

  async function vote(v: Vote) {
    if (!current) return;
    const it = current;
    const other = theirs[it.id];
    await act("taste.vote", { id: it.id, vote: v });
    if (other && other === v && v !== "ok") {
      setBurst(v === "love" ? `💞 Eşleşme! İkiniz de ${it.label} seviyorsunuz` : `🤝 İkiniz de ${it.label} sevmiyorsunuz`);
      setTimeout(() => setBurst(null), 1800);
    }
  }

  const voted = items.filter((i) => mine[i.id] && theirs[i.id]);
  const groups = [
    { title: "💞 İkiniz de bayılıyorsunuz", list: voted.filter((i) => mine[i.id] === "love" && theirs[i.id] === "love") },
    { title: "🤝 İkiniz de sevmiyorsunuz", list: voted.filter((i) => mine[i.id] === "hate" && theirs[i.id] === "hate") },
    { title: "⚔️ Tartışmalı", list: voted.filter((i) => (mine[i.id] === "love" && theirs[i.id] === "hate") || (mine[i.id] === "hate" && theirs[i.id] === "love")) },
    { title: "😐 Olur da olmaz da", list: voted.filter((i) => mine[i.id] === "ok" || theirs[i.id] === "ok").filter((i) => mine[i.id] !== theirs[i.id] || mine[i.id] === "ok") },
  ];
  const waitingOnThem = items.filter((i) => mine[i.id] && !theirs[i.id]).length;

  return (
    <div>
      <div className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft">
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
          <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--color-cream)" strokeWidth="4" />
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--color-rose)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(sum.percent / 100) * 97.4} 97.4`} />
          </svg>
          <span className="font-display text-xl font-semibold">%{sum.percent}</span>
        </div>
        <div className="text-sm">
          <p className="font-bold">Zevk uyumunuz</p>
          <p className="text-ink-soft">{sum.bothLove} ortak aşk, {sum.bothHate} ortak nefret</p>
          <p className="text-ink-faint">Diğerinin oyunu, sen oylayınca görürsün.</p>
        </div>
      </div>

      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {TASTE_CATS.map((c) => (
          <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
            {c.emoji} {c.label}
          </Chip>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 rounded-2xl bg-cream p-1 text-sm font-bold">
        <button onClick={() => setView("oyla")} className={`h-10 rounded-xl ${view === "oyla" ? "bg-card shadow-soft" : "text-ink-soft"}`}>
          Oyla {queue.length > 0 && `(${queue.length})`}
        </button>
        <button onClick={() => setView("sonuc")} className={`h-10 rounded-xl ${view === "sonuc" ? "bg-card shadow-soft" : "text-ink-soft"}`}>
          Eşleşmeler
        </button>
      </div>

      {view === "oyla" && (
        <div className="mt-4">
          {current ? (
            <div key={current.id} className="animate-pop rounded-[32px] bg-card p-6 text-center shadow-lift">
              <p className="text-xs font-bold text-ink-faint">{items.length - queue.length + 1} / {items.length}</p>
              <p className="mt-6 text-6xl">{current.emoji}</p>
              <p className="mt-4 font-display text-3xl font-semibold">{current.label}</p>
              <p className="mt-2 h-5 text-sm text-ink-faint">{theirs[current.id] ? `${partner?.name} oyladı 🤫` : ""}</p>
              <div className="mt-6 grid grid-cols-3 gap-2">
                {VOTES.map((v) => (
                  <button key={v.v} onClick={() => vote(v.v)} className={`flex flex-col items-center rounded-2xl py-3 font-bold transition active:scale-90 ${v.cls}`}>
                    <span className="text-2xl">{v.emoji}</span>
                    <span className="text-sm">{v.label}</span>
                  </button>
                ))}
              </div>
              <button onClick={() => act("taste.vote", { id: current.id, vote: "ok" })} className="mt-3 text-sm text-ink-faint underline">
                Bilmiyorum / geç
              </button>
            </div>
          ) : (
            <div className="rounded-3xl bg-card p-6 text-center shadow-soft">
              <p className="text-4xl">🎉</p>
              <p className="mt-2 font-bold">Bu kategoride hepsini oyladın</p>
              {waitingOnThem > 0 && <p className="text-sm text-ink-soft">{partner?.name} {waitingOnThem} tanesini henüz oylamadı.</p>}
              <Btn kind="soft" className="mt-4" onClick={() => setView("sonuc")}>
                Eşleşmeleri gör
              </Btn>
            </div>
          )}
          <button onClick={() => setAdding(true)} className="mt-3 w-full rounded-2xl border-2 border-dashed border-line py-3 text-sm font-bold text-ink-soft">
            + Listeye kendi {TASTE_CATS.find((c) => c.id === cat)?.label.toLocaleLowerCase("tr")} önerini ekle
          </button>
        </div>
      )}

      {view === "sonuc" && (
        <div className="mt-4 space-y-5">
          {voted.length === 0 && <p className="rounded-3xl bg-card p-5 text-center text-ink-faint shadow-soft">İkiniz de oyladıkça eşleşmeler burada çıkacak.</p>}
          {groups.map(
            (g) =>
              g.list.length > 0 && (
                <section key={g.title}>
                  <p className="mb-2 px-1 font-bold">{g.title} <span className="text-ink-faint">({g.list.length})</span></p>
                  <div className="flex flex-wrap gap-2">
                    {g.list.map((i) => (
                      <button key={i.id} onClick={() => setTalk(i)} className="rounded-full bg-card px-3.5 py-2 text-sm font-bold shadow-soft">
                        {i.label}
                      </button>
                    ))}
                  </div>
                </section>
              ),
          )}
          {Object.keys(mine).length > 0 && (
            <section>
              <p className="mb-2 px-1 text-sm font-bold text-ink-soft">Oylarını değiştir</p>
              <div className="space-y-1.5">
                {items.filter((i) => mine[i.id]).map((i) => (
                  <div key={i.id} className="flex items-center justify-between rounded-2xl bg-card px-3 py-2 shadow-soft">
                    <span className="text-sm font-bold">{i.label}</span>
                    <div className="flex gap-1">
                      {VOTES.map((v) => (
                        <button key={v.v} onClick={() => act("taste.vote", { id: i.id, vote: v.v })} className={`h-8 w-9 rounded-xl text-lg ${mine[i.id] === v.v ? "bg-ink" : "opacity-40"}`} aria-label={v.label}>
                          {v.emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {burst && (
        <div className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center px-8">
          <div className="animate-pop rounded-3xl bg-ink px-6 py-5 text-center text-lg font-bold text-paper shadow-lift">{burst}</div>
        </div>
      )}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Listeye ekle">
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!label.trim()) return;
            if (await act("taste.add", { cat, label })) {
              toast("Eklendi, o da oylayabilecek");
              setLabel("");
              setAdding(false);
            }
          }}
        >
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="ör. Kokoreç, Dune 2…" className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-paper px-4 outline-none" maxLength={60} />
          <Btn type="submit">Ekle</Btn>
        </form>
      </Sheet>

      <Sheet open={Boolean(talk)} onClose={() => setTalk(null)} title={talk?.label}>
        {talk && (
          <>
            <div className="flex gap-2 text-sm">
              <span className="rounded-full bg-rose-soft px-3 py-1.5 font-bold">{me.emoji} {VOTES.find((v) => v.v === mine[talk.id])?.label}</span>
              <span className="rounded-full bg-sky-soft px-3 py-1.5 font-bold">{partner?.emoji} {VOTES.find((v) => v.v === theirs[talk.id])?.label}</span>
            </div>
            <Comments target={talk.id} />
          </>
        )}
      </Sheet>
    </div>
  );
}
