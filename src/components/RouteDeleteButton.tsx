'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useBuust } from '@/lib/store';
import './route-delete.css';

export type RouteDeleteButtonProps = {
  routeId: string;
  title: string;
  onDeleted?: () => void;
};

export function RouteDeleteButton({ routeId, title, onDeleted }: RouteDeleteButtonProps) {
  const { deleteRoute } = useBuust();
  const [confirming, setConfirming] = useState(false);
  const confirmationId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (confirming) cancelButton.current?.focus();
  }, [confirming]);

  function cancel() {
    setConfirming(false);
    trigger.current?.focus();
  }

  function remove() {
    deleteRoute(routeId);
    setConfirming(false);
    onDeleted?.();
  }

  return <div className={`route-delete${confirming ? ' is-confirming' : ''}`}>
    <button
      ref={trigger}
      type="button"
      className="route-delete-trigger"
      aria-label={`${title} 코스 삭제`}
      aria-expanded={confirming}
      aria-controls={confirming ? confirmationId : undefined}
      onClick={() => setConfirming(value => !value)}
    >코스 삭제</button>
    {confirming && <div
      id={confirmationId}
      className="route-delete-confirm"
      role="group"
      aria-label={`${title} 삭제 확인`}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          cancel();
        }
      }}
    >
      <strong className="route-delete-title">{title}</strong>
      <p>이 코스를 삭제하면 저장한 일정에서 사라져요.</p>
      <div className="route-delete-confirm-actions">
        <button ref={cancelButton} type="button" className="route-delete-cancel" onClick={cancel} aria-label={`${title} 코스 삭제 취소`}>취소</button>
        <button type="button" className="route-delete-submit" onClick={remove} aria-label={`${title} 코스 삭제하기`}>삭제하기</button>
      </div>
    </div>}
  </div>;
}
