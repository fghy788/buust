// Illustrated landmark art for public catalogue records (VisitBusan ids).
// The art files were added with the brand assets; linking them here turns the
// record into a featured 3D landmark on the map, in the shop and in travel.
// Each mapping was checked against the drawing. Records without a clear match
// (국제시장, 자갈치시장 are not in the catalogue) stay as photos.
const art: Record<string, string> = {
  'vb-place-258': 'taejongdae',   // 태종대 유원지 · 영도구
  'vb-place-255': 'huinnyeoul',   // 흰여울문화마을 · 영도구
  'vb-place-257': 'maritime',     // 국립해양박물관 · 영도구
  'vb-place-527': 'sajik',        // 사직야구장 · 동래구
  'vb-place-409': 'dongnaefort',  // 동래읍성 · 동래구
  'vb-place-402': 'beomeosa',     // 범어사 · 금정구
  'vb-place-2612': 'hoedong',     // 회동수원지 둘레길 · 금정구
  'vb-place-420': 'bexco',        // 벡스코 · 해운대구
  'vb-place-421': 'cinemacenter', // 영화의 전당 · 해운대구
  'vb-place-278': 'oryukdo',      // 오륙도 · 남구
  'vb-place-276': 'busanmuseum',  // 부산박물관 · 남구
  'vb-place-372': 'f1963',        // F1963 · 수영구
  'vb-place-290': 'orangdae',     // 오랑대공원 · 기장군
  'vb-place-260': 'ahopsan',      // 아홉산 숲 · 기장군
  'vb-place-272': 'bosubooks',    // 보수동책방골목 · 중구
  'vb-place-833': 'songdobridge', // 송도용궁구름다리 · 서구
  'vb-place-333': 'jangnim',      // 장림포구 (부네치아) · 사하구
  'vb-place-1329': 'seomyeon',    // 전포공구길 · 부산진구
  // West Busan had no illustrated landmark; these give each district one.
  'vb-place-325': 'samnak',       // 삼락생태공원 · 사상구
  'vb-place-1674': 'maekdo',      // 맥도생태공원 · 강서구
  'vb-place-1673': 'daejeo',      // 대저생태공원 · 강서구
  'vb-place-457': 'hwamyeongarb', // 화명수목원 · 북구
};

export function catalogLandmarkArt(catalogId: string): string | undefined {
  const name = art[catalogId];
  return name ? `/assets/landmarks/${name}.webp` : undefined;
}
