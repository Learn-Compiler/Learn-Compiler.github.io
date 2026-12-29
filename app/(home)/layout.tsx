import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { baseOptions } from '@/lib/layout.shared';
import Link from 'next/link';

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <HomeLayout {...baseOptions()}>
      <div className="flex flex-1 flex-col">{children}</div>
      <footer className="mt-auto border-t border-fd-border bg-fd-card/50">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 py-8 text-sm text-fd-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="font-semibold text-fd-foreground">Learn-Compiler</span>
            <span className="mx-2">·</span>
            <span>开源编译器学习组织博客与教程站点</span>
          </div>
          <div className="flex flex-wrap gap-5">
            <Link href="/docs" className="transition hover:text-fd-foreground">
              教程文档
            </Link>
            <Link href="/blog" className="transition hover:text-fd-foreground">
              博客
            </Link>
            <Link href="/about" className="transition hover:text-fd-foreground">
              关于
            </Link>
            <a
              href="https://github.com/Learn-Compiler/Learn-Compiler.github.io"
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-fd-foreground"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </HomeLayout>
  );
}
