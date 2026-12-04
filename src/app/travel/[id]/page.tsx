'use client';

import { notFound, useParams } from 'next/navigation';
import { ItineraryScreen } from '@/components/ItineraryScreen';
import { PageFrame } from '@/components/PageFrame';
import { travelRoutes } from '@/lib/data';
import { useNavigate } from '@/lib/use-navigate';

export default function TravelerRoutePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const route = travelRoutes.find(item => item.id === id);
  if (!route) notFound();
  return <PageFrame title="여행자의 루트" backHref="/travel">
    <ItineraryScreen key={route.id} route={route} onNavigate={navigate} />
  </PageFrame>;
}
