import { findPlace, findProduct, formatSol } from './data';
import type { Itinerary, Product } from './types';
import type { ShareStanding } from './share-standing';

export const SHARE_PRICE_NOTE = '선택한 이용권의 데모 가격 합계예요. 교통·입장료와 할인권의 별도 식사·음료값은 포함하지 않아요.';

export function shareDetails(route: Itinerary) {
  const stops = route.stops.map(stop => ({ stop, offers: stop.productIds.map(findProduct).filter((product): product is Product => !!product) }));
  const offers = stops.flatMap(item => item.offers);
  // Count each selected occurrence, matching the itinerary's checkout total.
  const total = offers.reduce((sum, product) => sum + Math.round(product.price * 1e9), 0) / 1e9;
  return { stops, count: offers.length, total };
}

type Block = { height: number; draw: (ctx: CanvasRenderingContext2D, y: number) => void };
type PosterInput = { route: Itinerary; author: string; photo: string; mapSvg: SVGSVGElement | null; standing?: ShareStanding };
const WIDTH = 1080;
const MARGIN = 72;
const CONTENT = WIDTH - MARGIN * 2;
export const FONT = 'Pretendard, "Apple SD Gothic Neo", sans-serif';

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

export async function embeddedMap(source: SVGSVGElement | null): Promise<HTMLImageElement | null> {
  if (!source) return null;
  const clone = source.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('width', '936');
  clone.setAttribute('height', '517');
  clone.style.fontFamily = 'Arial, "Apple SD Gothic Neo", sans-serif';
  // SVG images must be embedded before the SVG is rendered into a canvas.
  await Promise.all(Array.from(clone.querySelectorAll('image')).map(async element => {
    try {
      const response = await fetch(element.getAttribute('href') || '');
      if (!response.ok) throw new Error('Missing landmark');
      const blob = await response.blob();
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      element.setAttribute('href', url);
    } catch {
      element.remove(); // Keep the route and names if a landmark image is unavailable.
    }
  }));
  const serialized = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' }));
  try { return await loadImage(url); } finally { URL.revokeObjectURL(url); }
}

export async function createSharePosters({ route, author, photo, mapSvg, standing }: PosterInput): Promise<Blob[]> {
  await Promise.all([400, 500, 600, 700].map(weight => document.fonts.load(`${weight} 30px Pretendard`)));
  const measure = document.createElement('canvas').getContext('2d');
  if (!measure) throw new Error('Canvas unavailable');
  const details = shareDetails(route);
  const cache = new Map<string, Promise<HTMLImageElement | null>>();
  const asset = (src: string) => {
    if (!cache.has(src)) cache.set(src, loadImage(src).catch(() => null));
    return cache.get(src)!;
  };
  const [logo, map, userPhoto, landmarks, flag] = await Promise.all([
    asset('/assets/brand/logo-lift.png'), embeddedMap(mapSvg), photo ? asset(photo) : null,
    Promise.all(route.stops.map(stop => asset(findPlace(stop.placeId)?.image || '/assets/landmarks/gwangalli.webp'))),
    standing?.flagSrc ? asset(standing.flagSrc) : null,
  ]);

  function text(value: string, size: number, weight: number, width: number, color = '#302837', lineHeight = size * 1.55) {
    const font = `${weight} ${size}px ${FONT}`;
    measure!.font = font;
    const lines: string[] = [];
    const fits = (candidate: string) => measure!.measureText(candidate).width <= width;
    // Wrap by words (Korean reads better with whole words, and a final "." never sits alone);
    // a word wider than the line (Japanese, Chinese) still breaks by character.
    value.split('\n').forEach(paragraph => {
      let line = '';
      for (const word of paragraph.split(/(?<= )/)) {
        if (fits(line + word.trimEnd())) { line += word; continue; }
        if (line.trim()) { lines.push(line.trimEnd()); line = ''; }
        for (const char of word) {
          if (line && !fits(line + char) && !/^[.,!?)」』、。！？]$/.test(char)) { lines.push(line); line = ''; }
          line += char;
        }
      }
      lines.push(line.trimEnd());
    });
    return {
      height: value ? lines.length * lineHeight : 0,
      draw(ctx: CanvasRenderingContext2D, x: number, y: number) {
        if (!value) return;
        ctx.font = font;
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        lines.forEach((entry, index) => ctx.fillText(entry, x, y + index * lineHeight));
      },
    };
  }
  function panel(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, fill = '#ffffffb5') {
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 32);
    ctx.fill();
    ctx.stroke();
  }

  const title = text(route.title, 51, 700, CONTENT, '#211b29', 66);
  const subtitle = text(route.subtitle, 27, 400, CONTENT, '#776784', 42);
  // Round 16: the nation line ("🇯🇵 Yuki · 일본 대표로 부산 5곳 · 일본 현재 2위") under the route meta.
  const headerHeight = 200 + title.height + (subtitle.height ? subtitle.height + 18 : 0) + 56 + (standing ? 92 : 0);
  const blocks: Block[] = [];
  if (map) blocks.push({ height: 571, draw(ctx, y) {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(MARGIN, y, CONTENT, 517, 34); ctx.clip();
    const gradient = ctx.createLinearGradient(MARGIN, y, WIDTH - MARGIN, y + 517);
    gradient.addColorStop(0, '#e8deef'); gradient.addColorStop(1, '#c0e2ed');
    ctx.fillStyle = gradient; ctx.fillRect(MARGIN, y, CONTENT, 517);
    ctx.drawImage(map!, MARGIN, y, CONTENT, 517);
    ctx.restore();
    text('랜드마크를 따라 연결한 예시 동선', 20, 400, CONTENT, '#8b7b96').draw(ctx, MARGIN + 16, y + 530);
  } });

  const note = text(details.count ? SHARE_PRICE_NOTE : '선택한 이용권이 없어요. 방문 비용은 별도예요.', 23, 400, CONTENT - 64, '#8c7b97', 35);
  blocks.push({ height: 130 + note.height + 28, draw(ctx, y) {
    panel(ctx, MARGIN, y, CONTENT, 130 + note.height, '#f4ecfae0');
    text(`선택한 이용권 ${details.count}장`, 27, 500, 420, '#7f638c').draw(ctx, MARGIN + 32, y + 30);
    const price = text(`${formatSol(details.total)} SOL`, 43, 700, 420, '#302637');
    price.draw(ctx, WIDTH - MARGIN - 32 - measure!.measureText(`${formatSol(details.total)} SOL`).width, y + 24);
    note.draw(ctx, MARGIN + 32, y + 100);
  } });

  details.stops.forEach(({ stop, offers }, index) => {
    const heading = text(stop.name, 32, 700, CONTENT - 190, '#302837', 46);
    const description = text(stop.note, 26, 400, CONTENT - 28, '#776b82', 41);
    const headingHeight = Math.max(76, heading.height + 12);
    blocks.push({ height: headingHeight + description.height + 28, draw(ctx, y) {
      if (landmarks[index]) ctx.drawImage(landmarks[index]!, MARGIN, y - 4, 72, 72);
      heading.draw(ctx, MARGIN + 88, y + 8);
      text(`${stop.minutes}분`, 24, 400, 90, '#8c7b97').draw(ctx, WIDTH - MARGIN - 80, y + 14);
      description.draw(ctx, MARGIN + 14, y + headingHeight);
    } });
    offers.forEach(product => {
      const context = text(`${stop.name} · ${product.kind}`, 22, 500, CONTENT - 320, '#9a6b9f', 34);
      const merchant = text(product.merchant, 27, 600, CONTENT - 64, '#4b3958', 42);
      const name = text(product.title, 26, 600, CONTENT - 64, '#3a2e44', 40);
      const description = text(product.description, 23, 400, CONTENT - 64, '#8a7995', 36);
      const topHeight = Math.max(context.height, 43);
      const height = 64 + topHeight + merchant.height + name.height + description.height + 24;
      blocks.push({ height: height + 24, draw(ctx, y) {
        panel(ctx, MARGIN, y, CONTENT, height);
        const x = MARGIN + 32;
        context.draw(ctx, x, y + 28);
        const price = text(`${formatSol(product.price)} SOL`, 31, 700, 240, '#392d43');
        price.draw(ctx, WIDTH - MARGIN - 32 - measure!.measureText(`${formatSol(product.price)} SOL`).width, y + 24);
        let contentY = y + 40 + topHeight;
        merchant.draw(ctx, x, contentY); contentY += merchant.height;
        name.draw(ctx, x, contentY); contentY += name.height + 12;
        description.draw(ctx, x, contentY);
      } });
    });
    blocks.push({ height: 24, draw() {} });
  });

  if (route.review) {
    const review = text(route.review, 27, 400, CONTENT - 64, '#6f587a', 43);
    blocks.push({ height: review.height + 118, draw(ctx, y) {
      panel(ctx, MARGIN, y, CONTENT, review.height + 90, '#eadcf28c');
      text('여행 후기', 23, 600, CONTENT - 64, '#a46297').draw(ctx, MARGIN + 32, y + 24);
      review.draw(ctx, MARGIN + 32, y + 62);
    } });
  }
  if (userPhoto) blocks.push({ height: 230, draw(ctx, y) {
    ctx.save(); ctx.beginPath(); ctx.roundRect(MARGIN, y, 200, 200, 28); ctx.clip();
    const scale = Math.max(200 / userPhoto.width, 200 / userPhoto.height);
    ctx.drawImage(userPhoto, MARGIN + (200 - userPhoto.width * scale) / 2, y + (200 - userPhoto.height * scale) / 2, userPhoto.width * scale, userPhoto.height * scale);
    ctx.restore();
  } });

  // Paginate long itineraries instead of clipping descriptions or exceeding mobile canvas limits.
  const pages: Block[][] = [[]];
  let used = headerHeight;
  for (const block of blocks) {
    if (used + block.height + 120 > 6400 && pages.at(-1)!.length) { pages.push([]); used = headerHeight; }
    pages.at(-1)!.push(block);
    used += block.height;
  }
  const result: Blob[] = [];
  for (const [index, page] of pages.entries()) {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = Math.max(1350, Math.ceil(headerHeight + page.reduce((sum, block) => sum + block.height, 0) + 120));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    const gradient = ctx.createLinearGradient(0, 0, WIDTH, canvas.height);
    gradient.addColorStop(0, '#faf7fc'); gradient.addColorStop(1, '#e5e4f2');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, WIDTH, canvas.height);
    if (logo) ctx.drawImage(logo, MARGIN, 50, 220, 220 * logo.naturalHeight / logo.naturalWidth);
    text('MY BUSAN JOURNEY', 22, 500, CONTENT, '#a575a5').draw(ctx, MARGIN, 152);
    title.draw(ctx, MARGIN, 200);
    let y = 200 + title.height;
    if (subtitle.height) { subtitle.draw(ctx, MARGIN, y + 12); y += subtitle.height + 18; }
    text(`${route.stops.length}곳  ·  ${route.duration}`, 23, 400, CONTENT, '#8f7c9c').draw(ctx, MARGIN, y + 12);
    if (standing) drawStanding(ctx, measure!, standing, flag, MARGIN, y + 66, CONTENT);
    y = headerHeight;
    for (const block of page) { block.draw(ctx, y); y += block.height; }
    const footer = `${author}의 부산${pages.length > 1 ? `  ·  ${index + 1}/${pages.length}` : ''}`;
    text(footer, 23, 500, CONTENT, '#9b739f').draw(ctx, MARGIN, canvas.height - 75);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG export failed');
    result.push(blob);
    canvas.width = 0; canvas.height = 0;
  }
  return result;
}

/** Round 16: the nation line as a white pill: flag, name, standing and a small 데모. */
export function drawStanding(ctx: CanvasRenderingContext2D, measure: CanvasRenderingContext2D, standing: ShareStanding, flag: HTMLImageElement | null, x: number, y: number, maxWidth: number, scale = 1) {
  const height = 68 * scale, pad = 22 * scale, flagWidth = 44 * scale, flagHeight = 33 * scale;
  const name = standing.name, line = ` · ${standing.line}`, demo = '데모';
  const nameFont = `700 ${27 * scale}px ${FONT}`, lineFont = `500 ${25 * scale}px ${FONT}`, demoFont = `500 ${18 * scale}px ${FONT}`;
  measure.font = nameFont; const nameWidth = measure.measureText(name).width;
  measure.font = lineFont; const lineWidth = measure.measureText(line).width;
  measure.font = demoFont; const demoWidth = measure.measureText(demo).width + 20 * scale;
  const width = Math.min(maxWidth, pad * 2 + flagWidth + 14 * scale + nameWidth + lineWidth + 14 * scale + demoWidth);
  ctx.save();
  ctx.fillStyle = '#ffffffe6'; ctx.strokeStyle = '#efd9ee'; ctx.lineWidth = 2 * scale;
  ctx.beginPath(); ctx.roundRect(x, y, width, height, height / 2); ctx.fill(); ctx.stroke();
  let cx = x + pad;
  const mid = y + height / 2;
  if (flag) {
    ctx.save(); ctx.beginPath(); ctx.roundRect(cx, mid - flagHeight / 2, flagWidth, flagHeight, 6 * scale); ctx.clip();
    ctx.drawImage(flag, cx, mid - flagHeight / 2, flagWidth, flagHeight); ctx.restore();
  } else {
    ctx.font = `${30 * scale}px ${FONT}`; ctx.textBaseline = 'middle'; ctx.fillText(standing.flag, cx, mid);
  }
  cx += flagWidth + 14 * scale;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.font = nameFont; ctx.fillStyle = '#3a2c46'; ctx.fillText(name, cx, mid); cx += nameWidth;
  ctx.font = lineFont; ctx.fillStyle = '#7d5f8c'; ctx.fillText(line, cx, mid, Math.max(0, x + width - pad - demoWidth - 14 * scale - cx)); cx = x + width - pad - demoWidth;
  ctx.fillStyle = '#f6e6f2'; ctx.beginPath(); ctx.roundRect(cx, mid - 15 * scale, demoWidth, 30 * scale, 15 * scale); ctx.fill();
  ctx.font = demoFont; ctx.fillStyle = '#a3678f'; ctx.textAlign = 'center'; ctx.fillText(demo, cx + demoWidth / 2, mid + 1);
  ctx.restore();
}
