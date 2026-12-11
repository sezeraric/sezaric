import "server-only";
import { scryptSync, timingSafeEqual } from "node:crypto";

/**
 * The two accounts. There is no sign-up: the site is for exactly two people,
 * so the accounts live in an environment variable, not in the database.
 *
 *   BIZ_USERS="sezer:Sezer:<salt>:<hash>;askim:Aşkım:<salt>:<hash>"
 *
 * Generate a line with `node scripts/biz-user.mjs <id> <Ad> <şifre>`.
 * Passwords are scrypt-hashed; the plain password is never stored.
 */

export type BizUser = { id: string; name: string; salt: string; hash: string };

/**
 * Local development only, so the app can be clicked through without setup.
 * Both passwords are "dev". Production refuses to start without BIZ_USERS.
 */
const DEV_USERS = "sezer:Sezer:6465762d73616c742d31:@dev;bahar:Bahar:6465762d73616c742d32:@dev";

function raw(): string {
  const v = process.env.BIZ_USERS?.trim();
  if (v) return v;
  if (process.env.NODE_ENV !== "production") return DEV_USERS;
  throw new Error("BIZ_USERS is not set.");
}

export function users(): BizUser[] {
  return raw()
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((line) => {
      const [id, name, salt, hash] = line.split(":");
      return { id, name, salt, hash };
    })
    .filter((u) => u.id && u.name && u.salt && u.hash)
    .slice(0, 2);
}

export function findUser(id: string): BizUser | undefined {
  return users().find((u) => u.id === id);
}

export function partnerOf(id: string): BizUser | undefined {
  return users().find((u) => u.id !== id);
}

export function hashPassword(password: string, saltHex: string): string {
  return scryptSync(password.normalize("NFC"), Buffer.from(saltHex, "hex"), 32).toString("hex");
}

/**
 * Checks a login. Accepts the id or the display name, case-insensitively, so
 * "Sezer" and "sezer" both work on a phone keyboard that capitalises.
 */
export function findByLogin(login: string): BizUser | undefined {
  const key = login.trim().toLocaleLowerCase("tr");
  return users().find((u) => u.id.toLocaleLowerCase("tr") === key || u.name.toLocaleLowerCase("tr") === key);
}

export function checkLogin(login: string, password: string): BizUser | null {
  const user = findByLogin(login);
  // Hash even when the user is unknown, so timing does not reveal which ids exist.
  const salt = user?.salt ?? "00";
  const actual = hashPassword(password, salt);

  if (!user) return null;
  if (user.hash === "@dev") {
    return process.env.NODE_ENV !== "production" && password === "dev" ? user : null;
  }
  const a = Buffer.from(actual, "hex");
  const b = Buffer.from(user.hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b) ? user : null;
}
