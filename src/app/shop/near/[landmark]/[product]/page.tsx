'use client';

import { notFound, useParams } from 'next/navigation';
import { ProductDetail } from '@/components/CommerceScreens';
import { PageFrame } from '@/components/PageFrame';
import { findProduct } from '@/lib/data';
import { findShopLandmark } from '@/lib/shop-landmarks';
import { useNavigate } from '@/lib/use-navigate';

export default function NearbyProductPage() {
  const { landmark, product } = useParams<{ landmark: string; product: string }>();
  const navigate = useNavigate();
  if (!findShopLandmark(landmark) || !findProduct(product)) notFound();
  return <PageFrame title="여행의 작은 혜택" backHref={`/shop/near/${landmark}`}>
    <ProductDetail key={product} id={product} landmarkId={landmark} onNavigate={navigate} />
  </PageFrame>;
}
