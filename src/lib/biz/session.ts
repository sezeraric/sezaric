/**
 * The /biz session: a signed cookie, `uid.expiry.signature`.
 *
 * Only Web Crypto is used here, so the same code runs in the proxy and in
 * route handlers. There is no session table — with two users, a stateless
 * HMAC cookie is all the state needed. Rotating BIZ_SECRET logs both out.
 */

export const SESSION_COOKIE = "biz_s";
export const SESSION_DAYS = 90;

const enc = new TextEncoder();

function secret(): string {
  const s = process.env.BIZ_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV !== "production") return "dev-only-secret-not-for-production";
  throw new Error("BIZ_SECRET is not set (min 16 chars).");
}

function b64url(bytes: ArrayBuffer): string {
  let bin = "";
  for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

/** Constant-time string compare; the lengths of two HMACs are equal anyway. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function signSession(uid: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400;
  const body = `${uid}.${exp}`;
  return `${body}.${await hmac(body)}`;
}

/** Returns the user id, or null for a missing, forged or expired cookie. */
export async function verifySession(token: string | undefined | null): Promise<string | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [uid, expRaw, sig] = parts;
  const exp = Number(expRaw);
  if (!uid || !Number.isFinite(exp) || exp * 1000 < Date.now()) return null;
  const expected = await hmac(`${uid}.${expRaw}`);
  return safeEqual(sig, expected) ? uid : null;
}
