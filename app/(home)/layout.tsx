import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { baseOptions } from '@/lib/layout.shared';
import Link from 'next/link';
import './landing.css';

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <HomeLayout {...baseOptions()} className="lc-landing overflow-x-clip">
      <div className="flex flex-1 flex-col">{children}</div>
      <footer className="lc-rule-top mt-16">
        <div className="lc-frame flex flex-col gap-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between" style={{ color: 'var(--ink-muted)' }}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-bold" style={{ color: 'var(--ink)' }}>Learn-Compiler</span>
            <span className="lc-readout">BSD-3-CLAUSE · BUILT WITH FUMADOCS</span>
          </div>
          <div className="flex flex-wrap gap-6 lc-readout">
            <Link href="/docs" className="hover:underline underline-offset-4" style={{ color: 'var(--ink)' }}>
              教程文档
            </Link>
            <Link href="/blog" className="hover:underline underline-offset-4" style={{ color: 'var(--ink)' }}>
              博客
            </Link>
            <Link href="/about" className="hover:underline underline-offset-4" style={{ color: 'var(--ink)' }}>
              关于
            </Link>
            <a
              href="https://github.com/Learn-Compiler/Learn-Compiler.github.io"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline underline-offset-4"
              style={{ color: 'var(--ink)' }}
            >
              GitHub ↗
            </a>
          </div>
        </div>
      </footer>
    </HomeLayout>
  );
}
