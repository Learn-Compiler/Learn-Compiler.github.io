import Link from 'next/link';
import { blog } from '@/lib/source';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '博客',
  description: 'Learn-Compiler 组织博客：学习方法论、源码追踪记录与教程发布动态。',
};

export default function BlogIndexPage() {
  const posts = blog.getPages();

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-14 sm:py-16">
      <div className="border-b border-fd-border pb-8">
        <div className="text-xs font-semibold tracking-wider text-fd-primary">BLOG</div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Learn-Compiler 博客
        </h1>
        <p className="mt-3 text-base text-fd-muted-foreground">
          记录学习路线思考、工程复盘、系列教程发布与编译器阅读笔记。
        </p>
      </div>

      <div className="mt-8 grid gap-5">
        {posts.map((post) => (
          <Link
            key={post.url}
            href={post.url}
            className="group block rounded-xl border border-fd-border bg-fd-card p-6 transition hover:border-fd-primary"
          >
            <h2 className="text-xl font-bold tracking-tight group-hover:text-fd-primary">
              {post.data.title}
            </h2>
            {post.data.description && (
              <p className="mt-2 text-sm leading-6 text-fd-muted-foreground">
                {post.data.description}
              </p>
            )}
            <div className="mt-4 text-xs font-semibold text-fd-primary">阅读全文 →</div>
          </Link>
        ))}
      </div>
    </main>
  );
}
