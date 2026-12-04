'use client';

import { notFound, useParams } from 'next/navigation';
import { LandmarkShopScreen } from '@/components/LandmarkShop';
import { PageFrame } from '@/components/PageFrame';
import { findShopLandmark } from '@/lib/shop-landmarks';
import { useNavigate } from '@/lib/use-navigate';

export default function NearbyShopPage() {
  const { landmark: landmarkId } = useParams<{ landmark: string }>();
  const navigate = useNavigate();
  const landmark = findShopLandmark(landmarkId);
  if (!landmark) notFound();
  return <PageFrame title={`${landmark.name} 주변`} backHref="/shop">
    <LandmarkShopScreen key={landmark.id} landmarkId={landmark.id} onNavigate={navigate} />
  </PageFrame>;
}
