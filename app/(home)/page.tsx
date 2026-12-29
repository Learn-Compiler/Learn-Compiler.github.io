import Link from 'next/link';

const TRACKS = [
  {
    code: '00 · Foundations',
    title: '最基础必修：MLIR × C++（L0 ~ L5）',
    badge: '已上线 · 必修',
    href: '/docs/foundations/mlir-cpp',
    desc: '零基础编程小白直通车：20 个名词扫盲、8 个必会 C++ 语法、CRTP/Traits、LLVM 工具库、嵌套 IR 与渐进式降级模拟器，附 16 个可运行 C++17 实验。',
    highlight: true,
  },
  {
    code: '01 · Frontend',
    title: '编译器前端',
    badge: '规划中',
    href: '/docs/frontend',
    desc: 'Lexer、Parser、AST、语义分析与类型检查（从 Toy / Kaleidoscope 语言前端入手）。',
  },
  {
    code: '02 · MLIR',
    title: 'MLIR 进阶与 Pass 开发',
    badge: '规划中',
    href: '/docs/mlir',
    desc: '自定义 Dialect、TableGen/ODS、OpInterface、Transform 方言与 Bufferization 实战。',
  },
  {
    code: '03 · LLVM',
    title: 'LLVM IR 与代码生成',
    badge: '规划中',
    href: '/docs/llvm',
    desc: 'LLVM Pass、SelectionDAG / GlobalISel、指令选择与寄存器分配原理。',
  },
  {
    code: '04 · Backend & Arch',
    title: '体系结构与性能调优',
    badge: '规划中',
    href: '/docs/backend-arch',
    desc: 'RISC-V RVV 向量扩展、Cache 局部性、矩阵乘法优化与微基准测试。',
  },
  {
    code: '05 · Projects',
    title: '端到端实战项目',
    badge: '规划中',
    href: '/docs/projects',
    desc: 'AI 编译器端到端算子降级、Triton 后端开发与真实 RTL / 仿真器验证。',
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-14 sm:py-20">
      <section className="rounded-2xl border border-fd-border bg-fd-card px-7 py-10 sm:px-12 sm:py-14">
        <div className="inline-flex items-center gap-2 rounded-full border border-fd-border bg-fd-secondary px-3 py-1 text-xs font-semibold text-fd-primary">
          <span>Learn-Compiler</span>
          <span className="text-fd-muted-foreground">·</span>
          <span className="text-fd-muted-foreground">开源编译器学习路线与实验库</span>
        </div>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
          从零开始，系统学透编译器
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-fd-muted-foreground sm:text-lg">
          按编译流水线分层组织的开源学习门户。每一篇教程都遵循统一结构：核心直觉 + 架构图解 + 最小可运行代码 + 实测输出 + 练习提示。所有实验代码由 GitHub Actions 自动编译验证。
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/docs/foundations/mlir-cpp"
            className="inline-flex items-center justify-center rounded-lg bg-fd-primary px-5 py-2.5 text-sm font-semibold text-fd-primary-foreground transition hover:opacity-90"
          >
            从基础必修开始：MLIR × C++ →
          </Link>
          <Link
            href="/docs/foundations/mlir-cpp/examples"
            className="inline-flex items-center justify-center rounded-lg border border-fd-border bg-fd-background px-5 py-2.5 text-sm font-semibold transition hover:border-fd-primary hover:text-fd-primary"
          >
            打开 17 份代码实验室
          </Link>
          <Link
            href="/docs/templates"
            className="inline-flex items-center justify-center rounded-lg border border-fd-border bg-fd-background px-5 py-2.5 text-sm font-semibold transition hover:border-fd-primary hover:text-fd-primary"
          >
            查看学习写作模板
          </Link>
        </div>
      </section>

      <section className="mt-14">
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight">六大学习板块</h2>
          <p className="mt-1 text-sm text-fd-muted-foreground">
            按学习顺序从上到下推进；每个板块拥有独立的文档目录与配套可运行实验。
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TRACKS.map((t) => (
            <Link
              key={t.code}
              href={t.href}
              className={`group flex flex-col rounded-xl border p-5 transition hover:-translate-y-0.5 hover:border-fd-primary ${
                t.highlight
                  ? 'border-fd-primary/60 bg-fd-primary/5'
                  : 'border-fd-border bg-fd-card'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold text-fd-primary">{t.code}</span>
                <span className="rounded-full bg-fd-secondary px-2 py-0.5 font-medium text-fd-muted-foreground">
                  {t.badge}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-bold tracking-tight group-hover:text-fd-primary">
                {t.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-fd-muted-foreground">{t.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
