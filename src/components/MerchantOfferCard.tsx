'use client';

import { useId, useState } from 'react';
import type { Product } from '@/lib/types';
import { formatStopDistance } from '@/lib/itinerary-distance';
import { Icon } from './Icon';
import './merchant-offer-card.css';

export type MerchantOfferCardProps = {
  offers: Product[];
  distance?: { originName: string; kilometres: number | null };
  onAdd?: (product: Product) => void;
  onBuy: (product: Product) => void;
  onDetails?: () => void;
  addedIds?: string[];
  addLabel?: string;
  compact?: boolean;
};

const sol = (value: number) => value.toFixed(3);
const categoryLabels = { restaurant: '식당', cafe: '카페', hotel: '호텔' };
const separateCosts = { restaurant: '식사 비용', cafe: '음료·디저트 비용', hotel: '숙박 비용' };

export function MerchantOfferCard({
  offers,
  distance,
  onAdd,
  onBuy,
  onDetails,
  addedIds = [],
  addLabel = '일정 담기',
  compact = false,
}: MerchantOfferCardProps) {
  const [selectedId, setSelectedId] = useState(offers[0]?.id);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const headingId = useId();
  const selected = offers.find(offer => offer.id === selectedId) || offers[0];

  if (!selected) return null;

  const added = addedIds.includes(selected.id);
  const isDiscount = selected.kind === '할인권';
  const hasOriginalPrice = selected.originalPrice > selected.price;
  const categoryIcon = selected.category === 'cafe' ? 'coffee' : selected.category === 'hotel' ? 'hotel' : 'food';

  return (
    <article className={`merchant-offer-card${compact ? ' mo-compact' : ''}`} aria-labelledby={headingId}>
      <header className="mo-heading">
        <figure className="mo-photo">
          {selected.image && failedImage !== selected.image ? (
            <img
              src={selected.image}
              alt={selected.merchant}
              loading="lazy"
              onError={() => setFailedImage(selected.image)}
            />
          ) : <span className="mo-photo-fallback"><Icon name={categoryIcon} size={27} /></span>}
        </figure>
        <div className="mo-heading-copy">
          <p className="mo-category">{categoryLabels[selected.category]}{selected.district && ` · ${selected.district}`}</p>
          <h3 id={headingId}>{selected.merchant}</h3>
          {distance && <p className={`mo-distance${distance.kilometres == null ? ' mo-distance-unknown' : ''}`}>
            <Icon name="pin" size={12} />
            <span>{distance.originName && `${distance.originName} 기준 · `}{formatStopDistance(distance.kilometres)}</span>
          </p>}
          {onDetails && <button type="button" className="mo-details" onClick={onDetails} aria-label={`${selected.merchant} 매장 정보 보기`}>
            매장 정보<Icon name="chevron-right" size={13} />
          </button>}
        </div>
      </header>
      {selected.imageCaption && <p className="mo-image-note">{selected.imageCaption}</p>}

      <div className="mo-options" role="group" aria-label={`${selected.merchant} 이용권 선택`}>
        {offers.map(offer => {
          const repeatedKind = offers.filter(item => item.kind === offer.kind).length > 1;
          return <button
            key={offer.id}
            type="button"
            className={selected.id === offer.id ? 'mo-option mo-selected' : 'mo-option'}
            aria-pressed={selected.id === offer.id}
            aria-label={`${offer.kind} · ${offer.title}`}
            onClick={() => setSelectedId(offer.id)}
          >
            {offer.kind}{repeatedKind && <span>{offer.title}</span>}
          </button>;
        })}
      </div>

      <div className="mo-selection" aria-live="polite" aria-atomic="true">
        <p className="mo-product-name">{selected.title}</p>
        <div className="mo-price-row">
          <strong aria-label={`${selected.kind} 가격 ${sol(selected.price)} SOL`}>{sol(selected.price)} <span>SOL</span></strong>
          {hasOriginalPrice && <del aria-label={`정상 가격 ${sol(selected.originalPrice)} SOL`}>{sol(selected.originalPrice)} SOL</del>}
        </div>
        {selected.benefit && <p className="mo-benefit"><Icon name="ticket" size={13} /><span>{selected.benefit}</span></p>}
        {isDiscount && <p className="mo-discount-note">할인권 가격이며, {separateCosts[selected.category]}은 별도예요.</p>}
      </div>

      <div className="mo-actions">
        {onAdd && <button
          type="button"
          className={`mo-action mo-add${added ? ' mo-added' : ''}`}
          disabled={added}
          onClick={() => onAdd(selected)}
          aria-label={`${selected.title} ${added ? '담김' : addLabel}`}
        >
          <Icon name={added ? 'check' : 'plus'} size={16} />{added ? '담김' : addLabel}
        </button>}
        <button type="button" className="mo-action mo-buy" onClick={() => onBuy(selected)} aria-label={`${selected.title} 바로 구매`}>
          바로 구매<Icon name="arrow-right" size={16} />
        </button>
      </div>
      {selected.demo !== false && <p className="mo-demo-note">데모 가격 · 실제 결제는 진행되지 않아요</p>}
    </article>
  );
}
