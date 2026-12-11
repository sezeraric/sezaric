"use client";

import { useMemo, useState } from "react";
import { questionFor } from "@/lib/biz/seeds";
import { dailySky } from "@/lib/biz/zodiac";
import { daysBetween, fmtDay, relDay, todayKey, useBiz } from "./store";
import { Avatar, Btn, Card, Comments, H, Sheet } from "./kit";
import { PlanCard, PlanDetail } from "./Calendar";
import { useNav } from "./App";
import { tasteSummary } from "./Taste";

function greeting(): string {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Istanbul" }).format(new Date()));
  if (h < 6) return "İyi geceler";
  if (h < 12) return "Günaydın";
  if (h < 18) return "İyi günler";
  return "İyi akşamlar";
}

function nextBirthday(iso?: string): { days: number; date: string } | null {
  if (!iso) return null;
  const t = todayKey();
  const y = Number(t.slice(0, 4));
  let d = `${y}-${iso.slice(5)}`;
  if (d < t) d = `${y + 1}-${iso.slice(5)}`;
  return { days: daysBetween(t, d), date: d };
}

function DailyQuestion() {
  const { s, me, partner, act } = useBiz();
  const day = todayKey();
  const q = questionFor(day);
  const mine = s.answers[`${day}:${me.id}`];
  const theirs = partner ? s.answers[`${day}:${partner.id}`] : undefined;
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-[28px] bg-gradient-to-br from-plum to-[#8a3a63] p-5 text-white shadow-lift">
      <p className="text-xs font-extrabold tracking-widest text-white/60 uppercase">Günün sorusu</p>
      <p className="mt-2 font-display text-[22px] leading-snug font-semibold">{q}</p>
      {!mine ? (
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) act("answer.save", { day, text });
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Cevabın…" className="h-12 min-w-0 flex-1 rounded-2xl bg-white/15 px-4 text-white outline-none placeholder:text-white/50" />
          <button className="h-12 rounded-2xl bg-white px-4 font-bold text-plum">Gönder</button>
        </form>
      ) : (
        <div className="mt-4 space-y-2">
          <p className="rounded-2xl bg-white/12 p-3 text-[15px]">
            <span className="font-bold">{me.emoji} Sen:</span> {mine}
          </p>
          <p className="rounded-2xl bg-white/12 p-3 text-[15px]">
            <span className="font-bold">{partner?.emoji} {partner?.name}:</span>{" "}
            {theirs === undefined ? <span className="text-white/60">henüz cevaplamadı…</span> : theirs}
          </p>
          <button onClick={() => setOpen(true)} className="pt-1 text-sm font-bold text-white/80 underline">
            💬 Üzerine konuş
          </button>
        </div>
      )}
      {!mine && theirs === "__hidden__" && <p className="mt-2 text-xs text-white/70">🔒 {partner?.name} cevapladı. Görmek için önce sen cevapla.</p>}
      <Sheet open={open} onClose={() => setOpen(false)} title={q}>
        <Comments target={`q:${day}`} />
      </Sheet>
    </div>
  );
}

export default function Home() {
  const { s, me, partner, act, toast } = useBiz();
  const { go, openPlan } = useNav();
  const [openId, setOpenId] = useState<string | null>(null);
  const today = todayKey();

  const together = s.couple.since ? daysBetween(s.couple.since, today) : null;
  const confirmed = s.plans.filter((p) => p.status === "confirmed" && p.date >= today);
  const next = confirmed[0];
  const waiting = s.plans.filter((p) => p.status === "proposed" && p.by !== me.id && p.date >= today);
  const lastPing = partner ? [...s.msgs].reverse().find((m) => m.kind === "ping" && m.by === partner.id) : undefined;
  const sky = useMemo(() => dailySky([me, partner].filter(Boolean).map((p) => ({ name: p!.name, sign: p!.sign }))), [me, partner]);
  const taste = tasteSummary(s, me.id, partner?.id);
  const bday = partner ? nextBirthday(partner.birthday) : null;
  const myBday = nextBirthday(me.birthday);

  return (
    <div>
      <header className="flex items-center justify-between px-1 pt-5 pb-1">
        <div>
          <p className="text-ink-soft">{greeting()},</p>
          <h1 className="font-display text-[32px] leading-tight font-semibold">{me.name} {me.emoji}</h1>
        </div>
        <div className="flex -space-x-3">
          <Avatar uid={me.id} size={44} />
          {partner && <Avatar uid={partner.id} size={44} />}
        </div>
      </header>

      {/* Together counter */}
      <Card className="mt-4 flex items-center gap-4" onClick={together === null ? () => go("biz", "profil") : undefined}>
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-soft text-3xl">💞</div>
        {together !== null ? (
          <div>
            <p className="font-display text-3xl leading-none font-semibold">{together.toLocaleString("tr-TR")} gün</p>
            <p className="mt-1 text-sm text-ink-soft">{s.couple.title || "birlikte"} · {fmtDay(s.couple.since!, { day: "numeric", month: "long", year: "numeric" })}’ten beri</p>
          </div>
        ) : (
          <div>
            <p className="font-bold">Ne zamandan beri birliktesiniz?</p>
            <p className="text-sm text-ink-soft">Tarihi ekle, sayaç başlasın →</p>
          </div>
        )}
      </Card>

      {/* Thinking of you */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          onClick={async () => {
            if (await act("msg.ping")) toast(`${partner?.name ?? "O"} artık biliyor 💗`);
          }}
          className="rounded-3xl bg-rose p-4 text-left text-white shadow-lift transition active:scale-95"
        >
          <p className="text-2xl">💗</p>
          <p className="mt-1 leading-tight font-bold">Seni düşünüyorum</p>
          <p className="text-xs text-white/75">tek dokunuş</p>
        </button>
        <button onClick={() => go("sohbet")} className="rounded-3xl bg-card p-4 text-left shadow-soft transition active:scale-95">
          <p className="text-2xl">{lastPing ? "🥰" : "💬"}</p>
          <p className="mt-1 leading-tight font-bold">{lastPing ? `${partner?.name} seni düşündü` : "Sohbet"}</p>
          <p className="text-xs text-ink-soft">{lastPing ? relDay(todayKey(new Date(lastPing.at))) : "yaz bir şeyler"}</p>
        </button>
      </div>

      {waiting.length > 0 && (
        <>
          <H>⏳ Onayını bekliyor</H>
          <div className="space-y-2.5">
            {waiting.map((p) => (
              <PlanCard key={p.id} plan={p} onOpen={() => setOpenId(p.id)} />
            ))}
          </div>
        </>
      )}

      <H action={<button onClick={() => go("takvim")} className="text-sm font-bold text-rose">Takvim →</button>}>Sıradaki buluşma</H>
      {next ? (
        <Card onClick={() => setOpenId(next.id)} className="bg-gradient-to-br from-mint-soft to-white">
          <div className="flex items-center gap-4">
            <div className="text-4xl">{next.emoji}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold">{next.title}</p>
              <p className="text-sm text-ink-soft">
                {fmtDay(next.date)} {next.time && `· ${next.time}`}
              </p>
              {next.place && <p className="truncate text-sm text-ink-soft">📍 {next.place}</p>}
            </div>
            <div className="text-center">
              <p className="font-display text-3xl leading-none font-semibold text-mint">{daysBetween(today, next.date) || "🎉"}</p>
              <p className="text-[11px] font-bold text-ink-soft">{daysBetween(today, next.date) ? "gün" : "bugün!"}</p>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="text-center">
          <p className="text-ink-soft">Kesinleşmiş bir plan yok.</p>
          <Btn kind="rose" className="mt-3" onClick={() => openPlan({})}>
            Buluşma öner
          </Btn>
        </Card>
      )}

      <div className="mt-7">
        <DailyQuestion />
      </div>

      {/* Sky */}
      <H action={<button onClick={() => go("biz", "burc")} className="text-sm font-bold text-rose">Uyum →</button>}>Bugün gökyüzü</H>
      <Card onClick={() => go("biz", "burc")}>
        <p className="font-bold">
          🌙 Ay bugün {sky.moon.name} {sky.moon.symbol} burcunda
        </p>
        {sky.notes.length === 0 && <p className="mt-1 text-sm text-ink-soft">{me.sign ? "Sakin bir gün. Keyfini çıkarın." : "Burcunu profilden seç, günlük uyarılar gelsin."}</p>}
        <div className="mt-2 space-y-2">
          {sky.notes.slice(0, 2).map((n, i) => (
            <div key={i} className={`rounded-2xl p-3 text-sm ${n.level === "kritik" ? "bg-rose-soft" : n.level === "dikkat" ? "bg-sun-soft" : "bg-mint-soft"}`}>
              <p className="font-bold">{n.title}</p>
              <p className="text-ink-soft">{n.text}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Taste teaser */}
      <H action={<button onClick={() => go("biz", "eslesme")} className="text-sm font-bold text-rose">Eşleş →</button>}>Zevk eşleşmesi</H>
      <Card onClick={() => go("biz", "eslesme")} className="flex items-center gap-4">
        <div className="font-display text-4xl font-semibold text-rose">%{taste.percent}</div>
        <div className="text-sm">
          <p className="font-bold">{taste.bothLove} ortak aşk · {taste.bothHate} ortak nefret</p>
          <p className="text-ink-soft">{taste.todo > 0 ? `Oylaman gereken ${taste.todo} şey var` : "Hepsini oyladın 👏"}</p>
        </div>
      </Card>

      {(bday && bday.days <= 45) || (myBday && myBday.days === 0) ? (
        <Card className="mt-3 bg-sun-soft">
          {myBday?.days === 0 ? (
            <p className="font-bold">🎂 Doğum günün kutlu olsun, {me.name}!</p>
          ) : (
            <p className="font-bold">🎂 {partner?.name}’in doğum günü {bday!.days === 0 ? "bugün!" : `${bday!.days} gün sonra`}</p>
          )}
        </Card>
      ) : null}

      <PlanDetail plan={s.plans.find((p) => p.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </div>
  );
}
