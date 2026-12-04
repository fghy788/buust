'use client';

import { notFound, useParams } from 'next/navigation';
import { RestaurantDetail } from '@/components/DiscoveryScreens';
import { PageFrame } from '@/components/PageFrame';
import { findRestaurant } from '@/lib/catalog';
import { useNavigate } from '@/lib/use-navigate';

export default function RestaurantPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  if (!findRestaurant(id)) notFound();
  return <PageFrame title="부산의 맛" backHref="/shop/top100">
    <RestaurantDetail key={id} id={id} onNavigate={navigate} />
  </PageFrame>;
}
