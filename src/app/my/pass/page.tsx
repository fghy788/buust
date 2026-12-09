'use client';

import { PageFrame } from '@/components/PageFrame';
import { TravelPassScreen } from '@/components/TravelPass';
import { useBuust } from '@/lib/store';
import { useNavigate } from '@/lib/use-navigate';

export default function PassPage() {
  const { ready } = useBuust();
  const navigate = useNavigate();
  return <PageFrame title="여행자 패스" backHref="/my">
    {ready ? <TravelPassScreen onNavigate={navigate} /> : <div className="empty-state" role="status">여행자 패스를 불러오고 있어요.</div>}
  </PageFrame>;
}
