import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { baseOptions } from '@/lib/layout.shared';
import './landing.css';

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <HomeLayout
      {...baseOptions()}
      className="landing overflow-x-clip selection:bg-orange selection:text-on-orange [--fd-layout-width:calc(min(100vw-2*var(--gutter),var(--max))+32px)]"
    >
      {children}
    </HomeLayout>
  );
}
