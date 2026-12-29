'use client';

import React, { useState } from 'react';

export function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* ignore */
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      className="inline-flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 font-mono text-xs transition hover:border-[var(--orange)] cursor-pointer"
      style={{
        borderColor: 'var(--color-fd-border)',
        background: 'var(--body)',
        color: 'var(--ink)',
      }}
      title="点击复制命令"
    >
      <span style={{ color: 'var(--orange)' }}>$</span>
      <span>{command}</span>
      <span
        className="ml-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
        style={{ background: 'var(--seat)', color: 'var(--ink-muted)' }}
      >
        {copied ? 'OK' : 'COPY'}
      </span>
    </button>
  );
}
