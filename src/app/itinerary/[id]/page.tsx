'use client';

import { useParams } from 'next/navigation';
import { EmptyScreen } from '@/components/EmptyScreen';
import { ItineraryScreen } from '@/components/ItineraryScreen';
import { PageFrame } from '@/components/PageFrame';
import { useBuust } from '@/lib/store';
import { useNavigate } from '@/lib/use-navigate';

export default function SavedItineraryPage() {
  const { id } = useParams<{ id: string }>();
  const { savedRoutes, ready } = useBuust();
  const navigate = useNavigate();
  const route = savedRoutes.find(item => item.id === id);
  return <PageFrame title="나의 일정">
    {!ready ? <div className="empty-state" role="status">일정을 불러오고 있어요.</div>
      : route ? <ItineraryScreen key={id} route={route} onNavigate={navigate} />
      : <EmptyScreen onNavigate={navigate} />}
  </PageFrame>;
}
