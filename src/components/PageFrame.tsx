'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { formatSol } from '@/lib/data';
import { useBuust } from '@/lib/store';
import { Icon } from './Icon';

type Props = {
  children: ReactNode;
  main?: boolean;
  home?: boolean;
  title?: string;
  backHref?: string;
};

export function PageFrame({ children, main = false, home = false, title = '', backHref = '/' }: Props) {
  const { balance } = useBuust();
  const pathname = usePathname();

  return <>
    <header className={`app-header ${main ? '' : 'detail-header'}`}>
      {main ? (
        <Link className="brand-button" href="/" scroll={false} aria-label="Buust 지도 홈"><img src="/assets/brand/logo-lift.png" alt="Buust" /></Link>
      ) : <>
        <Link className="icon-button glass" href={backHref} scroll={false} aria-label="뒤로 가기"><Icon name="arrow-left" /></Link>
        <strong>{title}</strong>
      </>}
      {main ? (
        <Link className="wallet-chip glass" href="/my" scroll={false}><Icon name="wallet" size={16} />{formatSol(balance)} <span>SOL</span></Link>
      ) : (
        <Link className="icon-button glass" href="/my/saved" scroll={false} aria-label="내 저장 일정"><Icon name="bookmark" size={19} /></Link>
      )}
    </header>
    <main id="app-content" className={`app-content ${home ? 'home-content' : ''}`} key={pathname}>{children}</main>
  </>;
}
