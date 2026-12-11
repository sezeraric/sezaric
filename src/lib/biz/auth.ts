import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "./session";
import { findUser, type BizUser } from "./users";

/**
 * The signed-in user, checked again here rather than trusted from the proxy:
 * the proxy only redirects, every page and route handler verifies for itself.
 */
export async function currentUser(): Promise<BizUser | null> {
  const jar = await cookies();
  const uid = await verifySession(jar.get(SESSION_COOKIE)?.value);
  return uid ? (findUser(uid) ?? null) : null;
}
