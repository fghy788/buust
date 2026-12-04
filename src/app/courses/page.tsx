'use client';

import { CelebrityCoursesScreen } from '@/components/CelebrityCourses';
import { PageFrame } from '@/components/PageFrame';
import { useNavigate } from '@/lib/use-navigate';

export default function CoursesPage() {
  const navigate = useNavigate();
  return <PageFrame main><CelebrityCoursesScreen onNavigate={navigate} /></PageFrame>;
}
