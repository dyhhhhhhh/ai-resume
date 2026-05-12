'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { CandidateStatus, EducationItem, ProjectItem, WorkExperienceItem } from '@ai-resume/shared';
import { Bar, BarChart, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { Activity, FileText, Save, Sparkles } from 'lucide-react';
import { API_BASE_URL, apiFetch, ClientApiError, createEventSource } from '@/lib/api/client';
import { useJobs, useResume } from '@/lib/api/hooks';
import { scoreTone, statusClassNames, statusLabels } from '@/lib/status';
import { useAppStore } from '@/stores/app-store';
import { Badge, Button, Input, Panel, Skeleton, Textarea } from './ui';

interface EditableProfile {
  name: string;
  phone: string;
  email: string;
  city: string;
  status: CandidateStatus;
  skills: string;
  education: string;
  workExperiences: string;
  projects: string;
}

function stringify(value: unknown) {
  return JSON.stringify(value ?? [], null, 2);
}

function parseJsonArray<T>(value: string, fallback: T[]): T[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function CandidateDetailClient({ id }: { id: string }) {
  const { data: resume, isLoading, error, mutate } = useResume(id);
  const { data: jobs = [] } = useJobs();
  const pushToast = useAppStore((state) => state.pushToast);
  const [editing, setEditing] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [events, setEvents] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<EditableProfile>({
    name: '',
    phone: '',
    email: '',
    city: '',
    status: 'pending',
    skills: '',
    education: '[]',
    workExperiences: '[]',
    projects: '[]',
  });

  useEffect(() => {
    if (!resume) return;
    const current = resume.candidateProfile;
    setProfile({
      name: current?.name ?? '',
      phone: current?.phone ?? '',
      email: current?.email ?? '',
      city: current?.city ?? '',
      status: current?.status ?? 'pending',
      skills: current?.skills.join(', ') ?? '',
      education: stringify(current?.education),
      workExperiences: stringify(current?.workExperiences),
      projects: stringify(current?.projects),
    });
  }, [resume]);

  useEffect(() => {
    if (!selectedJobId && jobs[0]) setSelectedJobId(jobs[0].id);
  }, [jobs, selectedJobId]);

  const topScore = resume?.scores?.[0];
  const chartData = useMemo(
    () =>
      topScore
        ? [
            { name: '技能', score: topScore.skillScore },
            { name: '经验', score: topScore.experienceScore },
            { name: '教育', score: topScore.educationScore },
          ]
        : [],
    [topScore],
  );

  async function saveProfile() {
    if (!resume) return;
    setSaving(true);
    try {
      await apiFetch(`/api/resumes/${resume.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          email: profile.email,
          city: profile.city,
          status: profile.status,
          skills: profile.skills
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
          education: parseJsonArray<EducationItem>(profile.education, []),
          workExperiences: parseJsonArray<WorkExperienceItem>(profile.workExperiences, []),
          projects: parseJsonArray<ProjectItem>(profile.projects, []),
        }),
      });
      pushToast({ type: 'success', message: '候选人信息已保存' });
      setEditing(false);
      mutate();
    } catch (err) {
      pushToast({ type: 'error', message: err instanceof ClientApiError ? err.message : '保存失败' });
    } finally {
      setSaving(false);
    }
  }

  function startExtract() {
    if (!resume) return;
    setEvents(['开始连接 AI 信息提取流']);
    const source = createEventSource(`/api/resumes/${resume.id}/extract/stream`);
    ['started', 'chunk', 'profile', 'completed', 'error'].forEach((eventName) => {
      source.addEventListener(eventName, (event) => {
        const data = JSON.parse((event as MessageEvent).data);
        setEvents((prev) => [...prev, `${eventName}: ${data.message ?? data.stage ?? data.code ?? 'updated'}`]);
        if (eventName === 'profile' || eventName === 'completed') mutate();
        if (eventName === 'completed' || eventName === 'error') source.close();
      });
    });
  }

  async function startScore() {
    if (!resume || !selectedJobId) return;
    setEvents(['开始连接 AI 评分流']);
    try {
      await apiFetch('/api/scores', {
        method: 'POST',
        body: JSON.stringify({ resumeId: resume.id, jobId: selectedJobId }),
      });
    } catch (err) {
      pushToast({ type: 'error', message: err instanceof ClientApiError ? err.message : '评分启动失败' });
      return;
    }

    const source = createEventSource(`/api/scores/${resume.id}/stream?jobId=${selectedJobId}`);
    ['started', 'analyzing_skills', 'analyzing_experience', 'analyzing_education', 'score', 'completed', 'error'].forEach(
      (eventName) => {
        source.addEventListener(eventName, (event) => {
          const data = JSON.parse((event as MessageEvent).data);
          setEvents((prev) => [...prev, `${eventName}: ${data.message ?? data.code ?? 'updated'}`]);
          if (eventName === 'score' || eventName === 'completed') mutate();
          if (eventName === 'completed' || eventName === 'error') source.close();
        });
      },
    );
  }

  if (isLoading) {
    return <Skeleton className="h-[720px] w-full" />;
  }

  if (error || !resume) {
    return (
      <Panel className="p-8 text-center">
        <p className="text-red-600">候选人详情加载失败</p>
        <Link href="/candidates">
          <Button className="mt-4" variant="secondary">返回列表</Button>
        </Link>
      </Panel>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link href="/candidates" className="text-sm text-cyan-600 hover:underline">返回候选人列表</Link>
          <h1 className="mt-1 text-2xl font-semibold">{profile.name || resume.fileName}</h1>
          <p className="text-sm text-muted">{resume.fileName}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={startExtract}>
            <Sparkles className="h-4 w-4" />
            AI 提取
          </Button>
          <select
            value={selectedJobId}
            onChange={(event) => setSelectedJobId(event.target.value)}
            className="focus-ring h-9 rounded-md border border-line bg-panel px-3 text-sm"
          >
            <option value="">选择 JD</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>{job.title}</option>
            ))}
          </select>
          <Button onClick={startScore} disabled={!selectedJobId}>
            <Activity className="h-4 w-4" />
            发起评分
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)_360px]">
        <Panel className="p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">基础信息</h2>
            <Badge className={statusClassNames[profile.status]}>{statusLabels[profile.status]}</Badge>
          </div>
          <div className="mt-4 space-y-3">
            <label className="block space-y-1">
              <span className="text-xs text-muted">姓名</span>
              <Input disabled={!editing} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="w-full" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-muted">电话</span>
              <Input disabled={!editing} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="w-full" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-muted">邮箱</span>
              <Input disabled={!editing} value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className="w-full" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-muted">城市</span>
              <Input disabled={!editing} value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} className="w-full" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-muted">状态</span>
              <select
                disabled={!editing}
                value={profile.status}
                onChange={(e) => setProfile({ ...profile, status: e.target.value as CandidateStatus })}
                className="focus-ring h-9 w-full rounded-md border border-line bg-panel px-3 text-sm disabled:opacity-70"
              >
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <div className="flex gap-2">
              {editing ? (
                <>
                  <Button onClick={saveProfile} disabled={saving}>
                    <Save className="h-4 w-4" />
                    保存
                  </Button>
                  <Button variant="secondary" onClick={() => setEditing(false)}>取消</Button>
                </>
              ) : (
                <Button variant="secondary" onClick={() => setEditing(true)}>编辑信息</Button>
              )}
            </div>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel className="p-4">
            <h2 className="font-semibold">AI 结构化信息</h2>
            <div className="mt-4 space-y-4">
              <label className="block space-y-1">
                <span className="text-xs text-muted">技能标签（逗号分隔）</span>
                <Input disabled={!editing} value={profile.skills} onChange={(e) => setProfile({ ...profile, skills: e.target.value })} className="w-full" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-muted">教育背景 JSON</span>
                <Textarea disabled={!editing} value={profile.education} onChange={(e) => setProfile({ ...profile, education: e.target.value })} className="w-full font-mono text-xs" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-muted">工作经历 JSON</span>
                <Textarea disabled={!editing} value={profile.workExperiences} onChange={(e) => setProfile({ ...profile, workExperiences: e.target.value })} className="w-full font-mono text-xs" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-muted">项目经历 JSON</span>
                <Textarea disabled={!editing} value={profile.projects} onChange={(e) => setProfile({ ...profile, projects: e.target.value })} className="w-full font-mono text-xs" />
              </label>
            </div>
          </Panel>

          <Panel className="p-4">
            <h2 className="font-semibold">SSE 流式进度</h2>
            <div className="mt-3 max-h-40 overflow-auto rounded-md border border-line bg-surface p-3 font-mono text-xs">
              {events.length ? events.map((event, index) => <div key={`${event}-${index}`}>{event}</div>) : <span className="text-muted">暂无进行中的 AI 流程</span>}
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel className="p-4">
            <h2 className="font-semibold">评分摘要</h2>
            {topScore ? (
              <>
                <div className={`mt-3 text-4xl font-semibold ${scoreTone(topScore.overallScore)}`}>{topScore.overallScore}</div>
                <p className="mt-2 text-sm text-muted">{topScore.aiComment}</p>
                <div className="mt-4 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={chartData}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="name" />
                      <Radar dataKey="score" fill="#0891b2" fillOpacity={0.28} stroke="#0891b2" />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <XAxis dataKey="name" />
                      <YAxis domain={[0, 100]} />
                      <Bar dataKey="score" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted">尚未评分，选择 JD 后发起 AI 评分。</p>
            )}
          </Panel>
          <Panel className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-line p-3 text-sm font-medium">
              <FileText className="h-4 w-4" />
              原始 PDF 预览
            </div>
            <iframe
              title="PDF preview"
              src={`${API_BASE_URL}/api/resumes/${resume.id}/file`}
              className="h-[520px] w-full bg-white"
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}
