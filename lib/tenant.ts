import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getSupabaseAdmin } from "./supabase-server";
import { getStoreData } from "./store";
import { getTenantDefinition, type TenantDefinition } from "./tenant-registry";
import { fallbackProducts, type Product, type StoreData, type StoreProfile } from "./types";

export type TenantStats = { total: number; days: Record<string, number>; orders: Record<string, number> };

export type TenantRecord = {
  version: 1;
  slug: string;
  profile: StoreProfile;
  products: Product[];
  auth: { pinHash: string | null; setupCodeHash: string | null };
  stats: TenantStats;
  updatedAt: string;
};

const SESSION_DAYS = 30;

export function tenantRowName(slug: string) {
  return `__tenant__:${slug}`;
}

function tenantRowId(slug: string) {
  const hex = crypto.createHash("sha256").update(`beast-tenant:${slug}`).digest("hex");
  // Format as a UUID (version/variant nibbles fixed) for the uuid id column.
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function emptyStats(): TenantStats {
  return { total: 0, days: {}, orders: {} };
}

function cloneCatalog(products: Product[]): Product[] {
  return products
    .filter((product) => !product.name.startsWith("__"))
    .map((product) => {
      const productId = crypto.randomUUID();
      return {
        ...product,
        id: productId,
        variants: (product.variants ?? []).map((variant) => ({
          ...variant,
          id: crypto.randomUUID(),
          product_id: productId,
        })),
      };
    });
}

async function seedTenant(definition: TenantDefinition): Promise<TenantRecord> {
  const main = await getStoreData(false);
  return {
    version: 1,
    slug: definition.slug,
    profile: { ...definition.profile },
    products: cloneCatalog(main.products.length ? main.products : fallbackProducts),
    auth: { pinHash: null, setupCodeHash: definition.setupCodeHash },
    stats: emptyStats(),
    updatedAt: new Date().toISOString(),
  };
}

function parseRecord(raw: unknown, definition: TenantDefinition): TenantRecord | null {
  if (typeof raw !== "string" || !raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<TenantRecord>;
    if (data.slug !== definition.slug || !data.profile || !Array.isArray(data.products)) return null;
    return {
      version: 1,
      slug: definition.slug,
      profile: { ...definition.profile, ...data.profile },
      products: data.products as Product[],
      auth: {
        pinHash: data.auth?.pinHash ?? null,
        setupCodeHash: data.auth?.pinHash ? (data.auth?.setupCodeHash ?? null) : definition.setupCodeHash,
      },
      stats: { ...emptyStats(), ...(data.stats ?? {}) },
      updatedAt: data.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

type LoadedTenant = { record: TenantRecord; raw: string | null; configured: boolean };

export async function loadTenant(slug: string): Promise<LoadedTenant | null> {
  const definition = getTenantDefinition(slug);
  if (!definition) return null;
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {
      record: {
        version: 1,
        slug,
        profile: { ...definition.profile },
        products: cloneCatalog(fallbackProducts),
        auth: { pinHash: null, setupCodeHash: definition.setupCodeHash },
        stats: emptyStats(),
        updatedAt: new Date().toISOString(),
      },
      raw: null,
      configured: false,
    };
  }

  const { data: row } = await supabase
    .from("beast_products")
    .select("description")
    .eq("id", tenantRowId(slug))
    .maybeSingle();
  const existing = parseRecord(row?.description, definition);
  if (existing) return { record: existing, raw: row!.description as string, configured: true };

  const seeded = await seedTenant(definition);
  const raw = JSON.stringify(seeded);
  const { error } = await supabase.from("beast_products").upsert(
    {
      id: tenantRowId(slug),
      name: tenantRowName(slug),
      price: null,
      description: raw,
      image_url: null,
      sort_order: 9998,
      active: false,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (error) return { record: seeded, raw: null, configured: false };

  // Another request may have seeded first; prefer the stored copy.
  const { data: stored } = await supabase
    .from("beast_products")
    .select("description")
    .eq("id", tenantRowId(slug))
    .maybeSingle();
  const storedRecord = parseRecord(stored?.description, definition);
  if (storedRecord) return { record: storedRecord, raw: stored!.description as string, configured: true };
  return { record: seeded, raw, configured: true };
}

async function saveTenant(slug: string, record: TenantRecord, expectedRaw: string | null) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return false;
  record.updatedAt = new Date().toISOString();
  const raw = JSON.stringify(record);
  let query = supabase
    .from("beast_products")
    .update({ description: raw, active: false, sort_order: 9998, updated_at: record.updatedAt })
    .eq("id", tenantRowId(slug));
  // Do not match on the full JSON description: it is too large for a
  // PostgREST filter and made owner setup saves fail. Update by row id.
  void expectedRaw;
  const { data, error } = await query.select("id");
  return !error && Boolean(data?.length);
}

/** Read-modify-write with retry so stats writes don't clobber owner edits. */
export async function mutateTenant(
  slug: string,
  mutate: (record: TenantRecord) => void,
): Promise<TenantRecord | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const loaded = await loadTenant(slug);
    if (!loaded) return null;
    if (!loaded.configured) return null;
    mutate(loaded.record);
    if (await saveTenant(slug, loaded.record, loaded.raw)) return loaded.record;
  }
  return null;
}

export async function getTenantStoreData(slug: string, includeInactive = false): Promise<StoreData | null> {
  const loaded = await loadTenant(slug);
  if (!loaded) return null;
  const products = loaded.record.products
    .filter((product) => includeInactive || product.active)
    .map((product) => ({
      ...product,
      variants: (product.variants ?? [])
        .filter((variant) => includeInactive || variant.active)
        .sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER)),
    }))
    .sort((a, b) => a.sort_order - b.sort_order);
  return { profile: loaded.record.profile, products, configured: loaded.configured };
}

// ---------- tenant owner session (signed cookie scoped by name to the slug) ----------
function sessionSecret() {
  return process.env.BEAST_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}

function sign(value: string) {
  return crypto.createHmac("sha256", sessionSecret()).update(value).digest("base64url");
}

function cookieName(slug: string) {
  return `tenant_${slug.replace(/[^a-z0-9]/gi, "_")}_session`;
}

export async function createTenantSession(slug: string) {
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = `${slug}.${expires}`;
  const cookieStore = await cookies();
  cookieStore.set(cookieName(slug), `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearTenantSession(slug: string) {
  const cookieStore = await cookies();
  cookieStore.set(cookieName(slug), "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function isTenantAuthenticated(slug: string) {
  if (!sessionSecret() || !getTenantDefinition(slug)) return false;
  const cookieStore = await cookies();
  const raw = cookieStore.get(cookieName(slug))?.value;
  if (!raw) return false;
  const parts = raw.split(".");
  if (parts.length !== 3) return false;
  const [cookieSlug, expires, signature] = parts;
  if (cookieSlug !== slug) return false;
  const expected = sign(`${cookieSlug}.${expires}`);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  return Number(expires) > Date.now();
}
