import { NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import { getStoreData } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Masuk panel owner dulu ya." }, { status: 401 });
  }
  return NextResponse.json(await getStoreData(true), {
    headers: { "Cache-Control": "no-store" },
  });
}
