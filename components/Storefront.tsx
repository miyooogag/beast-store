"use client";

import { useEffect, useMemo, useState } from "react";
import type { Product, StoreProfile } from "@/lib/types";

function rupiah(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function jakartaMinutes(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

function timeMinutes(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

function VerifiedBadge() {
  return (
    <svg className="verified" viewBox="0 0 24 24" aria-label="Terverifikasi" role="img">
      <path fill="#1d9bf0" d="M12 1.8 14.5 4l3.2-.5 1 3.1 3 1.3-1.2 3 1.2 3-3 1.3-1 3.1-3.2-.5L12 20.2 9.5 17.8l-3.2.5-1-3.1-3-1.3 1.2-3-1.2-3 3-1.3 1-3.1 3.2.5z" />
      <path fill="#fff" d="m10.7 15.6-3-3 1.4-1.4 1.6 1.6 4.2-4.2 1.4 1.4z" />
    </svg>
  );
}


function dynamicBio(now: Date, isOpen: boolean, openTime = "08:00") {
  const hour = Math.floor(jakartaMinutes(now) / 60);
  const greet = hour >= 4 && hour < 11 ? "◆ Selamat pagi ◆"
    : hour >= 11 && hour < 15 ? "◆ Selamat siang ◆"
    : hour >= 15 && hour < 19 ? "◆ Selamat sore ◆"
    : "◆ Selamat malam ◆";
  return isOpen ? `${greet} toko lagi buka, gas order ⚡` : `${greet} toko lagi tutup, buka lagi jam ${openTime.replace(":", ".")} WIB`;
}

function todayText() {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date()) + " WIB";
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

type BuyerInfo = { name: string; email: string; note: string };
type PendingVariant = { id: string; name: string; price: number | null };
type VariantSelection = { variant: PendingVariant; quantity: number };
type PendingOrder = {
  title: string;
  withNote: boolean;
  variants?: PendingVariant[];
  variantId?: string;
  quantity?: number;
  build: (info: BuyerInfo, variantId?: string, quantity?: number, selections?: VariantSelection[]) => string;
};

type JasaPackage = {
  id: string;
  name: string;
  price: number;
  tag?: string;
  features: string[];
  needHours: boolean;
};

const JASA_PACKAGES: JasaPackage[] = [
  {
    id: "basic",
    name: "BASIC",
    price: 15000,
    tag: "PROMO",
    needHours: false,
    features: [
      "Web toko: profil + katalog produk",
      "Tombol order langsung ke WhatsApp",
      "Produk diisi sekali di awal",
      "Revisi 1x minor",
      "Tanpa panel owner",
    ],
  },
  {
    id: "standard",
    name: "STANDARD",
    price: 25000,
    needHours: true,
    features: [
      "Web toko + panel owner pakai PIN",
      "Edit produk, harga, varian, foto sendiri",
      "Popup order: nama + email + pilih varian, harga otomatis",
      "Format WA otomatis + tanggal",
      "QR pembayaran bisa disimpan pembeli",
      "Jam operasional Buka/Tutup otomatis",
      "Revisi 3 hari",
    ],
  },
  {
    id: "premium",
    name: "PREMIUM",
    price: 50000,
    needHours: true,
    features: [
      "Semua fitur Standard",
      "Tema custom sesuai request",
      "Tombol bantuan pembeli baru",
      "Format claim garansi otomatis",
      "Penjelasan kata-kata premium",
      "Revisi 7 hari",
    ],
  },
];

const CATEGORIES = ["APK Streaming", "APK Editing", "APK Musik", "APK Belajar", "APK AI", "Jasa", "Lainnya"];
function categoryOf(name: string) {
  const n = name.toLowerCase();
  if (/jasa/.test(n)) return "Jasa";
  if (/neflix|netflix|disney|prime|bstation|hbo|iqiyi|loklok|viu|vidio|wetv|youku|youtube/.test(n)) return "APK Streaming";
  if (/capcut|alight|canva|meitu|wink|picsart|lightroom/.test(n)) return "APK Editing";
  if (/apple music|spotify|joox/.test(n)) return "APK Musik";
  if (/duolingo/.test(n)) return "APK Belajar";
  if (/chatgpt|gemini|claude/.test(n)) return "APK AI";
  return "Lainnya";
}

function ProductCard({
  product,
  waBase,
  onOrder,
  onJasa,
}: {
  product: Product;
  waBase: string;
  onOrder: (pending: PendingOrder) => void;
  onJasa: (pkg: JasaPackage) => void;
}) {
  const isJasa = /jasa.*web/i.test(product.name);
  const jasaPackageFor = (variantName?: string) => {
    const key = (variantName ?? "").toLowerCase();
    const base = key.includes("premium")
      ? JASA_PACKAGES[2]
      : key.includes("standar") || key.includes("standard")
        ? JASA_PACKAGES[1]
        : JASA_PACKAGES[0];
    const variant = (product.variants ?? []).find((item) => item.name === variantName);
    return variant?.price != null ? { ...base, price: variant.price } : base;
  };
  const variants = product.variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState(variants[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [descOpen, setDescOpen] = useState(false);
  const selectedVariant = variants.find((variant) => variant.id === selectedVariantId) ?? variants[0];
  const variantPrices = variants.map((variant) => variant.price).filter((price): price is number => price !== null);
  const unitPrice = variants.length > 0
    ? (variantPrices.length > 0 ? Math.min(...variantPrices) : null)
    : product.price;
  const unitPriceText = unitPrice === null ? "Tanya admin" : rupiah(unitPrice);
  const saleOldPrice = /duolingo/i.test(product.name) && unitPrice !== null && unitPrice < 6000 ? 6000 : null;
  const totalText = unitPrice === null ? "Tanya admin" : rupiah(unitPrice * quantity);
  const orderMessage = (info: BuyerInfo, variantId?: string, qty = quantity, selections?: VariantSelection[]) => {
    const picked = selections && selections.length > 0 ? selections : null;
    const variant = variants.find((item) => item.id === variantId) ?? selectedVariant;
    const price = variant ? variant.price : product.price;
    const priceText = price === null ? "Tanya admin" : rupiah(price);
    const grandTotal = picked
      ? picked.some((sel) => sel.variant.price === null)
        ? "Tanya admin"
        : rupiah(picked.reduce((sum, sel) => sum + (sel.variant.price ?? 0) * sel.quantity, 0))
      : price === null ? "Tanya admin" : rupiah(price * qty);
    return [
      "⚡━━━ ORDER BARU ━━━⚡",
      `★ Produk: ${product.name}`,
      ...(picked
        ? picked.map((sel) => `★ Varian: ${sel.variant.name} x${sel.quantity} — ${sel.variant.price === null ? "Tanya admin" : rupiah(sel.variant.price * sel.quantity)}`)
        : [...(variant ? [`★ Varian: ${variant.name}`] : []), `★ Jumlah: ${qty}`, `★ Harga satuan: ${priceText}`]),
      `★ Total: ${grandTotal}`,
      `◆ Nama: ${info.name.trim()}`,
      `◆ Email: ${info.email.trim()}`,
      `◆ Pesan tambahan: ${info.note.trim() || "-"}`,
      `◆ Tanggal: ${todayText()}`,
      "⚔ GAS PROSES ⚔",
    ].join("\n");
  };
  const newBuyerMessage = (info: BuyerInfo, variantId?: string, qty = quantity, selections?: VariantSelection[]) => {
    const variant = variants.find((item) => item.id === variantId) ?? selectedVariant;
    const pickedText = selections && selections.length > 0
      ? selections.map((sel) => `${sel.variant.name} x${sel.quantity}`).join(", ")
      : variant ? variant.name : "";
    return [
      "◆ PEMBELI BARU ◆",
      "Halo bang, aku baru pertama kali order apk premium, belum paham caranya.",
      `Produk yang aku mau: ${product.name}${pickedText ? ` (${pickedText})` : ""}`,
      `Jumlah: ${qty}`,
      `Nama: ${info.name.trim()}`,
      `Email: ${info.email.trim()}`,
      `Tanggal: ${todayText()}`,
      "Tolong dibantu ya bang, aku masih ragu-ragu.",
    ].join("\n");
  };

  return (
    <article className="product-card">
      <div className="product-image">
        {product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.image_url} alt={product.name} />
        ) : (
          initials(product.name)
        )}
      </div>
      <div className="product-body">
        <h3 className="product-name">{product.name}</h3>
        <p className={descOpen ? "product-desc open" : "product-desc"}>{product.description}</p>
        {product.description.length > 90 && (
          <button type="button" className="desc-toggle" onClick={() => setDescOpen(!descOpen)}>
            {descOpen ? "Tutup deskripsi" : "Lihat deskripsi lengkap"}
          </button>
        )}



        <p className="product-price">
          {saleOldPrice ? (
            <>
              <span className="sale-badge">DISKON</span>{" "}
              <s className="sale-old">{rupiah(saleOldPrice)}</s>{" "}
              {variants.length > 0 ? `Mulai ${unitPriceText}` : unitPriceText}
            </>
          ) : (
            variants.length > 0 ? `Mulai ${unitPriceText}` : unitPriceText
          )}
        </p>
        <button
          type="button"
          className="lively-button product-order"
          style={{ display: "grid", placeItems: "center" }}
          onClick={() =>
            isJasa
              ? onJasa(jasaPackageFor(selectedVariant?.name))
              : onOrder({
              title: `Order ${product.name}`,
              withNote: true,
              variants: variants.map((variant) => ({ id: variant.id, name: variant.name, price: variant.price })),
              variantId: selectedVariant?.id,
              quantity,
              build: orderMessage,
            })
          }
        >
          <span>Order</span>
        </button>
        <button
          type="button"
          className="example-button"
          style={{ display: "grid", placeItems: "center" }}
          onClick={() =>
            onOrder({
              title: "Mau bantuan?",
              withNote: false,
              variants: variants.map((variant) => ({ id: variant.id, name: variant.name, price: variant.price })),
              variantId: selectedVariant?.id,
              quantity,
              build: newBuyerMessage,
            })
          }
        >
          Baru pertama kali order? Mau bantuan?
        </button>
      </div>
    </article>
  );
}

export default function Storefront({
  profile,
  products,
  tenantSlug,
  badge,
  themeClass,
  showQr = true,
}: {
  profile: StoreProfile;
  products: Product[];
  tenantSlug?: string;
  badge?: string;
  themeClass?: string;
  showQr?: boolean;
}) {
  const visitUrl = tenantSlug ? `/api/tenant/${tenantSlug}/visit` : "/api/visit";
  const visitKey = tenantSlug ? `tenant-visit-${tenantSlug}` : "beast-visit";
  const [now, setNow] = useState(() => new Date());
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerNote, setBuyerNote] = useState("");
  const [buyerError, setBuyerError] = useState("");
  const [pending, setPending] = useState<PendingOrder | null>(null);
  const [pendingVariantId, setPendingVariantId] = useState<string | undefined>(undefined);
  const [pendingSelections, setPendingSelections] = useState<Record<string, number>>({});
  const [pendingQuantity, setPendingQuantity] = useState(1);
  const [jasaPkg, setJasaPkg] = useState<JasaPackage | null>(null);
  const [jasa, setJasa] = useState({ name: "", email: "", store: "", wa: "", hours: "", products: "", theme: "" });
  const [jasaError, setJasaError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  useEffect(() => {
    if (!sessionStorage.getItem(visitKey)) {
      sessionStorage.setItem(visitKey, "1");
      fetch(visitUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => {});
    }
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, [visitKey, visitUrl]);

  const isOpen = useMemo(() => {
    const current = jakartaMinutes(now);
    return current >= timeMinutes(profile.open_time) && current < timeMinutes(profile.close_time);
  }, [now, profile.close_time, profile.open_time]);

  const waBase = `https://wa.me/${profile.whatsapp.replace(/\D/g, "")}`;
  const openPending = (order: PendingOrder) => {
    if (order.title.startsWith("Order ")) {
      fetch(visitUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "order", product: order.title.slice(6) }) }).catch(() => {});
    }
    setBuyerError("");
    setPendingVariantId(order.variantId ?? order.variants?.[0]?.id);
    setPendingSelections(order.variants && order.variants.length > 0 ? { [order.variantId ?? order.variants[0].id]: order.quantity ?? 1 } : {});
    setPendingQuantity(order.quantity ?? 1);
    setPending(order);
  };
  const sendPending = () => {
    if (!pending) return;
    if (!buyerName.trim() || !validEmail(buyerEmail)) {
      setBuyerError("Isi nama dan email dulu ya, email wajib diisi.");
      return;
    }
    const selections: VariantSelection[] = (pending.variants ?? [])
      .map((variant) => ({ variant, quantity: pendingSelections[variant.id] ?? 0 }))
      .filter((sel) => sel.quantity > 0);
    if (pending.variants && pending.variants.length > 0 && selections.length === 0) {
      setBuyerError("Pilih minimal satu varian dulu ya, tekan + di varian yang mau dibeli.");
      return;
    }
    const message = pending.build({ name: buyerName, email: buyerEmail, note: buyerNote }, pendingVariantId, pendingQuantity, selections);
    window.open(`${waBase}?text=${encodeURIComponent(message)}`, "_blank");
    setPending(null);
  };
  const sendJasa = () => {
    if (!jasaPkg) return;
    if (!jasa.name.trim() || !validEmail(jasa.email) || !jasa.store.trim() || !jasa.wa.trim()) {
      setJasaError("Isi nama, email, nama toko, dan nomor WA dulu ya.");
      return;
    }
    const message = [
      "⚡━━ ORDER JASA BUAT WEB ━━⚡",
      `★ Paket: ${jasaPkg.name}${jasaPkg.tag ? ` (${jasaPkg.tag})` : ""}`,
      `★ Harga: ${rupiah(jasaPkg.price)}`,
      `★ DP 50%: ${rupiah(jasaPkg.price / 2)}`,
      "",
      "Yang saya dapat:",
      ...jasaPkg.features.map((feature) => `- ${feature}`),
      "",
      "Data toko saya:",
      `◆ Nama: ${jasa.name.trim()}`,
      `◆ Email: ${jasa.email.trim()}`,
      `◆ Nama toko: ${jasa.store.trim()}`,
      `◆ Nomor WA order: ${jasa.wa.trim()}`,
      ...(jasaPkg.needHours ? [`◆ Jam operasional: ${jasa.hours.trim() || "-"}`] : []),
      `◆ Produk + harga: ${jasa.products.trim() || "-"}`,
      `◆ Tema/warna: ${jasa.theme.trim() || "-"}`,
      "◆ Foto/logo toko: (kirim setelah pesan ini)",
      ...(jasaPkg.needHours ? ["◆ QR pembayaran: (kirim setelah pesan ini)"] : []),
      `◆ Tanggal: ${todayText()}`,
      "⚔ GAS PROSES ⚔",
    ].join("\n");
    window.open(`${waBase}?text=${encodeURIComponent(message)}`, "_blank");
    setJasaPkg(null);
  };

  return (
    <main className={`shell ${themeClass ?? ""}`}>
      <section className="profile-card">
        <div className="banner">
          {profile.banner_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.banner_url} alt="" />
          ) : (
            <div className="banner-mark">{profile.store_name.toUpperCase()}</div>
          )}
        </div>
        <div className="profile-body">
          <div className="avatar">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatar_url} alt={profile.store_name} />
            ) : (
              initials(profile.store_name) || "B"
            )}
          </div>
          <h1 className="store-name">
            {profile.store_name} <VerifiedBadge />
          </h1>
          <p className="username">@{profile.username}</p>
          {badge && <p className="partner-badge">{badge}</p>}
          <p className="bio">{dynamicBio(now, isOpen, profile.open_time)}{"\n"}{profile.bio}</p>

          <div className="status-row">
            <span className={`pill ${isOpen ? "open" : "closed"}`}>
              {isOpen ? "● Buka sekarang" : "● Tutup"}
            </span>
            <span className="pill">
              {profile.open_time.replace(":", ".")}–{profile.close_time.replace(":", ".")} WIB
            </span>
          </div>

          <div className="stats">
            <div className="stat"><strong>{products.length}</strong><span>Produk</span></div>
            <div className="stat"><strong>{profile.open_time.replace(":", ".")}–{profile.close_time.replace(":", ".")}</strong><span>Jam Buka</span></div>
            <div className="stat"><strong>DANA</strong><span>Pembayaran</span></div>
          </div>

          <div className="ticker" aria-label="Info toko">
            <div className="ticker-track">
              {[0, 1].map((copy) => (
                <span key={copy}>⚡ {profile.store_name.toUpperCase()} ⚡ ◆ TRUSTED SELLER ◆ ⚡ BERGARANSI FULL ⚡ ▓▒░ NO RIBET ░▒▓ ★ APK PREMIUM ★ ORDER LANGSUNG KE WHATSAPP ★{badge ? ` ${badge} ★` : " JASA BUAT WEB MULAI 15 RIBU ★"}&nbsp;</span>
              ))}
            </div>
          </div>
        </div>
      </section>


      <div className="catalog-head">
        <div>
          <h2>Katalog Produk</h2>
          <p>Pilih varian dan jumlah, lalu tap Order ke WhatsApp admin.</p>
        </div>
      </div>

      <div className="category-tabs" role="tablist" aria-label="Kategori produk">
        {["Semua", ...CATEGORIES.filter((category) => products.some((product) => categoryOf(product.name) === category))].map((category) => (
          <button
            key={category}
            type="button"
            role="tab"
            aria-selected={selectedCategory === category}
            className={`category-tab ${selectedCategory === category ? "active" : ""}`}
            onClick={() => setSelectedCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>
      <section className="catalog" aria-label="Katalog produk">
        {products
          .filter((product) => selectedCategory === "Semua" || categoryOf(product.name) === selectedCategory)
          .map((product) => (
            <ProductCard key={product.id} product={product} waBase={waBase} onOrder={openPending} onJasa={(pkg) => { setJasaError(""); setJasaPkg(pkg); }} />
          ))}
      </section>

      <section className="glossary" aria-label="Penjelasan kata-kata bagi yang belum paham">
        <h2>PENJELASAN KATA-KATA BAGI YANG BELUM PAHAM‼️📋</h2>
        <dl>
          <div><dt>1b</dt><dd>durasi 1 bulan</dd></div>
          <div><dt>1y</dt><dd>1 tahun</dd></div>
          <div><dt>fullgar</dt><dd>full garansi</dd></div>
          <div><dt>nogar</dt><dd>no garansi</dd></div>
          <div><dt>private</dt><dd>tidak ada orang yang memakai selain orang yang membeli (aplikasi tidak mudah limit)</dd></div>
          <div><dt>sharing</dt><dd>akun dipakai bersama</dd></div>
          <div><dt>head</dt><dd>akun yang bisa invite/mengundang akun yang belum pro menjadi pro</dd></div>
          <div><dt>6u</dt><dd>1 akun dipakai sharing sebanyak 6 user (6 orang), begitu pula jika 10u maka akun dipakai sebanyak 10 orang</dd></div>
        </dl>
      </section>

      {showQr && (
      <section className="glossary qr-section" aria-label="Pembayaran DANA">
        <h2>◆ PEMBAYARAN DANA ◆</h2>
        <p className="qr-note">
          Scan QR ini buat bayar. <strong>Simpan QR-nya sekarang</strong> biar nanti bayar
          tinggal scan, nggak perlu minta lagi ke admin.
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="qr-image" src="/qr-dana.png" alt="QR DANA BEAST STORE" />
        <a
          className="lively-button product-order"
          href="/qr-dana.png"
          download="QR-DANA-BEAST-STORE.png"
          style={{ display: "grid", placeItems: "center", textDecoration: "none" }}
        >
          <span>Simpan QR</span>
        </a>
        <p className="qr-note">Transfer sesuai total order, lalu kirim bukti ke WhatsApp admin.</p>
      </section>
      )}

      <section className="glossary" aria-label="Jasa buat web toko">
        <h2>⚡ JASA BUAT WEB TOKO ⚡</h2>
        <p style={{ margin: "0 0 14px", color: "var(--muted)", fontSize: 13, textAlign: "center" }}>
          Mau web toko kayak ini? Pilih paketnya, isi formatnya, langsung terkirim ke WhatsApp admin.
          DP 50% dulu, link owner + PIN dikirim setelah lunas.
        </p>
        <div style={{ display: "grid", gap: 12 }}>
          {JASA_PACKAGES.map((pkg) => (
            <article
              key={pkg.id}
              style={{ border: "1px solid var(--border, #2a2a2e)", borderRadius: 14, padding: 14, textAlign: "left" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <strong style={{ fontSize: 16 }}>★ {pkg.name}{pkg.tag ? ` (${pkg.tag})` : ""}</strong>
                <strong style={{ fontSize: 16 }}>{rupiah(pkg.price)}</strong>
              </div>
              <p style={{ margin: "8px 0 4px", fontSize: 13, fontWeight: 700 }}>Yang kakak dapat:</p>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
                {pkg.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <button
                type="button"
                className="lively-button product-order"
                style={{ display: "grid", placeItems: "center", marginTop: 12, width: "100%" }}
                onClick={() => { setJasaError(""); setJasaPkg(pkg); }}
              >
                <span>Order Paket {pkg.name}</span>
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="glossary" aria-label="Claim garansi">
        <h2>⚔ CLAIM GARANSI ⚔</h2>
        <p style={{ margin: "0 0 12px", color: "var(--muted)", fontSize: 13, textAlign: "center" }}>
          Akun bermasalah? Tekan tombol di bawah, isi nama dan email, format claim langsung terkirim.
        </p>
        <button
          type="button"
          className="lively-button product-order"
          style={{ display: "grid", placeItems: "center" }}
          onClick={() =>
            openPending({
              title: "Claim Garansi",
              withNote: false,
              build: (info) =>
                [
                  "⚔━━ CLAIM GARANSI ━━⚔",
                  "Halo bang, mau claim garansi.",
                  `★ Nama: ${info.name.trim()}`,
                  "★ Produk + varian: ",
                  "★ Tanggal beli: ",
                  `★ Email: ${info.email.trim()}`,
                  "★ Kendala: ",
                  "★ Bukti screenshot: (kirim setelah pesan ini)",
                  `★ Tanggal claim: ${todayText()}`,
                ].join("\n"),
            })
          }
        >
          <span>Claim Garansi via WhatsApp</span>
        </button>
      </section>

      <p className="footer-note">Pembayaran DANA manual • Proses setelah pembayaran terverifikasi</p>

      {pending && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={pending.title}>
          <div className="modal-card">
            <h2>{pending.title}</h2>
            <p>Isi dulu ya, email wajib diisi. Habis itu langsung terkirim ke WhatsApp admin.</p>
            {(pending.title.includes("Undangan Digital") || pending.title.includes("Web Ucapan") || pending.title.includes("Menu QR")) && (
              <a className="example-button" href={pending.title.includes("Undangan") ? "/demo/undangan.html" : pending.title.includes("Menu QR") ? "/demo/menu-qr.html" : "/demo/ucapan.html"} target="_blank" rel="noreferrer" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>
                Lihat Demo
              </a>
            )}
            {pending.variants && pending.variants.length > 0 && (
              <div className="variant-picker" aria-label="Pilih varian">
                <span className="picker-label">Pilih varian (boleh lebih dari satu, atur jumlahnya)</span>
                <div className="variant-rows">
                  {pending.variants.map((variant) => {
                    const qty = pendingSelections[variant.id] ?? 0;
                    const setQty = (next: number) =>
                      setPendingSelections((prev) => ({ ...prev, [variant.id]: Math.min(99, Math.max(0, next)) }));
                    return (
                      <div key={variant.id} className={`variant-row ${qty > 0 ? "active" : ""}`}>
                        <div className="variant-row-info">
                          <span>{variant.name}</span>
                          <small>
                            {variant.price === null ? "Tanya admin" : rupiah(variant.price)}
                            {/duolingo/i.test(pending.title) && /sharing/i.test(variant.name) && variant.price !== null && variant.price < 6000 ? (
                              <> <s className="sale-old">{rupiah(6000)}</s> <span className="sale-badge">DISKON</span></>
                            ) : null}
                          </small>
                        </div>
                        <div className="quantity-stepper">
                          <button type="button" onClick={() => setQty(qty - 1)} aria-label={`Kurangi ${variant.name}`}>−</button>
                          <input
                            aria-label={`Jumlah ${variant.name}`}
                            inputMode="numeric"
                            value={qty}
                            onChange={(event) => setQty(Number(event.target.value.replace(/\D/g, "")) || 0)}
                          />
                          <button type="button" onClick={() => setQty(qty + 1)} aria-label={`Tambah ${variant.name}`}>+</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {(() => {
                  const picked = pending.variants
                    .map((variant) => ({ variant, quantity: pendingSelections[variant.id] ?? 0 }))
                    .filter((sel) => sel.quantity > 0);
                  const total = picked.some((sel) => sel.variant.price === null)
                    ? "Tanya admin"
                    : rupiah(picked.reduce((sum, sel) => sum + (sel.variant.price ?? 0) * sel.quantity, 0));
                  return (
                    <div className="price-summary">
                      <span>{picked.length} varian dipilih</span>
                      <strong>Total {total}</strong>
                    </div>
                  );
                })()}
              </div>
            )}
            {pending.quantity !== undefined && !(pending.variants && pending.variants.length > 0) && (
              <div className="quantity-row">
                <span className="picker-label">Jumlah</span>
                <div className="quantity-stepper">
                  <button type="button" onClick={() => setPendingQuantity(Math.max(1, pendingQuantity - 1))} aria-label="Kurangi jumlah">−</button>
                  <input
                    aria-label="Jumlah"
                    inputMode="numeric"
                    value={pendingQuantity}
                    onChange={(event) => {
                      const next = Number(event.target.value.replace(/\D/g, ""));
                      setPendingQuantity(Number.isFinite(next) ? Math.min(99, Math.max(1, next || 1)) : 1);
                    }}
                  />
                  <button type="button" onClick={() => setPendingQuantity(Math.min(99, pendingQuantity + 1))} aria-label="Tambah jumlah">+</button>
                </div>
              </div>
            )}
            <label>
              <span>Nama</span>
              <input
                value={buyerName}
                onChange={(event) => setBuyerName(event.target.value)}
                placeholder="Nama kamu"
                autoComplete="name"
                autoFocus
              />
            </label>
            <label>
              <span>Email (wajib)</span>
              <input
                value={buyerEmail}
                onChange={(event) => setBuyerEmail(event.target.value)}
                placeholder="email@contoh.com"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
              />
            </label>
            {pending.withNote && (
              <label>
                <span>Pesan tambahan (boleh kosong)</span>
                <input
                  value={buyerNote}
                  onChange={(event) => setBuyerNote(event.target.value)}
                  placeholder="Ada pesan tambahan?"
                />
              </label>
            )}
            {buyerError && <p className="buyer-error" role="alert">{buyerError}</p>}
            <button
              type="button"
              className="lively-button product-order"
              style={{ display: "grid", placeItems: "center" }}
              onClick={sendPending}
            >
              <span>Kirim ke WhatsApp</span>
            </button>
            <button type="button" className="example-button" onClick={() => setPending(null)}>
              Batal
            </button>
          </div>
        </div>
      )}

      {jasaPkg && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={`Order jasa web paket ${jasaPkg.name}`}>
          <div className="modal-card">
            <h2>Order Paket {jasaPkg.name}</h2>
            <p>
              Harga {rupiah(jasaPkg.price)}, DP 50% = {rupiah(jasaPkg.price / 2)}.
              Isi data toko kakak, formatnya langsung terkirim ke WhatsApp admin.
              Foto/logo{jasaPkg.needHours ? " dan QR pembayaran" : ""} dikirim setelah pesan ini.
            </p>
            <div className="variant-picker" aria-label="Pilih paket jasa web">
              <span className="picker-label">Pilih paket</span>
              <div className="variant-options">
                {JASA_PACKAGES.map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    className={`variant-chip ${jasaPkg.id === pkg.id ? "active" : ""}`}
                    onClick={() => setJasaPkg(pkg)}
                    aria-pressed={jasaPkg.id === pkg.id}
                  >
                    <span>{pkg.name}</span>
                    <small>{rupiah(pkg.price)}</small>
                  </button>
                ))}
              </div>
              <div className="price-summary">
                <span>Yang kakak dapat: {jasaPkg.features.join(", ")}</span>
              </div>
            </div>
            <label>
              <span>Nama</span>
              <input value={jasa.name} onChange={(e) => setJasa({ ...jasa, name: e.target.value })} placeholder="Nama kakak" autoComplete="name" autoFocus />
            </label>
            <label>
              <span>Email (wajib)</span>
              <input value={jasa.email} onChange={(e) => setJasa({ ...jasa, email: e.target.value })} placeholder="email@contoh.com" type="email" inputMode="email" autoComplete="email" required />
            </label>
            <label>
              <span>Nama toko</span>
              <input value={jasa.store} onChange={(e) => setJasa({ ...jasa, store: e.target.value })} placeholder="Nama toko kakak" />
            </label>
            <label>
              <span>Nomor WA order</span>
              <input value={jasa.wa} onChange={(e) => setJasa({ ...jasa, wa: e.target.value })} placeholder="08xxxxxxxxxx" inputMode="tel" autoComplete="tel" />
            </label>
            {jasaPkg.needHours && (
              <label>
                <span>Jam operasional</span>
                <input value={jasa.hours} onChange={(e) => setJasa({ ...jasa, hours: e.target.value })} placeholder="Contoh: 08.00–23.00" />
              </label>
            )}
            <label>
              <span>Produk + harga{jasaPkg.needHours ? " + varian" : ""}</span>
              <input value={jasa.products} onChange={(e) => setJasa({ ...jasa, products: e.target.value })} placeholder="Contoh: Canva Pro Rp5.000, Netflix Rp20.000" />
            </label>
            <label>
              <span>Tema/warna</span>
              <input value={jasa.theme} onChange={(e) => setJasa({ ...jasa, theme: e.target.value })} placeholder="Contoh: hitam elegan" />
            </label>
            {jasaError && <p className="buyer-error" role="alert">{jasaError}</p>}
            <button
              type="button"
              className="lively-button product-order"
              style={{ display: "grid", placeItems: "center" }}
              onClick={sendJasa}
            >
              <span>Kirim ke WhatsApp</span>
            </button>
            <button type="button" className="example-button" onClick={() => setJasaPkg(null)}>
              Batal
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
