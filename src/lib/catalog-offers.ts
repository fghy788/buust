import { restaurants, type Restaurant } from './catalog';
import type { Product } from './types';

// Presentation fixtures only. Official restaurant facts never supply these prices or discounts.
export function foodArtCategory(record: Restaurant) {
  const text = `${record.menu} ${record.tags.join(' ')}`;
  if (record.category === 'cafe') return 'cafe';
  if (/밀면|국수|냉면|소바|우동|라멘/.test(text)) return 'milmyeon';
  if (/국밥|곰탕|설렁탕|삼계탕|복국|대구탕|찌개|전골/.test(text)) return 'soup';
  if (/해산물|회|해물|장어|조개|생선|초밥|참치|게장/.test(text)) return 'seafood';
  if (/갈비|고기|삼겹|한우|돼지|닭|스테이크|오리|야키토리/.test(text)) return 'grill';
  return 'snack';
}

export function restaurantImage(record: Restaurant) {
  return record.photo ? { src: record.photo, caption: '' }
    : { src: `/assets/food-demo/${foodArtCategory(record)}.svg`, caption: '메뉴 일러스트 · 매장 실사진 아님' };
}

export function withCatalogOffers(existing: Product[]): Product[] {
  const linked = existing.map(product => {
    const record = restaurants.find(item => item.demoProductIds.includes(product.id));
    return record ? { ...product, catalogId: record.id, demo: true } : product;
  });
  const additions: Product[] = [];
  for (const record of restaurants) {
    const current = linked.filter(product => product.catalogId === record.id);
    const image = restaurantImage(record);
    const category = foodArtCategory(record);
    const mealPrice = ({ milmyeon: .060, soup: .068, seafood: .120, grill: .140, snack: .040, cafe: .030 })[category];
    const representative = record.menu.split(/\s*[·,]\s*/)[0]?.trim().slice(0, 38);
    const shared = { merchant: record.name, category: record.category, district: record.district, image: image.src,
      imageCaption: image.caption, rating: 0, catalogId: record.id, demo: true };
    const mealKind = record.category === 'cafe' ? '음료권' : '식사권';
    if (!current.some(product => product.kind === mealKind)) additions.push({
      ...shared, id: `demo-${record.id}-meal`, kind: mealKind,
      title: `${representative || (record.category === 'cafe' ? '카페 메뉴' : '한 끼 식사')} 이용권`,
      price: mealPrice, originalPrice: Math.round(mealPrice / .8 * 1000) / 1000,
      benefit: '선택 메뉴 1인 이용 · 데모',
      description: `${record.name}의 메뉴 이용을 체험하는 데모 ${mealKind}입니다. 표시 금액과 교환 조건은 시연용이며 실제 매장 가격·제휴·판매 조건이 아닙니다.`,
    });
    if (!current.some(product => product.kind === '할인권')) additions.push({
      ...shared, id: `demo-${record.id}-discount`, kind: '할인권', title: `${record.category === 'cafe' ? '카페 메뉴' : '식사 금액'} 15% 할인권`,
      price: .010, originalPrice: .010, benefit: '매장 결제 금액 15% 할인 · 식사·음료값 별도',
      description: `${record.name}에서 결제할 때 사용하는 설정의 데모 할인권입니다. 0.010 SOL은 할인권 자체의 예시 가격이고 식사·음료값은 포함하지 않습니다. 식사권·음료권과 중복 할인되지 않으며 실제 제휴나 할인을 제공하지 않습니다.`,
    });
  }
  return [...linked, ...additions];
}
