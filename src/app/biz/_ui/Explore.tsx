"use client";

import { useEffect, useMemo, useState } from "react";
import type { FeedEvent, Idea } from "@/lib/biz/types";
import { PLACES, PLACE_CATS, type Place } from "@/lib/biz/seeds";
import { fmtEventDate, todayKey, TZ, useBiz } from "./store";
import { Area, Btn, Chip, Comments, Field, LikePair, PageTitle, Sheet, useCommentCount } from "./kit";
import { useNav } from "./App";

const KINDS = [
  { id: "all", label: "Hepsi", emoji: "✨" },
  { id: "konser", label: "Konser", emoji: "🎵" },
  { id: "sahne", label: "Sahne", emoji: "🎭" },
  { id: "festival", label: "Festival", emoji: "🎪" },
  { id: "sergi", label: "Sergi", emoji: "🖼️" },
  { id: "atolye", label: "Atölye", emoji: "🧶" },
];

const WHEN = [
  { id: "all", label: "Her zaman" },
  { id: "today", label: "Bugün" },
  { id: "weekend", label: "Hafta sonu" },
  { id: "week", label: "7 gün" },
];

/** One shape for everything on this tab, whatever its source. */
type Item = {
  id: string;
  kind: "event" | "place";
  title: string;
  sub?: string;
  emoji?: string;
  image?: string;
  url?: string;
  note?: string;
  date?: string;
  cat?: string;
  by?: string;
  custom?: boolean;
};

function fromEvent(e: FeedEvent): Item {
  return { id: e.id, kind: "event", title: e.title, image: e.image, url: e.url, date: e.date, cat: e.cats[0], note: e.summary, sub: [e.cats.slice(1, 3).join(" · "), e.sessions ? `${e.sessions} seans` : ""].filter(Boolean).join(" · ") };
}
function fromPlace(p: Place): Item {
  return { id: p.id, kind: "place", title: p.title, sub: p.area, emoji: p.emoji, note: p.note, cat: p.cat };
}
function fromIdea(i: Idea): Item {
  return { id: i.id, kind: i.kind, title: i.title, sub: i.area ?? i.cat, image: i.image, url: i.url, note: i.note, date: i.date, cat: i.cat, by: i.by, custom: i.source !== "etkinlik.io" };
}

function dayOf(iso: string): string {
  return todayKey(new Date(iso));
}

function inWindow(iso: string | undefined, when: string): boolean {
  if (when === "all" || !iso) return true;
  const d = dayOf(iso);
  const t = todayKey();
  const diff = (Date.parse(`${d}T12:00:00Z`) - Date.parse(`${t}T12:00:00Z`)) / 86400000;
  if (when === "today") return diff === 0;
  if (when === "week") return diff >= 0 && diff < 7;
  const wd = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: TZ }).format(new Date(iso));
  return diff >= 0 && diff < 7 && (wd === "Sat" || wd === "Sun");
}

function ItemCard({ item, onOpen }: { item: Item; onOpen: () => void }) {
  const { act } = useBiz();
  const count = useCommentCount(item.id);
  return (
    <div onClick={onOpen} role="button" className="overflow-hidden rounded-3xl bg-card shadow-soft transition active:scale-[0.99]">
      {item.image ? (
        // Remote posters from many hosts; next/image would need each domain configured.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image} alt="" loading="lazy" className="h-40 w-full bg-cream object-cover" />
      ) : null}
      <div className="flex gap-3 p-4">
        {!item.image && <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cream text-2xl">{item.emoji ?? (item.kind === "event" ? "🎟️" : "📍")}</div>}
        <div className="min-w-0 flex-1">
          {item.date && <p className="text-xs font-extrabold tracking-wide text-rose uppercase">{fmtEventDate(item.date)}</p>}
          <p className="leading-snug font-bold">{item.title}</p>
          {item.sub && <p className="mt-0.5 truncate text-sm text-ink-soft">{item.sub}</p>}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs font-bold text-ink-faint">{count > 0 ? `💬 ${count}` : ""}</span>
            <LikePair
              id={item.id}
              onToggle={() =>
                act("like.toggle", {
                  id: item.id,
                  event: item.id.startsWith("ev:") ? { title: item.title, date: item.date, url: item.url, image: item.image, cat: item.cat } : undefined,
                })
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function AddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { act, toast } = useBiz();
  const [kind, setKind] = useState<"event" | "place">("event");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [image, setImage] = useState<string | undefined>();
  const [date, setDate] = useState("");
  const [area, setArea] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  async function readLink() {
    if (!url.trim()) return;
    setLoading(true);
    const r = await fetch(`/biz/api/preview?url=${encodeURIComponent(url.trim())}`).then((x) => x.json()).catch(() => ({}));
    setLoading(false);
    if (r.error) toast(r.error);
    if (r.title) setTitle(r.title);
    if (r.image) setImage(r.image);
    if (r.description && !note) setNote(r.description);
  }

  async function save() {
    if (!title.trim()) return;
    const ok = await act("idea.add", { kind, title, url: url || undefined, image, date: date ? new Date(date).toISOString() : undefined, area, note });
    if (ok) {
      toast("Eklendi 💫");
      setUrl(""); setTitle(""); setImage(undefined); setDate(""); setArea(""); setNote("");
      onClose();
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Bir şey ekle">
      <div className="space-y-4">
        <div className="flex gap-2">
          <Chip active={kind === "event"} onClick={() => setKind("event")}>🎟️ Etkinlik</Chip>
          <Chip active={kind === "place"} onClick={() => setKind("place")}>📍 Mekan</Chip>
        </div>
        <div>
          <span className="mb-1.5 block px-1 text-sm font-bold text-ink-soft">Link yapıştır (Biletix, Bubilet, Instagram…)</span>
          <div className="flex gap-2">
            <input value={url} onChange={(e) => setUrl(e.target.value)} onBlur={readLink} inputMode="url" placeholder="https://…" className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-paper px-4 outline-none focus:border-rose" />
            <Btn kind="soft" onClick={readLink} disabled={loading}>{loading ? "…" : "Oku"}</Btn>
          </div>
        </div>
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="h-36 w-full rounded-2xl object-cover" />
        )}
        <Field label="Başlık" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} />
        {kind === "event" ? (
          <Field label="Tarih & saat" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
        ) : (
          <Field label="Semt" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Kadıköy" />
        )}
        <Area label="Not" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} />
        <Btn kind="rose" className="w-full" onClick={save} disabled={!title.trim()}>Ekle</Btn>
      </div>
    </Sheet>
  );
}

export default function Explore() {
  const { s, me, partner, act } = useBiz();
  const { openPlan } = useNav();
  const [seg, setSeg] = useState<"events" | "places" | "match">("events");
  const [kind, setKind] = useState("all");
  const [when, setWhen] = useState("all");
  const [pcat, setPcat] = useState<string>("all");
  const [events, setEvents] = useState<FeedEvent[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<Item | null>(null);
  const [limit, setLimit] = useState(20);

  useEffect(() => {
    fetch("/biz/api/events")
      .then((r) => r.json())
      .then((d) => {
        setEvents(d.events ?? []);
        if (d.error) setErr(d.error);
      })
      .catch(() => {
        setEvents([]);
        setErr("Etkinlikler alınamadı.");
      });
  }, []);

  const customEvents = s.ideas.filter((i) => i.kind === "event" && i.source !== "etkinlik.io").map(fromIdea);
  const customPlaces = s.ideas.filter((i) => i.kind === "place").map(fromIdea);

  const eventItems = useMemo(() => {
    const feed = (events ?? []).map(fromEvent);
    return [...customEvents.filter((e) => !e.date || dayOf(e.date) >= todayKey()), ...feed]
      .filter((e) => kind === "all" || e.cat === kind)
      .filter((e) => inWindow(e.date, when));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, kind, when, s.ideas]);

  const placeItems = [...customPlaces, ...PLACES.map(fromPlace)].filter((p) => pcat === "all" || p.cat === pcat);

  const all = useMemo(() => {
    const m = new Map<string, Item>();
    for (const p of PLACES) m.set(p.id, fromPlace(p));
    for (const i of s.ideas) m.set(i.id, fromIdea(i));
    for (const e of events ?? []) if (!m.has(e.id)) m.set(e.id, fromEvent(e));
    return m;
  }, [events, s.ideas]);

  const myLikes = s.likes[me.id] ?? {};
  const theirLikes = partner ? (s.likes[partner.id] ?? {}) : {};
  const matched = Object.keys(myLikes).filter((id) => theirLikes[id]).map((id) => all.get(id)).filter((x): x is Item => Boolean(x));
  const onlyMine = Object.keys(myLikes).filter((id) => !theirLikes[id]).map((id) => all.get(id)).filter((x): x is Item => Boolean(x));
  const onlyTheirs = Object.keys(theirLikes).filter((id) => !myLikes[id]).map((id) => all.get(id)).filter((x): x is Item => Boolean(x));

  return (
    <div>
      <PageTitle
        title="İstanbul"
        sub="Beğen, o da beğenirse eşleşir 💞"
        right={
          <button onClick={() => setAdding(true)} className="mt-2 h-11 shrink-0 rounded-full bg-ink px-4 text-sm font-bold text-paper shadow-lift">
            + Ekle
          </button>
        }
      />

      <div className="mt-2 grid grid-cols-3 rounded-2xl bg-cream p-1 text-sm font-bold">
        {[
          { id: "events", label: "Etkinlik" },
          { id: "places", label: "Mekan" },
          { id: "match", label: `Eşleşen${matched.length ? ` (${matched.length})` : ""}` },
        ].map((x) => (
          <button key={x.id} onClick={() => setSeg(x.id as typeof seg)} className={`h-10 rounded-xl transition ${seg === x.id ? "bg-card shadow-soft" : "text-ink-soft"}`}>
            {x.label}
          </button>
        ))}
      </div>

      {seg === "events" && (
        <>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
            {KINDS.map((k) => (
              <Chip key={k.id} active={kind === k.id} onClick={() => setKind(k.id)}>
                {k.emoji} {k.label}
              </Chip>
            ))}
          </div>
          <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
            {WHEN.map((w) => (
              <button key={w.id} onClick={() => setWhen(w.id)} className={`h-8 shrink-0 rounded-full px-3 text-xs font-bold ${when === w.id ? "bg-rose text-white" : "bg-card text-ink-soft"}`}>
                {w.label}
              </button>
            ))}
          </div>
          <div className="mt-3 space-y-3">
            {events === null && <p className="px-1 py-8 text-center text-ink-faint">Etkinlikler yükleniyor…</p>}
            {err && <p className="px-1 text-sm text-rose">{err}</p>}
            {events !== null && eventItems.length === 0 && <p className="px-1 py-8 text-center text-ink-faint">Bu filtrede etkinlik yok.</p>}
            {eventItems.slice(0, limit).map((it) => (
              <ItemCard key={it.id} item={it} onOpen={() => setOpen(it)} />
            ))}
            {eventItems.length > limit && (
              <Btn kind="soft" className="w-full" onClick={() => setLimit((l) => l + 20)}>
                Daha fazla göster
              </Btn>
            )}
            <p className="px-1 pt-2 text-center text-[11px] text-ink-faint">Etkinlik verisi: etkinlik.io</p>
          </div>
        </>
      )}

      {seg === "places" && (
        <>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
            <Chip active={pcat === "all"} onClick={() => setPcat("all")}>✨ Hepsi</Chip>
            {PLACE_CATS.map((c) => (
              <Chip key={c.id} active={pcat === c.id} onClick={() => setPcat(c.id)}>
                {c.emoji} {c.label}
              </Chip>
            ))}
          </div>
          <div className="mt-3 space-y-3">
            {placeItems.map((it) => (
              <ItemCard key={it.id} item={it} onOpen={() => setOpen(it)} />
            ))}
          </div>
        </>
      )}

      {seg === "match" && (
        <div className="mt-4 space-y-6">
          <section>
            <p className="mb-2 px-1 font-bold">💞 İkimiz de istiyoruz</p>
            {matched.length === 0 ? (
              <p className="rounded-3xl bg-card p-5 text-center text-ink-faint shadow-soft">Henüz eşleşme yok. Etkinlik ve mekanlarda ♡ bas, o da basınca burada belirir.</p>
            ) : (
              <div className="space-y-3">{matched.map((it) => <ItemCard key={it.id} item={it} onOpen={() => setOpen(it)} />)}</div>
            )}
          </section>
          {onlyTheirs.length > 0 && (
            <section>
              <p className="mb-2 px-1 font-bold">{partner?.emoji} {partner?.name} gitmek istiyor</p>
              <div className="space-y-3">{onlyTheirs.map((it) => <ItemCard key={it.id} item={it} onOpen={() => setOpen(it)} />)}</div>
            </section>
          )}
          {onlyMine.length > 0 && (
            <section>
              <p className="mb-2 px-1 font-bold">{me.emoji} Senin beğendiklerin</p>
              <div className="space-y-3">{onlyMine.map((it) => <ItemCard key={it.id} item={it} onOpen={() => setOpen(it)} />)}</div>
            </section>
          )}
        </div>
      )}

      <AddSheet open={adding} onClose={() => setAdding(false)} />

      <Sheet open={Boolean(open)} onClose={() => setOpen(null)} title={open?.title}>
        {open && (
          <div>
            {open.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={open.image} alt="" className="mb-3 max-h-64 w-full rounded-2xl object-cover" />
            )}
            {open.date && <p className="font-bold text-rose">📅 {fmtEventDate(open.date)}</p>}
            {open.sub && <p className="text-ink-soft">{open.sub}</p>}
            {open.note && <p className="mt-2 text-[15px] leading-relaxed">{open.note}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <LikePair
                id={open.id}
                onToggle={() =>
                  act("like.toggle", {
                    id: open.id,
                    event: open.id.startsWith("ev:") ? { title: open.title, date: open.date, url: open.url, image: open.image, cat: open.cat } : undefined,
                  })
                }
              />
              <Btn
                kind="rose"
                className="h-9 px-3 text-sm"
                onClick={() => {
                  const it = open;
                  setOpen(null);
                  openPlan({
                    title: it.title.slice(0, 80),
                    emoji: it.kind === "event" ? "🎟️" : it.emoji ?? "📍",
                    date: it.date ? dayOf(it.date) : undefined,
                    time: it.date ? new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(it.date)) : undefined,
                    place: it.kind === "place" ? it.sub : undefined,
                    note: it.url,
                    ref: it.id,
                  });
                }}
              >
                📅 Plana ekle
              </Btn>
              {open.url && (
                <a href={open.url} target="_blank" rel="noreferrer noopener" className="flex h-9 items-center rounded-2xl bg-cream px-3 text-sm font-bold">
                  Bilet / detay ↗
                </a>
              )}
              {open.custom && open.by === me.id && (
                <button
                  className="h-9 px-2 text-sm text-ink-faint underline"
                  onClick={async () => {
                    if (confirm("Silinsin mi?") && (await act("idea.delete", { id: open.id }))) setOpen(null);
                  }}
                >
                  Sil
                </button>
              )}
            </div>
            <Comments target={open.id} />
          </div>
        )}
      </Sheet>
    </div>
  );
}
