import Link from 'next/link';
import { blog } from '@/lib/source';
import { getAllSeries, getTotalDocPages } from '@/lib/series';
import { CompilerMachine } from '@/components/compiler-machine';
import { CopyCommand } from '@/components/copy-command';
import { Chevrons, footer, frame, Go, Perforation, rule, Sign, text } from '@/components/landing/story';
import { signs } from '@/components/landing/signs';
import { cn } from '@/lib/cn';

export default function HomePage() {
  const series = getAllSeries();
  const totalPages = getTotalDocPages();
  const posts = blog.getPages();

  return (
    <div className="pb-[var(--section)]">
      {/* HERO */}
      <section
        id="hero"
        className={cn(
          frame,
          'grid gap-y-12 pt-10 pb-8 md:gap-y-16 xl:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] xl:items-center xl:gap-x-[var(--col-gap)] xl:pt-14',
        )}
      >
        <div className="grid content-start gap-y-9">
          <div className="grid content-start gap-y-6">
            <span className={cn(text.readout, 'inline-flex w-fit items-center gap-2 text-ink-muted')}>
              <span className="h-2 w-2 rounded-full bg-orange" />
              LEARN-COMPILER · 开源编译器学习组织
            </span>
            <h1 className={cn(text.headline, 'text-[clamp(2.4rem,5vw,3.6rem)]')}>
              <span className="block">系统拆解编译器，</span>
              <span className="block italic">每一步都跑得通。</span>
            </h1>
            <p className={cn(text.prose, 'max-w-[28em] text-ink-muted')}>
              基于 Fumadocs 构建的开源组织博客与多系列教程平台。新增任意教程项目，只需放一个目录并写 <code>meta.json</code>，全站自动上架。
            </p>
          </div>

          <ul className="grid grid-cols-3 gap-4 border-t border-ink-rule/20 pt-6">
            <li>
              <a href="#series" className="group/s grid justify-items-start gap-y-2.5">
                <svg aria-hidden viewBox="0 0 104 104" className="size-8 overflow-visible **:[vector-effect:non-scaling-stroke]">
                  {signs.layers}
                </svg>
                <span className={cn(text.readout, 'group-hover/s:underline underline-offset-4')}>
                  多系列自动发现<br />独立侧边栏
                </span>
              </a>
            </li>
            <li>
              <a href="#principles" className="group/s grid justify-items-start gap-y-2.5">
                <svg aria-hidden viewBox="0 0 104 104" className="size-8 overflow-visible **:[vector-effect:non-scaling-stroke]">
                  {signs.verify}
                </svg>
                <span className={cn(text.readout, 'group-hover/s:underline underline-offset-4')}>
                  配套实验仓库<br />CI 自动验证
                </span>
              </a>
            </li>
            <li>
              <a href="#blog" className="group/s grid justify-items-start gap-y-2.5">
                <svg aria-hidden viewBox="0 0 104 104" className="size-8 overflow-visible **:[vector-effect:non-scaling-stroke]">
                  {signs.blog}
                </svg>
                <span className={cn(text.readout, 'group-hover/s:underline underline-offset-4')}>
                  教程 + 博客<br />零代码扩充
                </span>
              </a>
            </li>
          </ul>

          {/* Live auto-computed metrics */}
          <div className="flex flex-wrap items-center gap-6 border-t border-ink-rule/20 pt-5">
            <div className="grid gap-1">
              <span className={text.figure}>{String(series.length).padStart(2, '0')}</span>
              <span className={cn(text.readout, 'text-ink-muted')}>已发布系列</span>
            </div>
            <Chevrons />
            <div className="grid gap-1">
              <span className={text.figure}>{String(totalPages).padStart(2, '0')}</span>
              <span className={cn(text.readout, 'text-ink-muted')}>教程文档</span>
            </div>
            <Chevrons />
            <div className="grid gap-1">
              <span className={text.figure}>{String(posts.length).padStart(2, '0')}</span>
              <span className={cn(text.readout, 'text-ink-muted')}>组织博客</span>
            </div>
          </div>

          <div className={footer}>
            <Go href="/docs">浏览全部系列</Go>
            <CopyCommand command="make -C labs/00-mlir-cpp run" />
          </div>
        </div>

        <div className="grid min-w-0 w-full justify-items-center">
          <CompilerMachine />
          <p aria-hidden className="lc-wordmark -mt-[0.18em] pb-1 text-center">
            LearnCompiler
          </p>
        </div>
      </section>

      {/* SECTION 01: PRINCIPLES */}
      <section id="principles" className={cn(frame, 'pt-16 xl:pt-24')}>
        <div className={cn(rule, 'grid gap-10 pt-8 xl:grid-cols-[1fr_8.5rem_2.2fr] xl:gap-x-[var(--col-gap)] xl:pt-12')}>
          <div className="grid content-start gap-y-5">
            <span className={cn(text.readout, 'text-orange-ink')}>01 · 组织原则</span>
            <h2 className={cn(text.headline, 'text-[clamp(1.9rem,3.4vw,2.6rem)]')}>
              <span className="block">加新项目，</span>
              <span className="block italic">只要一个目录。</span>
            </h2>
            <p className={cn(text.prose, 'text-ink-muted')}>
              首页卡片、统计数字、文档总览与侧边栏系列切换器全部由目录自动驱动，不写死任何单一教程。
            </p>
          </div>
          <div className="hidden xl:flex flex-col items-center justify-start gap-3 pt-2">
            <Sign emblem={signs.pipeline} label="AUTO-SYNC" />
            <Perforation />
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            {[
              ['A', '即插即用多系列', '在 content/docs/ 新建目录并设 "root": true，立即自动出现在首页、/docs 与侧边栏切换器。'],
              ['B', '可验证代码实验', '配套源码放进 labs/ 对应子目录，GitHub Actions 自动编译运行。'],
              ['C', '一键发新博客', '在 content/blog/ 新建任意 .mdx 文章，自动同步到首页与 /blog。'],
            ].map(([id, title, body]) => (
              <div key={id} className="grid content-start gap-3 border-t border-ink-rule/25 pt-4">
                <span className={cn(text.readout, 'text-orange-ink')}>01 / {id}</span>
                <h3 className="text-lg font-bold tracking-tight">{title}</h3>
                <p className={cn(text.small, 'text-ink-muted')}>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 02: AUTO-DISCOVERED SERIES (Zero hardcoded courses!) */}
      <section id="series" className={cn(frame, 'pt-16 xl:pt-24')}>
        <div className={cn(rule, 'grid gap-10 pt-8 xl:grid-cols-[1fr_8.5rem_2.2fr] xl:gap-x-[var(--col-gap)] xl:pt-12')}>
          <div className="grid content-start gap-y-5">
            <span className={cn(text.readout, 'text-orange-ink')}>02 · 已发布系列</span>
            <h2 className={cn(text.headline, 'text-[clamp(1.9rem,3.4vw,2.6rem)]')}>
              <span className="block">所有教程，</span>
              <span className="block italic">自动上架。</span>
            </h2>
            <p className={cn(text.prose, 'text-ink-muted')}>
              当前共自动发现 {series.length} 个独立系列。以后每新增一个带 <code>root: true</code> 的目录都会自动排在这里。
            </p>
            <div className={footer}>
              <Go href="/docs">查看全部系列</Go>
              <Go href="/about" tone="ink">新增教程指南</Go>
            </div>
          </div>
          <div className="hidden xl:flex flex-col items-center justify-start gap-3 pt-2">
            <Sign emblem={signs.stacked} label="SERIES" />
            <Perforation />
          </div>
          <div className="grid gap-5">
            {series.map((s, idx) => (
              <div
                key={s.id}
                className="grid gap-5 border border-ink-rule/20 bg-body p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn(text.readout, 'bg-orange px-2 py-0.5 font-bold text-on-orange')}>
                      SERIES {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className={cn(text.readout, 'text-ink-muted')}>
                      {s.chapters.length} 篇文档
                    </span>
                  </div>
                  <Go href={s.url} size="readout">进入系列</Go>
                </div>
                <div>
                  <h3 className={cn(text.headline, 'text-2xl sm:text-3xl')}>
                    <Link href={s.url} className="hover:underline underline-offset-4">
                      {s.title}
                    </Link>
                  </h3>
                  {s.description && (
                    <p className={cn(text.small, 'mt-2 text-ink-muted')}>{s.description}</p>
                  )}
                </div>
                <div className="grid gap-2 border-t border-ink-rule/15 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                  {s.chapters.slice(0, 9).map((ch) => (
                    <Link
                      key={ch.url}
                      href={ch.url}
                      className="flex items-center justify-between gap-2 border border-ink-rule/15 bg-cap px-3 py-2 text-xs font-medium transition hover:border-orange"
                    >
                      <span className="truncate">{ch.title}</span>
                      <span className="shrink-0 text-ink-muted">→</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 03: BLOG */}
      <section id="blog" className={cn(frame, 'pt-16 xl:pt-24')}>
        <div className={cn(rule, 'grid gap-10 pt-8 xl:grid-cols-[1fr_8.5rem_2.2fr] xl:gap-x-[var(--col-gap)] xl:pt-12')}>
          <div className="grid content-start gap-y-5">
            <span className={cn(text.readout, 'text-orange-ink')}>03 · 博客与动态</span>
            <h2 className={cn(text.headline, 'text-[clamp(1.9rem,3.4vw,2.6rem)]')}>
              <span className="block">学习日志，</span>
              <span className="block italic">持续记录。</span>
            </h2>
            <p className={cn(text.prose, 'text-ink-muted')}>
              记录组织建设、学习路线思考与每个新系列的发布日志。
            </p>
            <div className={footer}>
              <Go href="/blog" tone="ink">全部文章</Go>
            </div>
          </div>
          <div className="hidden xl:flex flex-col items-center justify-start gap-3 pt-2">
            <Sign emblem={signs.release} label="JOURNAL" />
            <Perforation />
          </div>
          <div className="grid divide-y divide-ink-rule/20 border-y border-ink-rule/20">
            {posts.map((post) => (
              <Link
                key={post.url}
                href={post.url}
                className="group flex flex-col justify-between gap-3 py-6 sm:flex-row sm:items-center"
              >
                <div className="max-w-xl">
                  <h3 className="text-lg font-bold tracking-tight group-hover:underline underline-offset-4">
                    {post.data.title}
                  </h3>
                  <p className={cn(text.small, 'mt-1.5 text-ink-muted')}>{post.data.description}</p>
                </div>
                <span className={cn(text.readout, 'shrink-0 text-orange-ink font-semibold')}>
                  阅读全文 →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* COLOPHON */}
      <footer id="colophon" className={cn(frame, 'pt-20 xl:pt-28')}>
        <div className="grid gap-y-4">
          <Perforation />
          <div className="flex flex-col items-center justify-between gap-3 py-2 sm:flex-row">
            <span className={cn(text.readout, 'text-ink-muted')}>
              LEARN-COMPILER · BSD-3-CLAUSE · POWERED BY FUMADOCS
            </span>
            <div className={cn(text.readout, 'flex flex-wrap gap-6')}>
              <Link href="/docs" className="hover:underline underline-offset-4">教程文档</Link>
              <Link href="/blog" className="hover:underline underline-offset-4">博客</Link>
              <Link href="/about" className="hover:underline underline-offset-4">关于</Link>
              <a
                href="https://github.com/Learn-Compiler/Learn-Compiler.github.io"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline underline-offset-4"
              >
                GitHub ↗
              </a>
            </div>
          </div>
          <Perforation />
        </div>
      </footer>
    </div>
  );
}
