"use client";

import { useMemo, useState } from "react";
import { compatibility, dailySky, ELEMENT, MODALITY, sign, type Warning } from "@/lib/biz/zodiac";
import { fmtDay, useBiz } from "./store";
import { Btn, Sheet } from "./kit";
import { SignPicker } from "./Onboarding";

const LEVEL: Record<Warning["level"], { cls: string; label: string }> = {
  kritik: { cls: "bg-rose-soft border-rose/30", label: "🚨 Kritik" },
  dikkat: { cls: "bg-sun-soft border-sun/30", label: "⚠️ Dikkat" },
  ipucu: { cls: "bg-mint-soft border-mint/30", label: "💡 İpucu" },
};

function WarningCard({ w }: { w: Warning }) {
  return (
    <div className={`rounded-2xl border p-4 ${LEVEL[w.level].cls}`}>
      <p className="text-[11px] font-extrabold tracking-wide text-ink-soft uppercase">{LEVEL[w.level].label}</p>
      <p className="mt-0.5 font-bold">{w.title}</p>
      <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{w.text}</p>
    </div>
  );
}

export default function Stars() {
  const { me, partner, act } = useBiz();
  const [pick, setPick] = useState(false);
  const a = sign(me.sign);
  const b = sign(partner?.sign);

  const compat = useMemo(
    () => (a && b && partner ? compatibility({ name: me.name, sign: a.id }, { name: partner.name, sign: b.id }) : null),
    [a, b, me.name, partner],
  );
  const sky = useMemo(() => dailySky([me, partner].filter(Boolean).map((p) => ({ name: p!.name, sign: p!.sign }))), [me, partner]);

  return (
    <div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-[28px] bg-gradient-to-br from-[#2a1b3d] to-plum p-5 text-white shadow-lift">
        {[{ p: me, s: a }, null, { p: partner, s: b }].map((x, i) =>
          x === null ? (
            <div key={i} className="text-center">
              <p className="font-display text-4xl font-semibold">{compat ? `%${compat.score}` : "?"}</p>
              <p className="text-[11px] text-white/60">uyum</p>
            </div>
          ) : (
            <div key={i} className="text-center">
              <p className="text-4xl">{x.s?.symbol ?? "❔"}</p>
              <p className="mt-1 font-bold">{x.s?.name ?? "Seçilmedi"}</p>
              <p className="text-xs text-white/60">{x.p?.name}</p>
            </div>
          ),
        )}
      </div>

      {!a && (
        <div className="mt-4 rounded-3xl bg-card p-4 shadow-soft">
          <p className="font-bold">Önce burcunu seç</p>
          <Btn kind="rose" className="mt-3 w-full" onClick={() => setPick(true)}>
            Burcumu seç
          </Btn>
        </div>
      )}
      {a && !b && <p className="mt-4 rounded-3xl bg-card p-4 text-ink-soft shadow-soft">{partner?.name} burcunu seçince uyum analizi burada açılacak.</p>}

      {/* Daily */}
      <h2 className="mt-7 mb-3 px-1 font-display text-xl font-semibold">Bugün · {fmtDay(new Date().toISOString().slice(0, 10), { day: "numeric", month: "long" })}</h2>
      <div className="space-y-2.5">
        <div className="rounded-2xl bg-card p-4 shadow-soft">
          <p className="font-bold">
            🌙 Ay {sky.moon.name} {sky.moon.symbol} burcunda · {ELEMENT[sky.moon.element].emoji} {ELEMENT[sky.moon.element].name}
          </p>
          {sky.nextRetro && !sky.retro && (
            <p className="mt-1 text-sm text-ink-soft">
              Sıradaki {sky.nextRetro.planet} retrosu: {fmtDay(sky.nextRetro.from, { day: "numeric", month: "long" })}
            </p>
          )}
        </div>
        {sky.notes.map((n, i) => (
          <WarningCard key={i} w={n} />
        ))}
      </div>

      {compat && a && b && partner && (
        <>
          <h2 className="mt-7 mb-3 px-1 font-display text-xl font-semibold">🚦 Kriz protokolü</h2>
          <div className="rounded-3xl bg-card p-4 shadow-soft">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-rose-soft p-3 text-center">
                <p className="text-2xl">🛑</p>
                <p className="font-bold">{compat.roles.brake}</p>
                <p className="text-xs text-ink-soft">Fren: gerilince pasif kalsın</p>
              </div>
              <div className="rounded-2xl bg-sky-soft p-3 text-center">
                <p className="text-2xl">🕊️</p>
                <p className="font-bold">{compat.roles.bridge}</p>
                <p className="text-xs text-ink-soft">Köprü: konuşmayı o açsın</p>
              </div>
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{compat.roles.why}</p>
          </div>

          <h2 className="mt-7 mb-3 px-1 font-display text-xl font-semibold">⚠️ Tehlikeli anlar</h2>
          <div className="space-y-2.5">
            {compat.warnings.map((w, i) => (
              <WarningCard key={i} w={w} />
            ))}
          </div>

          <h2 className="mt-7 mb-3 px-1 font-display text-xl font-semibold">✨ Güçlü yanlarınız</h2>
          <div className="space-y-2.5 rounded-3xl bg-card p-4 shadow-soft">
            <p className="font-bold">{compat.elements} · {compat.aspect.name}</p>
            <p className="text-[15px] text-ink-soft">{compat.aspect.text}</p>
            {compat.strengths.map((t, i) => (
              <p key={i} className="text-[15px]">💚 {t}</p>
            ))}
          </div>

          <h2 className="mt-7 mb-3 px-1 font-display text-xl font-semibold">Tartışırken</h2>
          <div className="grid grid-cols-1 gap-2.5">
            {[{ p: me, s: a }, { p: partner, s: b }].map(({ p, s: sg }) => (
              <div key={p.id} className="rounded-3xl bg-card p-4 shadow-soft">
                <p className="font-bold">
                  {p.emoji} {p.name} · {sg.symbol} {sg.name} <span className="font-normal text-ink-faint">({ELEMENT[sg.element].name}, {MODALITY[sg.modality].name})</span>
                </p>
                <p className="mt-1 text-[15px] text-ink-soft">{ELEMENT[sg.element].fight} {MODALITY[sg.modality].fight.charAt(0).toLocaleUpperCase("tr") + MODALITY[sg.modality].fight.slice(1)}.</p>
                <p className="mt-1 text-[15px]"><span className="font-bold">İhtiyacı:</span> {ELEMENT[sg.element].need}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {a && (
        <button onClick={() => setPick(true)} className="mt-6 w-full text-center text-sm font-bold text-ink-soft underline">
          Burcumu değiştir
        </button>
      )}
      <p className="mt-4 px-4 text-center text-[11px] text-ink-faint">Eğlence amaçlıdır. Ay konumu gerçek hesaplanır; retro tarihleri yaklaşıktır. Asıl uyum sizin elinizde 💞</p>

      <Sheet open={pick} onClose={() => setPick(false)} title="Burcun">
        <SignPicker
          value={me.sign}
          onChange={async (sg) => {
            const { id: _id, ...profile } = me;
            void _id;
            if (await act("profile.save", { profile: { ...profile, sign: sg } })) setPick(false);
          }}
        />
      </Sheet>
    </div>
  );
}
