'use client';

import { EmptyScreen } from '@/components/EmptyScreen';
import { PageFrame } from '@/components/PageFrame';
import { useNavigate } from '@/lib/use-navigate';

export default function NotFound() {
  const navigate = useNavigate();
  return <PageFrame title="페이지를 찾을 수 없어요"><EmptyScreen onNavigate={navigate} text="이 페이지를 찾을 수 없어요." /></PageFrame>;
}
