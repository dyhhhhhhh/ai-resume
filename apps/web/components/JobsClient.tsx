'use client';

import { FormEvent, useEffect, useState } from 'react';
import type { JobDescriptionDto } from '@ai-resume/shared';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { apiFetch, ClientApiError } from '@/lib/api/client';
import { useJobs } from '@/lib/api/hooks';
import { useAppStore } from '@/stores/app-store';
import { Badge, Button, Input, Panel, Skeleton, Textarea } from './ui';

interface JobFormState {
  id?: string;
  title: string;
  description: string;
  requiredSkills: string;
  bonusSkills: string;
}

const emptyForm: JobFormState = {
  title: '',
  description: '',
  requiredSkills: '',
  bonusSkills: '',
};

function skillsToText(skills: string[]) {
  return skills.join(', ');
}

function textToSkills(value: string) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function JobsClient() {
  const { data: jobs = [], error, isLoading, mutate } = useJobs();
  const pushToast = useAppStore((state) => state.pushToast);
  const [form, setForm] = useState<JobFormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!form.id && jobs[0]) {
      setForm({
        id: jobs[0].id,
        title: jobs[0].title,
        description: jobs[0].description,
        requiredSkills: skillsToText(jobs[0].requiredSkills),
        bonusSkills: skillsToText(jobs[0].bonusSkills),
      });
    }
  }, [jobs, form.id]);

  function edit(job: JobDescriptionDto) {
    setForm({
      id: job.id,
      title: job.title,
      description: job.description,
      requiredSkills: skillsToText(job.requiredSkills),
      bonusSkills: skillsToText(job.bonusSkills),
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const body = JSON.stringify({
        title: form.title,
        description: form.description,
        requiredSkills: textToSkills(form.requiredSkills),
        bonusSkills: textToSkills(form.bonusSkills),
      });
      if (form.id) {
        await apiFetch(`/api/jobs/${form.id}`, { method: 'PATCH', body });
      } else {
        await apiFetch('/api/jobs', { method: 'POST', body });
      }
      pushToast({ type: 'success', message: 'JD 已保存' });
      setForm(emptyForm);
      mutate();
    } catch (err) {
      pushToast({ type: 'error', message: err instanceof ClientApiError ? err.message : 'JD 保存失败' });
    } finally {
      setSaving(false);
    }
  }

  async function remove(job: JobDescriptionDto) {
    if (!window.confirm(`确认删除 JD「${job.title}」？`)) return;
    try {
      await apiFetch(`/api/jobs/${job.id}`, { method: 'DELETE' });
      pushToast({ type: 'success', message: 'JD 已删除' });
      if (form.id === job.id) setForm(emptyForm);
      mutate();
    } catch (err) {
      pushToast({ type: 'error', message: err instanceof ClientApiError ? err.message : '删除失败' });
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">JD 配置</h1>
        <p className="mt-1 text-sm text-muted">维护岗位描述、必备技能和加分技能，供候选人评分使用。</p>
      </div>
      <div className="grid gap-4 xl:grid-cols-[420px_minmax(0,1fr)]">
        <Panel className="p-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">{form.id ? '编辑 JD' : '创建 JD'}</h2>
            {form.id ? (
              <Button variant="ghost" onClick={() => setForm(emptyForm)}>
                <Plus className="h-4 w-4" />
                新建
              </Button>
            ) : null}
          </div>
          <form className="space-y-3" onSubmit={submit}>
            <label className="block space-y-1">
              <span className="text-sm font-medium">岗位名称</span>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full" />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium">岗位描述</span>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full" />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium">必备技能（逗号分隔）</span>
              <Input value={form.requiredSkills} onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })} className="w-full" />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium">加分技能（逗号分隔）</span>
              <Input value={form.bonusSkills} onChange={(e) => setForm({ ...form, bonusSkills: e.target.value })} className="w-full" />
            </label>
            <Button type="submit" disabled={saving || !form.title || !form.description}>
              {saving ? '保存中...' : '保存 JD'}
            </Button>
          </form>
        </Panel>

        <Panel className="overflow-hidden">
          <div className="border-b border-line p-4">
            <h2 className="font-semibold">JD 列表</h2>
          </div>
          {isLoading ? (
            <div className="space-y-3 p-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : error ? (
            <div className="p-6 text-sm text-red-600">JD 列表加载失败</div>
          ) : jobs.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted">暂无 JD，先创建一个岗位需求。</div>
          ) : (
            <div className="divide-y divide-line">
              {jobs.map((job) => (
                <div key={job.id} className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-medium">{job.title}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-muted">{job.description}</p>
                      <div className="mt-3 flex flex-wrap gap-1">
                        {job.requiredSkills.map((skill) => (
                          <Badge key={skill} className="border-cyan-200 text-cyan-700 dark:border-cyan-900 dark:text-cyan-200">
                            {skill}
                          </Badge>
                        ))}
                        {job.bonusSkills.map((skill) => (
                          <Badge key={skill} className="border-violet-200 text-violet-700 dark:border-violet-900 dark:text-violet-200">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button variant="secondary" onClick={() => edit(job)}>
                        <Edit3 className="h-4 w-4" />
                        编辑
                      </Button>
                      <Button variant="danger" onClick={() => remove(job)}>
                        <Trash2 className="h-4 w-4" />
                        删除
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
