import { getSupabaseAdmin } from "./supabase-server";
import {
  fallbackProducts,
  fallbackProfile,
  type Product,
  type ProductVariant,
  type StoreData,
  type StoreProfile,
} from "./types";

function normalizeTime(value: unknown, fallback: string) {
  if (typeof value !== "string") return fallback;
  return value.slice(0, 5);
}


const NEFLIX_ID = "88888888-8888-4888-8888-888888888888";
const NEFLIX_DESCRIPTION = [
  "PROMO STOCK TERBATAS",
  "➪ login via link langsung tap",
  "➪ ga terima refund jika device tidak support, silahkan ganti device",
  "➪ andro only, ios hoki hoki an",
  "➪ bisa semua perangkat hp, tablet, laptop, tv",
  "➪ 1 bulan = 20-30 hari",
  "Ios bisa beli netflix strong",
  "Apk premium capcut Disney dll tanyakan admin",
].join("\n");
const NEFLIX_VARIANTS: [string, number][] = [
  ["Sharing 1 user 1 profil — 1 day", 2000],
  ["Sharing 1 user 1 profil — 3 day", 4300],
  ["Sharing 1 user 1 profil — 7 day", 7500],
  ["Sharing 1 user 1 profil — 1 month", 11000],
  ["Sharing 2 user 1 profil — 1 day", 2000],
  ["Sharing 2 user 1 profil — 3 day", 4000],
  ["Sharing 2 user 1 profil — 7 day", 7000],
  ["Sharing 2 user 1 profil — 1 month", 10500],
  ["Semipriv — 7 day", 8800],
  ["Semipriv — 1 bulan", 17000],
];

async function seedNeflix(supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>, sortOrder: number) {
  const { data: inserted } = await supabase
    .from("beast_products")
    .upsert(
      { id: NEFLIX_ID, name: "Neflix", price: 2000, description: NEFLIX_DESCRIPTION, sort_order: sortOrder, active: true },
      { onConflict: "id", ignoreDuplicates: true },
    )
    .select("*")
    .maybeSingle();
  if (!inserted) return null;
  const { data: variantRows } = await supabase
    .from("beast_product_variants")
    .insert(NEFLIX_VARIANTS.map(([name, price], i) => ({ product_id: NEFLIX_ID, name, price, sort_order: i + 1, active: true })))
    .select("*");
  return { ...inserted, variants: (variantRows ?? []) as ProductVariant[] } as Product;
}

const APPLE_ID = "99999999-9999-4999-8999-999999999999";
const APPLE_DESCRIPTION = [
  "Famplan gabung family sharing, indplan akun sendiri, famhead jadi kepala family bisa undang orang.",
  "PU tambah Rp3.000.",
].join("\n");
const APPLE_VARIANTS: [string, number][] = [
  ["Famplan 1 bulan", 6000],
  ["Famplan 2 bulan (renew)", 11000],
  ["Indplan 1 bulan", 7000],
  ["Famhead 1 bulan", 9000],
];

async function seedApple(supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>, sortOrder: number) {
  const { data: inserted } = await supabase
    .from("beast_products")
    .upsert(
      { id: APPLE_ID, name: "Apple Music", price: 6000, description: APPLE_DESCRIPTION, sort_order: sortOrder, active: true },
      { onConflict: "id", ignoreDuplicates: true },
    )
    .select("*")
    .maybeSingle();
  if (!inserted) return null;
  const { data: variantRows } = await supabase
    .from("beast_product_variants")
    .insert(APPLE_VARIANTS.map(([name, price], i) => ({ product_id: APPLE_ID, name, price, sort_order: i + 1, active: true })))
    .select("*");
  return { ...inserted, variants: (variantRows ?? []) as ProductVariant[] } as Product;
}

const DUOLINGO_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
async function seedDuolingo(supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>, sortOrder: number) {
  const { data: inserted } = await supabase
    .from("beast_products")
    .upsert(
      { id: DUOLINGO_ID, name: "Duolingo Super", price: 6000, description: "Sharing gabung family orang lain. Head jadi kepala family, bisa undang orang lain jadi Super juga.", sort_order: sortOrder, active: true },
      { onConflict: "id", ignoreDuplicates: true },
    )
    .select("*")
    .maybeSingle();
  if (!inserted) return null;
  const { data: variantRows } = await supabase
    .from("beast_product_variants")
    .insert([
      { product_id: DUOLINGO_ID, name: "Sharing 1 bulan", price: 6000, sort_order: 1, active: true },
      { product_id: DUOLINGO_ID, name: "Head 1 bulan", price: 10000, sort_order: 2, active: true },
    ])
    .select("*");
  return { ...inserted, variants: (variantRows ?? []) as ProductVariant[] } as Product;
}

export async function getStoreData(includeInactive = false): Promise<StoreData> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { profile: fallbackProfile, products: fallbackProducts, configured: false };
  }

  let productQuery = supabase
    .from("beast_products")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  let variantQuery = supabase
    .from("beast_product_variants")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (!includeInactive) {
    productQuery = productQuery.eq("active", true);
    variantQuery = variantQuery.eq("active", true);
  }

  const [
    { data: profileRow, error: profileError },
    { data: productRows, error: productError },
    { data: variantRows, error: variantError },
  ] = await Promise.all([
    supabase.from("beast_profile").select("*").eq("id", 1).maybeSingle(),
    productQuery,
    variantQuery,
  ]);

  if (profileError || productError || variantError || !profileRow) {
    return { profile: fallbackProfile, products: fallbackProducts, configured: false };
  }

  const profile: StoreProfile = {
    store_name: profileRow.store_name,
    username: profileRow.username,
    bio: profileRow.bio,
    whatsapp: profileRow.whatsapp,
    open_time: normalizeTime(profileRow.open_time, "08:00"),
    close_time: normalizeTime(profileRow.close_time, "23:00"),
    avatar_url: profileRow.avatar_url,
    banner_url: profileRow.banner_url,
  };

  const variants = (variantRows ?? []) as ProductVariant[];
  const products = ((productRows ?? []) as Omit<Product, "variants">[]).map((product) => ({
    ...product,
    variants: variants.filter((variant) => variant.product_id === product.id),
  }));

  if (!products.some((product) => product.id === NEFLIX_ID)) {
    const seeded = await seedNeflix(supabase, products.length + 1);
    if (seeded) products.push(seeded);
  }

  if (!products.some((product) => product.id === APPLE_ID)) {
    const seeded = await seedApple(supabase, products.length + 1);
    if (seeded) products.push(seeded);
  }
  const apple = products.find((product) => product.id === APPLE_ID);
  if (apple) {
    const puVariants = apple.variants.filter((variant) => /^pu\b/i.test(variant.name));
    if (puVariants.length > 1) {
      const extraIds = puVariants.slice(1).map((variant) => variant.id);
      await supabase.from("beast_product_variants").delete().in("id", extraIds);
      apple.variants = apple.variants.filter((variant) => !extraIds.includes(variant.id));
    }
  }
  if (apple && !apple.variants.some((variant) => /^pu\b/i.test(variant.name))) {
    const { data: puRow } = await supabase
      .from("beast_product_variants")
      .insert({ product_id: APPLE_ID, name: "PU +2k", price: 2000, sort_order: 0, active: true })
      .select("*")
      .maybeSingle();
    if (puRow) apple.variants.push(puRow as ProductVariant);
  }
  if (!products.some((product) => product.id === DUOLINGO_ID)) {
    const seeded = await seedDuolingo(supabase, products.length + 1);
    if (seeded) products.push(seeded);
  }
  for (const product of products) {
    product.variants.sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
  }

  return { profile, products, configured: true };
}
