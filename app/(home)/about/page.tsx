import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '关于组织',
  description: '了解 Learn-Compiler 的定位、仓库结构与内容组织规范。',
};

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-14 sm:py-16">
      <div className="border-b border-fd-border pb-6">
        <div className="text-xs font-semibold tracking-wider text-fd-primary">ABOUT</div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
          关于 Learn-Compiler
        </h1>
        <p className="mt-3 text-base leading-7 text-fd-muted-foreground">
          Learn-Compiler 是一个以「可理解、可运行、可长期沉淀」为原则的开源编译器学习组织站点，基于 Fumadocs 与 Next.js 静态导出构建。
        </p>
      </div>

      <section className="prose mt-8 max-w-none">
        <h2>仓库结构</h2>
        <ul>
          <li>
            <code>content/docs/</code>：系统化的系列教程。每个新系列都是独立文件夹并在{' '}
            <code>meta.json</code> 中设置 <code>&quot;root&quot;: true</code>，彼此侧边栏完全隔离。
          </li>
          <li>
            <code>content/blog/</code>：组织博客、学习日志、论文精读与源码追踪复盘。
          </li>
          <li>
            <code>labs/</code>：与教程一一对应的可独立编译运行源码，由 GitHub Actions 自动验证。
          </li>
          <li>
            <code>templates/</code>：统一写作模板（6 段式教程、论文精读、源码追踪），保存在仓库根目录供随时复制。
          </li>
        </ul>

        <h2>如何新增一个新系列或博客？</h2>
        <ol>
          <li>
            <strong>新增博客文章</strong>：在 <code>content/blog/</code> 下新建{' '}
            <code>my-post.mdx</code>，填好 <code>title</code> 和 <code>description</code> 即可自动出现在{' '}
            <Link href="/blog">/blog</Link> 与首页「最新博客」。
          </li>
          <li>
            <strong>新增教程系列</strong>：在 <code>content/docs/foundations/</code>（或{' '}
            <code>content/docs/</code>）下新建目录，放入 <code>meta.json</code> 并加上{' '}
            <code>&quot;root&quot;: true</code>，即可获得独立的侧边栏切换入口。
          </li>
          <li>
            <strong>保持代码可验证</strong>：新增 C++ / TableGen 实验请放入 <code>labs/</code> 并接入{' '}
            <code>Makefile</code>。
          </li>
        </ol>

        <h2>致谢与协议</h2>
        <p>
          仓库基于 BSD-3-Clause 协议开源。首个基础系列《MLIR × C++ 零基础分层实战教程》参考整理自知乎作者
          Arthur 的文章《读 MLIR 前的 C++ 功力地图》，仅作非商业学习整理与教学扩充。
        </p>
      </section>
    </main>
  );
}
