import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
const STATS_ID = "00000000-0000-4000-8000-000000000001";

type Stats = { total: number; days: Record<string, number>; orders: Record<string, number> };

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ ok: false });
  const body = await request.json().catch(() => ({}));
  const { data: row } = await supabase.from("beast_products").select("*").eq("id", STATS_ID).maybeSingle();
  let stats: Stats = { total: 0, days: {}, orders: {} };
  if (row?.description) {
    try { stats = { ...stats, ...JSON.parse(row.description) }; } catch {}
  }
  if (body.type === "order" && typeof body.product === "string" && body.product) {
    stats.orders[body.product] = (stats.orders[body.product] ?? 0) + 1;
  } else {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
    stats.total += 1;
    stats.days[today] = (stats.days[today] ?? 0) + 1;
    const keys = Object.keys(stats.days).sort();
    while (keys.length > 30) delete stats.days[keys.shift()!];
  }
  await supabase.from("beast_products").upsert({
    id: STATS_ID, name: "__stats__", price: null,
    description: JSON.stringify(stats), sort_order: 9999, active: false,
  });
  return NextResponse.json({ ok: true });
}

export async function GET() {
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ total: 0, today: 0, week: 0, orders: {} });
  const { data: row } = await supabase.from("beast_products").select("description").eq("id", STATS_ID).maybeSingle();
  let stats: Stats = { total: 0, days: {}, orders: {} };
  if (row?.description) { try { stats = { ...stats, ...JSON.parse(row.description) }; } catch {} }
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const week = Object.entries(stats.days).sort().slice(-7).reduce((s, [, v]) => s + v, 0);
  return NextResponse.json({ total: stats.total, today: stats.days[today] ?? 0, week, orders: stats.orders });
}
