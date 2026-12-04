'use client';

import { notFound, useParams } from 'next/navigation';
import { ProductDetail } from '@/components/CommerceScreens';
import { PageFrame } from '@/components/PageFrame';
import { findProduct } from '@/lib/data';
import { useNavigate } from '@/lib/use-navigate';

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  if (!findProduct(id)) notFound();
  return <PageFrame title="여행의 작은 혜택" backHref="/shop">
    <ProductDetail key={id} id={id} onNavigate={navigate} />
  </PageFrame>;
}
