import { NextResponse } from "next/server";
import { getTenantStoreData } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const data = await getTenantStoreData(tenant);
  if (!data) return NextResponse.json({ error: "Toko tidak ditemukan." }, { status: 404 });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
