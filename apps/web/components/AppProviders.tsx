'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { SWRConfig } from 'swr';
import { useAppStore } from '@/stores/app-store';
import { ToastViewport } from './ToastViewport';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const theme = useAppStore((state) => state.theme);
  const toggleTheme = useAppStore((state) => state.toggleTheme);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable) {
        return;
      }
      if (event.key === 'u') router.push('/upload');
      if (event.key === 'j') router.push('/jobs');
      if (event.key === 'c') router.push('/candidates');
      if (event.key === 't') toggleTheme();
      if (event.key === '/' && pathname?.startsWith('/candidates')) {
        event.preventDefault();
        document.getElementById('candidate-search')?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [pathname, router, toggleTheme]);

  return (
    <SWRConfig value={{ revalidateOnFocus: false }}>
      {children}
      <ToastViewport />
    </SWRConfig>
  );
}
