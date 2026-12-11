import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/biz/auth";
import { act, isBadRequest } from "@/lib/biz/data";

export async function POST(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Same-origin only: the cookie is SameSite=Lax, this closes the rest.
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.nextUrl.host) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  try {
    return NextResponse.json(await act(user.id, body as Record<string, unknown>));
  } catch (e) {
    if (isBadRequest(e)) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
