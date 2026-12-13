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

const SEED_PRODUCTS: { id: string; name: string; description: string; variants: [string, number][] }[] = [{"id": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", "name": "Prime Video", "description": "Sharing akun dipakai bersama. Private akun sendiri.", "variants": [["Sharing 3 hari", 3500], ["Sharing 7 hari", 4500], ["Sharing 1 bulan", 6000], ["Private 1 bulan", 12000]]}, {"id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc", "name": "BStation", "description": "Sharing akun dipakai bersama. Private akun sendiri.", "variants": [["Sharing 1 bulan", 7000], ["Sharing 3 bulan", 9000], ["Sharing 1 tahun", 11000], ["Private 1 bulan", 35000]]}, {"id": "dddddddd-dddd-4ddd-8ddd-dddddddddddd", "name": "HBO Standart", "description": "Sharing akun dipakai bersama.", "variants": [["Sharing 1 bulan", 14000]]}, {"id": "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", "name": "iQIYI", "description": "Premium limit 4 device. Sharing akun dipakai bersama. Private akun sendiri.", "variants": [["Sharing 1 bulan premium", 8000], ["Sharing 3 bulan premium", 10000], ["Sharing 1 tahun premium", 18000], ["Private 1 bulan standar", 33000], ["Private 1 bulan premium", 35000]]}, {"id": "ffffffff-ffff-4fff-8fff-ffffffffffff", "name": "Loklok", "description": "Sharing 4 user. Private akun sendiri.", "variants": [["Sharing 1 bulan 4u basic", 17000], ["Sharing 1 bulan 4u standart", 20000], ["Private 1 bulan basic", 50000], ["Private 1 bulan standart", 67000]]}, {"id": "12121212-1212-4121-8121-121212121212", "name": "Viu Premium", "description": "Premium antilimit private.", "variants": [["Private 1 bulan", 4000], ["Private 3 bulan", 6000], ["Private 1 tahun", 8000]]}, {"id": "34343434-3434-4343-8343-343434343434", "name": "Vidio Platinum", "description": "Sharing 2 user. Private akun sendiri. Mobile khusus HP, all dev semua perangkat.", "variants": [["Sharing 2u 1 bulan (mobile)", 19000], ["Sharing 2u 1 bulan (all dev)", 24000], ["Private 1 bulan (mobile)", 35000], ["Private 1 bulan (all dev)", 47000]]}, {"id": "56565656-5656-4565-8565-565656565656", "name": "WeTV", "description": "Sharing 6 user, anlim antilimit. Private akun sendiri.", "variants": [["Sharing 6u 1 bulan", 10000], ["Sharing 3u anlim 1 bulan", 15000], ["Private 1 bulan", 35000]]}, {"id": "78787878-7878-4787-8787-787878787878", "name": "Youku", "description": "Sharing akun dipakai bersama.", "variants": [["Sharing 1 bulan", 7000], ["Sharing 3 bulan", 10000], ["Sharing 1 tahun", 15000]]}, {"id": "90909090-9090-4909-8909-909090909090", "name": "YouTube Premium", "description": "Indplan akun sendiri full garansi. Famplan gabung family, famhead kepala family. Mixplan gabungan. Acc c akun dari admin, acc s akun sendiri.", "variants": [["Famplan 1 bulan", 5000], ["Indplan fullgar 1 bulan acc c", 8000], ["Famplan 2 bulan", 9000], ["Famhead 1 bulan", 9000], ["Famhead acc s", 13000], ["Indplan fullgar 1 bulan acc s", 15000], ["Mixplan 3 bulan", 16000], ["Mixplan 3 bulan acc s", 21000]]},{"id": "abababab-abab-4aba-8aba-abababababab", "name": "ChatGPT", "description": "Sharing 5 user. Private akun sendiri. Go paket Go, Plus paket Plus.", "variants": [["Sharing 1 bulan Go 5u", 16000], ["Sharing 1 bulan Plus 5u", 35000], ["Private 1 bulan Go", 63000], ["Private 1 bulan Plus", 110000]]}, {"id": "cdcdcdcd-cdcd-4cdc-8cdc-cdcdcdcdcdcd", "name": "Picsart", "description": "Sharing akun dipakai bersama. Private akun sendiri.", "variants": [["Sharing 1 bulan", 6000], ["Private 1 bulan", 11000]]},{"id": "efefefef-efef-4efe-8efe-efefefefefef", "name": "GetContact", "description": "Private akun buyer, akun sendiri.", "variants": [["Private 1 bulan", 12000]]},{"id": "23232323-4545-4678-8901-234567890123", "name": "Jasa Undangan Digital", "description": "Undangan digital pernikahan: sampul nama tamu, musik, hitung mundur, galeri, amplop digital, RSVP WhatsApp. Ada tombol Lihat Demo di popup order.", "variants": [["Basic", 15000], ["Standard", 35000], ["Premium", 75000]]}, {"id": "34343434-5656-4789-8901-234567890123", "name": "Jasa Web Ucapan", "description": "Web ucapan buat pacar: surat tersegel, galeri kenangan, tiup lilin, hati alasan sayang. Ada tombol Lihat Demo di popup order.", "variants": [["Basic", 10000], ["Standard", 25000], ["Premium", 50000]]},{"id": "12121212-3434-4567-8901-234567890123", "name": "Jasa Menu QR Warung", "description": "Web menu warung dibuka lewat scan QR di meja. Pembeli lihat menu dan harga, tambah pesanan, kirim format rapi ke WhatsApp. Termasuk panel owner buat edit menu dan harga sendiri. Ada tombol Lihat Demo di popup order.", "variants": [["Menu QR Warung", 20000]]}];

const SEED_IMAGES: Record<string, string> = {
  "Prime Video": "/products/prime-video.jpg",
  BStation: "/products/bstation.jpg",
  "HBO Standart": "/products/hbo.jpg",
  iQIYI: "/products/iqiyi.jpg",
  Loklok: "/products/loklok.png",
  "Viu Premium": "/products/viu.jpg",
  "Vidio Platinum": "/products/vidio.jpg",
  WeTV: "/products/wetv.jpg",
  Youku: "/products/youku.jpg",
  "YouTube Premium": "/products/youtube.jpg",
  ChatGPT: "/products/chatgpt.jpg",
  Picsart: "/products/picsart.jpg",
  GetContact: "/products/getcontact.jpg",
  "Jasa Undangan Digital": "/products/undangan-digital.jpg",
  "Jasa Menu QR Warung": "/products/menu-qr-warung.jpg",
};

async function seedProduct(supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>, seed: (typeof SEED_PRODUCTS)[number], sortOrder: number) {
  const { data: inserted } = await supabase
    .from("beast_products")
    .upsert(
      { id: seed.id, name: seed.name, price: Math.min(...seed.variants.map((v) => v[1])), description: seed.description, image_url: SEED_IMAGES[seed.name] ?? null, sort_order: sortOrder, active: true },
      { onConflict: "id", ignoreDuplicates: true },
    )
    .select("*")
    .maybeSingle();
  if (!inserted) return null;
  const { data: variantRows } = await supabase
    .from("beast_product_variants")
    .insert(seed.variants.map(([name, price], i) => ({ product_id: seed.id, name, price, sort_order: i + 1, active: true })))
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
  const products = ((productRows ?? []) as Omit<Product, "variants">[])
    // Reseller tenant JSON rows live in this table but are never main-store products.
    .filter((product) => !product.name.startsWith("__tenant__:"))
    .map((product) => ({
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
  await supabase.from("beast_products").update({ active: true }).eq("name", "Jasa Menu QR Warung");
  await supabase.from("beast_products").update({ active: false }).eq("name", "Jasa Web Ucapan");
  await supabase.from("beast_products").update({ active: false }).eq("name", "Jasa Undangan Digital");
  {
    const { data: mq } = await supabase.from("beast_products").select("id").eq("name", "Jasa Menu QR Warung").maybeSingle();
    if (mq) {
      const { data: vs } = await supabase.from("beast_product_variants").select("id,name,price").eq("product_id", mq.id);
      if (!vs || vs.length !== 1 || vs[0].price !== 20000) {
        await supabase.from("beast_product_variants").delete().eq("product_id", mq.id);
        await supabase.from("beast_product_variants").insert({ product_id: mq.id, name: "Menu QR Warung", price: 20000, sort_order: 0 });
      }
    }
  }
  for (const seed of SEED_PRODUCTS) {
    const existing = products.find((product) => product.id === seed.id);
    if (!existing) {
      const seeded = await seedProduct(supabase, seed, products.length + 1);
      if (seeded) products.push(seeded);
    } else if (!existing.image_url && SEED_IMAGES[seed.name]) {
      await supabase.from("beast_products").update({ image_url: SEED_IMAGES[seed.name] }).eq("id", seed.id);
      existing.image_url = SEED_IMAGES[seed.name];
    }
  }
  for (const product of products) {
    product.variants.sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
  }

  return { profile, products, configured: true };
}
