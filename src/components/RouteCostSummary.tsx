'use client';

import { findProduct, formatSol } from '@/lib/data';
import { useBuust } from '@/lib/store';
import type { Itinerary, Product, Ticket } from '@/lib/types';
import { Icon } from './Icon';
import './route-cost-summary.css';

const LAMPORTS = 1_000_000_000;
const toLamports = (sol: number) => Math.round(sol * LAMPORTS);
const fromLamports = (lamports: number) => lamports / LAMPORTS;

type BoughtGroup = { product: Product; count: number; used: number };
export type RouteCost = {
  boughtCount: number;
  boughtGroups: BoughtGroup[];
  paid: number;
  remainingCount: number;
  remaining: number;
  total: number;
  saving: number;
  productCount: number;
};

// Tickets do not record which route they were bought for, so a ticket belongs to a route
// when its product is one of the products placed in the route's stops. Prices are the
// demo product prices (the same values the checkout charges).
export function routeCost(route: Itinerary, tickets: Ticket[]): RouteCost {
  const routeProducts = [...new Set(route.stops.flatMap(stop => stop.productIds))]
    .map(findProduct).filter((product): product is Product => !!product);
  const routeIds = new Set(routeProducts.map(product => product.id));
  const groups = new Map<string, BoughtGroup>();
  let paid = 0, saving = 0, boughtCount = 0;
  for (const ticket of tickets) {
    const product = routeIds.has(ticket.productId) ? findProduct(ticket.productId) : undefined;
    if (!product) continue;
    boughtCount += 1;
    paid += toLamports(product.price);
    saving += Math.max(0, toLamports(product.originalPrice) - toLamports(product.price));
    const group = groups.get(product.id) || { product, count: 0, used: 0 };
    group.count += 1;
    if (ticket.status === 'used') group.used += 1;
    groups.set(product.id, group);
  }
  const unbought = routeProducts.filter(product => !groups.has(product.id));
  const remaining = unbought.reduce((sum, product) => sum + toLamports(product.price), 0);
  saving += unbought.reduce((sum, product) => sum + Math.max(0, toLamports(product.originalPrice) - toLamports(product.price)), 0);
  return {
    boughtCount, boughtGroups: [...groups.values()], paid: fromLamports(paid),
    remainingCount: unbought.length, remaining: fromLamports(remaining),
    total: fromLamports(paid + remaining), saving: fromLamports(saving), productCount: routeProducts.length,
  };
}

const MAX_LINES = 3;

export function RouteCostSummary({ route, inset = false }: { route: Itinerary; inset?: boolean }) {
  const { tickets } = useBuust();
  const cost = routeCost(route, tickets);
  const headingId = `route-cost-${route.id}`;
  const className = `route-cost${inset ? ' route-cost-inset' : ' glass'}`;

  if (!cost.productCount && !cost.boughtCount) return <section className={className} aria-labelledby={headingId}>
    <div className="route-cost-head"><span className="route-cost-tag">ROUTE BUDGET</span><h2 id={headingId}>여행 예상 비용</h2></div>
    <p className="route-cost-empty"><Icon name="ticket" size={14} />아직 담은 이용권이 없어요. 일정마다 식당·카페를 추가해보세요.</p>
  </section>;

  const shown = cost.boughtGroups.slice(0, MAX_LINES);
  const hidden = cost.boughtGroups.length - shown.length;
  return <section className={className} aria-labelledby={headingId}>
    <div className="route-cost-head"><span className="route-cost-tag">ROUTE BUDGET</span><h2 id={headingId}>여행 예상 비용</h2></div>
    <dl className="route-cost-grid">
      <div className="route-cost-cell is-bought">
        <dt><Icon name="ticket" size={13} />구매한 NFT</dt>
        <dd><strong>{formatSol(cost.paid)}</strong> <small>SOL</small></dd>
        <dd className="route-cost-sub">{cost.boughtCount ? `${cost.boughtCount}장 결제 완료` : '아직 구매 전'}</dd>
      </div>
      <div className="route-cost-cell">
        <dt><Icon name="wallet" size={13} />남은 예상 비용</dt>
        <dd><strong>{formatSol(cost.remaining)}</strong> <small>SOL</small></dd>
        <dd className="route-cost-sub">{cost.remainingCount ? `이용권 ${cost.remainingCount}개 남음` : '모두 구매했어요'}</dd>
      </div>
      <div className="route-cost-total">
        <dt>예상 총 비용</dt>
        <dd><strong>{formatSol(cost.total)}</strong> <small>SOL</small></dd>
        {cost.saving > 0 && <dd className="route-cost-saving"><Icon name="sparkles" size={12} />정가 대비 {formatSol(cost.saving)} SOL 절약</dd>}
      </div>
    </dl>
    {shown.length > 0 && <ul className="route-cost-bought" aria-label="이 루트에서 구매한 이용권">
      {shown.map(({ product, count, used }, index) => <li key={product.id}>
        <span className="route-cost-merchant">{product.merchant}</span>
        <span className="route-cost-title">{product.title}</span>
        {count > 1 && <span className="route-cost-qty">×{count}</span>}
        {used === count && <span className="route-cost-chip">사용함</span>}
        {hidden > 0 && index === shown.length - 1 && <span className="route-cost-chip is-more" aria-label={`외 ${hidden}개`}>+{hidden}</span>}
      </li>)}
    </ul>}
  </section>;
}
