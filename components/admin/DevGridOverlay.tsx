'use client';

import { useEffect, useState } from 'react';

const isDev = process.env.NODE_ENV !== 'production';

/**
 * Dev-only alignment aid — press "g" (outside a text field) to
 * toggle an 8px grid over the whole viewport. Renders nothing in
 * production; not wired to any persisted state, just a local
 * toggle for the person building the page.
 */
export default function DevGridOverlay() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isDev) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;

      const isTyping =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable;

      if (!isTyping && event.key.toLowerCase() === 'g') {
        setVisible((value) => !value);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!isDev || !visible) {
    return null;
  }

  return <div className="dev-grid-overlay" aria-hidden="true" />;
}
