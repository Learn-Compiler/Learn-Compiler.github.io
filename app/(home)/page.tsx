import Link from 'next/link';
import { blog } from '@/lib/source';

const FEATURES = [
  {
    title: '多系列独立文档',
    desc: '基于 Fumadocs Root Folder 机制，每一套教程拥有独立的侧边栏与目录树，随写随加、互不混杂。',
  },
  {
    title: '代码即验证证据',
    desc: '核心概念配套零外部依赖的 C++17 / TableGen 实验，放在 labs/ 下由 GitHub Actions 自动编译运行。',
  },
  {
    title: '博客 + 教程双轮驱动',
    desc: '系统教程沉淀在 /docs，阶段复盘、源码追踪与学习方法论写在 /blog，长期可持续演进。',
  },
  {
    title: '开箱即用的现代体验',
    desc: '全站简体中文（zh-CN）、Shiki 语法高亮、深浅色主题、Orama 本地静态搜索与一键部署 GitHub Pages。',
  },
];

export default function HomePage() {
  const posts = blog.getPages().slice(0, 3);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-14 sm:py-20">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-fd-border bg-fd-card px-7 py-12 sm:px-14 sm:py-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-fd-border bg-fd-secondary px-3 py-1 text-xs font-semibold">
          <span className="h-2 w-2 rounded-full bg-fd-primary" />
          <span className="text-fd-foreground">Learn-Compiler</span>
          <span className="text-fd-muted-foreground">·</span>
          <span className="text-fd-muted-foreground">开源编译器学习组织</span>
        </div>
        <h1 className="mt-6 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.15]">
          系统学习编译器的
          <br className="hidden sm:block" />
          开源博客与系列教程
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-fd-muted-foreground sm:text-lg">
          基于 Fumadocs 构建的组织知识库。我们用「直觉图解 + 可运行最小代码 + 真实输出 + 练习提示」的方式，从最基础的 C++ / MLIR 一路拆解到 LLVM、体系结构与 AI 编译器。
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/docs"
            className="inline-flex items-center justify-center rounded-lg bg-fd-primary px-5 py-2.5 text-sm font-semibold text-fd-primary-foreground transition hover:opacity-90"
          >
            浏览教程文档 →
          </Link>
          <Link
            href="/blog"
            className="inline-flex items-center justify-center rounded-lg border border-fd-border bg-fd-background px-5 py-2.5 text-sm font-semibold transition hover:border-fd-primary hover:text-fd-primary"
          >
            阅读组织博客
          </Link>
          <Link
            href="/about"
            className="inline-flex items-center justify-center rounded-lg border border-fd-border bg-fd-background px-5 py-2.5 text-sm font-semibold transition hover:border-fd-primary hover:text-fd-primary"
          >
            关于与贡献
          </Link>
        </div>
      </section>

      {/* Organization Highlights */}
      <section className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="rounded-xl border border-fd-border bg-fd-card p-5"
          >
            <h2 className="text-base font-bold tracking-tight">{f.title}</h2>
            <p className="mt-2 text-sm leading-6 text-fd-muted-foreground">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* Published Series */}
      <section className="mt-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">已发布系列教程</h2>
            <p className="mt-1 text-sm text-fd-muted-foreground">
              每个系列在 /docs 下拥有独立侧边栏，后续新系列将按同样规范持续扩充。
            </p>
          </div>
          <Link
            href="/docs"
            className="text-sm font-semibold text-fd-primary hover:underline shrink-0"
          >
            进入 /docs →
          </Link>
        </div>
        <Link
          href="/docs/foundations/mlir-cpp"
          className="group block rounded-2xl border border-fd-primary/40 bg-fd-primary/5 p-6 transition hover:-translate-y-0.5 hover:border-fd-primary sm:p-8"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-fd-primary px-2.5 py-0.5 font-semibold text-fd-primary-foreground">
              系列 01 · 基础必修
            </span>
            <span className="rounded-full bg-fd-secondary px-2.5 py-0.5 font-medium text-fd-muted-foreground">
              L0 ~ L5 · 16 个 C++17 实验 + ops.td
            </span>
          </div>
          <h3 className="mt-4 text-2xl font-bold tracking-tight group-hover:text-fd-primary">
            MLIR × C++ 零基础分层实战教程
          </h3>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-fd-muted-foreground sm:text-base">
            作为整个组织的最基础必修课，从 20 个入门名词和 8 个必会 C++ 语法出发，一路打通 CRTP/Traits、LLVM 工具库、五层嵌套 IR / OpBuilder 设计模式与渐进式降级（Progressive Lowering）引擎模拟。
          </p>
          <div className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-fd-primary">
            开始学习 →
          </div>
        </Link>
      </section>

      {/* Latest Blog Posts */}
      <section className="mt-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">最新博客</h2>
            <p className="mt-1 text-sm text-fd-muted-foreground">
              记录组织动态、学习路线思考与系列教程发布日志。
            </p>
          </div>
          <Link
            href="/blog"
            className="text-sm font-semibold text-fd-primary hover:underline shrink-0"
          >
            全部文章 →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {posts.map((post) => (
            <Link
              key={post.url}
              href={post.url}
              className="group flex flex-col rounded-xl border border-fd-border bg-fd-card p-6 transition hover:-translate-y-0.5 hover:border-fd-primary"
            >
              <span className="text-xs font-medium text-fd-primary">博客文章</span>
              <h3 className="mt-2 text-lg font-bold tracking-tight group-hover:text-fd-primary">
                {post.data.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-fd-muted-foreground">
                {post.data.description}
              </p>
              <span className="mt-auto pt-4 text-xs font-semibold text-fd-foreground group-hover:text-fd-primary">
                阅读全文 →
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
