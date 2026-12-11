import Storefront from "@/components/Storefront";
import { getStoreData } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getStoreData();
  return <Storefront profile={data.profile} products={data.products} />;
}
