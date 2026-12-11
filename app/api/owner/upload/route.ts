import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";

const allowed = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

export async function POST(request: Request) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Masuk panel owner dulu ya." }, { status: 401 });
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Database belum terhubung." }, { status: 503 });

  const form = await request.formData();
  const file = form.get("file");
  const kind = String(form.get("kind") ?? "product");
  const productId = String(form.get("productId") ?? "");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Pilih gambar dulu ya." }, { status: 400 });
  }
  const extension = allowed.get(file.type);
  if (!extension) {
    return NextResponse.json({ error: "Gambar harus JPG, PNG, WebP, atau GIF." }, { status: 400 });
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "Gambar maksimal 5 MB." }, { status: 400 });
  }
  if (!["avatar", "banner", "product"].includes(kind)) {
    return NextResponse.json({ error: "Jenis gambar tidak dikenal." }, { status: 400 });
  }

  const path = `${kind}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const { error: uploadError } = await supabase.storage
    .from("beast-images")
    .upload(path, bytes, { contentType: file.type, upsert: false });
  if (uploadError) {
    return NextResponse.json({ error: "Gagal mengupload gambar." }, { status: 500 });
  }
  const { data } = supabase.storage.from("beast-images").getPublicUrl(path);
  const url = data.publicUrl;

  if (kind === "product" && productId) {
    const { error } = await supabase
      .from("beast_products")
      .update({ image_url: url, updated_at: new Date().toISOString() })
      .eq("id", productId);
    if (error) return NextResponse.json({ error: "Gambar terupload, tapi gagal dipasang ke produk." }, { status: 500 });
  }

  return NextResponse.json({ url });
}
