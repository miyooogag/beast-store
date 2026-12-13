import { NextResponse } from "next/server";
import { clearTenantSession } from "@/lib/tenant";
import { getTenantDefinition } from "@/lib/tenant-registry";

export async function POST(_request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  if (!getTenantDefinition(tenant)) return NextResponse.json({ error: "Toko tidak ditemukan." }, { status: 404 });
  await clearTenantSession(tenant);
  return NextResponse.json({ ok: true });
}
