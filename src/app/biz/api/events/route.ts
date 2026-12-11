import { NextResponse } from "next/server";
import { currentUser } from "@/lib/biz/auth";
import { istanbulEvents } from "@/lib/biz/events";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json({ events: await istanbulEvents() });
  } catch {
    return NextResponse.json({ events: [], error: "Etkinlikler şu an alınamadı." });
  }
}
