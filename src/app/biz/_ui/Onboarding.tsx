"use client";

import { useState } from "react";
import type { Profile, SignId } from "@/lib/biz/types";
import { SIGNS, signFromDate } from "@/lib/biz/zodiac";
import { useBiz } from "./store";
import { Area, Btn, Field } from "./kit";

const EMOJIS = ["🦊", "🐰", "🐻", "🐱", "🐶", "🐼", "🦁", "🐨", "🐸", "🦋", "🌸", "🌻", "🍓", "🍒", "⭐", "🌙", "☀️", "🔥", "💎", "🎧"];
const COLORS = ["#e8577a", "#5b7cfa", "#2fa77d", "#f2a33a", "#8b5cf6", "#0ea5b7", "#ef6b3b", "#5b2a4a"];

export function SignPicker({ value, onChange }: { value?: SignId; onChange: (s: SignId) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {SIGNS.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => onChange(s.id)}
          className={`flex flex-col items-center rounded-2xl px-1 py-3 transition active:scale-95 ${value === s.id ? "bg-ink text-paper shadow-lift" : "bg-paper"}`}
        >
          <span className="text-2xl">{s.symbol}</span>
          <span className="mt-0.5 text-sm font-bold">{s.name}</span>
          <span className={`text-[10px] ${value === s.id ? "text-paper/70" : "text-ink-faint"}`}>{s.range}</span>
        </button>
      ))}
    </div>
  );
}

export function ProfileForm({ onDone, submitLabel = "Kaydet" }: { onDone?: () => void; submitLabel?: string }) {
  const { me, act } = useBiz();
  const [p, setP] = useState<Profile>({ ...me });
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));
  const facts = p.facts ?? [];

  async function save() {
    if (!p.name.trim()) return;
    setBusy(true);
    const ok = await act("profile.save", { profile: { ...p, facts: facts.filter((f) => f.label && f.value) } });
    setBusy(false);
    if (ok) onDone?.();
  }

  return (
    <div className="space-y-5">
      <Field label="Adın" value={p.name} onChange={(e) => set("name", e.target.value)} maxLength={30} />

      <div>
        <span className="mb-1.5 block px-1 text-sm font-bold text-ink-soft">Seni temsil eden</span>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {EMOJIS.map((e) => (
            <button key={e} type="button" onClick={() => set("emoji", e)} className={`h-12 w-12 shrink-0 rounded-2xl text-2xl transition ${p.emoji === e ? "bg-ink shadow-lift" : "bg-paper"}`}>
              {e}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          {COLORS.map((c) => (
            <button key={c} type="button" aria-label={c} onClick={() => set("color", c)} className={`h-8 w-8 rounded-full transition ${p.color === c ? "ring-2 ring-ink ring-offset-2" : ""}`} style={{ background: c }} />
          ))}
        </div>
      </div>

      <Field
        label="Doğum günün"
        type="date"
        value={p.birthday ?? ""}
        onChange={(e) => {
          const v = e.target.value;
          setP((x) => ({ ...x, birthday: v || undefined, sign: x.sign ?? (v ? signFromDate(v) : undefined) }));
        }}
      />

      <div>
        <span className="mb-1.5 block px-1 text-sm font-bold text-ink-soft">Burcun</span>
        <SignPicker value={p.sign} onChange={(s) => set("sign", s)} />
      </div>

      <Area label="Kısaca sen" rows={2} value={p.bio ?? ""} onChange={(e) => set("bio", e.target.value)} maxLength={280} placeholder="Kahvemi sütlü içerim, sabahları konuşmam…" />

      <div>
        <span className="mb-1.5 block px-1 text-sm font-bold text-ink-soft">Bilmesi gerekenler</span>
        <div className="space-y-2">
          {facts.map((f, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={f.label}
                placeholder="Başlık"
                onChange={(e) => set("facts", facts.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))}
                className="h-11 w-2/5 rounded-xl border border-line bg-paper px-3 outline-none"
              />
              <input
                value={f.value}
                placeholder="Değer"
                onChange={(e) => set("facts", facts.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)))}
                className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 outline-none"
              />
              <button type="button" onClick={() => set("facts", facts.filter((_, k) => k !== i))} className="h-11 w-9 text-ink-faint" aria-label="Sil">
                ✕
              </button>
            </div>
          ))}
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {["☕ Kahvesi", "💍 Yüzük ölçüsü", "👟 Ayakkabı no", "🌷 Sevdiği çiçek", "🍫 Çikolatası", "🎁 Hediye fikri"].map((l) => (
              <button key={l} type="button" onClick={() => set("facts", [...facts, { label: l, value: "" }])} className="h-9 shrink-0 rounded-full bg-cream px-3 text-xs font-bold text-ink-soft">
                + {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Btn onClick={save} disabled={busy || !p.name.trim()} className="w-full" kind="rose">
        {busy ? "Kaydediliyor…" : submitLabel}
      </Btn>
    </div>
  );
}

export default function Onboarding() {
  const { me } = useBiz();
  return (
    <main className="pt-safe mx-auto max-w-lg px-5 pb-16">
      <div className="pt-10 pb-6 text-center">
        <div className="animate-pop mb-3 text-5xl">👋</div>
        <h1 className="font-display text-3xl font-semibold">Hoş geldin{me.name ? `, ${me.name}` : ""}</h1>
        <p className="mt-2 text-ink-soft">Önce seni biraz tanıyalım. Bunları diğerimiz de görecek.</p>
      </div>
      <div className="rounded-[28px] bg-card p-5 shadow-soft">
        <ProfileForm submitLabel="Başlayalım 💞" />
      </div>
    </main>
  );
}
