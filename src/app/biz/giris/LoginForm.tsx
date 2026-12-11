"use client";

import { useState } from "react";

export default function LoginForm() {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/biz/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Giriş yapılamadı");
      window.location.replace("/biz");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Giriş yapılamadı");
      setBusy(false);
    }
  }

  return (
    <main className="pt-safe relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-6">
      <div aria-hidden className="pointer-events-none absolute -top-32 -left-24 h-80 w-80 rounded-full bg-rose/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-sky/15 blur-3xl" />

      <div className="relative w-full max-w-sm">
        <div className="mb-10 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-[28px] bg-gradient-to-br from-rose to-plum text-4xl shadow-lift">
            💞
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight">biz</h1>
          <p className="mt-2 text-ink-soft">Sadece ikimizin köşesi.</p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="sr-only">Kullanıcı adı</span>
            <input
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              placeholder="Kullanıcı adı"
              className="h-14 w-full rounded-2xl border border-line bg-card px-5 shadow-soft outline-none placeholder:text-ink-faint focus:border-rose"
              required
            />
          </label>
          <label className="block">
            <span className="sr-only">Şifre</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Şifre"
              className="h-14 w-full rounded-2xl border border-line bg-card px-5 shadow-soft outline-none placeholder:text-ink-faint focus:border-rose"
              required
            />
          </label>
          {error && <p className="animate-fade px-1 text-sm text-rose">{error}</p>}
          <button
            disabled={busy}
            className="h-14 w-full rounded-2xl bg-ink font-bold text-paper shadow-lift transition active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? "Açılıyor…" : "Gir"}
          </button>
        </form>
        <p className="mt-8 text-center text-xs text-ink-faint">🔒 Burası özel. İkimizden başkası giremez.</p>
      </div>
    </main>
  );
}
