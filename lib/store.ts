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

  return { profile, products, configured: true };
}
