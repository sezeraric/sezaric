import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * A tiny Redis-shaped store.
 *
 * Production: Upstash Redis over its REST API — the Vercel Marketplace
 * integration sets KV_REST_API_URL and KV_REST_API_TOKEN (or the UPSTASH_*
 * names). No client library: one fetch per pipeline.
 *
 * Local development: the same commands interpreted against a JSON file
 * (.biz-data.json, git-ignored), so the app runs with no account at all.
 *
 * Only the handful of commands the app uses are supported.
 */

export type Cmd = (string | number)[];

const PREFIX = "biz:";
const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL)?.replace(/\/+$/, "");
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

/** Keys are namespaced so the database could be shared with other apps. */
function ns(cmds: Cmd[]): Cmd[] {
  return cmds.map(([op, key, ...rest]) => [op, `${PREFIX}${key}`, ...rest]);
}

async function upstash(cmds: Cmd[]): Promise<unknown[]> {
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(ns(cmds).map((c) => c.map(String))),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Store error ${res.status}: ${await res.text()}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  return out.map((r) => {
    if (r.error) throw new Error(`Store error: ${r.error}`);
    return r.result;
  });
}

/* ---------- local file backend ---------- */

type Val = string | string[] | Record<string, string>;
type FileDb = { data: Record<string, Val>; exp: Record<string, number> };

const FILE = path.join(process.cwd(), ".biz-data.json");
let fileDb: FileDb | null = null;
let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<FileDb> {
  if (fileDb) return fileDb;
  try {
    fileDb = JSON.parse(await fs.readFile(FILE, "utf8")) as FileDb;
  } catch {
    fileDb = { data: {}, exp: {} };
  }
  return fileDb;
}

function runLocal(db: FileDb, cmd: Cmd): unknown {
  const [op, key, ...a] = cmd.map(String);
  const now = Date.now();
  if (db.exp[key] && db.exp[key] < now) {
    delete db.data[key];
    delete db.exp[key];
  }
  const d = db.data;
  switch (op) {
    case "GET":
      return typeof d[key] === "string" ? d[key] : null;
    case "SET":
      d[key] = a[0];
      if (a[1] === "EX") db.exp[key] = now + Number(a[2]) * 1000;
      return "OK";
    case "DEL":
      delete d[key];
      return 1;
    case "INCR": {
      const n = Number(d[key] ?? 0) + 1;
      d[key] = String(n);
      return n;
    }
    case "EXPIRE":
      db.exp[key] = now + Number(a[0]) * 1000;
      return 1;
    case "HSET": {
      const h = (d[key] as Record<string, string>) ?? {};
      for (let i = 0; i < a.length; i += 2) h[a[i]] = a[i + 1];
      d[key] = h;
      return 1;
    }
    case "HDEL": {
      const h = d[key] as Record<string, string> | undefined;
      if (h) for (const f of a) delete h[f];
      return 1;
    }
    case "HGETALL": {
      const h = (d[key] as Record<string, string>) ?? {};
      return Object.entries(h).flat();
    }
    case "RPUSH": {
      const l = (d[key] as string[]) ?? [];
      l.push(...a);
      d[key] = l;
      return l.length;
    }
    case "LTRIM": {
      const l = (d[key] as string[]) ?? [];
      const start = Number(a[0]);
      d[key] = start < 0 ? l.slice(start) : l.slice(start);
      return "OK";
    }
    case "LRANGE": {
      const l = (d[key] as string[]) ?? [];
      const start = Number(a[0]);
      return start < 0 ? l.slice(start) : l.slice(start);
    }
    default:
      throw new Error(`Unsupported local command ${op}`);
  }
}

async function local(cmds: Cmd[]): Promise<unknown[]> {
  // Serialise access so two quick requests cannot interleave a read and a write.
  const run = queue.then(async () => {
    const db = await load();
    const out = ns(cmds).map((c) => runLocal(db, c));
    if (cmds.some(([op]) => !["GET", "HGETALL", "LRANGE"].includes(String(op)))) {
      await fs.writeFile(FILE, JSON.stringify(db));
    }
    return out;
  });
  queue = run.catch(() => undefined);
  return run;
}

export function storeConfigured(): boolean {
  return Boolean(url && token) || process.env.NODE_ENV !== "production";
}

/** Runs commands in order in one round trip and returns their results. */
export async function exec(cmds: Cmd[]): Promise<unknown[]> {
  if (cmds.length === 0) return [];
  if (url && token) return upstash(cmds);
  if (process.env.NODE_ENV !== "production") return local(cmds);
  throw new Error("Veri deposu ayarlanmadı: KV_REST_API_URL ve KV_REST_API_TOKEN gerekli.");
}

/* ---------- helpers ---------- */

export function parse<T>(v: unknown, fallback: T): T {
  if (typeof v !== "string") return fallback;
  try {
    return JSON.parse(v) as T;
  } catch {
    return fallback;
  }
}

/** HGETALL comes back as a flat [field, value, …] array; turn it into objects. */
export function parseHash<T>(v: unknown): T[] {
  if (!Array.isArray(v)) return [];
  const out: T[] = [];
  for (let i = 1; i < v.length; i += 2) {
    const item = parse<T | null>(v[i], null);
    if (item) out.push(item);
  }
  return out;
}

export function parseList<T>(v: unknown): T[] {
  if (!Array.isArray(v)) return [];
  return v.map((s) => parse<T | null>(s, null)).filter((x): x is T => x !== null);
}
