import Link from 'next/link';

const MODULES = [
  {
    code: 'L0',
    title: '名词扫盲词典',
    badge: '先读一遍',
    href: '/docs/foundations/mlir-cpp/00-glossary',
    desc: '20 个 C++ 与 MLIR 高频基础黑话大白话图解：编译期/运行期、栈/堆、指针、SSA、Region、Attribute、Location、Lowering。',
  },
  {
    code: 'L1',
    title: '语言基础',
    badge: '必会 · 8 例',
    href: '/docs/foundations/mlir-cpp/01-l1-cpp-basics',
    desc: '命名空间、类与对象、const & 零拷贝借用、模板、std::move、unique_ptr、Lambda、虚函数多态与报错避坑表。',
    highlight: true,
  },
  {
    code: 'L2',
    title: '现代惯用法',
    badge: '读懂即可 · 2 例',
    href: '/docs/foundations/mlir-cpp/02-l2-modern-idioms',
    desc: '模板特化、if constexpr、enable_if、CRTP、Traits 空标签类，以及 Trait vs Interface 选型对比。',
  },
  {
    code: 'L3',
    title: 'LLVM 工具库',
    badge: '高频查表 · 1 例',
    href: '/docs/foundations/mlir-cpp/03-l3-llvm-utils',
    desc: '纯 C++ 模拟 StringRef / ArrayRef / SmallVector / LogicalResult / FailureOr，附标准库平替速查表。',
  },
  {
    code: 'L4',
    title: 'MLIR 设计模式',
    badge: '核心重点 · 4 例',
    href: '/docs/foundations/mlir-cpp/04-l4-mlir-patterns',
    desc: '五层嵌套 IR、OpBuilder、Def-Use/RAUW、句柄与类型唯一化、classof 三件套、TableGen (ODS) 与同层重写。',
    highlight: true,
  },
  {
    code: 'L5',
    title: '渐进式降级思路',
    badge: '核心重点 · 实战',
    href: '/docs/foundations/mlir-cpp/05-l5-progressive-lowering',
    desc: 'Progressive Lowering、Dialect Conversion 四大件模拟、胶水 cast 消除、真实上游源码逐行破译与 PassManager。',
    highlight: true,
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-14 sm:py-20">
      <section className="rounded-2xl border border-fd-border bg-fd-card px-7 py-10 sm:px-12 sm:py-14">
        <div className="inline-flex items-center gap-2 rounded-full border border-fd-border bg-fd-secondary px-3 py-1 text-xs font-semibold text-fd-primary">
          <span>Learn-Compiler</span>
          <span className="text-fd-muted-foreground">·</span>
          <span className="text-fd-muted-foreground">简体中文 · 零基础必修教程</span>
        </div>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
          MLIR × C++ 零基础分层实战教程
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-fd-muted-foreground sm:text-lg">
          面向编程小白的编译器入门主线：从最基础的 C++ 语法出发，一路打通 MLIR 嵌套 IR 设计思路与渐进式降级（Progressive Lowering）。配套 16 个零依赖 C++17 示例与 1 个 TableGen 示例，全部通过 CI 编译验证。
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/docs/foundations/mlir-cpp/00-glossary"
            className="inline-flex items-center justify-center rounded-lg bg-fd-primary px-5 py-2.5 text-sm font-semibold text-fd-primary-foreground transition hover:opacity-90"
          >
            从 L0 名词扫盲开始 →
          </Link>
          <Link
            href="/docs/foundations/mlir-cpp"
            className="inline-flex items-center justify-center rounded-lg border border-fd-border bg-fd-background px-5 py-2.5 text-sm font-semibold transition hover:border-fd-primary hover:text-fd-primary"
          >
            查看课程总览
          </Link>
          <Link
            href="/docs/foundations/mlir-cpp/examples"
            className="inline-flex items-center justify-center rounded-lg border border-fd-border bg-fd-background px-5 py-2.5 text-sm font-semibold transition hover:border-fd-primary hover:text-fd-primary"
          >
            打开 17 份代码实验室
          </Link>
        </div>
      </section>

      <section className="mt-14">
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight">课程结构（L0 ~ L5）</h2>
          <p className="mt-1 text-sm text-fd-muted-foreground">
            按投入优先级分层学习，每一章均配有完整可运行代码、实测输出与折叠练习提示。
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => (
            <Link
              key={m.code}
              href={m.href}
              className={`group flex flex-col rounded-xl border p-5 transition hover:-translate-y-0.5 hover:border-fd-primary ${
                m.highlight
                  ? 'border-fd-primary/60 bg-fd-primary/5'
                  : 'border-fd-border bg-fd-card'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold text-fd-primary">{m.code}</span>
                <span className="rounded-full bg-fd-secondary px-2 py-0.5 font-medium text-fd-muted-foreground">
                  {m.badge}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-bold tracking-tight group-hover:text-fd-primary">
                {m.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-fd-muted-foreground">{m.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
