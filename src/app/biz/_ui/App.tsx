"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { State } from "@/lib/biz/types";
import { BizProvider, useBiz } from "./store";
import Home from "./Home";
import Calendar, { PlanSheet, type PlanDraft } from "./Calendar";
import Explore from "./Explore";
import Chat from "./Chat";
import Us from "./Us";
import Onboarding from "./Onboarding";

export type Tab = "home" | "takvim" | "kesfet" | "sohbet" | "biz";
export type Sub = "eslesme" | "burc" | "liste" | "cark" | "profil" | null;

type Nav = { tab: Tab; sub: Sub; go: (tab: Tab, sub?: Sub) => void; openPlan: (d: PlanDraft) => void };
const NavC = createContext<Nav | null>(null);
export const useNav = () => useContext(NavC)!;

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "home", label: "Ana", icon: "🏠" },
  { id: "takvim", label: "Takvim", icon: "📅" },
  { id: "kesfet", label: "Keşfet", icon: "🧭" },
  { id: "sohbet", label: "Sohbet", icon: "💬" },
  { id: "biz", label: "Biz", icon: "💞" },
];

function parseHash(): { tab: Tab; sub: Sub } {
  const [t, s] = window.location.hash.replace(/^#/, "").split("/");
  const tab = (TABS.some((x) => x.id === t) ? t : "home") as Tab;
  return { tab, sub: (s || null) as Sub };
}

function Shell() {
  const { s, me, partner } = useBiz();
  const [{ tab, sub }, setRoute] = useState<{ tab: Tab; sub: Sub }>({ tab: "home", sub: null });
  const [draft, setDraft] = useState<PlanDraft | null>(null);

  // The URL hash is the route, so the phone's back gesture works between tabs.
  useEffect(() => {
    const sync = () => setRoute(parseHash());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const go = useCallback((t: Tab, sb: Sub = null) => {
    const h = `#${t}${sb ? `/${sb}` : ""}`;
    if (window.location.hash !== h) window.location.hash = h;
    window.scrollTo({ top: 0 });
  }, []);

  const unread = partner ? s.msgs.filter((m) => m.by === partner.id && m.at > (s.seen[me.id] ?? 0)).length : 0;
  const waiting = s.plans.filter((p) => p.status === "proposed" && p.by !== me.id).length;

  if (!me.onboarded) return <Onboarding />;

  return (
    <NavC.Provider value={{ tab, sub, go, openPlan: setDraft }}>
      <div className="mx-auto min-h-svh max-w-lg">
        <main className={`pt-safe px-4 ${tab === "sohbet" ? "" : "pb-28"}`}>
          {tab === "home" && <Home />}
          {tab === "takvim" && <Calendar />}
          {tab === "kesfet" && <Explore />}
          {tab === "sohbet" && <Chat />}
          {tab === "biz" && <Us />}
        </main>

        <nav className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-line/70 bg-paper/90 backdrop-blur-xl">
          <div className="mx-auto flex max-w-lg justify-around px-2 pt-1.5">
            {TABS.map((t) => {
              const active = tab === t.id;
              const badge = t.id === "sohbet" ? unread : t.id === "takvim" ? waiting : 0;
              return (
                <button
                  key={t.id}
                  onClick={() => go(t.id)}
                  className="relative flex h-14 w-16 flex-col items-center justify-center gap-0.5"
                  aria-current={active ? "page" : undefined}
                >
                  <span className={`text-[22px] transition ${active ? "scale-110" : "opacity-55 grayscale-[60%]"}`}>{t.icon}</span>
                  <span className={`text-[11px] font-bold ${active ? "text-ink" : "text-ink-faint"}`}>{t.label}</span>
                  {badge > 0 && (
                    <span className="animate-pop absolute top-1 right-2.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose px-1 text-[11px] font-extrabold text-white">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </div>
      <PlanSheet draft={draft} onClose={() => setDraft(null)} />
    </NavC.Provider>
  );
}

export default function App({ initial }: { initial: State }) {
  return (
    <BizProvider initial={initial}>
      <Shell />
    </BizProvider>
  );
}
