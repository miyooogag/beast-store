import { NextResponse } from "next/server";
import { isTenantAuthenticated, mutateTenant } from "@/lib/tenant";
import type { StoreProfile } from "@/lib/types";

function safeImageUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  return value.startsWith("/") || /^https?:\/\//.test(value) ? value.slice(0, 1000) : null;
}

export async function POST(request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  if (!(await isTenantAuthenticated(tenant))) {
    return NextResponse.json({ error: "Masuk panel owner dulu ya." }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const whatsapp = String(body.whatsapp ?? "").replace(/\D/g, "");
  const profile: StoreProfile = {
    store_name: String(body.store_name ?? "").trim().slice(0, 80),
    username: String(body.username ?? "").trim().replace(/^@/, "").slice(0, 50),
    bio: String(body.bio ?? "").trim().slice(0, 1000),
    whatsapp,
    open_time: String(body.open_time ?? ""),
    close_time: String(body.close_time ?? ""),
    avatar_url: safeImageUrl(body.avatar_url),
    banner_url: safeImageUrl(body.banner_url),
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
  const record = await mutateTenant(tenant, (tenantRecord) => {
    tenantRecord.profile = profile;
  });
  if (!record) return NextResponse.json({ error: "Gagal menyimpan profil." }, { status: 500 });
  return NextResponse.json({ profile: record.profile });
}
