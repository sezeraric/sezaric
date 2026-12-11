import "server-only";
import { randomUUID } from "node:crypto";
import { exec, parse, parseHash, parseList, type Cmd } from "./store";
import { users } from "./users";
import { slug } from "./seeds";
import { SIGNS } from "./zodiac";
import type {
  BucketItem, Comment, Couple, Idea, Message, Plan, Profile, State, TasteItem, Vote,
} from "./types";

/**
 * Everything the two of them share, in a handful of Redis keys:
 *
 *   profile:<uid>   JSON         couple        JSON
 *   plans           hash id→JSON free:<uid>    JSON [dates]
 *   msgs            list JSON    seen:<uid>    timestamp
 *   ideas           hash         likes:<uid>   hash id→timestamp
 *   comments        hash         taste:<uid>   hash item→vote
 *   tasteCustom     hash         bucket        hash
 *   answers         hash "day:uid"→text
 *   rev             counter, bumped on every write
 *
 * `rev` lets the client poll cheaply: if it has not changed, nothing is read.
 */

const MSG_KEEP = 2000;
const MSG_SEND = 400;

const COLORS = ["#e8577a", "#5b7cfa"];
const EMOJIS = ["🦊", "🐰"];

function defaultProfile(uid: string, i: number): Profile {
  const u = users().find((x) => x.id === uid);
  return { name: u?.name ?? uid, emoji: EMOJIS[i] ?? "🙂", color: COLORS[i] ?? "#888" };
}

export async function getRev(): Promise<number> {
  const [r] = await exec([["GET", "rev"]]);
  return Number(r ?? 0);
}

export async function getState(me: string): Promise<State> {
  const us = users();
  const ids = us.map((u) => u.id);
  const perUser = (prefix: string, op: string, ...rest: (string | number)[]): Cmd[] =>
    ids.map((id) => [op, `${prefix}:${id}`, ...rest]);

  const cmds: Cmd[] = [
    ["GET", "rev"],
    ["GET", "couple"],
    ["HGETALL", "plans"],
    ["LRANGE", "msgs", -MSG_SEND, -1],
    ["HGETALL", "ideas"],
    ["HGETALL", "comments"],
    ["HGETALL", "tasteCustom"],
    ["HGETALL", "bucket"],
    ["HGETALL", "answers"],
    ...perUser("profile", "GET"),
    ...perUser("free", "GET"),
    ...perUser("seen", "GET"),
    ...perUser("likes", "HGETALL"),
    ...perUser("taste", "HGETALL"),
  ];
  const r = await exec(cmds);
  let i = 9;
  const take = () => ids.map(() => r[i++]);
  const profiles = take();
  const free = take();
  const seen = take();
  const likes = take();
  const taste = take();

  const flatHash = (v: unknown): Record<string, string> => {
    const out: Record<string, string> = {};
    if (Array.isArray(v)) for (let k = 0; k < v.length; k += 2) out[String(v[k])] = String(v[k + 1]);
    return out;
  };

  // Hide the partner's answer to a day's question until you have answered it.
  const answers = flatHash(r[8]);
  for (const key of Object.keys(answers)) {
    const [day, uid] = key.split(":");
    if (uid !== me && answers[`${day}:${me}`] === undefined) answers[key] = "__hidden__";
  }

  return {
    rev: Number(r[0] ?? 0),
    me,
    users: us.map((u) => ({ id: u.id, name: u.name })),
    profiles: Object.fromEntries(ids.map((id, k) => [id, { ...defaultProfile(id, k), ...parse<Partial<Profile>>(profiles[k], {}) }])),
    couple: parse<Couple>(r[1], {}),
    plans: parseHash<Plan>(r[2]).sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? ""))),
    free: Object.fromEntries(ids.map((id, k) => [id, parse<string[]>(free[k], [])])),
    msgs: parseList<Message>(r[3]),
    seen: Object.fromEntries(ids.map((id, k) => [id, Number(seen[k] ?? 0)])),
    ideas: parseHash<Idea>(r[4]).sort((a, b) => b.at - a.at),
    likes: Object.fromEntries(ids.map((id, k) => [id, Object.fromEntries(Object.entries(flatHash(likes[k])).map(([a, b]) => [a, Number(b)]))])),
    comments: parseHash<Comment>(r[5]).sort((a, b) => a.at - b.at),
    taste: Object.fromEntries(ids.map((id, k) => [id, flatHash(taste[k]) as Record<string, Vote>])),
    tasteCustom: parseHash<TasteItem>(r[6]),
    bucket: parseHash<BucketItem>(r[7]).sort((a, b) => a.at - b.at),
    answers,
  };
}

/* ---------- validation helpers ---------- */

class Bad extends Error {}

function str(v: unknown, max: number, required = false): string | undefined {
  if (v === undefined || v === null || v === "") {
    if (required) throw new Bad("Eksik alan");
    return undefined;
  }
  if (typeof v !== "string") throw new Bad("Geçersiz alan");
  const s = v.trim().slice(0, max);
  if (required && !s) throw new Bad("Eksik alan");
  return s || undefined;
}

function day(v: unknown): string {
  const s = str(v, 10, true)!;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Bad("Geçersiz tarih");
  return s;
}

function time(v: unknown): string | undefined {
  const s = str(v, 5);
  if (s && !/^\d{2}:\d{2}$/.test(s)) throw new Bad("Geçersiz saat");
  return s;
}

function httpsUrl(v: unknown): string | undefined {
  const s = str(v, 600);
  if (!s) return undefined;
  try {
    const u = new URL(s);
    return u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

const id = () => randomUUID().slice(0, 12);
const J = JSON.stringify;

/* ---------- actions ---------- */

type Body = Record<string, unknown> & { type?: string };

export async function act(me: string, body: Body): Promise<{ ok: true; rev: number; id?: string }> {
  const now = Date.now();
  const cmds: Cmd[] = [];
  let newId: string | undefined;

  switch (body.type) {
    case "profile.save": {
      const p = (body.profile ?? {}) as Record<string, unknown>;
      const sign = str(p.sign, 10);
      const facts = Array.isArray(p.facts)
        ? p.facts.slice(0, 20).map((f) => ({ label: str((f as Record<string, unknown>).label, 40) ?? "", value: str((f as Record<string, unknown>).value, 120) ?? "" })).filter((f) => f.label && f.value)
        : undefined;
      const profile: Profile = {
        name: str(p.name, 30, true)!,
        emoji: str(p.emoji, 8) ?? "🙂",
        color: /^#[0-9a-f]{6}$/i.test(String(p.color)) ? String(p.color) : "#e8577a",
        sign: SIGNS.some((s) => s.id === sign) ? (sign as Profile["sign"]) : undefined,
        birthday: p.birthday ? day(p.birthday) : undefined,
        bio: str(p.bio, 280),
        facts,
        onboarded: true,
      };
      cmds.push(["SET", `profile:${me}`, J(profile)]);
      break;
    }
    case "couple.save": {
      const c: Couple = { since: body.since ? day(body.since) : undefined, title: str(body.title, 40) };
      cmds.push(["SET", "couple", J(c)]);
      break;
    }
    case "plan.add": {
      newId = id();
      const p: Plan = {
        id: newId,
        date: day(body.date),
        time: time(body.time),
        title: str(body.title, 80, true)!,
        emoji: str(body.emoji, 8) ?? "💞",
        place: str(body.place, 120),
        note: str(body.note, 400),
        ref: str(body.ref, 80),
        by: me,
        status: "proposed",
        at: now,
      };
      cmds.push(["HSET", "plans", p.id, J(p)]);
      break;
    }
    case "plan.confirm":
    case "plan.delete":
    case "plan.edit": {
      const pid = str(body.id, 40, true)!;
      const [raw] = await exec([["HGETALL", "plans"]]);
      const plan = parseHash<Plan>(raw).find((p) => p.id === pid);
      if (!plan) throw new Bad("Plan bulunamadı");
      if (body.type === "plan.delete") cmds.push(["HDEL", "plans", pid]);
      else if (body.type === "plan.confirm") cmds.push(["HSET", "plans", pid, J({ ...plan, status: "confirmed" })]);
      else {
        const next: Plan = {
          ...plan,
          date: body.date ? day(body.date) : plan.date,
          time: body.time !== undefined ? time(body.time) : plan.time,
          place: body.place !== undefined ? str(body.place, 120) : plan.place,
          note: body.note !== undefined ? str(body.note, 400) : plan.note,
          // A change by one needs the other's yes again.
          status: "proposed",
          by: me,
        };
        cmds.push(["HSET", "plans", pid, J(next)]);
      }
      break;
    }
    case "free.toggle": {
      const d = day(body.date);
      const [raw] = await exec([["GET", `free:${me}`]]);
      const set = new Set(parse<string[]>(raw, []));
      if (set.has(d)) set.delete(d);
      else set.add(d);
      const today = new Date().toISOString().slice(0, 10);
      cmds.push(["SET", `free:${me}`, J([...set].filter((x) => x >= today).sort())]);
      break;
    }
    case "msg.send":
    case "msg.ping": {
      const m: Message = {
        id: id(),
        by: me,
        at: now,
        kind: body.type === "msg.ping" ? "ping" : "text",
        text: body.type === "msg.ping" ? "Seni düşünüyorum 💗" : str(body.text, 2000, true)!,
      };
      cmds.push(["RPUSH", "msgs", J(m)], ["LTRIM", "msgs", -MSG_KEEP, -1], ["SET", `seen:${me}`, String(now)]);
      break;
    }
    case "seen": {
      // Not a content change; does not bump rev for the sender alone, but the
      // partner sees "görüldü", so it does bump.
      cmds.push(["SET", `seen:${me}`, String(Math.min(Number(body.at) || now, now))]);
      break;
    }
    case "idea.add": {
      newId = `i:${id()}`;
      const kind = body.kind === "event" ? "event" : "place";
      const idea: Idea = {
        id: newId,
        kind,
        title: str(body.title, 140, true)!,
        cat: str(body.cat, 40),
        area: str(body.area, 60),
        date: str(body.date, 40),
        url: httpsUrl(body.url),
        image: httpsUrl(body.image),
        note: str(body.note, 400),
        source: body.url ? "link" : "manual",
        by: me,
        at: now,
      };
      cmds.push(["HSET", "ideas", idea.id, J(idea)], ["HSET", `likes:${me}`, idea.id, String(now)]);
      break;
    }
    case "idea.delete": {
      cmds.push(["HDEL", "ideas", str(body.id, 60, true)!]);
      break;
    }
    case "like.toggle": {
      const target = str(body.id, 60, true)!;
      const [raw] = await exec([["HGETALL", `likes:${me}`]]);
      const has = Array.isArray(raw) && raw.some((v, k) => k % 2 === 0 && v === target);
      if (has) cmds.push(["HDEL", `likes:${me}`, target]);
      else {
        cmds.push(["HSET", `likes:${me}`, target, String(now)]);
        // A feed event is only in the RSS for a few days; keep a copy once liked.
        const ev = body.event as Record<string, unknown> | undefined;
        if (target.startsWith("ev:") && ev) {
          const idea: Idea = {
            id: target,
            kind: "event",
            title: str(ev.title, 140, true)!,
            date: str(ev.date, 40),
            url: httpsUrl(ev.url),
            image: httpsUrl(ev.image),
            cat: str(ev.cat, 40),
            source: "etkinlik.io",
            by: me,
            at: now,
          };
          cmds.push(["HSET", "ideas", target, J(idea)]);
        }
      }
      break;
    }
    case "comment.add": {
      const c: Comment = { id: id(), target: str(body.target, 80, true)!, by: me, text: str(body.text, 1000, true)!, at: now };
      cmds.push(["HSET", "comments", c.id, J(c)]);
      break;
    }
    case "comment.delete": {
      cmds.push(["HDEL", "comments", str(body.id, 40, true)!]);
      break;
    }
    case "taste.vote": {
      const item = str(body.id, 80, true)!;
      const v = body.vote;
      if (v === null) cmds.push(["HDEL", `taste:${me}`, item]);
      else if (v === "love" || v === "ok" || v === "hate") cmds.push(["HSET", `taste:${me}`, item, v]);
      else throw new Bad("Geçersiz oy");
      break;
    }
    case "taste.add": {
      const cat = str(body.cat, 20, true)! as TasteItem["cat"];
      if (!["yemek", "film", "dizi", "aktivite", "muzik"].includes(cat)) throw new Bad("Geçersiz kategori");
      const label = str(body.label, 60, true)!;
      newId = `t:${cat}:${slug(label)}-${id().slice(0, 4)}`;
      const item: TasteItem = { id: newId, cat, label, emoji: "✨", by: me };
      cmds.push(["HSET", "tasteCustom", newId, J(item)]);
      break;
    }
    case "bucket.add": {
      const b: BucketItem = { id: id(), text: str(body.text, 160, true)!, by: me, at: now };
      cmds.push(["HSET", "bucket", b.id, J(b)]);
      break;
    }
    case "bucket.toggle":
    case "bucket.delete": {
      const bid = str(body.id, 40, true)!;
      if (body.type === "bucket.delete") cmds.push(["HDEL", "bucket", bid]);
      else {
        const [raw] = await exec([["HGETALL", "bucket"]]);
        const item = parseHash<BucketItem>(raw).find((b) => b.id === bid);
        if (!item) throw new Bad("Bulunamadı");
        cmds.push(["HSET", "bucket", bid, J({ ...item, done: !item.done, doneAt: item.done ? undefined : now })]);
      }
      break;
    }
    case "answer.save": {
      cmds.push(["HSET", "answers", `${day(body.day)}:${me}`, str(body.text, 600, true)!]);
      break;
    }
    default:
      throw new Bad("Bilinmeyen işlem");
  }

  cmds.push(["INCR", "rev"]);
  const out = await exec(cmds);
  return { ok: true, rev: Number(out[out.length - 1]), id: newId };
}

export function isBadRequest(e: unknown): e is Error {
  return e instanceof Bad;
}
