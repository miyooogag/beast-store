import { NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";

async function guard() {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Masuk panel owner dulu ya." }, { status: 401 });
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Database belum terhubung." }, { status: 503 });
  return supabase;
}

export async function POST(request: Request) {
  const supabase = await guard();
  if (supabase instanceof NextResponse) return supabase;
  const body = await request.json().catch(() => ({}));
  const name = String(body.name ?? "").trim().slice(0, 120);
  if (!name) return NextResponse.json({ error: "Nama produk wajib diisi." }, { status: 400 });
  const price = body.price === null || body.price === "" ? null : Number(body.price);
  if (price !== null && (!Number.isInteger(price) || price < 0)) {
    return NextResponse.json({ error: "Harga produk belum benar." }, { status: 400 });
  }
  const payload = {
    name,
    price,
    description: String(body.description ?? "").trim().slice(0, 2000),
    image_url: body.image_url || null,
    sort_order: Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 99,
    active: body.active !== false,
    updated_at: new Date().toISOString(),
  };

  const rawVariants = Array.isArray(body.variants) ? body.variants : [];
  if (rawVariants.length > 50) {
    return NextResponse.json({ error: "Varian produk maksimal 50." }, { status: 400 });
  }
  const variants = [];
  for (const [index, raw] of rawVariants.entries()) {
    const variantName = String(raw?.name ?? "").trim().slice(0, 80);
    if (!variantName) {
      return NextResponse.json({ error: "Nama varian wajib diisi." }, { status: 400 });
    }
    const variantPrice = raw?.price === null || raw?.price === "" ? null : Number(raw?.price);
    if (variantPrice !== null && (!Number.isInteger(variantPrice) || variantPrice < 0)) {
      return NextResponse.json({ error: `Harga varian ${variantName} belum benar.` }, { status: 400 });
    }
    variants.push({
      id: typeof raw?.id === "string" && raw.id ? raw.id : undefined,
      name: variantName,
      price: variantPrice,
      sort_order: Number.isFinite(Number(raw?.sort_order)) ? Number(raw.sort_order) : index + 1,
      active: raw?.active !== false,
      updated_at: new Date().toISOString(),
    });
  }

  const query = body.id
    ? supabase.from("beast_products").update(payload).eq("id", body.id)
    : supabase.from("beast_products").insert(payload);
  const { data, error } = await query.select("*").single();
  if (error || !data) return NextResponse.json({ error: "Gagal menyimpan produk." }, { status: 500 });

  const keptVariantIds: string[] = [];
  for (const variant of variants) {
    const variantPayload = {
      product_id: data.id,
      name: variant.name,
      price: variant.price,
      sort_order: variant.sort_order,
      active: variant.active,
      updated_at: variant.updated_at,
    };
    const variantQuery = variant.id
      ? supabase
          .from("beast_product_variants")
          .update(variantPayload)
          .eq("id", variant.id)
          .eq("product_id", data.id)
      : supabase.from("beast_product_variants").insert(variantPayload);
    const { data: savedVariant, error: variantError } = await variantQuery.select("id").single();
    if (variantError || !savedVariant) {
      return NextResponse.json({ error: `Gagal menyimpan varian ${variant.name}.` }, { status: 500 });
    }
    keptVariantIds.push(savedVariant.id);
  }

  let deleteQuery = supabase.from("beast_product_variants").delete().eq("product_id", data.id);
  if (keptVariantIds.length > 0) {
    deleteQuery = deleteQuery.not("id", "in", `(${keptVariantIds.join(",")})`);
  }
  const { error: deleteError } = await deleteQuery;
  if (deleteError) {
    return NextResponse.json({ error: "Produk tersimpan, tapi varian lama gagal dihapus." }, { status: 500 });
  }

  return NextResponse.json({ product: data });
}

export async function DELETE(request: Request) {
  const supabase = await guard();
  if (supabase instanceof NextResponse) return supabase;
  const body = await request.json().catch(() => ({}));
  if (!body.id) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 400 });
  const { error } = await supabase.from("beast_products").delete().eq("id", body.id);
  if (error) return NextResponse.json({ error: "Gagal menghapus produk." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
