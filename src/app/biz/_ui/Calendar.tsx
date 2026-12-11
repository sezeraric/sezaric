"use client";

import { useMemo, useState } from "react";
import type { Plan } from "@/lib/biz/types";
import { PLAN_KINDS } from "@/lib/biz/seeds";
import { fmtDay, relDay, todayKey, useBiz } from "./store";
import { Area, Avatar, Btn, Card, Comments, Field, PageTitle, Sheet } from "./kit";
import { useNav } from "./App";

export type PlanDraft = { date?: string; title?: string; emoji?: string; place?: string; time?: string; note?: string; ref?: string };

const WEEK = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const TIMES = [
  { label: "Öğlen", value: "12:30" },
  { label: "Akşamüstü", value: "17:00" },
  { label: "Akşam", value: "19:30" },
  { label: "Gece", value: "21:30" },
];

function monthGrid(year: number, month: number): (string | null)[] {
  const first = new Date(Date.UTC(year, month, 1));
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) cells.push(`${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** Proposing a date: a couple of taps — what, when, (where). */
export function PlanSheet({ draft, onClose }: { draft: PlanDraft | null; onClose: () => void }) {
  // A fresh form for every draft: remounting is simpler than syncing state.
  return (
    <Sheet open={Boolean(draft)} onClose={onClose} title="Buluşma öner">
      {draft && <PlanForm key={JSON.stringify(draft)} draft={draft} onClose={onClose} />}
    </Sheet>
  );
}

function PlanForm({ draft, onClose }: { draft: PlanDraft; onClose: () => void }) {
  const { act, toast, partner } = useBiz();
  const [d, setD] = useState<PlanDraft>(() => ({ emoji: "☕", title: "Kahve", date: todayKey(), ...draft }));
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!d.title?.trim() || !d.date) return;
    setBusy(true);
    const ok = await act("plan.add", d);
    setBusy(false);
    if (ok) {
      toast(`Öneri gönderildi, ${partner?.name ?? "o"} onaylayınca kesinleşir 💌`);
      onClose();
    }
  }

  return (
      <div className="space-y-5">
        <div>
          <span className="mb-2 block px-1 text-sm font-bold text-ink-soft">Ne yapalım?</span>
          <div className="grid grid-cols-4 gap-2">
            {PLAN_KINDS.map((k) => (
              <button
                key={k.title}
                onClick={() => setD((x) => ({ ...x, emoji: k.emoji, title: !x.title || PLAN_KINDS.some((p) => p.title === x.title) ? k.title : x.title }))}
                className={`flex flex-col items-center rounded-2xl py-2.5 transition active:scale-95 ${d.emoji === k.emoji ? "bg-ink text-paper" : "bg-paper"}`}
              >
                <span className="text-2xl">{k.emoji}</span>
                <span className="text-xs font-bold">{k.title}</span>
              </button>
            ))}
          </div>
          <div className="mt-2">
            <Field value={d.title ?? ""} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="Başlık (ör. Moda'da kahve)" maxLength={80} />
          </div>
        </div>

        <div>
          <span className="mb-2 block px-1 text-sm font-bold text-ink-soft">Ne zaman?</span>
          <Field type="date" value={d.date ?? ""} min={todayKey()} onChange={(e) => setD({ ...d, date: e.target.value })} />
          <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
            {TIMES.map((t) => (
              <button key={t.value} onClick={() => setD({ ...d, time: d.time === t.value ? undefined : t.value })} className={`h-10 shrink-0 rounded-full px-4 text-sm font-bold ${d.time === t.value ? "bg-ink text-paper" : "bg-paper text-ink-soft"}`}>
                {t.label}
              </button>
            ))}
            <input type="time" value={d.time ?? ""} onChange={(e) => setD({ ...d, time: e.target.value || undefined })} className="h-10 shrink-0 rounded-full bg-paper px-3 text-sm font-bold text-ink-soft" aria-label="Saat" />
          </div>
        </div>

        <Field label="Nerede? (isteğe bağlı)" value={d.place ?? ""} onChange={(e) => setD({ ...d, place: e.target.value })} placeholder="Kadıköy, Moda sahili" maxLength={120} />
        <Area label="Not (isteğe bağlı)" rows={2} value={d.note ?? ""} onChange={(e) => setD({ ...d, note: e.target.value })} maxLength={400} />

        <Btn onClick={save} disabled={busy || !d.title?.trim() || !d.date} kind="rose" className="w-full">
          {busy ? "Gönderiliyor…" : "Öner 💌"}
        </Btn>
      </div>
  );
}

export function PlanCard({ plan, onOpen }: { plan: Plan; onOpen: () => void }) {
  const { me, partner, act } = useBiz();
  const mine = plan.by === me.id;
  return (
    <Card onClick={onOpen} className="flex items-center gap-3">
      <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl ${plan.status === "confirmed" ? "bg-mint-soft" : "bg-sun-soft"}`}>{plan.emoji}</div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{plan.title}</p>
        <p className="truncate text-sm text-ink-soft">
          {relDay(plan.date)}
          {plan.time && ` · ${plan.time}`}
          {plan.place && ` · ${plan.place}`}
        </p>
        {plan.status === "proposed" && (
          <p className="mt-0.5 text-xs font-bold text-sun">{mine ? `${partner?.name ?? "O"} onayı bekleniyor` : "Senden onay bekliyor"}</p>
        )}
      </div>
      {plan.status === "proposed" && !mine ? (
        <span
          role="button"
          onClick={(e) => {
            e.stopPropagation();
            act("plan.confirm", { id: plan.id });
          }}
          className="rounded-full bg-mint px-3 py-2 text-sm font-bold text-white"
        >
          Onayla
        </span>
      ) : plan.status === "confirmed" ? (
        <span className="text-mint">✓</span>
      ) : null}
    </Card>
  );
}

export function PlanDetail({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  if (!plan) return null;
  return <PlanDetailInner key={plan.id} plan={plan} onClose={onClose} />;
}

function PlanDetailInner({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const { me, act } = useBiz();
  const [edit, setEdit] = useState(false);
  const [date, setDate] = useState(plan.date);
  const [time, setTime] = useState(plan.time ?? "");
  return (
    <Sheet open onClose={onClose} title={`${plan.emoji} ${plan.title}`}>
      <div className="space-y-2 text-[15px]">
        <p>📅 {fmtDay(plan.date)} {plan.time && `· ${plan.time}`}</p>
        {plan.place && <p>📍 {plan.place}</p>}
        {plan.note && <p className="rounded-2xl bg-paper p-3 whitespace-pre-wrap">{plan.note}</p>}
        <p className="flex items-center gap-2 text-sm text-ink-soft">
          <Avatar uid={plan.by} size={22} /> önerdi · {plan.status === "confirmed" ? "✅ Kesinleşti" : "⏳ Onay bekliyor"}
        </p>
      </div>

      {edit ? (
        <div className="mt-4 space-y-2 rounded-2xl bg-paper p-3">
          <Field type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Field type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          <Btn
            className="w-full"
            onClick={async () => {
              if (await act("plan.edit", { id: plan.id, date, time })) onClose();
            }}
          >
            Yeni zamanı öner
          </Btn>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {plan.status === "proposed" && plan.by !== me.id && (
            <Btn kind="rose" onClick={() => act("plan.confirm", { id: plan.id })}>
              ✓ Onayla
            </Btn>
          )}
          <Btn kind="soft" onClick={() => setEdit(true)}>
            🔁 Başka zaman
          </Btn>
          <Btn
            kind="ghost"
            onClick={async () => {
              if (confirm("Bu plan silinsin mi?") && (await act("plan.delete", { id: plan.id }))) onClose();
            }}
          >
            Sil
          </Btn>
        </div>
      )}
      <Comments target={`plan:${plan.id}`} />
    </Sheet>
  );
}

export default function Calendar() {
  const { s, me, partner, act } = useBiz();
  const { openPlan } = useNav();
  const today = todayKey();
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [day, setDay] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const cells = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor]);
  const myFree = new Set(s.free[me.id] ?? []);
  const theirFree = new Set(partner ? (s.free[partner.id] ?? []) : []);
  const byDay = useMemo(() => {
    const m = new Map<string, Plan[]>();
    for (const p of s.plans) m.set(p.date, [...(m.get(p.date) ?? []), p]);
    return m;
  }, [s.plans]);

  const upcoming = s.plans.filter((p) => p.date >= today);
  const bothFree = [...myFree].filter((d) => theirFree.has(d) && d >= today && !byDay.has(d)).sort();
  const monthName = new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(cursor.y, cursor.m, 15)));
  const shift = (n: number) => setCursor(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }));

  const dayPlans = day ? (byDay.get(day) ?? []) : [];
  const openPlanObj = s.plans.find((p) => p.id === openId) ?? null;

  return (
    <div>
      <PageTitle
        title="Takvim"
        sub="Bir güne dokun: boş olduğunu işaretle ya da buluşma öner."
        right={
          <button onClick={() => openPlan({ date: today })} className="mt-2 h-11 shrink-0 rounded-full bg-rose px-4 text-sm font-bold text-white shadow-lift">
            + Öner
          </button>
        }
      />

      <div className="mt-3 rounded-[28px] bg-card p-3 shadow-soft">
        <div className="mb-2 flex items-center justify-between px-1">
          <button onClick={() => shift(-1)} className="h-10 w-10 rounded-full text-xl active:bg-paper" aria-label="Önceki ay">
            ‹
          </button>
          <p className="font-display text-lg font-semibold capitalize">{monthName}</p>
          <button onClick={() => shift(1)} className="h-10 w-10 rounded-full text-xl active:bg-paper" aria-label="Sonraki ay">
            ›
          </button>
        </div>
        <div className="grid grid-cols-7 text-center text-[11px] font-bold text-ink-faint">
          {WEEK.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((c, i) => {
            if (!c) return <div key={i} />;
            const plans = byDay.get(c) ?? [];
            const past = c < today;
            const a = myFree.has(c);
            const b = theirFree.has(c);
            const confirmed = plans.some((p) => p.status === "confirmed");
            return (
              <button
                key={c}
                onClick={() => setDay(c)}
                disabled={past && plans.length === 0}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl text-[15px] font-bold transition active:scale-90 ${
                  confirmed ? "bg-mint text-white" : a && b ? "bg-rose-soft text-rose" : plans.length ? "bg-sun-soft" : "bg-paper/60"
                } ${past ? "opacity-35" : ""} ${c === today ? "ring-2 ring-ink" : ""}`}
              >
                {Number(c.slice(8))}
                <span className="absolute bottom-1 flex gap-0.5">
                  {plans.length > 0 && !confirmed && <span className="h-1.5 w-1.5 rounded-full bg-sun" />}
                  {a && !(a && b) && <span className="h-1.5 w-1.5 rounded-full" style={{ background: me.color }} />}
                  {b && !(a && b) && <span className="h-1.5 w-1.5 rounded-full" style={{ background: partner?.color }} />}
                  {a && b && !confirmed && <span className="text-[9px] leading-none">💞</span>}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[11px] font-bold text-ink-soft">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ background: me.color }} /> Sen boşsun
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ background: partner?.color }} /> {partner?.name} boş
          </span>
          <span>💞 İkiniz de boş</span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-mint" /> Kesin plan
          </span>
        </div>
      </div>

      {bothFree.length > 0 && (
        <div className="mt-4 rounded-3xl bg-rose-soft p-4">
          <p className="font-bold text-rose">💞 İkinizin de boş olduğu günler</p>
          <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
            {bothFree.map((d) => (
              <button key={d} onClick={() => openPlan({ date: d })} className="h-10 shrink-0 rounded-full bg-white px-4 text-sm font-bold text-rose">
                {relDay(d)} → plan yap
              </button>
            ))}
          </div>
        </div>
      )}

      <h2 className="mt-7 mb-3 px-1 font-display text-xl font-semibold">Yaklaşan</h2>
      <div className="space-y-2.5">
        {upcoming.length === 0 && <p className="px-1 text-ink-faint">Henüz plan yok. Bir gün seç ve öner!</p>}
        {upcoming.map((p) => (
          <PlanCard key={p.id} plan={p} onOpen={() => setOpenId(p.id)} />
        ))}
      </div>

      <Sheet open={Boolean(day)} onClose={() => setDay(null)} title={day ? fmtDay(day) : ""}>
        {day && (
          <div className="space-y-3">
            {day >= today && (
              <button
                onClick={() => act("free.toggle", { date: day })}
                className={`flex h-14 w-full items-center justify-between rounded-2xl px-4 font-bold transition ${myFree.has(day) ? "bg-mint text-white" : "bg-paper"}`}
              >
                <span>{myFree.has(day) ? "✓ Bu gün boşum" : "Bu gün boşum"}</span>
                <span className="text-sm opacity-80">{theirFree.has(day) ? `${partner?.name} de boş 💞` : `${partner?.name ?? "O"} henüz işaretlemedi`}</span>
              </button>
            )}
            {dayPlans.map((p) => (
              <PlanCard key={p.id} plan={p} onOpen={() => { setDay(null); setOpenId(p.id); }} />
            ))}
            {day >= today && (
              <Btn
                kind="rose"
                className="w-full"
                onClick={() => {
                  const d = day;
                  setDay(null);
                  openPlan({ date: d });
                }}
              >
                + Bu güne buluşma öner
              </Btn>
            )}
          </div>
        )}
      </Sheet>
      <PlanDetail plan={openPlanObj} onClose={() => setOpenId(null)} />
    </div>
  );
}
