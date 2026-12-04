'use client';

import { FoodCoursesScreen } from '@/components/DiscoveryScreens';
import { PageFrame } from '@/components/PageFrame';
import { useNavigate } from '@/lib/use-navigate';

export default function FoodCoursesPage() {
  const navigate = useNavigate();
  return <PageFrame title="부산 미식 코스" backHref="/courses">
    <FoodCoursesScreen onNavigate={navigate} />
  </PageFrame>;
}
