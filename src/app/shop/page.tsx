'use client';

import { LandmarkShopScreen } from '@/components/LandmarkShop';
import { PageFrame } from '@/components/PageFrame';
import { useNavigate } from '@/lib/use-navigate';

export default function ShopPage() {
  const navigate = useNavigate();
  return <PageFrame main><LandmarkShopScreen onNavigate={navigate} /></PageFrame>;
}
