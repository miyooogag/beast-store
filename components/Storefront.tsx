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
type PendingOrder = {
  title: string;
  withNote: boolean;
  variants?: PendingVariant[];
  variantId?: string;
  quantity?: number;
  build: (info: BuyerInfo, variantId?: string, quantity?: number) => string;
};

function ProductCard({
  product,
  waBase,
  onOrder,
}: {
  product: Product;
  waBase: string;
  onOrder: (pending: PendingOrder) => void;
}) {
  const variants = product.variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState(variants[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const selectedVariant = variants.find((variant) => variant.id === selectedVariantId) ?? variants[0];
  const variantPrices = variants.map((variant) => variant.price).filter((price): price is number => price !== null);
  const unitPrice = variants.length > 0
    ? (variantPrices.length > 0 ? Math.min(...variantPrices) : null)
    : product.price;
  const unitPriceText = unitPrice === null ? "Tanya admin" : rupiah(unitPrice);
  const totalText = unitPrice === null ? "Tanya admin" : rupiah(unitPrice * quantity);
  const orderMessage = (info: BuyerInfo, variantId?: string, qty = quantity) => {
    const variant = variants.find((item) => item.id === variantId) ?? selectedVariant;
    const price = variant ? variant.price : product.price;
    const priceText = price === null ? "Tanya admin" : rupiah(price);
    const total = price === null ? "Tanya admin" : rupiah(price * qty);
    return [
      "⚡━━━ ORDER BARU ━━━⚡",
      `★ Produk: ${product.name}`,
      ...(variant ? [`★ Varian: ${variant.name}`] : []),
      `★ Jumlah: ${qty}`,
      `★ Harga satuan: ${priceText}`,
      `★ Total: ${total}`,
      `◆ Nama: ${info.name.trim()}`,
      `◆ Email: ${info.email.trim()}`,
      `◆ Pesan tambahan: ${info.note.trim() || "-"}`,
      `◆ Tanggal: ${todayText()}`,
      "⚔ GAS PROSES ⚔",
    ].join("\n");
  };
  const newBuyerMessage = (info: BuyerInfo, variantId?: string, qty = quantity) => {
    const variant = variants.find((item) => item.id === variantId) ?? selectedVariant;
    return [
      "◆ PEMBELI BARU ◆",
      "Halo bang, aku baru pertama kali order apk premium, belum paham caranya.",
      `Produk yang aku mau: ${product.name}${variant ? ` (${variant.name})` : ""}`,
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
        <p className="product-desc">{product.description}</p>



        <p className="product-price">
          {variants.length > 0 ? `Mulai ${unitPriceText}` : unitPriceText}
        </p>
        <button
          type="button"
          className="lively-button product-order"
          style={{ display: "grid", placeItems: "center" }}
          onClick={() =>
            onOrder({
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
}: {
  profile: StoreProfile;
  products: Product[];
}) {
  const [now, setNow] = useState(() => new Date());
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerNote, setBuyerNote] = useState("");
  const [buyerError, setBuyerError] = useState("");
  const [pending, setPending] = useState<PendingOrder | null>(null);
  const [pendingVariantId, setPendingVariantId] = useState<string | undefined>(undefined);
  const [pendingQuantity, setPendingQuantity] = useState(1);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const isOpen = useMemo(() => {
    const current = jakartaMinutes(now);
    return current >= timeMinutes(profile.open_time) && current < timeMinutes(profile.close_time);
  }, [now, profile.close_time, profile.open_time]);

  const waBase = `https://wa.me/${profile.whatsapp.replace(/\D/g, "")}`;
  const openPending = (order: PendingOrder) => {
    setBuyerError("");
    setPendingVariantId(order.variantId ?? order.variants?.[0]?.id);
    setPendingQuantity(order.quantity ?? 1);
    setPending(order);
  };
  const sendPending = () => {
    if (!pending) return;
    if (!buyerName.trim() || !validEmail(buyerEmail)) {
      setBuyerError("Isi nama dan email dulu ya, email wajib diisi.");
      return;
    }
    const message = pending.build({ name: buyerName, email: buyerEmail, note: buyerNote }, pendingVariantId, pendingQuantity);
    window.open(`${waBase}?text=${encodeURIComponent(message)}`, "_blank");
    setPending(null);
  };

  return (
    <main className="shell">
      <section className="profile-card">
        <div className="banner">
          {profile.banner_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.banner_url} alt="" />
          ) : (
            <div className="banner-mark">BEAST</div>
          )}
        </div>
        <div className="profile-body">
          <div className="avatar">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatar_url} alt={profile.store_name} />
            ) : (
              "B"
            )}
          </div>
          <h1 className="store-name">
            {profile.store_name} <VerifiedBadge />
          </h1>
          <p className="username">@{profile.username}</p>
          <p className="bio">{profile.bio}</p>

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

          <button
            type="button"
            className="lively-button main-order"
            onClick={() =>
              openPending({
                title: "Order via WhatsApp",
                withNote: true,
                build: (info) =>
                  [
                    "⚡━━━ ORDER BARU ━━━⚡",
                    "★ Halo bang, mau order",
                    `◆ Nama: ${info.name.trim()}`,
                    `◆ Email: ${info.email.trim()}`,
                    `◆ Pesan tambahan: ${info.note.trim() || "-"}`,
                    `◆ Tanggal: ${todayText()}`,
                    "⚔ GAS PROSES ⚔",
                  ].join("\n"),
              })
            }
          >
            <span className="chat-icon" aria-hidden="true">
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none">
                <path d="M20 11.6a8 8 0 0 1-11.7 7.1L4 20l1.4-4.1A8 8 0 1 1 20 11.6Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                <path d="M8.5 10.5c.8 2.3 2.7 4.2 5 5l1.5-1.5 3 1.2c-.3 1.7-1.5 2.5-3.2 2.3-4.8-.6-8.7-4.5-9.3-9.3C5.3 6.5 6.1 5.3 7.8 5L9 8z" fill="currentColor" />
              </svg>
            </span>
            <span>Order via WhatsApp</span>
          </button>
        </div>
      </section>


      <div className="catalog-head">
        <div>
          <h2>Katalog Produk</h2>
          <p>Pilih varian dan jumlah, lalu tap Order ke WhatsApp admin.</p>
        </div>
      </div>

      <section className="catalog" aria-label="Katalog produk">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} waBase={waBase} onOrder={openPending} />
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
        <p className="qr-note">Atas nama PUJA AISYAH FITRI • Transfer sesuai total order, lalu kirim bukti ke WhatsApp admin.</p>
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
            {pending.variants && pending.variants.length > 0 && (
              <div className="variant-picker" aria-label="Pilih varian">
                <span className="picker-label">Pilih varian</span>
                <div className="variant-options">
                  {pending.variants.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      className={`variant-chip ${pendingVariantId === variant.id ? "active" : ""}`}
                      onClick={() => setPendingVariantId(variant.id)}
                      aria-pressed={pendingVariantId === variant.id}
                    >
                      <span>{variant.name}</span>
                      <small>{variant.price === null ? "Tanya admin" : rupiah(variant.price)}</small>
                    </button>
                  ))}
                </div>
                {(() => {
                  const variant = pending.variants.find((item) => item.id === pendingVariantId);
                  const qty = pendingQuantity;
                  if (!variant) return null;
                  return (
                    <div className="price-summary">
                      <span>{variant.price === null ? "Tanya admin" : rupiah(variant.price)} / pcs</span>
                      <strong>Total {variant.price === null ? "Tanya admin" : rupiah(variant.price * qty)}</strong>
                    </div>
                  );
                })()}
              </div>
            )}
            {pending.quantity !== undefined && (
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
    </main>
  );
}
