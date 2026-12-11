import { NextResponse } from "next/server";
import { getOwnerAuthRow, hashPin, isOwnerAuthenticated, validPin, verifyPin } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";

export async function POST(request: Request) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Masuk panel owner dulu ya." }, { status: 401 });
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Database belum terhubung." }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const row = await getOwnerAuthRow();
  if (!validPin(body.currentPin) || !verifyPin(body.currentPin, row?.pin_hash ?? null)) {
    return NextResponse.json({ error: "PIN sekarang salah." }, { status: 401 });
  }
  if (!validPin(body.newPin)) {
    return NextResponse.json({ error: "PIN baru harus 4 angka." }, { status: 400 });
  }
  const { error } = await supabase
    .from("beast_owner_auth")
    .update({ pin_hash: hashPin(body.newPin), updated_at: new Date().toISOString() })
    .eq("id", 1);
  if (error) return NextResponse.json({ error: "Gagal mengganti PIN." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
