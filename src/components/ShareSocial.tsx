'use client';

import { useRef, useState, type RefObject } from 'react';
import { shareCopy, shareText, SHARE_TAGS, threadsIntent, xIntent } from '@/lib/share-copy';
import type { ShareStanding } from '@/lib/share-standing';
import { createStoryImage } from '@/lib/share-story';
import type { Itinerary } from '@/lib/types';
import './share-social.css';

type ShareSocialProps = { route: Itinerary; standing: ShareStanding; mapRef: RefObject<HTMLDivElement | null>; onShared: () => void };

/** Round 16: post the route to Instagram (story image), X and Threads, in the traveller's own language. */
export function ShareSocial({ route, standing, mapRef, onShared }: ShareSocialProps) {
  const copy = shareCopy(standing);
  const story = useRef<{ key: string; blob: Blob } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  function download(blob: Blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'buust-story.png'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  async function copyCaption() {
    try { await navigator.clipboard.writeText(shareText(copy)); return true; } catch { return false; }
  }

  async function instagram() {
    setBusy(true);
    setNote('');
    try {
      const key = JSON.stringify([route.title, route.duration, route.stops.map(stop => stop.id), standing.line, copy.text]);
      if (story.current?.key !== key) story.current = { key, blob: await createStoryImage({ route, standing, copy, mapSvg: mapRef.current?.querySelector('svg') || null }) };
      const file = new File([story.current.blob], 'buust-story.png', { type: 'image/png' });
      const copied = await copyCaption();
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text: shareText(copy) });
          onShared();
          setNote(copied ? '공유 창에서 인스타그램 스토리를 고르세요. 문구는 복사해 뒀어요.' : '공유 창에서 인스타그램 스토리를 고르세요.');
          return;
        } catch (error) {
          const name = (error as DOMException).name;
          if (name === 'AbortError') return;
          // Safari drops the tap once the image takes a moment to draw; the next tap shares at once.
          if (name === 'NotAllowedError') { setNote('스토리 이미지를 준비했어요. 한 번 더 누르면 공유 창이 열려요.'); return; }
        }
      }
      download(story.current.blob);
      onShared();
      setNote(`스토리 이미지(9:16)를 저장했어요. 인스타그램 스토리에서 불러오세요.${copied ? ' 문구는 복사해 뒀어요.' : ''}`);
    } catch {
      setNote('스토리 이미지를 만들지 못했어요. 다시 시도해주세요.');
    } finally {
      setBusy(false);
    }
  }

  function open(intent: (url: string) => string) {
    onShared();
    window.open(intent(window.location.origin), '_blank', 'noopener,noreferrer');
  }

  return <section className="share-social glass" aria-labelledby="share-social-title">
    <div className="share-social-head">
      <div><span className="eyebrow">SHARE TO SNS</span><h2 id="share-social-title">본국 친구들에게 자랑하기</h2></div>
      <span className="share-social-lang">{copy.language}로 자동 작성</span>
    </div>
    <div className="share-copy-preview">
      <p lang={copy.lang}>{copy.text}</p>
      <p className="share-copy-tags" lang={copy.lang}>{[...SHARE_TAGS, ...copy.tags].join(' ')}</p>
      {copy.ko && <p className="share-copy-ko"><span>한국어 뜻</span>{copy.ko}</p>}
    </div>
    <div className="share-social-buttons">
      <button type="button" className="share-sns is-instagram" disabled={busy} onClick={instagram} aria-label="인스타그램 스토리로 공유">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></svg>
        <span>{busy ? '이미지 만드는 중…' : '인스타그램'}</span><small>스토리 9:16</small>
      </button>
      <button type="button" className="share-sns is-x" onClick={() => open(url => xIntent(copy, url))} aria-label="X에 공유">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 4h4.2l10.8 16h-4.2L4.5 4Zm14.6 0-5.9 6.7M10.8 13.3 4.9 20" /></svg>
        <span>X</span><small>글 작성 창</small>
      </button>
      <button type="button" className="share-sns is-threads" onClick={() => open(url => threadsIntent(copy, url))} aria-label="스레드에 공유">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.6 11.2c-.3-2.6-2-4-4.5-4-2.1 0-3.6 1-4.2 2.6m8.7 1.4c-1.4-.6-3.2-.7-4.6-.3-1.6.4-2.5 1.4-2.4 2.6.1 1.4 1.5 2.2 3.2 2.1 2.4-.2 3.7-2 3.9-5.6m-.1.8c2 .9 2.9 2.4 2.6 4.1-.6 3-3.4 4.8-7.2 4.8-4.6 0-7.6-3-7.6-8.6S7.4 3.4 12 3.4c3.6 0 6 1.6 7 4.6" /></svg>
        <span>스레드</span><small>글 작성 창</small>
      </button>
    </div>
    {note && <p role="status" className="share-social-note">{note}</p>}
    <p className="share-social-foot">나라 순위와 방문 수는 데모 값이에요.</p>
  </section>;
}
