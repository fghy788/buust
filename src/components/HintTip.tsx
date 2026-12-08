'use client';

import { useState } from 'react';
import { Icon } from './Icon';
import './hint-tip.css';

/** A small (i) that shows a short note on hover, keyboard focus or tap. */
export function HintTip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return <button type="button" className={`hint-tip ${open ? 'is-open' : ''}`} aria-label={text} aria-expanded={open}
    onClick={event => { event.stopPropagation(); setOpen(value => !value); }} onBlur={() => setOpen(false)}>
    <Icon name="info" size={12} />
    <span className="hint-tip-bubble" aria-hidden="true">{text}</span>
  </button>;
}
