import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { isTenantAuthenticated, mutateTenant } from "@/lib/tenant";
import type { Product, ProductVariant } from "@/lib/types";

function safeImageUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  return value.startsWith("/") || /^https?:\/\//.test(value) ? value.slice(0, 1000) : null;
}

function parsePrice(value: unknown): number | null | undefined {
  if (value === null || value === "") return null;
  const price = Number(value);
  return Number.isInteger(price) && price >= 0 ? price : undefined;
}

export async function POST(request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  if (!(await isTenantAuthenticated(tenant))) {
    return NextResponse.json({ error: "Masuk panel owner dulu ya." }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const name = String(body.name ?? "").trim().slice(0, 120);
  if (!name || name.startsWith("__")) {
    return NextResponse.json({ error: "Nama produk wajib diisi." }, { status: 400 });
  }
  const price = parsePrice(body.price);
  if (price === undefined) return NextResponse.json({ error: "Harga produk belum benar." }, { status: 400 });

  const rawVariants = Array.isArray(body.variants) ? body.variants : [];
  if (rawVariants.length > 50) {
    return NextResponse.json({ error: "Varian produk maksimal 50." }, { status: 400 });
  }
  const productId = typeof body.id === "string" && body.id ? body.id : crypto.randomUUID();
  const variants: ProductVariant[] = [];
  for (const [index, raw] of rawVariants.entries()) {
    const variantName = String(raw?.name ?? "").trim().slice(0, 80);
    if (!variantName) return NextResponse.json({ error: "Nama varian wajib diisi." }, { status: 400 });
    const variantPrice = parsePrice(raw?.price);
    if (variantPrice === undefined) {
      return NextResponse.json({ error: `Harga varian ${variantName} belum benar.` }, { status: 400 });
    }
    variants.push({
      id: typeof raw?.id === "string" && raw.id ? raw.id : crypto.randomUUID(),
      product_id: productId,
      name: variantName,
      price: variantPrice,
      sort_order: Number.isFinite(Number(raw?.sort_order)) ? Number(raw.sort_order) : index + 1,
      active: raw?.active !== false,
    });
  }

  const product: Product = {
    id: productId,
    name,
    price,
    description: String(body.description ?? "").trim().slice(0, 2000),
    image_url: safeImageUrl(body.image_url),
    sort_order: Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 99,
    active: body.active !== false,
    variants,
  };

  let found = !body.id;
  const record = await mutateTenant(tenant, (tenantRecord) => {
    const index = tenantRecord.products.findIndex((item) => item.id === productId);
    if (index >= 0) {
      found = true;
      tenantRecord.products[index] = product;
    } else if (!body.id) {
      tenantRecord.products.push(product);
    }
    tenantRecord.products.sort((a, b) => a.sort_order - b.sort_order);
  });
  if (!record) return NextResponse.json({ error: "Gagal menyimpan produk." }, { status: 500 });
  if (!found) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ product });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  if (!(await isTenantAuthenticated(tenant))) {
    return NextResponse.json({ error: "Masuk panel owner dulu ya." }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  if (!body.id) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 400 });
  let removed = false;
  const record = await mutateTenant(tenant, (tenantRecord) => {
    const before = tenantRecord.products.length;
    tenantRecord.products = tenantRecord.products.filter((item) => item.id !== body.id);
    removed = tenantRecord.products.length !== before;
  });
  if (!record) return NextResponse.json({ error: "Gagal menghapus produk." }, { status: 500 });
  if (!removed) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
