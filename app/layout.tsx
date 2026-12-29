import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { appName } from '@/lib/shared';
import { Provider } from '@/components/provider';
import './global.css';

const inter = Inter({
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://learn-compiler.github.io'),
  title: { default: `${appName} — 编译器学习路线与实战教程`, template: `%s | ${appName}` },
  description:
    'Learn-Compiler 开源学习知识库：从 C++ 基础、MLIR 设计与渐进式降级出发，涵盖前端、LLVM、RISC-V RVV 与 AI 编译器实战。',
};

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="zh-CN" className={inter.className} suppressHydrationWarning>
      <body className="flex flex-col min-h-screen">
        <Provider>{children}</Provider>
      </body>
    </html>
  );
}
