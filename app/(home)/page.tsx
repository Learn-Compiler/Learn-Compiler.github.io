import Link from 'next/link';
import { blog } from '@/lib/source';
import { CompilerMachine } from '@/components/compiler-machine';
import { CopyCommand } from '@/components/copy-command';

function EmblemLayers() {
  return (
    <svg aria-hidden="true" viewBox="0 0 104 104" className="size-8 overflow-visible">
      <rect x="18" y="22" width="68" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="3.5" />
      <rect x="18" y="44" width="68" height="16" rx="3" fill="var(--orange)" stroke="currentColor" strokeWidth="3.5" />
      <rect x="18" y="66" width="68" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="3.5" />
    </svg>
  );
}

function EmblemVerify() {
  return (
    <svg aria-hidden="true" viewBox="0 0 104 104" className="size-8 overflow-visible">
      <circle cx="52" cy="52" r="34" fill="none" stroke="currentColor" strokeWidth="3.5" />
      <path d="M36 52L47 63L70 40" fill="none" stroke="var(--orange)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function EmblemJournal() {
  return (
    <svg aria-hidden="true" viewBox="0 0 104 104" className="size-8 overflow-visible">
      <rect x="20" y="16" width="64" height="72" rx="6" fill="none" stroke="currentColor" strokeWidth="3.5" />
      <line x1="34" y1="36" x2="70" y2="36" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="34" y1="52" x2="70" y2="52" stroke="var(--orange)" strokeWidth="5" strokeLinecap="round" />
      <line x1="34" y1="68" x2="58" y2="68" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export default function HomePage() {
  const posts = blog.getPages();

  return (
    <div className="pb-12">
      {/* ================================================================= */}
      {/* HERO — modeled directly after fuma-nama/fumadocs (landing)/hero   */}
      {/* ================================================================= */}
      <section
        id="hero"
        className="lc-frame grid gap-y-12 pt-10 pb-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.15fr)] lg:items-center lg:gap-x-[var(--col-gap)] lg:pt-16 lg:pb-20"
      >
        {/* Left editorial column */}
        <div className="grid content-start gap-y-8">
          <div className="grid content-start gap-y-5">
            <span className="lc-readout inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1" style={{ borderColor: 'var(--color-fd-border)', color: 'var(--ink-muted)' }}>
              <span className="h-2 w-2 rounded-full" style={{ background: 'var(--orange)' }} />
              Learn-Compiler · 开源编译器学习组织
            </span>
            <h1 className="lc-serif text-4xl font-semibold leading-[1.08] tracking-[-0.02em] sm:text-5xl xl:text-[3.6rem]">
              系统拆解编译器，
              <br />
              每一步都跑得通。
            </h1>
            <p className="max-w-[30em] text-base leading-7 sm:text-[1.06rem]" style={{ color: 'var(--ink-muted)' }}>
              基于 Fumadocs 构建的开源组织博客与系列教程库。用「直觉图解 + 零依赖可运行代码 + 真实终端输出」的方式，从最基础的 C++ / MLIR 一路打通 LLVM 与底层硬件。
            </p>
          </div>

          {/* 3 Emblem jump links (matching fumadocs.dev strengths row) */}
          <ul className="grid grid-cols-3 gap-4 border-t pt-6" style={{ borderColor: 'var(--color-fd-border)' }}>
            <li>
              <a href="#series" className="group grid justify-items-start gap-y-2.5">
                <EmblemLayers />
                <span className="lc-readout font-semibold group-hover:underline underline-offset-4">
                  多系列隔离<br />独立侧边栏
                </span>
              </a>
            </li>
            <li>
              <a href="#principles" className="group grid justify-items-start gap-y-2.5">
                <EmblemVerify />
                <span className="lc-readout font-semibold group-hover:underline underline-offset-4">
                  零依赖实验<br />CI 自动编译
                </span>
              </a>
            </li>
            <li>
              <a href="#blog" className="group grid justify-items-start gap-y-2.5">
                <EmblemJournal />
                <span className="lc-readout font-semibold group-hover:underline underline-offset-4">
                  教程 + 博客<br />长期可持续
                </span>
              </a>
            </li>
          </ul>

          {/* Footer actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/docs"
              className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold transition hover:opacity-90"
              style={{ background: 'var(--ink)', color: 'var(--paper)' }}
            >
              进入教程文档 <span aria-hidden="true">→</span>
            </Link>
            <CopyCommand command="make -C labs/00-mlir-cpp run" />
          </div>
        </div>

        {/* Right: tactile interactive CompilerMachine crossing behind giant orange wordmark */}
        <div className="grid justify-items-center">
          <CompilerMachine />
          <p
            aria-hidden="true"
            className="lc-wordmark -mt-[0.34em] -mb-[0.1em] text-center"
          >
            LearnCompiler
          </p>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 01 · 组织原则 / Principles                                         */}
      {/* ================================================================= */}
      <section id="principles" className="lc-frame lc-rule-top py-14 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[260px_1fr] lg:gap-x-[var(--col-gap)]">
          <div>
            <p className="lc-readout font-bold" style={{ color: 'var(--orange-ink)' }}>01 · PRINCIPLES</p>
            <h2 className="lc-serif mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              组织原则
            </h2>
            <p className="mt-3 text-sm leading-6" style={{ color: 'var(--ink-muted)' }}>
              不做零散堆砌的笔记垃圾场，也不堆空白占位假目录。
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            {[
              {
                num: '01 / A',
                title: '多系列独立侧边栏',
                body: '每个教程系列在 meta.json 中标记 root: true，在 /docs 下拥有独立导航与目录树，随写随加、互不污染。',
              },
              {
                num: '02 / B',
                title: '代码即验证证据',
                body: '配套源码统一放入 labs/ 目录，零外部依赖；GitHub Actions 每次推送自动编译运行，确保教程永不过期。',
              },
              {
                num: '03 / C',
                title: '教程与博客分离',
                body: '成体系的课程沉淀在 /docs，阶段复盘、源码追踪与学习方法论写在 /blog，长期迭代依然清晰。',
              },
            ].map((item) => (
              <div
                key={item.num}
                className="flex flex-col rounded-xl border p-5"
                style={{ borderColor: 'var(--color-fd-border)', background: 'var(--body)' }}
              >
                <span className="lc-readout" style={{ color: 'var(--ink-muted)' }}>{item.num}</span>
                <h3 className="mt-3 text-lg font-bold tracking-tight">{item.title}</h3>
                <p className="mt-2 text-sm leading-6" style={{ color: 'var(--ink-muted)' }}>
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 02 · 已发布系列 / Published Series                                 */}
      {/* ================================================================= */}
      <section id="series" className="lc-frame lc-rule-top py-14 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[260px_1fr] lg:gap-x-[var(--col-gap)]">
          <div>
            <p className="lc-readout font-bold" style={{ color: 'var(--orange-ink)' }}>02 · SERIES</p>
            <h2 className="lc-serif mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              已发布系列
            </h2>
            <p className="mt-3 text-sm leading-6" style={{ color: 'var(--ink-muted)' }}>
              只上线完整写完并实测验证的系列教程。
            </p>
          </div>

          <div
            className="rounded-2xl border p-6 sm:p-8"
            style={{
              borderColor: 'var(--color-fd-border)',
              background: 'var(--body)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="lc-readout rounded-full px-2.5 py-1 font-bold"
                  style={{ background: 'var(--orange)', color: 'var(--on-orange)' }}
                >
                  SERIES 01 · 基础必修
                </span>
                <span className="lc-readout" style={{ color: 'var(--ink-muted)' }}>
                  L0 ~ L5 · 16 C++17 LABS + OPS.TD
                </span>
              </div>
              <Link
                href="/docs/foundations/mlir-cpp"
                className="lc-readout font-bold hover:underline underline-offset-4"
                style={{ color: 'var(--orange-ink)' }}
              >
                进入系列 →
              </Link>
            </div>

            <h3 className="lc-serif mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">
              MLIR × C++ 零基础分层实战教程
            </h3>
            <p className="mt-3 max-w-2xl text-sm leading-7 sm:text-base" style={{ color: 'var(--ink-muted)' }}>
              作为 Learn-Compiler 组织最基础的入门必修课：先扫盲 20 个基础名词与 8 个必会 C++ 语法，再讲透 CRTP/Traits、LLVM 工具库、五层嵌套 IR / OpBuilder 设计思路与渐进式降级（Progressive Lowering）引擎模拟。
            </p>

            <div className="mt-6 grid gap-2.5 border-t pt-5 sm:grid-cols-2 lg:grid-cols-3" style={{ borderColor: 'var(--color-fd-border)' }}>
              {[
                ['L0', '名词扫盲词典', '/docs/foundations/mlir-cpp/00-glossary'],
                ['L1', '语言基础（必会）', '/docs/foundations/mlir-cpp/01-l1-cpp-basics'],
                ['L2', '现代惯用法', '/docs/foundations/mlir-cpp/02-l2-modern-idioms'],
                ['L3', 'LLVM 工具库', '/docs/foundations/mlir-cpp/03-l3-llvm-utils'],
                ['L4', 'MLIR 设计模式', '/docs/foundations/mlir-cpp/04-l4-mlir-patterns'],
                ['L5', '渐进式降级思路', '/docs/foundations/mlir-cpp/05-l5-progressive-lowering'],
              ].map(([code, label, href]) => (
                <Link
                  key={code}
                  href={href}
                  className="flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm font-medium transition hover:border-[var(--orange)]"
                  style={{ borderColor: 'var(--color-fd-border)', background: 'var(--cap)' }}
                >
                  <span>
                    <span className="mr-2 font-mono text-xs font-bold" style={{ color: 'var(--orange-ink)' }}>
                      {code}
                    </span>
                    {label}
                  </span>
                  <span style={{ color: 'var(--ink-muted)' }}>→</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 03 · 博客与动态 / Blog                                             */}
      {/* ================================================================= */}
      <section id="blog" className="lc-frame lc-rule-top py-14 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[260px_1fr] lg:gap-x-[var(--col-gap)]">
          <div>
            <p className="lc-readout font-bold" style={{ color: 'var(--orange-ink)' }}>03 · BLOG</p>
            <h2 className="lc-serif mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              博客与动态
            </h2>
            <p className="mt-3 text-sm leading-6" style={{ color: 'var(--ink-muted)' }}>
              方法论、教程发布与源码阅读复盘。
            </p>
            <Link
              href="/blog"
              className="lc-readout mt-4 inline-block font-bold hover:underline underline-offset-4"
              style={{ color: 'var(--orange-ink)' }}
            >
              全部文章 →
            </Link>
          </div>
          <div className="grid gap-4">
            {posts.map((post) => (
              <Link
                key={post.url}
                href={post.url}
                className="group flex flex-col justify-between gap-3 rounded-xl border p-6 transition hover:border-[var(--orange)] sm:flex-row sm:items-center"
                style={{ borderColor: 'var(--color-fd-border)', background: 'var(--body)' }}
              >
                <div className="max-w-2xl">
                  <h3 className="text-lg font-bold tracking-tight group-hover:underline underline-offset-4">
                    {post.data.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6" style={{ color: 'var(--ink-muted)' }}>
                    {post.data.description}
                  </p>
                </div>
                <span className="lc-readout shrink-0 font-bold" style={{ color: 'var(--orange-ink)' }}>
                  阅读全文 →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
