import Link from 'next/link';
import { getAllSeries } from '@/lib/series';

export function SeriesCatalog() {
  const series = getAllSeries();

  if (series.length === 0) {
    return (
      <div className="rounded-xl border border-fd-border bg-fd-card p-6 text-sm text-fd-muted-foreground">
        暂无已发布系列。请在 <code>content/docs/</code> 下新建目录并在 <code>meta.json</code> 中设置{' '}
        <code>&quot;root&quot;: true</code>。
      </div>
    );
  }

  return (
    <div className="not-prose my-6 grid gap-4">
      {series.map((s, idx) => (
        <div
          key={s.id}
          className="rounded-xl border border-fd-border bg-fd-card p-6 transition hover:border-fd-primary"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono font-bold text-fd-primary">
              SERIES {String(idx + 1).padStart(2, '0')}
            </span>
            <span className="text-fd-muted-foreground">{s.chapters.length} 篇文档</span>
          </div>
          <Link href={s.url} className="mt-2 block text-xl font-bold tracking-tight hover:text-fd-primary">
            {s.title}
          </Link>
          {s.description && (
            <p className="mt-1.5 text-sm leading-6 text-fd-muted-foreground">{s.description}</p>
          )}
          <div className="mt-4 grid gap-2 border-t border-fd-border pt-4 sm:grid-cols-2">
            {s.chapters.map((ch) => (
              <Link
                key={ch.url}
                href={ch.url}
                className="flex items-center justify-between rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-xs font-medium transition hover:border-fd-primary hover:text-fd-primary"
              >
                <span className="truncate">{ch.title}</span>
                <span className="ml-2 shrink-0 text-fd-muted-foreground">→</span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
