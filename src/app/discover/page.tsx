'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AttractionCatalogScreen } from '@/components/DiscoveryScreens';
import { PageFrame } from '@/components/PageFrame';
import { useNavigate } from '@/lib/use-navigate';

function AttractionCatalogContent() {
  const navigate = useNavigate();
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  return <AttractionCatalogScreen key={query} onNavigate={navigate} initialQuery={query} />;
}

export default function DiscoverPage() {
  return <PageFrame title="부산의 모든 장소" backHref="/">
    <Suspense fallback={<div className="empty-state">관광지를 불러오고 있어요.</div>}>
      <AttractionCatalogContent />
    </Suspense>
  </PageFrame>;
}
