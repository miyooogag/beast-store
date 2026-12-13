import { NextResponse } from "next/server";
import { mutateTenant } from "@/lib/tenant";
import { getTenantDefinition } from "@/lib/tenant-registry";

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  if (!getTenantDefinition(tenant)) return NextResponse.json({ ok: false }, { status: 404 });
  const body = await request.json().catch(() => ({}));
  const record = await mutateTenant(tenant, (tenantRecord) => {
    const stats = tenantRecord.stats;
    if (body.type === "order" && typeof body.product === "string" && body.product) {
      const product = body.product.slice(0, 120);
      stats.orders[product] = (stats.orders[product] ?? 0) + 1;
    } else {
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
      stats.total += 1;
      stats.days[today] = (stats.days[today] ?? 0) + 1;
      const keys = Object.keys(stats.days).sort();
      while (keys.length > 30) delete stats.days[keys.shift()!];
    }
  });
  return NextResponse.json({ ok: Boolean(record) });
}
