'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import type { CandidateStatus, ResumeDto } from '@ai-resume/shared';
import { CheckSquare, Grid2X2, List, Search, Square, Star } from 'lucide-react';
import { apiFetch, ClientApiError } from '@/lib/api/client';
import { useResumeList } from '@/lib/api/hooks';
import { scoreTone, statusClassNames, statusLabels } from '@/lib/status';
import { useAppStore } from '@/stores/app-store';
import { Badge, Button, Input, Panel, Skeleton } from './ui';

const statusOptions: Array<CandidateStatus | ''> = ['', 'pending', 'screen_passed', 'interviewing', 'hired', 'rejected'];

function topScore(resume: ResumeDto) {
  return resume.scores?.[0]?.overallScore;
}

function displayName(resume: ResumeDto) {
  return resume.candidateProfile?.name || resume.fileName.replace(/\.pdf$/i, '');
}

export function CandidatesClient() {
  const params = useSearchParams();
  const router = useRouter();
  const pushToast = useAppStore((state) => state.pushToast);
  const view = useAppStore((state) => state.candidateView);
  const setView = useAppStore((state) => state.setCandidateView);
  const compareIds = useAppStore((state) => state.compareIds);
  const toggleCompare = useAppStore((state) => state.toggleCompare);
  const [keyword, setKeyword] = useState(params.get('keyword') ?? '');
  const [skill, setSkill] = useState(params.get('skill') ?? '');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [sortBy, setSortBy] = useState(params.get('sortBy') ?? 'uploadedAt');
  const [sortOrder, setSortOrder] = useState(params.get('sortOrder') ?? 'desc');

  const query = useMemo(() => {
    const next = new URLSearchParams();
    if (keyword) next.set('keyword', keyword);
    if (skill) next.set('skill', skill);
    if (status) next.set('status', status);
    next.set('sortBy', sortBy);
    next.set('sortOrder', sortOrder);
    return next.toString();
  }, [keyword, skill, status, sortBy, sortOrder]);

  const { data, error, isLoading, mutate } = useResumeList(query);

  useEffect(() => {
    const timer = window.setTimeout(() => router.replace(`/candidates?${query}`), 250);
    return () => window.clearTimeout(timer);
  }, [query, router]);

  async function updateStatus(resume: ResumeDto, nextStatus: CandidateStatus) {
    try {
      await apiFetch(`/api/resumes/${resume.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      pushToast({ type: 'success', message: '候选人状态已更新' });
      mutate();
    } catch (err) {
      pushToast({ type: 'error', message: err instanceof ClientApiError ? err.message : '状态更新失败' });
    }
  }

  const items = data?.items ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">候选人工作台</h1>
          <p className="mt-1 text-sm text-muted">搜索、筛选、评分和状态流转集中在这里完成。</p>
        </div>
        <div className="flex gap-2">
          <Button variant={view === 'table' ? 'primary' : 'secondary'} onClick={() => setView('table')}>
            <List className="h-4 w-4" />
            表格
          </Button>
          <Button variant={view === 'card' ? 'primary' : 'secondary'} onClick={() => setView('card')}>
            <Grid2X2 className="h-4 w-4" />
            卡片
          </Button>
          <Link href="/compare">
            <Button variant="secondary">对比 {compareIds.length}/3</Button>
          </Link>
        </div>
      </div>

      <Panel className="p-3">
        <div className="grid gap-2 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <Input
              id="candidate-search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="搜索姓名、技能、学校"
              className="w-full pl-9"
            />
          </div>
          <Input value={skill} onChange={(event) => setSkill(event.target.value)} placeholder="技能筛选" />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="focus-ring h-9 rounded-md border border-line bg-panel px-3 text-sm"
          >
            {statusOptions.map((item) => (
              <option key={item} value={item}>
                {item ? statusLabels[item] : '全部状态'}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="focus-ring h-9 rounded-md border border-line bg-panel px-3 text-sm"
          >
            <option value="uploadedAt">上传时间</option>
            <option value="score">综合评分</option>
          </select>
          <select
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            className="focus-ring h-9 rounded-md border border-line bg-panel px-3 text-sm"
          >
            <option value="desc">降序</option>
            <option value="asc">升序</option>
          </select>
        </div>
      </Panel>

      {isLoading ? (
        <Panel className="space-y-3 p-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </Panel>
      ) : error ? (
        <Panel className="p-8 text-center">
          <p className="text-sm text-red-600">候选人列表加载失败</p>
          <Button className="mt-3" variant="secondary" onClick={() => mutate()}>
            重试
          </Button>
        </Panel>
      ) : items.length === 0 ? (
        <Panel className="p-8 text-center">
          <p className="text-base font-medium">暂无候选人</p>
          <p className="mt-1 text-sm text-muted">上传 PDF 简历后会出现在这里。</p>
          <Link href="/upload">
            <Button className="mt-4">上传简历</Button>
          </Link>
        </Panel>
      ) : view === 'table' ? (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-line bg-surface text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">候选人</th>
                  <th className="px-4 py-3">城市/学校</th>
                  <th className="px-4 py-3">技能</th>
                  <th className="px-4 py-3">评分</th>
                  <th className="px-4 py-3">状态</th>
                  <th className="px-4 py-3">上传时间</th>
                  <th className="px-4 py-3">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((resume) => (
                  <tr key={resume.id} className="hover:bg-surface">
                    <td className="px-4 py-3">
                      <Link className="font-medium text-cyan-600 hover:underline" href={`/candidates/${resume.id}`}>
                        {displayName(resume)}
                      </Link>
                      <div className="text-xs text-muted">{resume.fileName}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{resume.candidateProfile?.city || '-'}</div>
                      <div className="text-xs text-muted">{resume.candidateProfile?.education?.[0]?.school || '-'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex max-w-xs flex-wrap gap-1">
                        {(resume.candidateProfile?.skills ?? []).slice(0, 4).map((item) => (
                          <Badge key={item}>{item}</Badge>
                        ))}
                      </div>
                    </td>
                    <td className={`px-4 py-3 text-lg font-semibold ${scoreTone(topScore(resume))}`}>
                      {topScore(resume) ?? '-'}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={resume.candidateProfile?.status ?? 'pending'}
                        onChange={(event) => updateStatus(resume, event.target.value as CandidateStatus)}
                        className="focus-ring h-8 rounded-md border border-line bg-panel px-2 text-xs"
                      >
                        {statusOptions.filter(Boolean).map((item) => (
                          <option key={item} value={item}>
                            {statusLabels[item as CandidateStatus]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-muted">{new Date(resume.uploadedAt).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Link href={`/candidates/${resume.id}`}>
                          <Button variant="secondary">详情</Button>
                        </Link>
                        <Button variant="ghost" onClick={() => toggleCompare(resume.id)}>
                          {compareIds.includes(resume.id) ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                          对比
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {items.map((resume) => (
            <Panel key={resume.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link className="text-base font-semibold text-cyan-600 hover:underline" href={`/candidates/${resume.id}`}>
                    {displayName(resume)}
                  </Link>
                  <p className="mt-1 text-sm text-muted">{resume.candidateProfile?.workExperiences?.[0]?.summary || resume.fileName}</p>
                </div>
                <div className={`text-2xl font-semibold ${scoreTone(topScore(resume))}`}>{topScore(resume) ?? '-'}</div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {(resume.candidateProfile?.skills ?? []).slice(0, 6).map((item) => (
                  <Badge key={item}>{item}</Badge>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <Badge className={statusClassNames[resume.candidateProfile?.status ?? 'pending']}>
                  {statusLabels[resume.candidateProfile?.status ?? 'pending']}
                </Badge>
                <Button variant="secondary" onClick={() => toggleCompare(resume.id)}>
                  <Star className="h-4 w-4" />
                  对比
                </Button>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
