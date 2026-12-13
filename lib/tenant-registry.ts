import type { StoreProfile } from "./types";

export type TenantDefinition = {
  slug: string;
  themeClass: string;
  badge: string;
  profile: StoreProfile;
  // SHA-256 of the one-time setup code. The code itself is never stored.
  setupCodeHash: string;
};

// Add a future reseller here (profile + theme + setup-code hash) and the
// buyer page, owner panel, and tenant APIs work for that slug automatically.
export const TENANTS: Record<string, TenantDefinition> = {
  "vinzz-store": {
    slug: "vinzz-store",
    themeClass: "tenant-white-blue",
    badge: "★ PARTNER BEAST STORE ★",
    profile: {
      store_name: "vinzz store",
      username: "vinzzhyper",
      bio: "apk premium, fast respon",
      whatsapp: "6289658722202",
      open_time: "09:00",
      close_time: "22:00",
      avatar_url: null,
      banner_url: null,
    },
    setupCodeHash: "e0f90c33e65a7ce9d10073d790a830361f7f8348d30ec37927fe657edd492168",
  },
};

export function getTenantDefinition(slug: string): TenantDefinition | null {
  return TENANTS[slug] ?? null;
}
