'use client';

import { useParams } from 'next/navigation';
import { TicketDetail } from '@/components/CommerceScreens';
import { PageFrame } from '@/components/PageFrame';
import { useBuust } from '@/lib/store';
import { useNavigate } from '@/lib/use-navigate';

export default function TicketPage() {
  const { id } = useParams<{ id: string }>();
  const { ready } = useBuust();
  const navigate = useNavigate();
  return <PageFrame title="나의 이용권" backHref="/my">
    {ready ? <TicketDetail key={id} id={id} onNavigate={navigate} /> : <div className="empty-state" role="status">이용권을 불러오고 있어요.</div>}
  </PageFrame>;
}
