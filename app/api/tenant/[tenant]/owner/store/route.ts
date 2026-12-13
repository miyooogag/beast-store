import { NextResponse } from "next/server";
import { getTenantStoreData, isTenantAuthenticated, loadTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  if (!(await isTenantAuthenticated(tenant))) {
    return NextResponse.json({ error: "Masuk panel owner dulu ya." }, { status: 401 });
  }
  const [data, loaded] = await Promise.all([getTenantStoreData(tenant, true), loadTenant(tenant)]);
  if (!data || !loaded) return NextResponse.json({ error: "Toko tidak ditemukan." }, { status: 404 });
  return NextResponse.json(
    { ...data, stats: loaded.record.stats },
    { headers: { "Cache-Control": "no-store" } },
  );
}
