"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Profile, State } from "@/lib/biz/types";

/**
 * Client state for /biz: the whole shared state, refreshed by polling.
 *
 * Two people, a few kilobytes of data: polling every few seconds is simpler
 * and sturdier than a socket. The server answers `unchanged` with one Redis
 * read when nothing moved, and polling stops while the tab is hidden.
 */

type Ctx = {
  s: State;
  me: Profile & { id: string };
  partner: (Profile & { id: string }) | null;
  act: (type: string, body?: Record<string, unknown>) => Promise<{ id?: string } | null>;
  refresh: () => Promise<void>;
  toast: (text: string) => void;
  fast: (on: boolean) => void;
};

const C = createContext<Ctx | null>(null);

export function useBiz(): Ctx {
  const v = useContext(C);
  if (!v) throw new Error("useBiz outside provider");
  return v;
}

export function BizProvider({ initial, children }: { initial: State; children: React.ReactNode }) {
  const [s, setS] = useState(initial);
  const [toastText, setToast] = useState<string | null>(null);
  const rev = useRef(initial.rev);
  const fastRef = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/biz/api/state?rev=${rev.current}`, { cache: "no-store" });
      if (res.status === 401) {
        window.location.replace("/biz/giris");
        return;
      }
      const data = await res.json();
      if (data.unchanged) return;
      rev.current = data.rev;
      setS(data as State);
    } catch {
      /* offline — try again next tick */
    }
  }, []);

  const toast = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const act = useCallback(
    async (type: string, body: Record<string, unknown> = {}) => {
      try {
        const res = await fetch("/biz/api/act", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, ...body }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Bir şey ters gitti");
        await refresh();
        return data as { id?: string };
      } catch (e) {
        toast(e instanceof Error ? e.message : "Bir şey ters gitti");
        return null;
      }
    },
    [refresh, toast],
  );

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => {
      if (document.visibilityState === "visible") await refresh();
      timer = setTimeout(loop, fastRef.current ? 2500 : 6000);
    };
    timer = setTimeout(loop, 3000);
    const onVis = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh]);

  const value = useMemo<Ctx>(() => {
    const partnerId = s.users.find((u) => u.id !== s.me)?.id;
    return {
      s,
      me: { id: s.me, ...s.profiles[s.me] },
      partner: partnerId ? { id: partnerId, ...s.profiles[partnerId] } : null,
      act,
      refresh,
      toast,
      fast: (on: boolean) => {
        fastRef.current = on;
      },
    };
  }, [s, act, refresh, toast]);

  return (
    <C.Provider value={value}>
      {children}
      {toastText && (
        <div className="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),12px)] z-[80] flex justify-center px-4">
          <div className="animate-fade rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-paper shadow-lift">{toastText}</div>
        </div>
      )}
    </C.Provider>
  );
}

/* ---------- small date helpers (Istanbul time) ---------- */

export const TZ = "Europe/Istanbul";

export function todayKey(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function fmtDay(key: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", weekday: "long" }): string {
  return new Intl.DateTimeFormat("tr-TR", { ...opts, timeZone: "UTC" }).format(new Date(`${key}T12:00:00Z`));
}

export function fmtTime(at: number): string {
  return new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(at));
}

export function fmtEventDate(iso: string): string {
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(iso));
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
}

export function relDay(key: string): string {
  const d = daysBetween(todayKey(), key);
  if (d === 0) return "Bugün";
  if (d === 1) return "Yarın";
  if (d === -1) return "Dün";
  if (d > 1 && d < 7) return `${d} gün sonra`;
  return fmtDay(key, { day: "numeric", month: "short" });
}
