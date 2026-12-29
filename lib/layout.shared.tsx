import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { appName, gitConfig } from './shared';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="inline-flex items-center gap-2 font-bold tracking-tight">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-fd-primary text-xs font-mono font-extrabold text-fd-primary-foreground">
            IR
          </span>
          <span>{appName}</span>
        </span>
      ),
    },
    links: [
      {
        text: '学习文档',
        url: '/docs',
        active: 'nested-url',
      },
      {
        text: '必修：MLIR × C++',
        url: '/docs/foundations/mlir-cpp',
        active: 'nested-url',
      },
      {
        text: '代码实验室',
        url: '/docs/foundations/mlir-cpp/examples',
      },
      {
        text: '文档模板',
        url: '/docs/templates',
      },
    ],
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
  };
}
