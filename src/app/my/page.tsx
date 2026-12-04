'use client';

import { MyScreen } from '@/components/ExploreScreens';
import { PageFrame } from '@/components/PageFrame';
import { useNavigate } from '@/lib/use-navigate';

export default function MyPage() {
  const navigate = useNavigate();
  return <PageFrame main><MyScreen onNavigate={navigate} /></PageFrame>;
}
