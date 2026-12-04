'use client';

import { TravelScreen } from '@/components/ExploreScreens';
import { PageFrame } from '@/components/PageFrame';
import { useNavigate } from '@/lib/use-navigate';

export default function TravelPage() {
  const navigate = useNavigate();
  return <PageFrame main><TravelScreen onNavigate={navigate} /></PageFrame>;
}
