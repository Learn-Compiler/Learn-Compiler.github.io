import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { blog } from '@/lib/source';
import { getMDXComponents } from '@/components/mdx';

export default async function BlogPostPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const page = blog.getPage([slug]);
  if (!page) notFound();

  const { body: MDX } = await page.data.load();

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12 sm:py-16">
      <Link
        href="/blog"
        className="inline-flex items-center gap-1 text-sm font-medium text-fd-muted-foreground transition hover:text-fd-primary"
      >
        ← 返回博客列表
      </Link>
      <header className="mt-6 border-b border-fd-border pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          {page.data.title}
        </h1>
        {page.data.description && (
          <p className="mt-3 text-base text-fd-muted-foreground">{page.data.description}</p>
        )}
      </header>
      <article className="prose mt-8 max-w-none">
        <MDX components={getMDXComponents()} />
      </article>
    </main>
  );
}

export async function generateStaticParams() {
  return blog.getPages().map((page) => ({
    slug: page.slugs[0],
  }));
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const page = blog.getPage([slug]);
  if (!page) notFound();
  return {
    title: page.data.title,
    description: page.data.description,
  };
}
