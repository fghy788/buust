'use client';

import { MapHome } from '@/components/MapHome';
import { PageFrame } from '@/components/PageFrame';
import { useNavigate } from '@/lib/use-navigate';

export default function MapPage() {
  const navigate = useNavigate();
  return <PageFrame main home><MapHome onNavigate={navigate} /></PageFrame>;
}
