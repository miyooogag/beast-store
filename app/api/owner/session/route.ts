import { NextResponse } from "next/server";
import { getOwnerAuthRow, isOwnerAuthenticated } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isSupabaseConfigured();
  const row = configured ? await getOwnerAuthRow() : null;
  return NextResponse.json({
    configured: Boolean(configured && row),
    pinSet: Boolean(row?.pin_hash),
    authenticated: await isOwnerAuthenticated(),
  });
}
