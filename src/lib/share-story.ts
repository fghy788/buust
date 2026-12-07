import { findPlace } from './data';
import { drawStanding, embeddedMap, FONT, loadImage } from './share-poster';
import type { ShareCopy } from './share-copy';
import type { ShareStanding } from './share-standing';
import type { Itinerary } from './types';

/**
 * Round 16: a 9:16 (1080x1920) story image for Instagram. The top 220px and
 * the bottom 260px stay quiet because Instagram draws its own bars there.
 */
const W = 1080, H = 1920, M = 84, C = W - M * 2;

type StoryInput = { route: Itinerary; standing: ShareStanding; copy: ShareCopy; mapSvg: SVGSVGElement | null };

export async function createStoryImage({ route, standing, copy, mapSvg }: StoryInput): Promise<Blob> {
  await Promise.all([400, 500, 600, 700].map(weight => document.fonts.load(`${weight} 30px Pretendard`)));
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const safe = (src: string) => loadImage(src).catch(() => null);
  const stops = route.stops.slice(0, 8);
  const [logo, map, flag, cover, thumbs] = await Promise.all([
    safe('/assets/brand/logo-lift.png'), embeddedMap(mapSvg).catch(() => null), standing.flagSrc ? safe(standing.flagSrc) : null,
    route.image ? safe(route.image) : null,
    Promise.all(stops.map(stop => safe(findPlace(stop.placeId)?.image || '/assets/landmarks/gwangalli.webp'))),
  ]);

  const background = ctx.createLinearGradient(0, 0, W, H);
  background.addColorStop(0, '#fbf6fd'); background.addColorStop(.55, '#ece5f6'); background.addColorStop(1, '#f9e2ee');
  ctx.fillStyle = background; ctx.fillRect(0, 0, W, H);
  for (const [x, y, r, color] of [[900, 260, 420, '#f6c8df66'], [120, 1500, 520, '#cdbdf266'], [980, 1700, 360, '#f8d9e877']] as const) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, color); glow.addColorStop(1, '#ffffff00');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  }

  function lines(value: string, size: number, weight: number, width: number, max: number) {
    ctx!.font = `${weight} ${size}px ${FONT}`;
    const out: string[] = [];
    let line = '';
    for (const char of value) {
      if (char === '\n') { out.push(line); line = ''; continue; }
      if (line && ctx!.measureText(line + char).width > width) { out.push(line); line = ''; }
      line += char;
    }
    if (line) out.push(line);
    if (out.length > max) { out.length = max; out[max - 1] = `${out[max - 1].slice(0, -1)}…`; }
    return out;
  }
  function write(value: string[], x: number, y: number, size: number, weight: number, color: string, gap = size * 1.4) {
    ctx!.font = `${weight} ${size}px ${FONT}`; ctx!.fillStyle = color; ctx!.textAlign = 'left'; ctx!.textBaseline = 'top';
    value.forEach((line, index) => ctx!.fillText(line, x, y + index * gap));
    return value.length * gap;
  }
  function glass(x: number, y: number, w: number, h: number, r = 40, fill = '#ffffffb8') {
    ctx!.save(); ctx!.shadowColor = '#9b7bb233'; ctx!.shadowBlur = 40; ctx!.shadowOffsetY = 12;
    ctx!.fillStyle = fill; ctx!.beginPath(); ctx!.roundRect(x, y, w, h, r); ctx!.fill(); ctx!.restore();
    ctx!.strokeStyle = '#ffffff'; ctx!.lineWidth = 3; ctx!.beginPath(); ctx!.roundRect(x, y, w, h, r); ctx!.stroke();
  }

  let y = 228;
  if (logo) ctx.drawImage(logo, M, y, 190, 190 * logo.naturalHeight / logo.naturalWidth);
  write(['MY BUSAN JOURNEY'], M, y + 92, 24, 600, '#a575a5');
  y += 140;
  const title = lines(route.title, 64, 700, C, 2);
  y += write(title, M, y, 64, 700, '#211b29', 80);
  write([`${route.stops.length}곳  ·  ${route.duration}`], M, y + 6, 28, 500, '#8f7c9c');
  y += 64;
  drawStanding(ctx, ctx, standing, flag, M, y, C, 1.12);
  y += 104;

  // The walked route: the map from the share screen, or the route photo.
  const mapHeight = title.length > 1 ? 400 : 470;
  glass(M, y, C, mapHeight + 24, 44);
  ctx.save(); ctx.beginPath(); ctx.roundRect(M + 12, y + 12, C - 24, mapHeight, 36); ctx.clip();
  const tint = ctx.createLinearGradient(M, y, M + C, y + mapHeight);
  tint.addColorStop(0, '#e8deef'); tint.addColorStop(1, '#c0e2ed');
  ctx.fillStyle = tint; ctx.fillRect(M, y, C, mapHeight + 24);
  const art = map ?? cover;
  if (art) {
    const scale = Math.max((C - 24) / art.width, mapHeight / art.height);
    // Keep the map's top edge (its N mark) in view: crop mostly from the bottom.
    const overflow = art.height * scale - mapHeight;
    const top = map ? Math.min(overflow / 2, 16) : overflow / 2;
    ctx.drawImage(art, M + 12 + (C - 24 - art.width * scale) / 2, y + 12 - top, art.width * scale, art.height * scale);
  }
  ctx.restore();
  y += mapHeight + 54;

  // Stops: their landmark art in a row, then the walking order.
  thumbs.forEach((image, index) => {
    const x = M + index * 112;
    ctx.fillStyle = '#ffffffb0'; ctx.beginPath(); ctx.roundRect(x, y, 96, 96, 26); ctx.fill();
    if (image) ctx.drawImage(image, x + 8, y + 8, 80, 80);
    ctx.fillStyle = '#b06aa0'; ctx.beginPath(); ctx.arc(x + 84, y + 12, 17, 0, Math.PI * 2); ctx.fill();
    ctx.font = `700 20px ${FONT}`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(index + 1), x + 84, y + 13);
  });
  y += 116;
  const names = route.stops.map(stop => stop.name).join('  →  ');
  y += write(lines(names, 30, 600, C, 2), M, y, 30, 600, '#4b3958', 44) + 30;

  // The post text in the traveller's language, as it will read back home.
  const textLines = lines(copy.text, 31, 500, C - 72, 3);
  const cardHeight = 60 + textLines.length * 44 + 56;
  const cardY = Math.min(y + 12, H - 270 - cardHeight);
  glass(M, cardY, C, cardHeight, 36, '#ffffffd4');
  write(textLines, M + 36, cardY + 36, 31, 500, '#3c2f48', 44);
  write([['#Buust', '#Busan', ...copy.tags].join(' ')], M + 36, cardY + 44 + textLines.length * 44, 26, 600, '#b06aa0');
  write(['buust · 나라 대항 부산 여행 · 순위는 데모'], M, H - 236, 24, 500, '#a18aad');

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  canvas.width = 0; canvas.height = 0;
  if (!blob) throw new Error('PNG export failed');
  return blob;
}
