/**
 * Round 16: posts by travellers from abroad, written in their own language the
 * way they would post them on Instagram, Threads or X. `ko` is the Korean
 * meaning behind 「번역 보기」. Facts in each post come from the course and
 * route records (celebrity-courses.ts, featured-courses.ts, data.ts); names,
 * handles, likes and times are demo data. No celebrity photos: every image is
 * a place photo.
 */
export type UgcPlatform = 'Instagram' | 'Threads' | 'X';
export type UgcAuthor = { name: string; handle: string; nation: string; avatar: string };
export type UgcPost = {
  id: string;
  platform: UgcPlatform;
  author: UgcAuthor;
  /** BCP 47 tag of the original text. */
  lang: string;
  text: string;
  ko: string;
  likes: number;
  ago: string;
  image?: string;
  place?: string;
  /** Where tapping the post goes. */
  href?: string;
};

const avatar = (name: 'yuna' | 'haru' | 'minji' | 'leo' | 'soyeon' | 'jun') => `/assets/avatars/${name}.svg`;
const place = (file: string) => `/assets/photos/places/${file}`;
const who = (name: string, handle: string, nation: string, face: Parameters<typeof avatar>[0]): UgcAuthor => ({ name, handle, nation, avatar: avatar(face) });

/** Posts about the course screen's courses, keyed by course id. */
export const courseUgc: Record<string, UgcPost> = {
  'food-gukbap-namgu': { id: 'ugc-gukbap', platform: 'Threads', author: who('Mei', 'mei.tw.eats', 'TW', 'yuna'), lang: 'zh-Hant', likes: 2140, ago: '어제',
    text: '雙胞胎豬肉湯飯跟陜川湯飯猶豫半天，最後兩家都吃了🍲 中午一家、晚上一家剛剛好，中間去五六島散步消化。',
    ko: '쌍둥이돼지국밥이랑 합천국밥 사이에서 한참 고민하다 결국 둘 다 먹었어요 🍲 점심 한 집, 저녁 한 집이 딱 좋고, 중간에 오륙도 산책하며 소화시켰어요.' },
  newjeanscode: { id: 'ugc-newjeans', platform: 'Instagram', author: who('Rin', 'rin.busan.log', 'JP', 'haru'), lang: 'ja', likes: 4820, ago: '2시간 전',
    text: '多大浦の噴水の前でAttention流して動画撮った🫧 富平カントン市場で買い食いして、最後は広安里で手のポーズばらばらの集合写真！西から東に回ると動線きれい。',
    ko: '다대포 분수 앞에서 Attention 틀어 놓고 영상 찍었어요 🫧 부평깡통시장에서 군것질하고, 마지막은 광안리에서 손 포즈 제각각 단체 사진! 서쪽에서 동쪽으로 돌면 동선이 깔끔해요.' },
  'iu-night': { id: 'ugc-iu', platform: 'X', author: who('Emma', 'emma.eats.asia', 'US', 'minji'), lang: 'en', likes: 3310, ago: '5시간 전',
    text: 'Found the window from IU’s Through the Night MV 🌙 Walkable from Busan Station and so quiet. Took ages to get the angle right. Worth it.',
    ko: '아이유 〈밤편지〉 MV 속 그 창가를 찾았어요 🌙 부산역에서 걸어갈 수 있고 정말 조용해요. 각도 맞추는 데 한참 걸렸지만 그럴 만했어요.' },
  jk: { id: 'ugc-jk', platform: 'Instagram', author: who('Ploy', 'ploy.wanders', 'TH', 'soyeon'), lang: 'th', likes: 2960, ago: '어제',
    text: 'ถ่ายรูปกับภาพวาดจีมินและจองกุกที่หมู่บ้านคัมชอนแล้ว 💜 คนเยอะนิดหน่อยแต่รอไม่นาน วิวหมู่บ้านจากจุดชมวิวข้างบนสวยมาก',
    ko: '감천마을 지민·정국 벽화 앞에서 사진 찍었어요 💜 사람이 조금 많았지만 오래 기다리진 않았어요. 위쪽 전망대에서 보는 마을 뷰가 정말 예뻐요.' },
  'skz-travellog': { id: 'ugc-skz', platform: 'Threads', author: who('Trang', 'trang.kpop.trip', 'VN', 'minji'), lang: 'vi', likes: 1870, ago: '2일 전',
    text: 'Đi theo lộ trình của Stray Kids: Songdo → chợ Bupyeong → làng Gamcheon trong một ngày. Ăn vặt ở chợ no quá nên leo dốc Gamcheon hơi mệt 😂',
    ko: '스트레이 키즈 루트대로 송도 → 부평시장 → 감천마을을 하루에 돌았어요. 시장에서 군것질하다 너무 배불러서 감천 언덕 오르기가 좀 힘들었어요 😂' },
  'eunji-sky': { id: 'ugc-eunji', platform: 'Instagram', author: who('Xiaolin', 'xiaolin.go', 'CN', 'yuna'), lang: 'zh-Hans', likes: 1540, ago: '3일 전',
    text: '听着郑恩地的《Hopefully Sky》来到松亭🌤️ 旧松亭站前拍一张，海边拍一张，迎月路树间看海再拍一张。边听边走，真的会哭。',
    ko: '정은지 〈하늘바라기〉 들으며 송정에 왔어요 🌤️ 옛 송정역 앞에서 한 장, 해변에서 한 장, 달맞이길 나무 사이로 바다 보며 또 한 장. 들으면서 걸으면 정말 눈물 나요.' },
  busanblues: { id: 'ugc-blues', platform: 'X', author: who('Jack', 'jack.downunder', 'AU', 'jun'), lang: 'en', likes: 2230, ago: '5일 전',
    text: 'Did the BUSAN BLUES route: breakfast at Gijang market, Songjeong beach, then Gwangan Bridge lit up at night 🌉 Going east to west lines up with sunset.',
    ko: 'BUSAN BLUES 루트로 다녔어요. 기장시장에서 아침, 송정 바다, 밤엔 불 켜진 광안대교 🌉 동쪽에서 서쪽으로 가면 해 지는 시간과 딱 맞아요.' },
  bts: { id: 'ugc-bts', platform: 'Instagram', author: who('Inês', 'ines.viaja', 'PT', 'soyeon'), lang: 'pt', likes: 3670, ago: '1주 전',
    text: 'Saí de Gamcheon para apanhar o pôr do sol em Dadaepo, onde o Jimin gravou o vlog 🧡 Não fiquem muito tempo em Gamcheon se quiserem chegar a horas!',
    ko: '지민이 브이로그를 찍은 다대포 노을을 보려고 감천에서 출발했어요 🧡 시간 맞추려면 감천에서 너무 오래 있으면 안 돼요!' },
  blackpink: { id: 'ugc-blackpink', platform: 'Threads', author: who('Aru', 'aru.kz.trip', 'KZ', 'minji'), lang: 'ru', likes: 2050, ago: '2주 전',
    text: 'Сходила на стадион Асиад, где BLACKPINK выступали на открытии фестиваля в 2017 году 🖤 Пересмотрела то выступление и отдохнула на газоне в Гражданском парке.',
    ko: '블랙핑크가 2017년 페스티벌 개막 무대에 섰던 아시아드주경기장에 다녀왔어요 🖤 그 무대 영상을 다시 보고 시민공원 잔디밭에서 쉬었어요.' },
};

/** Traveller route posts on the travel tab, keyed by route id (data.ts travelRoutes). */
export const travelUgc: Record<string, UgcPost> = {
  'yuna-gwangalli': { id: 'ugc-t-rachel', platform: 'Instagram', author: who('Rachel', 'rachel.sg.trips', 'SG', 'yuna'), lang: 'en', likes: 1460, ago: '어제',
    text: 'Did the NewJeans poster shot at Gwangalli with my friend, then walked to Millak just in time for sunset 🌅 Leave an hour before the sun goes down!',
    ko: '친구랑 광안리에서 뉴진스 포스터 컷을 찍고, 민락까지 걸었더니 딱 노을 시간이었어요 🌅 해 지기 한 시간 전에 출발하세요!' },
  'haru-haeundae': { id: 'ugc-t-haru', platform: 'X', author: who('Haru', 'haru_trip', 'JP', 'haru'), lang: 'ja', likes: 2210, ago: '2일 전',
    text: 'BUSAN BLUES観て、東京からひとりで来た。朝の海雲台はほぼ貸切、松亭ではサーファー眺めながらコーヒー☕ この時間がいちばん残ってる。',
    ko: 'BUSAN BLUES 보고 도쿄에서 혼자 왔어요. 아침 해운대는 거의 전세 낸 듯했고, 송정에서는 서퍼 보면서 커피 ☕ 이 시간이 제일 기억에 남아요.' },
  'minji-gamcheon': { id: 'ugc-t-mia', platform: 'Threads', author: who('Mia', 'mia.zou.travel', 'CN', 'minji'), lang: 'zh-Hans', likes: 1780, ago: '3일 전',
    text: '看完SKZ CODE釜山篇，直奔甘川文化村！想着成员们走过的小巷，爬楼梯都开心。最后在釜山塔收尾，记得穿舒服的鞋👟',
    ko: 'SKZ CODE 부산편 보고 감천문화마을로 직행! 멤버들이 걸은 골목이라 생각하니 계단 오르는 것도 즐거웠어요. 마지막은 부산타워, 편한 신발 꼭 신으세요 👟' },
  'leo-nampo': { id: 'ugc-t-leo', platform: 'Threads', author: who('Léo', 'leo.in.korea', 'FR', 'leo'), lang: 'fr', likes: 980, ago: '4일 전',
    text: 'J’ai cherché les empreintes des acteurs sur la place BIFF, puis je suis monté à la tour de Busan pour voir le port s’allumer 🎬 Parfait en fin d’après-midi.',
    ko: 'BIFF 광장에서 배우들 손도장을 찾고, 부산타워에 올라가 항구에 불이 켜지는 걸 봤어요 🎬 늦은 오후에 딱이에요.' },
  'soyeon-gijang': { id: 'ugc-t-linh', platform: 'Instagram', author: who('Linh', 'linh.trip', 'VN', 'soyeon'), lang: 'vi', likes: 1320, ago: '5일 전',
    text: 'Đưa mẹ đi Gijang một đêm nhân sinh nhật mẹ 🌊 Mẹ bảo con đường ven biển trước khách sạn là đẹp nhất. Sáng hôm sau ghé Songjeong là vừa.',
    ko: '엄마 생신 기념으로 기장에서 1박 했어요 🌊 엄마가 숙소 앞 해안길이 제일 좋았대요. 다음 날 아침 송정까지 들르면 딱 좋아요.' },
  'jun-songjeong': { id: 'ugc-t-jun', platform: 'X', author: who('Jun', 'jun.surf', 'US', 'jun'), lang: 'en', likes: 1650, ago: '1주 전',
    text: 'Came for the Songjeong beach from Eunji’s Hopefully Sky MV 🎧 Calm in the morning, Haeundae buzzing at night. Two beaches, two moods.',
    ko: '정은지 〈하늘바라기〉 MV 속 송정 바다가 궁금해서 왔어요 🎧 아침엔 잔잔하고, 밤 해운대는 북적북적. 바다 두 곳, 분위기 두 가지.' },
};

/** 「지금 SNS에 올라온 부산」: the latest posts, many languages, linked to the A~E courses. */
export const snsFeed: UgcPost[] = [
  { id: 'ugc-f-chen', platform: 'Instagram', author: who('Chen', 'chen.night.walk', 'CN', 'jun'), lang: 'zh-Hans', likes: 5120, ago: '12분 전',
    image: place('gwangalli.jpg'), place: '광안리', href: '/?course=featured-a',
    text: '广安大桥的灯一亮，整片海都安静下来了✨ 夜景真的绝，坐在民乐水边公园看最舒服。',
    ko: '광안대교 불이 켜지니까 바다 전체가 고요해졌어요 ✨ 야경 정말 최고예요. 민락수변공원에 앉아서 보는 게 제일 편해요.' },
  { id: 'ugc-f-camille', platform: 'Instagram', author: who('Camille', 'camille.voyage', 'FR', 'yuna'), lang: 'fr', likes: 1980, ago: '35분 전',
    image: place('huinnyeoul.webp'), place: '흰여울문화마을', href: '/?course=featured-b',
    text: 'Huinnyeoul, un petit village blanc suspendu au-dessus de la mer 🤍 Santorin version Busan, avec le vent en plus.',
    ko: '흰여울, 바다 위에 걸린 작은 하얀 마을 🤍 바람까지 더한 부산판 산토리니예요.' },
  { id: 'ugc-f-minh', platform: 'Threads', author: who('Minh', 'minh.dulich', 'VN', 'leo'), lang: 'vi', likes: 1320, ago: '1시간 전',
    image: place('songdobridge.webp'), place: '송도', href: '/?course=featured-c',
    text: 'Chiều nay đi bộ trên cầu biển Songdo, gió biển mát rượi 🌊 Ai tới Busan nhớ ghé nha!',
    ko: '오늘 오후 송도 바다 위 다리를 걸었는데 바닷바람이 정말 시원해요 🌊 부산 오면 꼭 들러요!' },
  { id: 'ugc-f-chloe', platform: 'X', author: who('Chloe', 'chloe.chases.sun', 'AU', 'soyeon'), lang: 'en', likes: 2410, ago: '2시간 전',
    image: place('orangdae.webp'), place: '오랑대', href: '/?course=featured-d',
    text: 'Alarm at 5am for sunrise at Orangdae. Zero regrets ☀️ Haedong Yonggungsa is just down the road, go straight after.',
    ko: '오랑대 해돋이 보려고 새벽 5시 알람. 후회 하나도 없어요 ☀️ 해동용궁사가 바로 근처라 끝나고 곧장 가세요.' },
  { id: 'ugc-f-tiago', platform: 'Instagram', author: who('Tiago', 'tiago.pedala', 'PT', 'jun'), lang: 'pt', likes: 860, ago: '3시간 전',
    image: place('samnak.webp'), place: '삼락생태공원', href: '/?course=featured-e',
    text: 'Pedalar ao longo do rio Nakdong, entre os juncos de Samnak 🌾 Busan também tem este lado verde e calmo.',
    ko: '낙동강을 따라 삼락 갈대숲 사이로 자전거를 탔어요 🌾 부산에는 이렇게 초록빛의 조용한 모습도 있어요.' },
  { id: 'ugc-f-weiling', platform: 'Instagram', author: who('Wei Ling', 'weiling.eats', 'SG', 'minji'), lang: 'en', likes: 3080, ago: '4시간 전',
    image: place('dadaepo.jpg'), place: '다대포', href: '/?course=featured-c',
    text: 'Dadaepo sunset hits different 🧡 The whole beach turns pink and the tide flats glow. Come an hour early.',
    ko: '다대포 노을은 차원이 달라요 🧡 해변 전체가 분홍빛으로 물들고 갯벌이 반짝여요. 한 시간 일찍 오세요.' },
  { id: 'ugc-f-dana', platform: 'Threads', author: who('Dana', 'dana.trips', 'KZ', 'yuna'), lang: 'ru', likes: 740, ago: '5시간 전',
    image: place('bupyeong.jpg'), place: '부평깡통시장', href: '/courses/newjeanscode',
    text: 'Пусан не только про пляжи. Вечерний рынок Пупхён: лучшая уличная еда за всю поездку 🍢',
    ko: '부산은 해변만 있는 게 아니에요. 저녁 부평깡통시장이 이번 여행 최고의 길거리 음식이었어요 🍢' },
  { id: 'ugc-f-yuting', platform: 'Threads', author: who('Yu-ting', 'yuting.walks', 'TW', 'soyeon'), lang: 'zh-Hant', likes: 1650, ago: '6시간 전',
    image: place('gamcheon.jpg'), place: '감천문화마을', href: '/?course=featured-c',
    text: '甘川文化村每個轉角都好好拍🎨 樓梯很多，鞋子一定要穿好走的！',
    ko: '감천문화마을은 골목마다 사진이 잘 나와요 🎨 계단이 많으니 신발은 꼭 편한 걸로!' },
  { id: 'ugc-f-sora', platform: 'X', author: who('Sora', 'sora.umibe', 'JP', 'haru'), lang: 'ja', likes: 2280, ago: '7시간 전',
    image: place('taejongdae.webp'), place: '태종대', href: '/?course=featured-b',
    text: '太宗台の灯台まで歩いた🌊 崖の上から見る海、想像以上に青かった。帰りはヒンヨウル文化村に寄り道。',
    ko: '태종대 등대까지 걸었어요 🌊 절벽 위에서 보는 바다가 상상 이상으로 파랬어요. 돌아오는 길엔 흰여울문화마을에 들렀어요.' },
];

/** Product page 「여행자의 한마디」: one post per kind of voucher, in the traveller's own language. */
export const productUgc: Record<'hotel' | 'cafe' | 'food', UgcPost> = {
  hotel: { id: 'ugc-p-emily', platform: 'Instagram', author: who('Emily', 'emily.slowtravel', 'AU', 'soyeon'), lang: 'en', likes: 1240, ago: '어제',
    text: 'Woke up to the sea right outside the window 🌊 Slow morning, no plans. Already want one more night in Busan.',
    ko: '창밖 바로 앞 바다를 보며 일어났어요 🌊 계획 없는 느긋한 아침. 벌써 부산에서 하룻밤 더 있고 싶어요.' },
  cafe: { id: 'ugc-p-wei', platform: 'Threads', author: who('Wei', 'wei.coffee.walk', 'TW', 'minji'), lang: 'zh-Hant', likes: 860, ago: '2일 전',
    text: '散步走累了就進來坐一下，窗邊的位子好舒服☕ 排進行程裡超方便！',
    ko: '산책하다 지쳐서 잠깐 들어왔는데 창가 자리가 정말 편했어요 ☕ 일정에 넣어 두니 찾아가기 엄청 편해요!' },
  food: { id: 'ugc-p-aoi', platform: 'Instagram', author: who('Aoi', 'aoi.busan.gohan', 'JP', 'haru'), lang: 'ja', likes: 1530, ago: '3일 전',
    text: '釜山に来たら絶対食べたかったごはん！散歩のあとだから余計おいしい〜本当に幸せ😋',
    ko: '부산 오면 꼭 먹고 싶었던 밥! 산책 뒤라 더 맛있어요~ 정말 행복해요 😋' },
};

/** 4,820 → "4.8천", 860 → "860". */
export const formatLikes = (value: number) => value >= 1000 ? `${(value / 1000).toFixed(1).replace(/\.0$/, '')}천` : String(value);
