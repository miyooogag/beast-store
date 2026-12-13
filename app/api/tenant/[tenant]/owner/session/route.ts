import { NextResponse } from "next/server";
import { isTenantAuthenticated, loadTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const loaded = await loadTenant(tenant);
  if (!loaded) return NextResponse.json({ error: "Toko tidak ditemukan." }, { status: 404 });
  return NextResponse.json({
    configured: loaded.configured,
    pinSet: Boolean(loaded.record.auth.pinHash),
    authenticated: await isTenantAuthenticated(tenant),
  });
}
