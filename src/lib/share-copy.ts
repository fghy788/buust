import type { ShareStanding } from './share-standing';

/**
 * Round 16: the share text, written in the traveller's own language so the
 * post reads naturally to friends back home. `ko` is the Korean meaning shown
 * small under the preview. Hashtags: #Buust #Busan and the home-language
 * "Busan trip" tag.
 */
export type ShareCopy = { lang: string; language: string; text: string; tags: string[]; ko: string };

const russianPlaces = (n: number) => n % 10 === 1 && n % 100 !== 11 ? 'место' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'места' : 'мест';
const englishTeam: Record<string, string> = { US: 'Team USA', AU: 'Team Australia', SG: 'Team Singapore' };

export function shareCopy({ nation, places: p, rank: r }: ShareStanding): ShareCopy {
  const flag = nation.flag;
  switch (nation.code) {
    case 'JP': return { lang: 'ja', language: '日本語', tags: ['#釜山旅行'],
      text: `日本代表として釜山で${p}か所をめぐりました${flag} いま日本は${r}位！次はあなたの番です。`,
      ko: `일본 대표로 부산 ${p}곳을 다녔어요 ${flag} 지금 일본은 ${r}위! 다음은 당신 차례예요.` };
    case 'TW': return { lang: 'zh-Hant', language: '繁體中文', tags: ['#釜山旅遊'],
      text: `我代表台灣在釜山走了${p}個地方${flag} 台灣現在排第${r}名！下一個換你來。`,
      ko: `대만 대표로 부산 ${p}곳을 걸었어요 ${flag} 대만은 지금 ${r}위! 다음은 네 차례야.` };
    case 'CN': return { lang: 'zh-Hans', language: '简体中文', tags: ['#釜山旅游'],
      text: `我代表中国在釜山走了${p}个地方${flag} 中国现在排第${r}名！下一个就是你。`,
      ko: `중국 대표로 부산 ${p}곳을 걸었어요 ${flag} 중국은 지금 ${r}위! 다음은 너야.` };
    case 'US': case 'AU': case 'SG': return { lang: 'en', language: 'English', tags: ['#BusanTravel'],
      text: `I walked ${p} spots in Busan for ${englishTeam[nation.code]} ${flag} We're #${r} right now. Your turn next!`,
      ko: `${nation.label} 팀으로 부산 ${p}곳을 걸었어요 ${flag} 지금 우리가 ${r}위예요. 다음은 당신 차례!` };
    case 'TH': return { lang: 'th', language: 'ไทย', tags: ['#เที่ยวปูซาน'],
      text: `เดินเที่ยวปูซานไปแล้ว ${p} ที่ในนามทีมไทย ${flag} ตอนนี้ไทยอยู่อันดับ ${r}! ตาคุณแล้วนะ`,
      ko: `태국 팀으로 부산 ${p}곳을 다녔어요 ${flag} 지금 태국은 ${r}위! 이제 네 차례야.` };
    case 'VN': return { lang: 'vi', language: 'Tiếng Việt', tags: ['#DuLichBusan'],
      text: `Mình đã đi ${p} địa điểm ở Busan cho đội Việt Nam ${flag} Việt Nam đang đứng hạng ${r}! Đến lượt bạn rồi.`,
      ko: `베트남 팀으로 부산 ${p}곳을 다녔어요 ${flag} 베트남은 지금 ${r}위! 이제 네 차례야.` };
    case 'FR': return { lang: 'fr', language: 'Français', tags: ['#VoyageBusan'],
      text: `J'ai parcouru ${p} lieux à Busan pour l'équipe de France ${flag} La France est ${r === 1 ? '1re' : `${r}e`} en ce moment ! À ton tour.`,
      ko: `프랑스 팀으로 부산 ${p}곳을 다녔어요 ${flag} 지금 프랑스는 ${r}위! 이제 네 차례야.` };
    case 'PT': return { lang: 'pt', language: 'Português', tags: ['#ViagemBusan'],
      text: `Visitei ${p} lugares em Busan pela equipa de Portugal ${flag} Portugal está em ${r}.º lugar agora! A seguir és tu.`,
      ko: `포르투갈 팀으로 부산 ${p}곳을 다녔어요 ${flag} 포르투갈은 지금 ${r}위! 다음은 너야.` };
    case 'KZ': return { lang: 'ru', language: 'Русский', tags: ['#ПутешествиеВПусан'],
      text: `Уже ${p} ${russianPlaces(p)} в Пусане за команду Казахстана ${flag} Сейчас Казахстан на ${r}-м месте! Теперь твоя очередь.`,
      ko: `카자흐스탄 팀으로 부산 ${p}곳 달성 ${flag} 지금 카자흐스탄은 ${r}위! 이제 네 차례야.` };
    default: return { lang: 'ko', language: '한국어', tags: ['#부산여행'],
      text: `${nation.label} 대표로 부산 ${p}곳을 다녔어요 ${flag} 지금 ${nation.label}은 ${r}위! 다음은 당신 차례예요.`,
      ko: '' };
  }
}

export const SHARE_TAGS = ['#Buust', '#Busan'];
/** Text plus hashtags, ready to post. */
export const shareText = (copy: ShareCopy) => `${copy.text}\n${[...SHARE_TAGS, ...copy.tags].join(' ')}`;

export const xIntent = (copy: ShareCopy, url: string) =>
  `https://x.com/intent/post?text=${encodeURIComponent(shareText(copy))}&url=${encodeURIComponent(url)}`;
export const threadsIntent = (copy: ShareCopy, url: string) =>
  `https://www.threads.net/intent/post?text=${encodeURIComponent(`${shareText(copy)}\n${url}`)}`;
