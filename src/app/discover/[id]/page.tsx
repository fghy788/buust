'use client';

import { notFound, useParams } from 'next/navigation';
import { AttractionDetail } from '@/components/DiscoveryScreens';
import { PageFrame } from '@/components/PageFrame';
import { findAttraction } from '@/lib/catalog';
import { useNavigate } from '@/lib/use-navigate';

export default function AttractionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  if (!findAttraction(id)) notFound();
  return <PageFrame title="부산 관광 정보" backHref="/discover">
    <AttractionDetail key={id} id={id} onNavigate={navigate} />
  </PageFrame>;
}
