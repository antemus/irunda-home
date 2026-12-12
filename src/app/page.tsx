import HomeClient from '@/components/HomeClient';
import { fetchPublicListingsServer } from '@/lib/publicListings';

export const revalidate = 300;

export default async function HomePage() {
  const { items, totalCount } = await fetchPublicListingsServer(30);

  return <HomeClient initialProperties={items} initialTotalCount={totalCount} />;
}
