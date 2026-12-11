import "server-only";
import type { FeedEvent } from "./types";

/**
 * Istanbul events from etkinlik.io's public RSS service (no key needed).
 *
 *   https://etkinlik.io/rss/sorgu?sehirIds=40&turIds=19
 *
 * sehirIds=40 is İstanbul. Each feed returns its next ~50 events, so a few
 * feeds — one per kind — are merged to reach past the first day or two.
 * Item pubDate is the event's start time.
 */

export const EVENT_KINDS: { id: string; label: string; emoji: string; tur: string }[] = [
  { id: "konser", label: "Konser", emoji: "🎵", tur: "19" },
  { id: "sahne", label: "Tiyatro & Sahne", emoji: "🎭", tur: "7" },
  { id: "festival", label: "Festival", emoji: "🎪", tur: "21" },
  { id: "sergi", label: "Sergi", emoji: "🖼️", tur: "1" },
  { id: "atolye", label: "Atölye", emoji: "🧶", tur: "28" },
];

function decode(s: string): string {
  return s
    .replace(/^<!\[CDATA\[|\]\]>$/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .trim();
}

function tag(xml: string, name: string): string | undefined {
  const m = new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`).exec(xml);
  return m ? decode(m[1]) : undefined;
}

function parse(xml: string, kind: string): FeedEvent[] {
  const items = xml.split("<item>").slice(1).map((s) => s.split("</item>")[0]);
  const out: FeedEvent[] = [];
  for (const it of items) {
    const title = tag(it, "title");
    const link = tag(it, "link");
    const pub = tag(it, "pubDate");
    if (!title || !link || !pub) continue;
    const id = /\/etkinlik\/(\d+)/.exec(link)?.[1];
    const date = new Date(pub);
    if (!id || Number.isNaN(date.getTime())) continue;
    const cats = [...it.matchAll(/<category>([\s\S]*?)<\/category>/g)].map((m) => decode(m[1]));
    const image = /<enclosure[^>]*url="([^"]+)"/.exec(it)?.[1];
    const desc = tag(it, "description");
    out.push({
      id: `ev:${id}`,
      title,
      date: date.toISOString(),
      url: link,
      image,
      cats: [kind, ...cats],
      summary: desc ? desc.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 180) : undefined,
    });
  }
  return out;
}

export async function istanbulEvents(): Promise<FeedEvent[]> {
  const results = await Promise.allSettled(
    EVENT_KINDS.map(async (k) => {
      const res = await fetch(`https://etkinlik.io/rss/sorgu?sehirIds=40&turIds=${k.tur}`, {
        headers: { "User-Agent": "Mozilla/5.0 (biz)" },
        // Cached on the server for half an hour; the feed changes slowly.
        next: { revalidate: 1800 },
      });
      if (!res.ok) throw new Error(String(res.status));
      return parse(await res.text(), k.id);
    }),
  );
  const byId = new Map<string, FeedEvent>();
  const now = Date.now() - 2 * 3600_000;
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    for (const e of r.value) {
      if (Date.parse(e.date) < now) continue;
      const prev = byId.get(e.id);
      if (prev) prev.cats = [...new Set([...prev.cats, ...e.cats])];
      else byId.set(e.id, e);
    }
  }
  // A show with many sessions is listed once per session, each with its own
  // id. Keep the earliest upcoming one and count the rest.
  const byTitle = new Map<string, FeedEvent>();
  for (const e of [...byId.values()].sort((a, b) => a.date.localeCompare(b.date))) {
    const key = e.title.toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();
    const first = byTitle.get(key);
    if (first) first.sessions = (first.sessions ?? 1) + 1;
    else byTitle.set(key, e);
  }
  return [...byTitle.values()];
}

/**
 * Turns a pasted link (Biletix, Bubilet, Passo, a venue page…) into a card by
 * reading its Open Graph tags. Only public https hosts are fetched.
 */
export async function linkPreview(raw: string): Promise<{ title?: string; image?: string; description?: string; url: string }> {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    throw new Error("Geçersiz bağlantı");
  }
  if (u.protocol !== "https:") throw new Error("Yalnızca https bağlantıları");
  const host = u.hostname;
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^[\d.]+$/.test(host) ||
    host.includes(":")
  ) {
    throw new Error("Bu adres desteklenmiyor");
  }
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch(u, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; biz-preview)", Accept: "text/html" },
      signal: ctrl.signal,
      redirect: "follow",
      cache: "no-store",
    });
    const html = (await res.text()).slice(0, 300_000);
    const meta = (prop: string) =>
      new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']`, "i").exec(html)?.[1] ??
      new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`, "i").exec(html)?.[1];
    const title = meta("og:title") ?? /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1];
    return {
      url: u.toString(),
      title: title ? decode(title).slice(0, 140) : undefined,
      image: meta("og:image"),
      description: meta("og:description") ? decode(meta("og:description")!).slice(0, 200) : undefined,
    };
  } finally {
    clearTimeout(t);
  }
}
