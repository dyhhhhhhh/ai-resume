'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { DEFAULT_DEMO_PASSWORD, DEFAULT_DEMO_USERNAME } from '@ai-resume/shared';
import { LockKeyhole, UserRound } from 'lucide-react';
import { apiFetch, ClientApiError } from '@/lib/api/client';
import { useAppStore } from '@/stores/app-store';
import { Button, Input, Panel } from './ui';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const pushToast = useAppStore((state) => state.pushToast);
  const [username, setUsername] = useState(mode === 'login' ? DEFAULT_DEMO_USERNAME : '');
  const [password, setPassword] = useState(mode === 'login' ? DEFAULT_DEMO_PASSWORD : '');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');

    if (!username.trim() || !password.trim()) {
      setError('用户名和密码不能为空');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }

    setLoading(true);
    try {
      await apiFetch(`/api/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      pushToast({ type: 'success', message: mode === 'login' ? '登录成功' : '注册成功' });
      setRedirecting(true);
      window.location.replace('/candidates');
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : '请求失败');
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface p-4">
      <Panel className="w-full max-w-md p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">AI 智能简历分析平台</h1>
          <p className="mt-2 text-sm text-muted">
            {mode === 'login' ? '使用默认账号进入招聘工作台' : '创建一个演示账号'}
          </p>
        </div>
        <form className="space-y-4" onSubmit={submit}>
          <label className="block space-y-1">
            <span className="text-sm font-medium">用户名</span>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
              <Input value={username} onChange={(event) => setUsername(event.target.value)} className="w-full pl-9" />
            </div>
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium">密码</span>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
              <Input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full pl-9"
              />
            </div>
          </label>
          {mode === 'register' ? (
            <label className="block space-y-1">
              <span className="text-sm font-medium">确认密码</span>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="w-full"
              />
            </label>
          ) : (
            <div className="rounded-md border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm text-cyan-800 dark:border-cyan-900 dark:bg-cyan-950 dark:text-cyan-100">
              默认账号：{DEFAULT_DEMO_USERNAME} / {DEFAULT_DEMO_PASSWORD}
            </div>
          )}
          {error ? <p className="rounded-md bg-red-50 p-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={loading || redirecting}>
            {redirecting ? '正在进入工作台...' : loading ? '处理中...' : mode === 'login' ? '登录' : '注册'}
          </Button>
        </form>
        <div className="mt-5 text-center text-sm text-muted">
          {mode === 'login' ? (
            <Link className="text-cyan-600 hover:underline" href="/register">
              没有账号，去注册
            </Link>
          ) : (
            <Link className="text-cyan-600 hover:underline" href="/login">
              已有账号，返回登录
            </Link>
          )}
        </div>
      </Panel>
    </main>
  );
}
