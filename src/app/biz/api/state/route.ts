import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/biz/auth";
import { getRev, getState } from "@/lib/biz/data";

/**
 * Polled by the app. `?rev=N` returns { unchanged: true } with a single read
 * when nothing has been written since — the common case.
 */
export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const known = request.nextUrl.searchParams.get("rev");
  if (known !== null) {
    const rev = await getRev();
    if (String(rev) === known) {
      return NextResponse.json({ unchanged: true, rev }, { headers: { "Cache-Control": "no-store" } });
    }
  }
  return NextResponse.json(await getState(user.id), { headers: { "Cache-Control": "no-store" } });
}
