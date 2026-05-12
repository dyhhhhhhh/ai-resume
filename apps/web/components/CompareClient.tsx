'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { ResumeDto, ScoreResultDto } from '@ai-resume/shared';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { apiFetch, ClientApiError } from '@/lib/api/client';
import { useJobs, useResumeList } from '@/lib/api/hooks';
import { scoreTone, statusClassNames, statusLabels } from '@/lib/status';
import { useAppStore } from '@/stores/app-store';
import { Badge, Button, Panel, Skeleton } from './ui';

export function CompareClient() {
  const compareIds = useAppStore((state) => state.compareIds);
  const removeCompare = useAppStore((state) => state.removeCompare);
  const clearCompare = useAppStore((state) => state.clearCompare);
  const pushToast = useAppStore((state) => state.pushToast);
  const { data: list, isLoading } = useResumeList('pageSize=100&sortBy=uploadedAt&sortOrder=desc');
  const { data: jobs = [] } = useJobs();
  const [candidates, setCandidates] = useState<ResumeDto[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [selectedJobIds, setSelectedJobIds] = useState<string[]>([]);
  const [jobScores, setJobScores] = useState<ScoreResultDto[]>([]);
  const [loadingCompare, setLoadingCompare] = useState(false);

  useEffect(() => {
    if (!selectedResumeId && list?.items[0]) setSelectedResumeId(list.items[0].id);
  }, [list, selectedResumeId]);

  useEffect(() => {
    if (!jobs.length || selectedJobIds.length) return;
    setSelectedJobIds(jobs.slice(0, 3).map((job) => job.id));
  }, [jobs, selectedJobIds.length]);

  useEffect(() => {
    async function load() {
      if (compareIds.length < 2) {
        setCandidates([]);
        return;
      }
      try {
        const data = await apiFetch<{ candidates: ResumeDto[] }>('/api/compare/candidates', {
          method: 'POST',
          body: JSON.stringify({ resumeIds: compareIds }),
        });
        setCandidates(data.candidates);
      } catch (err) {
        pushToast({ type: 'error', message: err instanceof ClientApiError ? err.message : '候选人对比失败' });
      }
    }
    load();
  }, [compareIds, pushToast]);

  const candidateChart = useMemo(
    () =>
      candidates.map((candidate) => ({
        name: candidate.candidateProfile?.name || candidate.fileName,
        score: candidate.scores?.[0]?.overallScore ?? 0,
      })),
    [candidates],
  );

  async function compareJobs() {
    if (!selectedResumeId || selectedJobIds.length === 0) return;
    setLoadingCompare(true);
    try {
      const data = await apiFetch<{ resumeId: string; scores: ScoreResultDto[] }>('/api/compare/jobs', {
        method: 'POST',
        body: JSON.stringify({ resumeId: selectedResumeId, jobIds: selectedJobIds }),
      });
      setJobScores(data.scores);
      pushToast({ type: 'success', message: '多 JD 对比已更新' });
    } catch (err) {
      pushToast({ type: 'error', message: err instanceof ClientApiError ? err.message : '多 JD 对比失败' });
    } finally {
      setLoadingCompare(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">候选人与多 JD 对比</h1>
          <p className="mt-1 text-sm text-muted">最多 3 位候选人并排对比；同一候选人可对多个 JD 生成评分差异。</p>
        </div>
        <Button variant="secondary" onClick={clearCompare}>清空候选人对比</Button>
      </div>

      <Panel className="p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">候选人对比</h2>
          <Link href="/candidates" className="text-sm text-cyan-600 hover:underline">去列表选择</Link>
        </div>
        {compareIds.length < 2 ? (
          <div className="rounded-md border border-line bg-surface p-6 text-center text-sm text-muted">
            请先在候选人列表中选择 2-3 位候选人。
          </div>
        ) : candidates.length === 0 ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="grid gap-3 md:grid-cols-3">
              {candidates.map((candidate) => {
                const profile = candidate.candidateProfile;
                const score = candidate.scores?.[0];
                return (
                  <div key={candidate.id} className="rounded-lg border border-line bg-surface p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link className="font-semibold text-cyan-600 hover:underline" href={`/candidates/${candidate.id}`}>
                          {profile?.name || candidate.fileName}
                        </Link>
                        <p className="mt-1 text-xs text-muted">{profile?.city || '-'}</p>
                      </div>
                      <button className="text-xs text-muted hover:text-red-600" onClick={() => removeCompare(candidate.id)}>移除</button>
                    </div>
                    <div className={`mt-4 text-3xl font-semibold ${scoreTone(score?.overallScore)}`}>{score?.overallScore ?? '-'}</div>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {(profile?.skills ?? []).slice(0, 5).map((skill) => <Badge key={skill}>{skill}</Badge>)}
                    </div>
                    <Badge className={`mt-4 ${statusClassNames[profile?.status ?? 'pending']}`}>
                      {statusLabels[profile?.status ?? 'pending']}
                    </Badge>
                    <p className="mt-3 line-clamp-3 text-sm text-muted">{score?.aiComment || '暂无评分评语'}</p>
                  </div>
                );
              })}
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={candidateChart}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} />
                  <Bar dataKey="score" fill="#0891b2" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </Panel>

      <Panel className="p-4">
        <h2 className="font-semibold">多 JD 评分对比</h2>
        {isLoading ? (
          <Skeleton className="mt-4 h-28 w-full" />
        ) : (
          <div className="mt-4 grid gap-3 lg:grid-cols-[260px_minmax(0,1fr)_120px]">
            <select
              value={selectedResumeId}
              onChange={(event) => setSelectedResumeId(event.target.value)}
              className="focus-ring h-9 rounded-md border border-line bg-panel px-3 text-sm"
            >
              {(list?.items ?? []).map((resume) => (
                <option key={resume.id} value={resume.id}>
                  {resume.candidateProfile?.name || resume.fileName}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-2">
              {jobs.map((job) => {
                const checked = selectedJobIds.includes(job.id);
                return (
                  <label key={job.id} className="flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedJobIds((current) =>
                          checked ? current.filter((id) => id !== job.id) : [...current, job.id],
                        )
                      }
                    />
                    {job.title}
                  </label>
                );
              })}
            </div>
            <Button onClick={compareJobs} disabled={loadingCompare || !selectedResumeId || !selectedJobIds.length}>
              {loadingCompare ? '处理中...' : '开始对比'}
            </Button>
          </div>
        )}

        {jobScores.length ? (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-line text-xs uppercase text-muted">
                <tr>
                  <th className="py-2">JD</th>
                  <th className="py-2">综合</th>
                  <th className="py-2">技能</th>
                  <th className="py-2">经验</th>
                  <th className="py-2">教育</th>
                  <th className="py-2">AI 评语</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {jobScores.map((score) => (
                  <tr key={score.id}>
                    <td className="py-3 font-medium">{score.job?.title ?? score.jobId}</td>
                    <td className={`py-3 text-lg font-semibold ${scoreTone(score.overallScore)}`}>{score.overallScore}</td>
                    <td className="py-3">{score.skillScore}</td>
                    <td className="py-3">{score.experienceScore}</td>
                    <td className="py-3">{score.educationScore}</td>
                    <td className="py-3 text-muted">{score.aiComment}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Panel>
    </div>
  );
}
