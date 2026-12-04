'use client';

import { PageFrame } from '@/components/PageFrame';
import { SavedRoutesScreen } from '@/components/SavedRoutesScreen';
import { useNavigate } from '@/lib/use-navigate';

export default function SavedRoutesPage() {
  const navigate = useNavigate();
  return <PageFrame title="저장한 일정" backHref="/my"><SavedRoutesScreen onNavigate={navigate} /></PageFrame>;
}
