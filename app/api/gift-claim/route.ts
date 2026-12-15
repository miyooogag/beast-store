import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
export const dynamic = "force-dynamic";
const GIFT_ID = "00000000-0000-4000-8000-000000000098";
const ACCOUNT = "dorotheahayes@sixmonth.in\nhttps://alight-creative.firebaseapp.com/__/auth/links?link=https://alightcreative.com/auth_action/?apiKey%3DAIzaSyDrZ9jr_Y16ltSBqsQR5IH6I04FRga6Ki0%26mode%3DsignIn%26oobCode%3DVCsXxZXR3Ti2ugSnKmmikYYdJOSfp7QPXu3nHzU75kIAAAGielBrqg%26continueUrl%3Dhttps://alightcreative.com?ui_sid%253D9006621382%2526ui_sd%253D0%26lang%3Den";
export async function POST() {
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ ok: false });
  const { data: row } = await supabase.from("beast_products").select("description").eq("id", GIFT_ID).maybeSingle();
  if (row?.description === "claimed") return NextResponse.json({ ok: false });
  await supabase.from("beast_products").upsert({ id: GIFT_ID, name: "__gift__", price: null, description: "claimed", sort_order: 9998, active: false });
  return NextResponse.json({ ok: true, account: ACCOUNT });
}
