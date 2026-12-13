import { NextResponse } from "next/server";
import { hashPin, validPin, verifyPin } from "@/lib/auth";
import { isTenantAuthenticated, loadTenant, mutateTenant } from "@/lib/tenant";

export async function POST(request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  if (!(await isTenantAuthenticated(tenant))) {
    return NextResponse.json({ error: "Masuk panel owner dulu ya." }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const loaded = await loadTenant(tenant);
  if (!loaded) return NextResponse.json({ error: "Toko tidak ditemukan." }, { status: 404 });
  if (!validPin(body.currentPin) || !verifyPin(body.currentPin, loaded.record.auth.pinHash)) {
    return NextResponse.json({ error: "PIN sekarang salah." }, { status: 401 });
  }
  if (!validPin(body.newPin)) {
    return NextResponse.json({ error: "PIN baru harus 4 angka." }, { status: 400 });
  }
  const record = await mutateTenant(tenant, (tenantRecord) => {
    tenantRecord.auth.pinHash = hashPin(body.newPin);
  });
  if (!record) return NextResponse.json({ error: "Gagal mengganti PIN." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
