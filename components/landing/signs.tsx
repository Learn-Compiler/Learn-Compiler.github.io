import type { ReactNode } from 'react';
import { fine, heavy } from './story';

/** Ported verbatim from fuma-nama/fumadocs apps/docs/app/[lang]/(landing)/ui/signs.tsx */
export const signs: Record<string, ReactNode> = {
  layers: (
    <>
      <path d="M48 18A34 34 0 0 0 48 86Z" fill="currentColor" />
      <path d="M56 18A34 34 0 0 1 56 86" {...fine} />
      <path d="M64 52H78" {...heavy} />
    </>
  ),
  verify: (
    <>
      <clipPath id="moon-verify">
        <circle cx={52} cy={52} r={34} />
      </clipPath>
      <g clipPath="url(#moon-verify)" fill="currentColor">
        <rect x={18} y={0} width={18} height={104} />
        <rect x={41} y={0} width={13} height={104} />
        <rect x={58} y={0} width={9} height={104} />
        <rect x={71} y={0} width={6} height={104} />
        <rect x={80} y={0} width={6} height={104} />
      </g>
      <path d="M4 52H100" {...fine} />
    </>
  ),
  pipeline: (
    <>
      <clipPath id="moon-pipeline">
        <circle cx={52} cy={52} r={34} />
      </clipPath>
      <g clipPath="url(#moon-pipeline)" fill="currentColor">
        <rect x={0} y={0} width={43} height={104} />
        <rect x={61} y={0} width={43} height={104} />
      </g>
      <g clipPath="url(#moon-pipeline)" fill="currentColor" transform="translate(0 14)">
        <rect x={47} y={0} width={10} height={104} />
      </g>
      <path d="M52 4V100" {...fine} />
    </>
  ),
  blog: (
    <>
      <circle cx={40} cy={40} r={28} {...fine} />
      <circle cx={62} cy={62} r={32} fill="var(--paper)" />
      <circle cx={62} cy={62} r={28} fill="currentColor" />
    </>
  ),
  release: (
    <>
      <circle cx={52} cy={52} r={34} fill="currentColor" />
      <circle cx={38} cy={64} r={9} {...heavy} stroke="var(--paper)" />
      <circle cx={44} cy={59} r={20} {...heavy} stroke="var(--paper)" />
      <path d="M90 22A44 44 0 0 1 64 94" {...fine} />
    </>
  ),
  stacked: (
    <>
      <circle cx={32} cy={32} r={20} {...fine} />
      <circle cx={50} cy={50} r={24} {...heavy} fill="var(--paper)" />
      <circle cx={68} cy={68} r={26} fill="currentColor" />
    </>
  ),
};
