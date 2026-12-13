"use client";

import { useCallback, useEffect, useState } from "react";
import type { Product, StoreProfile } from "@/lib/types";

type Session = { configured: boolean; pinSet: boolean; authenticated: boolean };
type VariantDraft = {
  id?: string;
  name: string;
  price: string;
  sort_order: number;
  active: boolean;
};

type ProductDraft = {
  id?: string;
  name: string;
  price: string;
  description: string;
  image_url: string | null;
  sort_order: number;
  active: boolean;
  variants: VariantDraft[];
};

const emptyProduct: ProductDraft = {
  name: "",
  price: "",
  description: "",
  image_url: null,
  sort_order: 99,
  active: true,
  variants: [],
};

async function api(path: string, options?: RequestInit) {
  const response = await fetch(path, {
    ...options,
    headers: options?.body instanceof FormData ? options.headers : { "Content-Type": "application/json", ...options?.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Terjadi kesalahan. Coba lagi ya.");
  return data;
}

function toDraft(product: Product): ProductDraft {
  return {
    id: product.id,
    name: product.name,
    price: product.price === null ? "" : String(product.price),
    description: product.description,
    image_url: product.image_url,
    sort_order: product.sort_order,
    active: product.active,
    variants: (product.variants ?? []).map((variant) => ({
      id: variant.id,
      name: variant.name,
      price: variant.price === null ? "" : String(variant.price),
      sort_order: variant.sort_order,
      active: variant.active,
    })),
  };
}

export default function OwnerPanel({
  apiBase = "/api/owner",
  storeLabel = "BEAST STORE",
  themeClass,
}: {
  apiBase?: string;
  storeLabel?: string;
  themeClass?: string;
} = {}) {
  const [session, setSession] = useState<Session | null>(null);
  const [tab, setTab] = useState<"profil" | "produk" | "statistik" | "pengaturan">("profil");
  const [openProduct, setOpenProduct] = useState<number | "new" | null>(null);
  const [profile, setProfile] = useState<StoreProfile | null>(null);
  const [products, setProducts] = useState<ProductDraft[]>([]);
  const [newProduct, setNewProduct] = useState<ProductDraft>(emptyProduct);
  const [newProductFile, setNewProductFile] = useState<File | null>(null);
  const [setupCode, setSetupCode] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState<{ total: number; days: Record<string, number>; orders: Record<string, number> }>({ total: 0, days: {}, orders: {} });

  const loadStore = useCallback(async () => {
    const data = await api(`${apiBase}/store`);
    setProfile(data.profile);
    const all = data.products as Product[];
    if (data.stats) {
      setStats(data.stats);
    } else {
      const statsRow = all.find((product) => product.name === "__stats__");
      if (statsRow) { try { setStats(JSON.parse(statsRow.description)); } catch {} }
    }
    setProducts(all.filter((product) => !product.name.startsWith("__")).map(toDraft));
  }, [apiBase]);

  const loadSession = useCallback(async () => {
    const data = (await api(`${apiBase}/session`)) as Session;
    setSession(data);
    if (data.authenticated) await loadStore();
  }, [loadStore]);

  useEffect(() => {
    loadSession().catch((error) => setMessage({ type: "error", text: error.message }));
  }, [loadSession]);

  async function run(action: () => Promise<void>, success?: string) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      if (success) setMessage({ type: "success", text: success });
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Terjadi kesalahan." });
    } finally {
      setBusy(false);
    }
  }

  async function submitAuth(event: React.FormEvent) {
    event.preventDefault();
    await run(async () => {
      if (!session?.pinSet) {
        if (pin !== confirmPin) throw new Error("PIN dan ulangi PIN belum sama.");
        await api(`${apiBase}/setup`, {
          method: "POST",
          body: JSON.stringify({ setupCode, pin }),
        });
      } else {
        await api(`${apiBase}/login`, { method: "POST", body: JSON.stringify({ pin }) });
      }
      setPin("");
      setConfirmPin("");
      setSetupCode("");
      await loadSession();
    }, "Berhasil masuk panel owner.");
  }

  async function upload(file: File, kind: "avatar" | "banner" | "product", productId?: string) {
    const form = new FormData();
    form.set("file", file);
    form.set("kind", kind);
    if (productId) form.set("productId", productId);
    const data = await api(`${apiBase}/upload`, { method: "POST", body: form });
    return data.url as string;
  }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    if (!profile) return;
    await run(async () => {
      const data = await api(`${apiBase}/profile`, {
        method: "POST",
        body: JSON.stringify(profile),
      });
      setProfile(data.profile);
    }, "Profil toko tersimpan dan langsung tampil ke pembeli.");
  }

  async function saveProduct(draft: ProductDraft, file?: File | null) {
    await run(async () => {
      const data = await api(`${apiBase}/products`, {
        method: "POST",
        body: JSON.stringify({
          ...draft,
          price: draft.price.trim() === "" ? null : Number(draft.price),
          variants: draft.variants.map((variant, index) => ({
            ...variant,
            price: variant.price.trim() === "" ? null : Number(variant.price),
            sort_order: variant.sort_order || index + 1,
          })),
        }),
      });
      if (file) await upload(file, "product", data.product.id);
      await loadStore();
      if (!draft.id) {
        setNewProduct(emptyProduct);
        setNewProductFile(null);
      }
    }, "Produk tersimpan.");
  }

  async function deleteProduct(id?: string) {
    if (!id || !window.confirm("Hapus produk ini dari katalog?")) return;
    await run(async () => {
      await api(`${apiBase}/products`, { method: "DELETE", body: JSON.stringify({ id }) });
      await loadStore();
    }, "Produk dihapus.");
  }

  function productEditor(
    draft: ProductDraft,
    update: (next: ProductDraft) => void,
    file: File | null,
    setFile: (file: File | null) => void,
    isNew = false,
  ) {
    return (
      <div className="product-editor" key={draft.id ?? "new"}>
        <h3>{isNew ? "Tambah Produk Baru" : draft.name || "Produk"}</h3>
        <div className="form-grid">
          {draft.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="image-preview" src={draft.image_url} alt={draft.name} />
          )}
          <div className="field">
            <label>Foto produk</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={async (event) => {
                const selected = event.target.files?.[0] ?? null;
                setFile(selected);
                if (selected && draft.id) {
                  await run(async () => {
                    const url = await upload(selected, "product", draft.id);
                    update({ ...draft, image_url: url });
                    await loadStore();
                  }, "Foto produk tersimpan.");
                }
              }}
            />
            <p className="small">Foto tampil utuh di katalog, tidak kepotong. Maksimal 5 MB.</p>
          </div>
          <div className="field">
            <label>Nama produk</label>
            <input value={draft.name} onChange={(e) => update({ ...draft, name: e.target.value })} required />
          </div>
          <div className="two-col">
            <div className="field">
              <label>Harga (kosongkan = Tanya admin)</label>
              <input
                inputMode="numeric"
                value={draft.price}
                onChange={(e) => update({ ...draft, price: e.target.value.replace(/\D/g, "") })}
                placeholder="1000"
              />
            </div>
            <div className="field">
              <label>Urutan tampil</label>
              <input
                type="number"
                value={draft.sort_order}
                onChange={(e) => update({ ...draft, sort_order: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="field">
            <label>Deskripsi singkat</label>
            <textarea
              style={{ minHeight: 84 }}
              value={draft.description}
              onChange={(e) => update({ ...draft, description: e.target.value })}
            />
          </div>

          <div className="variant-editor">
            <div className="form-grid">
              <div className="top-actions">
                <div>
                  <h4>Varian / Pilihan</h4>
                  <p className="small" style={{ margin: "4px 0 0" }}>
                    Contoh: 1u, 2u, Private, 1 Bulan. Kosongkan kalau produk tidak punya varian.
                  </p>
                </div>
                <button
                  className="secondary-btn"
                  type="button"
                  onClick={() =>
                    update({
                      ...draft,
                      variants: [
                        ...draft.variants,
                        { name: "", price: "", sort_order: draft.variants.length + 1, active: true },
                      ],
                    })
                  }
                >
                  + Tambah Varian
                </button>
              </div>

              {draft.variants.map((variant, variantIndex) => (
                <div className="variant-row" key={variant.id ?? `new-${variantIndex}`}>
                  <div className="form-grid">
                    <div className="two-col">
                      <div className="field">
                        <label>Nama varian</label>
                        <input
                          value={variant.name}
                          onChange={(e) =>
                            update({
                              ...draft,
                              variants: draft.variants.map((item, i) =>
                                i === variantIndex ? { ...item, name: e.target.value } : item,
                              ),
                            })
                          }
                          placeholder="Contoh: Private 1 Bulan"
                        />
                      </div>
                      <div className="field">
                        <label>Harga varian</label>
                        <input
                          inputMode="numeric"
                          value={variant.price}
                          onChange={(e) =>
                            update({
                              ...draft,
                              variants: draft.variants.map((item, i) =>
                                i === variantIndex
                                  ? { ...item, price: e.target.value.replace(/\D/g, "") }
                                  : item,
                              ),
                            })
                          }
                          placeholder="Kosong = Tanya admin"
                        />
                      </div>
                    </div>
                    <div className="two-col">
                      <div className="field">
                        <label>Urutan varian</label>
                        <input
                          type="number"
                          value={variant.sort_order}
                          onChange={(e) =>
                            update({
                              ...draft,
                              variants: draft.variants.map((item, i) =>
                                i === variantIndex ? { ...item, sort_order: Number(e.target.value) } : item,
                              ),
                            })
                          }
                        />
                      </div>
                      <label className="small" style={{ display: "flex", gap: 9, alignItems: "center", paddingTop: 24 }}>
                        <input
                          type="checkbox"
                          checked={variant.active}
                          onChange={(e) =>
                            update({
                              ...draft,
                              variants: draft.variants.map((item, i) =>
                                i === variantIndex ? { ...item, active: e.target.checked } : item,
                              ),
                            })
                          }
                        />
                        Tampilkan varian
                      </label>
                    </div>
                    <button
                      className="danger-btn"
                      type="button"
                      onClick={() =>
                        update({
                          ...draft,
                          variants: draft.variants.filter((_, i) => i !== variantIndex),
                        })
                      }
                    >
                      Hapus Varian
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <label className="small" style={{ display: "flex", gap: 9, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(e) => update({ ...draft, active: e.target.checked })}
            />
            Tampilkan produk ini ke pembeli
          </label>
          <div className="actions">
            <button className="primary-btn" type="button" disabled={busy} onClick={() => saveProduct(draft, file)}>
              {isNew ? "Tambah Produk" : "Simpan Produk"}
            </button>
            {!isNew && (
              <button className="danger-btn" type="button" disabled={busy} onClick={() => deleteProduct(draft.id)}>
                Hapus Produk
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return <main className={`owner-shell ${themeClass ?? ""}`}><section className="owner-card"><p>Memuat panel owner…</p></section></main>;
  }

  if (!session.configured) {
    return (
      <main className={`owner-shell ${themeClass ?? ""}`}>
        <section className="owner-card">
          <h1 className="owner-title">Panel Owner</h1>
          <p className="owner-subtitle">Database toko belum terhubung. Selesaikan pengaturan Supabase dan environment variable di Vercel dulu ya.</p>
        </section>
      </main>
    );
  }

  if (!session.authenticated) {
    return (
      <main className={`owner-shell ${themeClass ?? ""}`}>
        <section className="owner-card">
          <h1 className="owner-title">{storeLabel}</h1>
          <p className="owner-subtitle">
            {session.pinSet
              ? "Masukkan PIN 4 angka buat masuk panel owner."
              : "Pertama kali: masukkan kode setup rahasia, lalu buat PIN 4 angka kamu sendiri."}
          </p>
          {message && <p className={`message ${message.type}`}>{message.text}</p>}
          <form className="form-grid" onSubmit={submitAuth}>
            {!session.pinSet && (
              <div className="field">
                <label>Kode setup</label>
                <input value={setupCode} onChange={(e) => setSetupCode(e.target.value)} autoComplete="one-time-code" required />
              </div>
            )}
            <div className="field">
              <label>{session.pinSet ? "PIN owner" : "Buat PIN 4 angka"}</label>
              <input
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                inputMode="numeric"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            {!session.pinSet && (
              <div className="field">
                <label>Ulangi PIN</label>
                <input
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  inputMode="numeric"
                  type="password"
                  autoComplete="new-password"
                  required
                />
              </div>
            )}
            <button className="primary-btn" disabled={busy}>{session.pinSet ? "Masuk" : "Buat PIN & Masuk"}</button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className={`owner-shell ${themeClass ?? ""}`}>
      <section className="owner-card">
        <div className="top-actions">
          <div>
            <h1 className="owner-title">Panel Owner</h1>
            <p className="owner-subtitle" style={{ marginBottom: 0 }}>Atur {storeLabel} dari sini. Perubahan langsung tampil ke pembeli.</p>
          </div>
          <button
            className="secondary-btn"
            type="button"
            onClick={() => run(async () => {
              await api(`${apiBase}/logout`, { method: "POST", body: "{}" });
              await loadSession();
            })}
          >
            Keluar
          </button>
        </div>

        <nav className="tabs" aria-label="Menu owner">
          {(["profil", "produk", "statistik", "pengaturan"] as const).map((item) => (
            <button key={item} className={`tab ${tab === item ? "active" : ""}`} onClick={() => setTab(item)}>
              {item[0].toUpperCase() + item.slice(1)}
            </button>
          ))}
        </nav>

        {message && <p className={`message ${message.type}`}>{message.text}</p>}

        {tab === "profil" && profile && (
          <form className="form-grid" onSubmit={saveProfile}>
            {profile.banner_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="image-preview" src={profile.banner_url} alt="Banner toko" />
            )}
            <div className="field">
              <label>Banner / latar belakang</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  await run(async () => {
                    const url = await upload(file, "banner");
                    setProfile({ ...profile, banner_url: url });
                  }, "Banner terupload. Tap Simpan Profil buat menerapkannya.");
                }}
              />
            </div>
            {profile.avatar_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="image-preview" style={{ aspectRatio: "1 / 1", maxWidth: 180 }} src={profile.avatar_url} alt="Foto profil toko" />
            )}
            <div className="field">
              <label>Foto profil</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  await run(async () => {
                    const url = await upload(file, "avatar");
                    setProfile({ ...profile, avatar_url: url });
                  }, "Foto profil terupload. Tap Simpan Profil buat menerapkannya.");
                }}
              />
            </div>
            <div className="field">
              <label>Nama toko</label>
              <input value={profile.store_name} onChange={(e) => setProfile({ ...profile, store_name: e.target.value })} required />
            </div>
            <div className="field">
              <label>Username</label>
              <input value={profile.username} onChange={(e) => setProfile({ ...profile, username: e.target.value.replace(/^@/, "") })} required />
            </div>
            <div className="field">
              <label>Bio</label>
              <textarea value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} required />
            </div>
            <div className="field">
              <label>Nomor WhatsApp order</label>
              <input value={profile.whatsapp} onChange={(e) => setProfile({ ...profile, whatsapp: e.target.value.replace(/\D/g, "") })} inputMode="numeric" required />
            </div>
            <div className="two-col">
              <div className="field">
                <label>Jam buka</label>
                <input type="time" value={profile.open_time} onChange={(e) => setProfile({ ...profile, open_time: e.target.value })} required />
              </div>
              <div className="field">
                <label>Jam tutup</label>
                <input type="time" value={profile.close_time} onChange={(e) => setProfile({ ...profile, close_time: e.target.value })} required />
              </div>
            </div>
            <button className="primary-btn" disabled={busy}>Simpan Profil</button>
          </form>
        )}

        {tab === "produk" && (
          <div className="form-grid">
            <button
              type="button"
              className="primary-btn"
              onClick={() => setOpenProduct(openProduct === "new" ? null : "new")}
            >
              {openProduct === "new" ? "Tutup" : "+ Tambah Produk"}
            </button>
            {openProduct === "new" &&
              productEditor(newProduct, setNewProduct, newProductFile, setNewProductFile, true)}
            {products.map((draft, index) => (
              <div key={draft.id ?? index}>
                <button
                  type="button"
                  className="product-row"
                  onClick={() => setOpenProduct(openProduct === index ? null : index)}
                  aria-expanded={openProduct === index}
                >
                  <span className="product-row-name">{draft.name || "Produk"}</span>
                  <span className="product-row-meta">
                    {draft.variants.length > 0
                      ? `${draft.variants.length} varian`
                      : draft.price
                        ? `Rp${Number(draft.price).toLocaleString("id-ID")}`
                        : "Tanya admin"}
                  </span>
                  <span className="product-row-toggle">{openProduct === index ? "Tutup" : "Edit"}</span>
                </button>
                {openProduct === index &&
                  productEditor(
                    draft,
                    (next) => setProducts(products.map((item, i) => (i === index ? next : item))),
                    null,
                    () => undefined,
                  )}
              </div>
            ))}
          </div>
        )}

        {tab === "statistik" && (
          <div className="form-grid">
            <h3>Statistik Kunjungan</h3>
            {(() => {
              const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
              const last7 = Object.entries(stats.days).sort().slice(-7);
              const week = last7.reduce((sum, [, n]) => sum + n, 0);
              const topOrders = Object.entries(stats.orders).sort((a, b) => b[1] - a[1]).slice(0, 10);
              return (
                <>
                  <div className="stats">
                    <div className="stat"><strong>{stats.days[today] ?? 0}</strong><span>Hari ini</span></div>
                    <div className="stat"><strong>{week}</strong><span>7 hari</span></div>
                    <div className="stat"><strong>{stats.total}</strong><span>Total</span></div>
                  </div>
                  <h3>Produk paling sering ditekan Order</h3>
                  {topOrders.length === 0 ? <p>Belum ada yang tekan Order.</p> : topOrders.map(([name, n]) => (
                    <div key={name} className="product-row"><span className="product-row-name">{name}</span><strong>{n}x</strong></div>
                  ))}
                </>
              );
            })()}
          </div>
        )}

        {tab === "pengaturan" && (
          <form
            className="form-grid"
            onSubmit={(event) => {
              event.preventDefault();
              run(async () => {
                await api(`${apiBase}/change-pin`, {
                  method: "POST",
                  body: JSON.stringify({ currentPin, newPin }),
                });
                setCurrentPin("");
                setNewPin("");
              }, "PIN berhasil diganti.");
            }}
          >
            <div className="field">
              <label>PIN sekarang</label>
              <input value={currentPin} onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" type="password" required />
            </div>
            <div className="field">
              <label>PIN baru 4 angka</label>
              <input value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" type="password" required />
            </div>
            <button className="primary-btn" disabled={busy}>Ganti PIN</button>
            <p className="small">Jangan bagikan link owner dan PIN ke siapa pun. Pembeli hanya perlu link toko.</p>
          </form>
        )}
      </section>
    </main>
  );
}
