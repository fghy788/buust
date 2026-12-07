import { FEATURED_COURSES } from './featured-courses';
import { featuredRoute } from './place-routes';
import type { Itinerary } from './types';

/**
 * Round 16: the sample plan the travel tab shows before you have a route of
 * your own, so the first screen is never empty. It is featured course C
 * (노을 코스) told as one traveller's day. Name and wording are demo data;
 * stops, order and time come from the course record.
 */
const course = FEATURED_COURSES.find(item => item.id === 'featured-c');
const base = course ? featuredRoute(course)?.itinerary : undefined;

export const travelDemoRoute: Itinerary | undefined = base && {
  ...base,
  id: 'demo-yuki-sunset',
  title: 'Yuki의 노을 코스',
  subtitle: `${course?.area ?? ''} · ${course?.best ?? ''}`,
  author: 'Yuki',
  avatar: '/assets/avatars/haru.svg',
  nation: '🇯🇵',
  review: '송도 구름다리에서 시작해 감천 골목을 지나, 다대포 모래밭에서 해 지는 걸 보고 끝냈어요.',
  source: 'travel',
};
