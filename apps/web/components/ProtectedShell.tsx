'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BriefcaseBusiness, FileUp, GitCompare, LogOut, Menu, Moon, Sun, Users, X } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { useMe } from '@/lib/api/hooks';
import { useAppStore } from '@/stores/app-store';
import { Button, Skeleton } from './ui';

const nav = [
  { href: '/upload', label: '上传简历', icon: FileUp },
  { href: '/jobs', label: 'JD 配置', icon: BriefcaseBusiness },
  { href: '/candidates', label: '候选人', icon: Users },
  { href: '/compare', label: '候选人对比', icon: GitCompare },
];

export function ProtectedShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { data: me, error, isLoading } = useMe();
  const theme = useAppStore((state) => state.theme);
  const toggleTheme = useAppStore((state) => state.toggleTheme);
  const pushToast = useAppStore((state) => state.pushToast);

  useEffect(() => {
    if (error) router.replace('/login');
  }, [error, router]);

  async function logout() {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    router.replace('/login');
  }

  function renderNav(onNavigate?: () => void) {
    return nav.map((item) => {
      const Icon = item.icon;
      const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          className={`focus-ring flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${
            active ? 'bg-cyan-600 text-white' : 'text-muted hover:bg-surface hover:text-ink'
          }`}
        >
          <Icon className="h-4 w-4 shrink-0" />
          {item.label}
        </Link>
      );
    });
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface p-8">
        <div className="w-full max-w-5xl space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96 w-full" />
        </div>
      </main>
    );
  }

  if (!me) return null;

  return (
    <div className="min-h-screen bg-surface text-ink">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-panel lg:block">
        <div className="flex h-16 items-center border-b border-line px-5">
          <div>
            <div className="text-base font-semibold">AI 智能简历分析平台</div>
            <div className="text-xs text-muted">Recruiting Workspace</div>
          </div>
        </div>
        <nav className="space-y-1 p-3">{renderNav()}</nav>
      </aside>
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="移动端目录">
          <button
            type="button"
            aria-label="关闭目录"
            className="absolute inset-0 bg-slate-950/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-line bg-panel shadow-soft">
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <div>
                <div className="text-sm font-semibold">AI 智能简历分析平台</div>
                <div className="text-xs text-muted">Recruiting Workspace</div>
              </div>
              <Button variant="ghost" title="关闭目录" onClick={() => setMobileNavOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <nav className="space-y-1 p-3">{renderNav(() => setMobileNavOpen(false))}</nav>
          </aside>
        </div>
      ) : null}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-panel/95 px-3 backdrop-blur sm:px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="secondary"
              className="shrink-0 lg:hidden"
              title="打开目录"
              aria-label="打开目录"
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">当前用户：{me.username}</div>
              <div className="hidden truncate text-xs text-muted sm:block">SSE 进度、PDF 预览、评分和对比均走后端鉴权</div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="secondary"
              title="切换主题（t）"
              onClick={() => {
                toggleTheme();
                pushToast({ type: 'info', message: '主题已切换' });
              }}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button variant="secondary" onClick={logout}>
              <LogOut className="h-4 w-4" />
              退出
            </Button>
          </div>
        </header>
        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
