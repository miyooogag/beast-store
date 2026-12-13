import { NextResponse } from "next/server";
import { validPin, verifyPin } from "@/lib/auth";
import { createTenantSession, loadTenant } from "@/lib/tenant";

export async function POST(request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const body = await request.json().catch(() => ({}));
  const loaded = await loadTenant(tenant);
  if (!loaded) return NextResponse.json({ error: "Toko tidak ditemukan." }, { status: 404 });
  if (!loaded.record.auth.pinHash) {
    return NextResponse.json({ error: "PIN owner belum dibuat." }, { status: 409 });
  }
  if (!validPin(body.pin) || !verifyPin(body.pin, loaded.record.auth.pinHash)) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    return NextResponse.json({ error: "PIN salah. Coba lagi ya." }, { status: 401 });
  }
  await createTenantSession(tenant);
  return NextResponse.json({ ok: true });
}
