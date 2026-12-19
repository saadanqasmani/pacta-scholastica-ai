import { ReactNode } from 'react';
import { Header } from './Header';
import { Navigation, MobileTabBar, Sidebar } from './Navigation';
import { ImgIpiStrip } from './ImgIpiStrip';
import { AskAI } from '@/components/ai/AskAI';

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-[100dvh]">
      <Header />
      <div className="flex">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <Navigation />
          <ImgIpiStrip />
          <main className="mx-auto max-w-[1400px] px-3 pb-32 pt-5 md:px-4 lg:pb-16">
            {children}
          </main>
        </div>
      </div>
      <MobileTabBar />
      <AskAI />
    </div>
  );
}
