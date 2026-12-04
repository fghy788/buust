'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { FoodRankingScreen } from '@/components/DiscoveryScreens';
import { PageFrame } from '@/components/PageFrame';
import { useNavigate } from '@/lib/use-navigate';

function FoodRankingContent() {
  const navigate = useNavigate();
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  return <FoodRankingScreen key={query} onNavigate={navigate} initialQuery={query} />;
}

export default function FoodRankingPage() {
  return <PageFrame title="Buust 맛집 가이드" backHref="/shop">
    <Suspense fallback={<div className="empty-state">맛집을 불러오고 있어요.</div>}>
      <FoodRankingContent />
    </Suspense>
  </PageFrame>;
}
