"use client";

import { useMemo, useRef, useState } from "react";
import { PLACES, TASTES } from "@/lib/biz/seeds";
import { sign } from "@/lib/biz/zodiac";
import { fmtDay, useBiz } from "./store";
import { Avatar, Btn, Card, Comments, Field, PageTitle, Sheet } from "./kit";
import { useNav, type Sub } from "./App";
import { ProfileForm } from "./Onboarding";
import Taste, { tasteSummary } from "./Taste";
import Stars from "./Stars";

const SUBS: { id: Exclude<Sub, null>; title: string; sub: string; emoji: string; bg: string }[] = [
  { id: "eslesme", title: "Zevk eşleşmesi", sub: "Yemek, film, dizi… ortak noktalar", emoji: "🍿", bg: "from-rose-soft to-white" },
  { id: "burc", title: "Burç uyumu", sub: "Uyum, kriz protokolü, günlük uyarı", emoji: "🔮", bg: "from-[#ece4ff] to-white" },
  { id: "liste", title: "Birlikte yapacaklarımız", sub: "Ortak hayal listesi", emoji: "🗺️", bg: "from-mint-soft to-white" },
  { id: "cark", title: "Bugün ne yapsak?", sub: "Kararsız kalınca çarkı çevir", emoji: "🎡", bg: "from-sun-soft to-white" },
  { id: "profil", title: "Profiller", sub: "Sen, o ve ikiniz", emoji: "🪪", bg: "from-sky-soft to-white" },
];

function Bucket() {
  const { s, act } = useBiz();
  const [text, setText] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const todo = s.bucket.filter((b) => !b.done);
  const done = s.bucket.filter((b) => b.done);
  const ideas = ["Birlikte yurt dışına gitmek", "Gün doğumunu izlemek", "Birlikte yemek kursuna gitmek", "Bir konserde en önde olmak", "Kamp yapmak", "Polaroid albüm yapmak"];

  return (
    <div>
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (text.trim() && (await act("bucket.add", { text }))) setText("");
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Birlikte yapmak istediğimiz…" maxLength={160} className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-card px-4 outline-none focus:border-rose" />
        <Btn type="submit" kind="rose">Ekle</Btn>
      </form>
      {s.bucket.length === 0 && (
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
          {ideas.map((i) => (
            <button key={i} onClick={() => act("bucket.add", { text: i })} className="h-9 shrink-0 rounded-full bg-card px-3 text-sm font-bold text-ink-soft shadow-soft">
              + {i}
            </button>
          ))}
        </div>
      )}
      <div className="mt-4 space-y-2">
        {todo.map((b) => (
          <div key={b.id} className="flex items-center gap-3 rounded-2xl bg-card p-3 shadow-soft">
            <button onClick={() => act("bucket.toggle", { id: b.id })} className="h-8 w-8 shrink-0 rounded-full border-2 border-line" aria-label="Yapıldı" />
            <button onClick={() => setOpen(b.id)} className="min-w-0 flex-1 text-left font-bold">{b.text}</button>
            <Avatar uid={b.by} size={24} />
          </div>
        ))}
      </div>
      {done.length > 0 && (
        <>
          <p className="mt-6 mb-2 px-1 font-bold">✅ Yaptıklarımız ({done.length})</p>
          <div className="space-y-2">
            {done.map((b) => (
              <div key={b.id} className="flex items-center gap-3 rounded-2xl bg-mint-soft p-3">
                <button onClick={() => act("bucket.toggle", { id: b.id })} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint text-white" aria-label="Geri al">✓</button>
                <button onClick={() => setOpen(b.id)} className="min-w-0 flex-1 text-left">
                  <p className="font-bold line-through decoration-mint/50">{b.text}</p>
                  {b.doneAt && <p className="text-xs text-ink-soft">{fmtDay(new Date(b.doneAt).toISOString().slice(0, 10), { day: "numeric", month: "long", year: "numeric" })}</p>}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
      <Sheet open={Boolean(open)} onClose={() => setOpen(null)} title={s.bucket.find((b) => b.id === open)?.text}>
        {open && (
          <>
            <Btn
              kind="ghost"
              className="px-0 text-sm underline"
              onClick={async () => {
                if (confirm("Silinsin mi?") && (await act("bucket.delete", { id: open }))) setOpen(null);
              }}
            >
              Listeden sil
            </Btn>
            <Comments target={`b:${open}`} />
          </>
        )}
      </Sheet>
    </div>
  );
}

function Wheel() {
  const { s, me, partner } = useBiz();
  const { openPlan } = useNav();
  const [shown, setShown] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pool = useMemo(() => {
    const a = s.likes[me.id] ?? {};
    const b = partner ? (s.likes[partner.id] ?? {}) : {};
    const titles = new Map<string, string>([...PLACES.map((p) => [p.id, `${p.emoji} ${p.title}`] as const), ...s.ideas.map((i) => [i.id, `🎟️ ${i.title}`] as const)]);
    const matched = Object.keys(a).filter((k) => b[k]).map((k) => titles.get(k)).filter(Boolean) as string[];
    const ta = s.taste[me.id] ?? {};
    const tb = partner ? (s.taste[partner.id] ?? {}) : {};
    const loved = [...TASTES, ...s.tasteCustom]
      .filter((t) => (t.cat === "aktivite" || t.cat === "yemek") && ta[t.id] === "love" && tb[t.id] === "love")
      .map((t) => (t.cat === "yemek" ? `🍽️ ${t.label} yemeye gidelim` : `🎳 ${t.label}`));
    const bucket = s.bucket.filter((x) => !x.done).map((x) => `🗺️ ${x.text}`);
    const all = [...matched, ...loved, ...bucket];
    return all.length >= 3 ? all : [...all, "☕ Yeni bir kafe keşfi", "🎬 Evde film gecesi", "🚶 Sahilde uzun yürüyüş", "🍝 Birlikte yemek yapmak", "⛴️ Vapura binip çay içmek", "🎳 Bowling"];
  }, [s, me.id, partner]);

  function spin() {
    if (spinning) return;
    setSpinning(true);
    let n = 0;
    const total = 18 + Math.floor(Math.random() * 10);
    const tick = () => {
      setShown(pool[Math.floor(Math.random() * pool.length)]);
      n++;
      if (n < total) timer.current = setTimeout(tick, 50 + n * n * 0.6);
      else setSpinning(false);
    };
    tick();
  }

  return (
    <div className="text-center">
      <div className={`mx-auto flex min-h-56 items-center justify-center rounded-[36px] bg-gradient-to-br from-sun to-rose p-6 text-white shadow-lift ${spinning ? "" : shown ? "animate-pop" : ""}`}>
        <p className="font-display text-[26px] leading-snug font-semibold">{shown ?? "🎡 Çevir bakalım"}</p>
      </div>
      <Btn kind="primary" className="mt-5 w-full" onClick={spin} disabled={spinning}>
        {spinning ? "Dönüyor…" : shown ? "Bir daha çevir" : "Çevir!"}
      </Btn>
      {shown && !spinning && (
        <Btn kind="soft" className="mt-2 w-full" onClick={() => openPlan({ title: shown.replace(/^\S+\s/, "").slice(0, 80), emoji: shown.split(" ")[0] })}>
          📅 Bunu plana çevir
        </Btn>
      )}
      <p className="mt-4 text-sm text-ink-faint">Çark; ikinizin de beğendiği mekanlardan, ortak sevdiğiniz şeylerden ve listenizden seçer. Kural: çıkana itiraz yok 😌</p>
    </div>
  );
}

function Profiles() {
  const { s, me, partner, act } = useBiz();
  const [edit, setEdit] = useState(false);
  const [since, setSince] = useState(s.couple.since ?? "");
  const [title, setTitle] = useState(s.couple.title ?? "");

  return (
    <div className="space-y-4">
      {[me, partner].filter(Boolean).map((p) => {
        const sg = sign(p!.sign);
        return (
          <Card key={p!.id}>
            <div className="flex items-center gap-3">
              <Avatar uid={p!.id} size={56} />
              <div className="min-w-0 flex-1">
                <p className="font-display text-2xl font-semibold">{p!.name}</p>
                <p className="text-sm text-ink-soft">
                  {sg ? `${sg.symbol} ${sg.name}` : "Burç seçilmedi"}
                  {p!.birthday && ` · 🎂 ${fmtDay(p!.birthday, { day: "numeric", month: "long" })}`}
                </p>
              </div>
              {p!.id === me.id && (
                <button onClick={() => setEdit(true)} className="h-10 rounded-full bg-cream px-4 text-sm font-bold">
                  Düzenle
                </button>
              )}
            </div>
            {p!.bio && <p className="mt-3 text-[15px]">{p!.bio}</p>}
            {p!.facts && p!.facts.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {p!.facts.map((f, i) => (
                  <div key={i} className="rounded-2xl bg-paper p-2.5">
                    <p className="text-[11px] font-bold text-ink-faint">{f.label}</p>
                    <p className="text-sm font-bold">{f.value}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      })}

      <Card>
        <p className="mb-3 font-bold">💞 İkimiz</p>
        <div className="space-y-3">
          <Field label="Birlikte olduğumuz tarih" type="date" value={since} onChange={(e) => setSince(e.target.value)} />
          <Field label="Bize bir ad (isteğe bağlı)" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ör. ikimiz, biz, Sezo & …" maxLength={40} />
          <Btn className="w-full" onClick={() => act("couple.save", { since: since || undefined, title })}>
            Kaydet
          </Btn>
        </div>
      </Card>

      <Btn
        kind="ghost"
        className="w-full"
        onClick={async () => {
          await fetch("/biz/api/logout", { method: "POST" });
          window.location.replace("/biz/giris");
        }}
      >
        Çıkış yap
      </Btn>

      <Sheet open={edit} onClose={() => setEdit(false)} title="Profilim">
        <ProfileForm onDone={() => setEdit(false)} />
      </Sheet>
    </div>
  );
}

export default function Us() {
  const { s, me, partner } = useBiz();
  const { sub, go } = useNav();
  const current = SUBS.find((x) => x.id === sub);

  if (current) {
    return (
      <div>
        <button onClick={() => go("biz")} className="mt-3 -ml-1 flex h-10 items-center gap-1 px-1 font-bold text-ink-soft">
          ‹ Biz
        </button>
        <PageTitle title={`${current.emoji} ${current.title}`} />
        <div className="mt-3">
          {sub === "eslesme" && <Taste />}
          {sub === "burc" && <Stars />}
          {sub === "liste" && <Bucket />}
          {sub === "cark" && <Wheel />}
          {sub === "profil" && <Profiles />}
        </div>
      </div>
    );
  }

  const taste = tasteSummary(s, me.id, partner?.id);
  const badge: Partial<Record<string, string>> = {
    eslesme: taste.todo ? `${taste.todo} oy bekliyor` : `%${taste.percent}`,
    liste: `${s.bucket.filter((b) => !b.done).length} hayal · ${s.bucket.filter((b) => b.done).length} yapıldı`,
  };

  return (
    <div>
      <PageTitle title="Biz" sub={`${me.name} & ${partner?.name ?? "…"}`} />
      <div className="mt-3 space-y-3">
        {SUBS.map((x) => (
          <button key={x.id} onClick={() => go("biz", x.id)} className={`flex w-full items-center gap-4 rounded-3xl bg-gradient-to-br ${x.bg} p-4 text-left shadow-soft transition active:scale-[0.98]`}>
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-3xl shadow-soft">{x.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{x.title}</span>
              <span className="block text-sm text-ink-soft">{badge[x.id] ?? x.sub}</span>
            </span>
            <span className="text-xl text-ink-faint">›</span>
          </button>
        ))}
      </div>
    </div>
  );
}
