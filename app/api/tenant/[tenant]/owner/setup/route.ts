import { NextResponse } from "next/server";
import { hashPin, validPin, verifySetupCode } from "@/lib/auth";
import { createTenantSession, loadTenant, mutateTenant } from "@/lib/tenant";

export async function POST(request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const body = await request.json().catch(() => ({}));
  if (!validPin(body.pin)) return NextResponse.json({ error: "PIN harus 4 angka." }, { status: 400 });
  const loaded = await loadTenant(tenant);
  if (!loaded) return NextResponse.json({ error: "Toko tidak ditemukan." }, { status: 404 });
  if (!loaded.configured) return NextResponse.json({ error: "Database belum terhubung." }, { status: 503 });
  if (loaded.record.auth.pinHash) {
    return NextResponse.json({ error: "PIN owner sudah dibuat. Masuk pakai PIN kamu ya." }, { status: 409 });
  }
  if (!verifySetupCode(String(body.setupCode ?? ""), loaded.record.auth.setupCodeHash)) {
    return NextResponse.json({ error: "Kode setup salah." }, { status: 401 });
  }
  let alreadySet = false;
  const record = await mutateTenant(tenant, (tenantRecord) => {
    if (tenantRecord.auth.pinHash) { alreadySet = true; return; }
    tenantRecord.auth.pinHash = hashPin(body.pin);
    tenantRecord.auth.setupCodeHash = null;
  });
  if (!record || alreadySet) {
    return NextResponse.json({ error: "PIN owner sudah dibuat. Masuk pakai PIN kamu ya." }, { status: 409 });
  }
  await createTenantSession(tenant);
  return NextResponse.json({ ok: true });
}
