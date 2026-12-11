export type StoreProfile = {
  store_name: string;
  username: string;
  bio: string;
  whatsapp: string;
  open_time: string;
  close_time: string;
  avatar_url: string | null;
  banner_url: string | null;
};

export type ProductVariant = {
  id: string;
  product_id: string;
  name: string;
  price: number | null;
  sort_order: number;
  active: boolean;
};

export type Product = {
  id: string;
  name: string;
  price: number | null;
  description: string;
  image_url: string | null;
  sort_order: number;
  active: boolean;
  variants: ProductVariant[];
};

export type StoreData = {
  profile: StoreProfile;
  products: Product[];
  configured: boolean;
};

export const fallbackProfile: StoreProfile = {
  store_name: "BEAST STORE",
  username: "beast.store",
  bio: "╔═══════════════╗\n★ BEAST STORE ★\n╚═══════════════╝\n◆ TRUSTED SELLER ◆\n⚡ BERGARANSI FULL ⚡\n▓▒░ NO RIBET ░▒▓",
  whatsapp: "6281533278757",
  open_time: "08:00",
  close_time: "23:00",
  avatar_url: null,
  banner_url: null,
};

export const fallbackProducts: Product[] = [
  { id: "canva", name: "Canva Invite 1 Bulan", price: 1000, description: "Invite Canva premium 1 bulan.", image_url: null, sort_order: 1, active: true, variants: [] },
  { id: "disney-1", name: "Disney+ 10u 1 Hari", price: 2000, description: "Disney+ sharing 10 user, 1 hari.", image_url: null, sort_order: 2, active: true, variants: [] },
  { id: "disney-7", name: "Disney+ 10u 7 Hari", price: 6500, description: "Disney+ sharing 10 user, 7 hari.", image_url: null, sort_order: 3, active: true, variants: [] },
  { id: "disney-private", name: "Disney+ Private 1 Bulan", price: 15000, description: "Disney+ private 1 bulan.", image_url: null, sort_order: 4, active: true, variants: [] },
  { id: "capcut", name: "CapCut Pro", price: null, description: "Tanya admin untuk harga dan durasi.", image_url: null, sort_order: 5, active: true, variants: [] },
  { id: "meitu", name: "Meitu VIP", price: null, description: "Tanya admin untuk harga dan durasi.", image_url: null, sort_order: 6, active: true, variants: [] },
  { id: "wink", name: "Wink VIP", price: null, description: "Tanya admin untuk harga dan durasi.", image_url: null, sort_order: 7, active: true, variants: [] },
];
