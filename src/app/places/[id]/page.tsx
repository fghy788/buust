'use client';

import { notFound, useParams } from 'next/navigation';
import { PageFrame } from '@/components/PageFrame';
import { PlaceDetail } from '@/components/PlaceDetail';
import { findPlace } from '@/lib/data';
import { useNavigate } from '@/lib/use-navigate';

export default function PlacePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const place = findPlace(id);
  if (!place) notFound();
  return <PageFrame title={place.name}><PlaceDetail key={id} id={id} onNavigate={navigate} /></PageFrame>;
}
