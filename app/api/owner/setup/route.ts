import { NextResponse } from "next/server";
import { createOwnerSession, getOwnerAuthRow, hashPin, validPin, verifySetupCode } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Database belum terhubung." }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  if (!validPin(body.pin)) {
    return NextResponse.json({ error: "PIN harus 4 angka." }, { status: 400 });
  }
  const row = await getOwnerAuthRow();
  if (!row || row.pin_hash) {
    return NextResponse.json({ error: "PIN owner sudah dibuat. Masuk pakai PIN kamu ya." }, { status: 409 });
  }
  if (!verifySetupCode(String(body.setupCode ?? ""), row.setup_code_hash)) {
    return NextResponse.json({ error: "Kode setup salah." }, { status: 401 });
  }
  const { error } = await supabase
    .from("beast_owner_auth")
    .update({ pin_hash: hashPin(body.pin), setup_code_hash: null, updated_at: new Date().toISOString() })
    .eq("id", 1)
    .is("pin_hash", null);
  if (error) return NextResponse.json({ error: "Gagal membuat PIN. Coba lagi ya." }, { status: 500 });
  await createOwnerSession();
  return NextResponse.json({ ok: true });
}
