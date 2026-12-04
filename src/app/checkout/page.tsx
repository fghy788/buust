'use client';

import { CheckoutScreen } from '@/components/CommerceScreens';
import { PageFrame } from '@/components/PageFrame';
import { useBuust } from '@/lib/store';
import { useNavigate } from '@/lib/use-navigate';

export default function CheckoutPage() {
  const { currentRoute, ready } = useBuust();
  const navigate = useNavigate();
  return <PageFrame title="한 번에 결제" backHref={currentRoute ? '/itinerary/current' : '/shop'}>
    {ready ? <CheckoutScreen onNavigate={navigate} /> : <div className="empty-state" role="status">이용권을 불러오고 있어요.</div>}
  </PageFrame>;
}
