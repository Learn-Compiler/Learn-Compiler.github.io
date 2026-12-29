import Link from 'next/link';
import { blog } from '@/lib/source';
import { CompilerMachine } from '@/components/compiler-machine';
import { CopyCommand } from '@/components/copy-command';
import { Chevrons, footer, frame, Go, Perforation, rule, Sign, text } from '@/components/landing/story';
import { signs } from '@/components/landing/signs';
import { cn } from '@/lib/cn';

const CHAPTERS = [
  { code: 'L0', label: '名词扫盲词典', desc: '20 个基础黑话', href: '/docs/foundations/mlir-cpp/00-glossary' },
  { code: 'L1', label: '语言基础（必会）', desc: '8 个示例 + 报错表', href: '/docs/foundations/mlir-cpp/01-l1-cpp-basics' },
  { code: 'L2', label: '现代惯用法', desc: 'CRTP / Traits', href: '/docs/foundations/mlir-cpp/02-l2-modern-idioms' },
  { code: 'L3', label: 'LLVM 工具库', desc: '高频查表', href: '/docs/foundations/mlir-cpp/03-l3-llvm-utils' },
  { code: 'L4', label: 'MLIR 设计模式', desc: '嵌套 IR / ODS', href: '/docs/foundations/mlir-cpp/04-l4-mlir-patterns' },
  { code: 'L5', label: '渐进式降级思路', desc: 'Lowering 引擎', href: '/docs/foundations/mlir-cpp/05-l5-progressive-lowering' },
];

export default function HomePage() {
  const posts = blog.getPages();

  return (
    <div className="pb-[var(--section)]">
      {/* HERO — verbatim Fumadocs poster grid: print column left, machine + wordmark right */}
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
              基于 Fumadocs 原版设计语言构建的组织博客与系列教程库。用「直觉图解 + 零依赖 C++ 实验 + 真实输出」的方式，沉淀长期可演进的编译器知识。
            </p>
          </div>

          {/* 3 geometric emblem jump links — matching fumadocs.dev strengths row */}
          <ul className="grid grid-cols-3 gap-4 border-t border-ink-rule/20 pt-6">
            <li>
              <a href="#principles" className="group/s grid justify-items-start gap-y-2.5">
                <svg aria-hidden viewBox="0 0 104 104" className="size-8 overflow-visible **:[vector-effect:non-scaling-stroke]">
                  {signs.layers}
                </svg>
                <span className={cn(text.readout, 'group-hover/s:underline underline-offset-4')}>
                  多系列隔离<br />独立侧边栏
                </span>
              </a>
            </li>
            <li>
              <a href="#series" className="group/s grid justify-items-start gap-y-2.5">
                <svg aria-hidden viewBox="0 0 104 104" className="size-8 overflow-visible **:[vector-effect:non-scaling-stroke]">
                  {signs.verify}
                </svg>
                <span className={cn(text.readout, 'group-hover/s:underline underline-offset-4')}>
                  16 个实验<br />CI 自动验证
                </span>
              </a>
            </li>
            <li>
              <a href="#blog" className="group/s grid justify-items-start gap-y-2.5">
                <svg aria-hidden viewBox="0 0 104 104" className="size-8 overflow-visible **:[vector-effect:non-scaling-stroke]">
                  {signs.blog}
                </svg>
                <span className={cn(text.readout, 'group-hover/s:underline underline-offset-4')}>
                  教程 + 博客<br />长期可持续
                </span>
              </a>
            </li>
          </ul>

          {/* Metrics band */}
          <div className="flex flex-wrap items-center gap-6 border-t border-ink-rule/20 pt-5">
            <div className="grid gap-1">
              <span className={text.figure}>01</span>
              <span className={cn(text.readout, 'text-ink-muted')}>已发布系列</span>
            </div>
            <Chevrons />
            <div className="grid gap-1">
              <span className={text.figure}>17</span>
              <span className={cn(text.readout, 'text-ink-muted')}>可运行源码</span>
            </div>
            <Chevrons />
            <div className="grid gap-1">
              <span className={text.figure}>{String(posts.length).padStart(2, '0')}</span>
              <span className={cn(text.readout, 'text-ink-muted')}>组织博客</span>
            </div>
          </div>

          <div className={footer}>
            <Go href="/docs">进入教程文档</Go>
            <CopyCommand command="make -C labs/00-mlir-cpp run" />
          </div>
        </div>

        {/* Right: tactile hardware console crossing behind giant orange wordmark */}
        <div className="grid justify-items-center">
          <CompilerMachine />
          <p aria-hidden className="lc-wordmark -mt-[0.34em] -mb-[0.1em] text-center">
            LearnCompiler
          </p>
        </div>
      </section>

      {/* SECTION 01: PRINCIPLES — verbatim Fumadocs rule + emblem row */}
      <section id="principles" className={cn(frame, 'pt-16 xl:pt-24')}>
        <div className={cn(rule, 'grid gap-10 pt-8 xl:grid-cols-[1fr_8.5rem_2.2fr] xl:gap-x-[var(--col-gap)] xl:pt-12')}>
          <div className="grid content-start gap-y-5">
            <span className={cn(text.readout, 'text-orange-ink')}>01 · 组织原则</span>
            <h2 className={cn(text.headline, 'text-[clamp(1.9rem,3.4vw,2.6rem)]')}>
              <span className="block">保持克制，</span>
              <span className="block italic">只写跑通的。</span>
            </h2>
            <p className={cn(text.prose, 'text-ink-muted')}>
              拒绝堆砌空白占位目录，也不把所有项目混进同一棵侧边栏。
            </p>
          </div>
          <div className="hidden xl:flex flex-col items-center justify-start gap-3 pt-2">
            <Sign emblem={signs.pipeline} label="PIPELINE" />
            <Perforation />
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            {[
              ['A', '多系列隔离', '每个教程系列通过 meta.json 标记 root: true，在 /docs 下拥有独立侧边栏与目录树。'],
              ['B', '零依赖实验', '所有配套代码集中放在 labs/，每次推送由 GitHub Actions 自动编译运行。'],
              ['C', '教程与博客分离', '系统长课程沉淀在 /docs，方法论、源码追踪与阶段复盘写在 /blog。'],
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

      {/* SECTION 02: PUBLISHED SERIES */}
      <section id="series" className={cn(frame, 'pt-16 xl:pt-24')}>
        <div className={cn(rule, 'grid gap-10 pt-8 xl:grid-cols-[1fr_8.5rem_2.2fr] xl:gap-x-[var(--col-gap)] xl:pt-12')}>
          <div className="grid content-start gap-y-5">
            <span className={cn(text.readout, 'text-orange-ink')}>02 · 已发布系列</span>
            <h2 className={cn(text.headline, 'text-[clamp(1.9rem,3.4vw,2.6rem)]')}>
              <span className="block">MLIR × C++</span>
              <span className="block italic">基础必修课。</span>
            </h2>
            <p className={cn(text.prose, 'text-ink-muted')}>
              从零基础名词扫盲出发，一路打通 C++ 模板、嵌套 IR 与渐进式降级。
            </p>
            <div className={footer}>
              <Go href="/docs/foundations/mlir-cpp">开始学习</Go>
              <Go href="/docs/foundations/mlir-cpp/examples" tone="ink">代码实验室</Go>
            </div>
          </div>
          <div className="hidden xl:flex flex-col items-center justify-start gap-3 pt-2">
            <Sign emblem={signs.stacked} label="SERIES 01" />
            <Perforation />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CHAPTERS.map((ch) => (
              <Link
                key={ch.code}
                href={ch.href}
                className="group flex flex-col justify-between gap-4 border border-ink-rule/20 bg-body p-5 transition hover:border-orange"
              >
                <div className="flex items-center justify-between">
                  <span className={cn(text.readout, 'text-orange-ink font-semibold')}>{ch.code}</span>
                  <span className={cn(text.readout, 'text-ink-muted')}>{ch.desc}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold tracking-tight group-hover:underline underline-offset-4">
                    {ch.label}
                  </span>
                  <span className="text-ink-muted">→</span>
                </div>
              </Link>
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

      {/* COLOPHON — verbatim Fumadocs closing signature */}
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
