/**
 * Round 12: the few courses most Busan trips follow, drawn on the home map as
 * dashed lines (추천 코스 A~D) instead of a web of every place. The stops are
 * real map places; the list is a demo pick, easy to swap.
 */
export type FeaturedCourse = {
  id: string;
  letter: string;
  title: string;
  /** Short line under the title on the place card. */
  theme: string;
  hours: number;
  image: string;
  /** Map place ids, in walking order. */
  stops: string[];
  /** Where the name tag sits on the map (map x/y), clear of the landmark art. */
  tag: { x: number; y: number };
};

export const FEATURED_COURSES: FeaturedCourse[] = [
  { id: 'featured-a', letter: 'A', title: '해운대·광안리', theme: '바다 산책', hours: 4, image: '/assets/photos/places/gwangalli.jpg',
    stops: ['haeundae', 'vb-place-2274', 'minrak', 'gwangalli', 'vb-place-278'], tag: { x: 466, y: 340 } },
  { id: 'featured-b', letter: 'B', title: '원도심·영도', theme: '시장과 골목, 바다 마을', hours: 5, image: '/assets/photos/places/nampo.jpg',
    stops: ['station', 'yongdusan', 'nampo', 'vb-place-369', 'vb-place-255', 'vb-place-258'], tag: { x: 330, y: 528 } },
  { id: 'featured-c', letter: 'C', title: '감천·다대포', theme: '노을 드라이브', hours: 5, image: '/assets/photos/places/dadaepo.jpg',
    stops: ['vb-place-833', 'gamcheon', 'vb-place-333', 'dadaepo'], tag: { x: 132, y: 532 } },
  { id: 'featured-d', letter: 'D', title: '기장 바다', theme: '절벽 위 절과 해변', hours: 4, image: '/assets/photos/places/gijang.jpg',
    stops: ['gijangmarket', 'vb-place-290', 'gijang', 'songjeong'], tag: { x: 515, y: 166 } },
];

export const featuredCourse = (id: string) => FEATURED_COURSES.find(course => course.id === id);
