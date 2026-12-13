import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Storefront from "@/components/Storefront";
import { getTenantStoreData } from "@/lib/tenant";
import { getTenantDefinition } from "@/lib/tenant-registry";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ tenant: string }> }): Promise<Metadata> {
  const { tenant } = await params;
  const definition = getTenantDefinition(tenant);
  if (!definition) return {};
  return {
    title: `${definition.profile.store_name} — APK Premium`,
    description: `${definition.profile.bio}. Partner BEAST STORE. Buka ${definition.profile.open_time.replace(":", ".")}–${definition.profile.close_time.replace(":", ".")} WIB.`,
  };
}

export default async function TenantPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const definition = getTenantDefinition(tenant);
  if (!definition) notFound();
  const data = await getTenantStoreData(tenant);
  if (!data) notFound();
  return (
    <Storefront
      profile={data.profile}
      products={data.products}
      tenantSlug={tenant}
      badge={definition.badge}
      themeClass={definition.themeClass}
      showQr={false}
    />
  );
}
