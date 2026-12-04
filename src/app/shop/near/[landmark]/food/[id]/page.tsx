'use client';

import { notFound, useParams } from 'next/navigation';
import { RestaurantDetail } from '@/components/DiscoveryScreens';
import { PageFrame } from '@/components/PageFrame';
import { findRestaurant } from '@/lib/catalog';
import { findShopLandmark } from '@/lib/shop-landmarks';
import { useNavigate } from '@/lib/use-navigate';

export default function NearbyRestaurantPage() {
  const { landmark, id } = useParams<{ landmark: string; id: string }>();
  const navigate = useNavigate();
  if (!findShopLandmark(landmark) || !findRestaurant(id)) notFound();
  return <PageFrame title="여행의 작은 혜택" backHref={`/shop/near/${landmark}`}>
    <RestaurantDetail key={id} id={id} onNavigate={navigate} />
  </PageFrame>;
}
