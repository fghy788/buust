// Demo traveller posts for the course screens. Every course reads like something a
// person wrote after following it; the facts each post mentions come from the
// course records (celebrity-courses.ts, data.ts). Reactions and names are demo data.

export type Poster = { name: string; handle: string; avatar: string; flag: string };

export const posters = {
  yuna: { name: '유나', handle: 'yuna.busan', avatar: '/assets/avatars/yuna.svg', flag: '🇰🇷' },
  haru: { name: 'Haru', handle: 'haru_trip', avatar: '/assets/avatars/haru.svg', flag: '🇯🇵' },
  minji: { name: '민지', handle: 'minji.walks', avatar: '/assets/avatars/minji.svg', flag: '🇰🇷' },
  leo: { name: 'Léo', handle: 'leo.in.korea', avatar: '/assets/avatars/leo.svg', flag: '🇫🇷' },
  soyeon: { name: '소연', handle: 'soyeon_sea', avatar: '/assets/avatars/soyeon.svg', flag: '🇰🇷' },
  jun: { name: 'Jun', handle: 'jun.surf', avatar: '/assets/avatars/jun.svg', flag: '🇺🇸' },
} satisfies Record<string, Poster>;

export type CoursePost = { poster: Poster; ago: string; text: string; quote?: string };

/** Posts keyed by course id. `quote` is the one-liner on the featured cards. */
export const coursePosts: Record<string, CoursePost> = {
  'food-gukbap-namgu': {
    poster: posters.jun, ago: '어제',
    quote: '쌍둥이냐 합천이냐 고민하다가 결국 둘 다 먹었어요 🍲',
    text: '국밥 하나 먹으러 남구까지 갔어요. 쌍둥이돼지국밥에서 점심 먹고, 부산박물관이랑 오륙도에서 소화시킨 다음 저녁은 합천국밥집 맑은 국물로. 두 집 다 가려면 점심·저녁으로 나누는 게 정답이에요.',
  },
  newjeanscode: {
    poster: posters.yuna, ago: '2시간 전',
    quote: '다대포 분수 앞에서 Attention 틀어 놓고 찍었어요 🫧',
    text: '뉴진스 코드 부산편 보고 그대로 따라가 봤어요 🫧 다대포에서 분수 올라올 때 Attention 틀어 놓고 영상 찍고, 부평깡통시장에서 간식 하나씩 들고 걷다가, 마지막은 광안리에서 포스터처럼 손동작 다르게 단체 컷! 서쪽에서 동쪽으로 가니까 동선이 깔끔했어요.',
  },
  'iu-night': {
    poster: posters.haru, ago: '5시간 전',
    quote: '〈밤편지〉 그 창가, 실제로 보니까 더 따뜻했어요 🌙',
    text: '〈밤편지〉 MV를 몇 번이나 돌려 보고 왔어요. 부산역에서 걸어갈 수 있어서 혼자 여행에도 좋아요. 나무 창살이랑 처마가 겹치는 각도를 찾는 데 한참 걸렸는데, 찾고 나니까 MV 속에 들어온 기분이었어요 🌙',
  },
  jk: {
    poster: posters.minji, ago: '어제',
    quote: '벽화 앞에서 한 장, 하늘마루에서 마을 뷰까지 💜',
    text: '감천 가면 지민·정국 벽화는 무조건이죠 💜 사람이 많아서 조금 기다렸는데 금방 차례가 와요. 하늘마루 전망대에서 마을 전체를 내려다보는 뷰가 이 코스 하이라이트. 팬이 아니어도 좋아할 코스예요.',
  },
  'skz-travellog': {
    poster: posters.leo, ago: '2일 전',
    text: '스트레이 키즈 루트 따라가 봤어요! SKZ CODE에서 멤버들이 아이엔 고향 부산을 찾은 편 보고 송도 → 부평깡통시장 → 감천 순서로 하루에 돌았어요. 시장 구경하면서 이것저것 사 먹다가 배불러서 감천 계단이 힘들었던 건 비밀 😂',
  },
  'eunji-sky': {
    poster: posters.soyeon, ago: '3일 전',
    text: '정은지 〈하늘바라기〉 듣고 송정까지 왔어요. 옛 송정역 앞에서 한 장, 해변 걷다가 한 장, 달맞이길 나무 사이로 바다 보이는 데서 또 한 장. 노래 틀어 놓고 걸으면 눈물 버튼이에요 🌤️',
  },
  busanblues: {
    poster: posters.jun, ago: '5일 전',
    text: 'BUSAN BLUES 보고 짠 동선이에요. 기장시장에서 아침 먹고 송정 바다 보고, 저녁엔 광안리에서 광안대교 야경으로 마무리. 동쪽에서 서쪽으로 오니까 해 지는 시간이 딱 맞았어요 🌉',
  },
  bts: {
    poster: posters.yuna, ago: '1주 전',
    text: '지민이 여행 영상을 남긴 다대포에서 노을 보려고 감천에서 출발했어요. 벽화 앞에서 한 장 찍고 다대포에 도착하니까 하늘이 주황색으로 물들기 시작… 시간 맞추려면 감천에서 너무 오래 있으면 안 돼요!',
  },
  blackpink: {
    poster: posters.haru, ago: '2주 전',
    text: '블랙핑크가 2017 부산원아시아페스티벌 개막 무대에 섰던 아시아드주경기장에 다녀왔어요. 그날 무대 영상 보면서 경기장 둘레를 걷고, 시민공원 잔디밭에서 쉬다 왔어요 🖤',
  },
};
