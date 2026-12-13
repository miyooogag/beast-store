import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OwnerPanel from "@/components/OwnerPanel";
import { getTenantDefinition } from "@/lib/tenant-registry";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ tenant: string }> }): Promise<Metadata> {
  const { tenant } = await params;
  const definition = getTenantDefinition(tenant);
  if (!definition) return {};
  return { title: `Panel Owner — ${definition.profile.store_name}` };
}

export default async function TenantOwnerPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const definition = getTenantDefinition(tenant);
  if (!definition) notFound();
  return (
    <OwnerPanel
      apiBase={`/api/tenant/${tenant}/owner`}
      storeLabel={definition.profile.store_name}
      themeClass={definition.themeClass}
    />
  );
}
