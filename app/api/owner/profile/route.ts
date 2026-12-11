import { NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";

export async function POST(request: Request) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Masuk panel owner dulu ya." }, { status: 401 });
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Database belum terhubung." }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const whatsapp = String(body.whatsapp ?? "").replace(/\D/g, "");
  const profile = {
    store_name: String(body.store_name ?? "").trim().slice(0, 80),
    username: String(body.username ?? "").trim().replace(/^@/, "").slice(0, 50),
    bio: String(body.bio ?? "").trim().slice(0, 1000),
    whatsapp,
    open_time: String(body.open_time ?? ""),
    close_time: String(body.close_time ?? ""),
    avatar_url: body.avatar_url || null,
    banner_url: body.banner_url || null,
    updated_at: new Date().toISOString(),
  };
  if (!profile.store_name || !profile.username || !profile.bio) {
    return NextResponse.json({ error: "Nama, username, dan bio wajib diisi." }, { status: 400 });
  }
  if (!/^\d{10,16}$/.test(whatsapp)) {
    return NextResponse.json({ error: "Nomor WhatsApp belum benar." }, { status: 400 });
  }
  if (!/^\d{2}:\d{2}$/.test(profile.open_time) || !/^\d{2}:\d{2}$/.test(profile.close_time)) {
    return NextResponse.json({ error: "Jam operasional belum benar." }, { status: 400 });
  }
  const { data, error } = await supabase
    .from("beast_profile")
    .update(profile)
    .eq("id", 1)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: "Gagal menyimpan profil." }, { status: 500 });
  return NextResponse.json({
    profile: {
      ...data,
      open_time: String(data.open_time).slice(0, 5),
      close_time: String(data.close_time).slice(0, 5),
    },
  });
}
