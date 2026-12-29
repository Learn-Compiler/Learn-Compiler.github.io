import type { ComponentProps, ReactNode } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/cn';

/**
 * Ported verbatim from fuma-nama/fumadocs apps/docs/app/[lang]/(landing)/ui/story.tsx
 */
export const text = {
  headline:
    'font-[family-name:var(--font-headline),Georgia,"Songti_SC","STSong",serif] leading-[1.06] font-semibold tracking-[-0.012em]',
  prose: 'text-[clamp(1rem,0.875rem+0.208vw,1.125rem)] leading-[1.52] text-pretty',
  readout:
    'font-mono text-[11px] leading-4 font-normal tracking-[0.02em] [font-variant-ligatures:none]',
  small: 'text-[13px] leading-5',
  figure: 'text-[22px] leading-none font-semibold tracking-[-0.02em] tabular-nums',
};

export const rule = 'border-t-[length:var(--rule)] border-ink-rule';
export const footer = 'flex flex-wrap items-center gap-x-6 gap-y-3';
export const frame = 'mx-auto w-full max-w-[calc(var(--max)+2*var(--gutter))] px-[var(--gutter)]';

export const heavy = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export const fine = { ...heavy, strokeWidth: 1.5 };

export const plate = {
  root: 'group/plate relative isolate inline-flex shrink-0 cursor-pointer items-start rounded-[1.5px] font-normal tracking-normal select-none',
  ring: 'outline-orange focus-visible:outline-2 focus-visible:outline-offset-3',
};

const sizes = {
  control: {
    root: 'text-[13px] leading-none',
    chevron: 'top-2',
    face: 'h-7 gap-2 px-2.5',
    end: 'pe-6',
    body: 'end-3.5',
    point: { box: 'w-3.5', viewBox: '0 0 14 28', d: 'M-2 1.5H0L12.5 14L0 26.5H-2Z' },
  },
  readout: {
    root: `${text.readout} after:absolute after:inset-x-0 after:-inset-y-0.5`,
    chevron: 'top-1',
    face: 'h-5 gap-1.5 px-1.5',
    end: 'pe-4',
    body: 'end-2.5',
    point: { box: 'w-2.5', viewBox: '0 0 10 20', d: 'M-2 1.5H0L8.5 10L0 18.5H-2Z' },
  },
};

export function plateRoot(size: keyof typeof sizes = 'control') {
  return cn(plate.root, sizes[size].root);
}

export interface PlateProps {
  tone?: 'signal' | 'ink';
  size?: keyof typeof sizes;
  point?: boolean;
  className?: string;
  children: ReactNode;
}

export function Plate({
  tone = 'signal',
  size = 'control',
  point = false,
  className,
  children,
}: PlateProps) {
  const at = sizes[size];
  const fill =
    tone === 'signal'
      ? 'text-orange'
      : 'text-[color-mix(in_srgb,var(--ink)_12%,var(--paper))] group-hover/plate:text-[color-mix(in_srgb,var(--ink)_20%,var(--paper))]';
  return (
    <span
      className={cn(
        'relative z-0 flex items-center group-active/plate:brightness-90 font-semibold',
        at.face,
        point && at.end,
        tone === 'signal' ? 'text-on-orange' : 'text-ink',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute inset-y-0 start-0 -z-1 rounded-[1.5px] bg-current',
          point ? cn(at.body, 'rounded-e-none') : 'end-0',
          fill,
        )}
      />
      {point && (
        <svg
          aria-hidden
          viewBox={at.point.viewBox}
          className={cn(
            'absolute inset-y-0 end-0 -z-1 h-full overflow-visible',
            at.point.box,
            fill,
          )}
        >
          <path d={at.point.d} {...heavy} fill="currentColor" />
        </svg>
      )}
      {children}
    </span>
  );
}

export function Go({
  tone,
  size = 'control',
  children,
  className,
  ...props
}: ComponentProps<typeof Link> & Pick<PlateProps, 'tone' | 'size'>) {
  return (
    <Link prefetch={false} {...props} className={cn(plateRoot(size), 'outline-none', className)}>
      <Plate tone={tone} size={size} point>
        {children}
      </Plate>
      <svg
        aria-hidden
        viewBox="0 0 7 12"
        className={cn(
          'absolute start-[calc(100%+8px)] h-3 w-[7px] overflow-visible opacity-0 transition-opacity duration-150 ease-out group-hover/plate:opacity-45 motion-reduce:transition-none',
          sizes[size].chevron,
        )}
      >
        <path d="M1 1.5L5.5 6L1 10.5" {...fine} />
      </svg>
    </Link>
  );
}

export function Perforation({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'block h-0 w-full shrink-0 border-t-[length:var(--rule)] border-solid opacity-45 [border-image:repeating-linear-gradient(to_right,currentColor_0_6px,transparent_6px_11px)_1]',
        className,
      )}
    />
  );
}

export function Chevrons({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 30 12" className={cn('h-3 w-[30px] opacity-45', className)}>
      <path d="M2 1.5L6.5 6L2 10.5M12 1.5L16.5 6L12 10.5M22 1.5L26.5 6L22 10.5" {...fine} />
    </svg>
  );
}

export function Sign({
  emblem,
  label,
  className,
}: {
  emblem: ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn('inline-flex flex-col items-center gap-2', className)}>
      <svg
        aria-hidden
        viewBox="0 0 104 104"
        className="size-11 overflow-visible **:[vector-effect:non-scaling-stroke]"
      >
        {emblem}
      </svg>
      {label && <span className={cn(text.readout, 'text-ink-muted uppercase')}>{label}</span>}
    </div>
  );
}
