import { NextResponse, type NextRequest } from "next/server";
import { checkLogin, findByLogin } from "@/lib/biz/users";
import { SESSION_COOKIE, SESSION_DAYS, signSession } from "@/lib/biz/session";
import { exec } from "@/lib/biz/store";

/** Five wrong passwords from one address lock it out for fifteen minutes. */
const MAX_FAILS = 5;
const LOCK_SECONDS = 15 * 60;

/**
 * The passwords are short PINs, so the per-address limit is not enough on its
 * own: someone with many addresses could still walk through 10,000 PINs. Ten
 * wrong tries on one account, from anywhere, lock that account for an hour.
 */
const MAX_ACCOUNT_FAILS = 10;
const ACCOUNT_LOCK_SECONDS = 60 * 60;

export async function POST(request: NextRequest) {
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const failKey = `loginfail:${ip}`;

  const body = (await request.json().catch(() => ({}))) as { login?: unknown; password?: unknown };
  const login = typeof body.login === "string" ? body.login.slice(0, 60) : "";
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
  const target = findByLogin(login);
  const acctKey = target ? `loginfail-acct:${target.id}` : null;

  const [fails, acctFails] = await exec([["GET", failKey], ["GET", acctKey ?? "loginfail-acct:-"]]);
  if (Number(fails ?? 0) >= MAX_FAILS) {
    return NextResponse.json({ error: "Çok fazla deneme. 15 dakika sonra tekrar dene." }, { status: 429 });
  }
  if (acctKey && Number(acctFails ?? 0) >= MAX_ACCOUNT_FAILS) {
    return NextResponse.json({ error: "Bu hesap çok fazla yanlış deneme yüzünden 1 saat kilitli." }, { status: 429 });
  }

  const user = login && password ? checkLogin(login, password) : null;

  if (!user) {
    await exec([
      ["INCR", failKey],
      ["EXPIRE", failKey, LOCK_SECONDS],
      ...(acctKey ? [["INCR", acctKey], ["EXPIRE", acctKey, ACCOUNT_LOCK_SECONDS]] : []),
    ]);
    // A little friction for guessing.
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: "Kullanıcı adı veya şifre yanlış." }, { status: 401 });
  }

  await exec([["DEL", failKey], ["DEL", `loginfail-acct:${user.id}`]]);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await signSession(user.id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/biz",
    maxAge: SESSION_DAYS * 86400,
  });
  return res;
}
