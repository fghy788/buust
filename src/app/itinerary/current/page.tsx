'use client';

import { EmptyItineraryScreen, ItineraryScreen } from '@/components/ItineraryScreen';
import { PageFrame } from '@/components/PageFrame';
import { useBuust } from '@/lib/store';
import { useNavigate } from '@/lib/use-navigate';

export default function CurrentItineraryPage() {
  const { currentRoute, ready } = useBuust();
  const navigate = useNavigate();
  return <PageFrame title="나의 일정">
    {!ready ? <div className="empty-state" role="status">일정을 불러오고 있어요.</div>
      : currentRoute ? <ItineraryScreen key={currentRoute.id} route={currentRoute} editable onNavigate={navigate} />
      : <EmptyItineraryScreen onNavigate={navigate} />}
  </PageFrame>;
}
