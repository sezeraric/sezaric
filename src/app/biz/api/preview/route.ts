import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/biz/auth";
import { linkPreview } from "@/lib/biz/events";

export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = request.nextUrl.searchParams.get("url") ?? "";
  try {
    return NextResponse.json(await linkPreview(url));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Okunamadı", url }, { status: 200 });
  }
}
