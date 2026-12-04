'use client';

import { useParams } from 'next/navigation';
import { PageFrame } from '@/components/PageFrame';
import { ShareScreen } from '@/components/ShareScreen';
import { useBuust } from '@/lib/store';
import { useNavigate } from '@/lib/use-navigate';

export default function SharePage() {
  const { id } = useParams<{ id: string }>();
  const { ready } = useBuust();
  const navigate = useNavigate();
  return <PageFrame title="나의 여행 공유">
    {ready ? <ShareScreen key={id} id={id} onNavigate={navigate} /> : <div className="empty-state" role="status">여행 기록을 불러오고 있어요.</div>}
  </PageFrame>;
}
