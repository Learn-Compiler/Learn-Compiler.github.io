import Link from 'next/link';
import type { Metadata } from 'next';
import { blog } from '@/lib/source';
import { frame, Go, Perforation, rule, Sign, text } from '@/components/landing/story';
import { signs } from '@/components/landing/signs';
import { cn } from '@/lib/cn';

export const metadata: Metadata = {
  title: '博客',
  description: 'Learn-Compiler 组织博客：学习方法论、教程发布与源码阅读笔记。',
};

export default function BlogIndexPage() {
  const posts = blog.getPages();

  return (
    <div className={cn(frame, 'py-12 xl:py-16')}>
      <div className={cn(rule, 'grid gap-8 pt-8 xl:grid-cols-[1fr_8.5rem_2.2fr] xl:gap-x-[var(--col-gap)] xl:pt-12')}>
        <div className="grid content-start gap-y-5">
          <span className={cn(text.readout, 'text-orange-ink')}>LEARN-COMPILER · BLOG</span>
          <h1 className={cn(text.headline, 'text-[clamp(2.2rem,4vw,3rem)]')}>
            <span className="block">组织博客</span>
            <span className="block italic">与更新日志。</span>
          </h1>
          <p className={cn(text.prose, 'text-ink-muted')}>
            方法论、系列发布说明、论文精读与编译器学习复盘。
          </p>
          <div className="grid gap-1 pt-2">
            <span className={text.figure}>{String(posts.length).padStart(2, '0')}</span>
            <span className={cn(text.readout, 'text-ink-muted')}>已发布文章</span>
          </div>
        </div>
        <div className="hidden xl:flex flex-col items-center gap-3 pt-2">
          <Sign emblem={signs.blog} label="ARCHIVE" />
          <Perforation />
        </div>
        <div className="grid divide-y divide-ink-rule/20 border-y border-ink-rule/20">
          {posts.map((post, idx) => (
            <article key={post.url} className="grid gap-4 py-7">
              <div className="flex items-center justify-between gap-2">
                <span className={cn(text.readout, 'text-orange-ink')}>
                  POST {String(idx + 1).padStart(2, '0')}
                </span>
              </div>
              <Link href={post.url} className="group block">
                <h2 className="text-2xl font-bold tracking-tight group-hover:underline underline-offset-4">
                  {post.data.title}
                </h2>
                {post.data.description && (
                  <p className={cn(text.prose, 'mt-2 text-ink-muted')}>{post.data.description}</p>
                )}
              </Link>
              <div>
                <Go href={post.url} size="readout">阅读全文</Go>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
