'use client';

import { notFound, useParams } from 'next/navigation';
import { ItineraryScreen } from '@/components/ItineraryScreen';
import { PageFrame } from '@/components/PageFrame';
import { foodThemes } from '@/lib/catalog';
import { courses } from '@/lib/data';
import { useNavigate } from '@/lib/use-navigate';

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const route = courses.find(item => item.id === id);
  if (!route) notFound();
  const isFoodCourse = foodThemes.some(theme => theme.id === id);
  return <PageFrame title={isFoodCourse ? '부산 미식 코스' : '스타의 부산을 따라'} backHref={isFoodCourse ? '/courses/food' : '/courses'}>
    <ItineraryScreen key={route.id} route={route} onNavigate={navigate} />
  </PageFrame>;
}
