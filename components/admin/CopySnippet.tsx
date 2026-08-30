'use client';

import { useState } from 'react';

type CopySnippetProps = {
  text: string;
  copyLabel: string;
  copiedLabel: string;
};

export default function CopySnippet({
  text,
  copyLabel,
  copiedLabel,
}: CopySnippetProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API can fail (no permission, insecure context).
      // Silent fail is acceptable here — the code is still visible
      // and selectable, just not one-click.
    }
  }

  return (
    <div className="media-snippet">
      <code>{text}</code>
      <button type="button" onClick={handleCopy}>
        {copied ? copiedLabel : copyLabel}
      </button>
    </div>
  );
}