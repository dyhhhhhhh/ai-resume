'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import type { ResumeDto } from '@ai-resume/shared';
import { FileText, UploadCloud } from 'lucide-react';
import { ClientApiError, createEventSource, uploadWithProgress } from '@/lib/api/client';
import { useAppStore } from '@/stores/app-store';
import { Badge, Button, Panel } from './ui';

type QueueStatus =
  | 'waiting'
  | 'uploading'
  | 'uploaded'
  | 'parsing'
  | 'extracting'
  | 'completed'
  | 'failed';

interface QueueItem {
  id: string;
  file: File;
  progress: number;
  status: QueueStatus;
  message: string;
  resume?: ResumeDto;
}

const statusLabels: Record<QueueStatus, string> = {
  waiting: '等待上传',
  uploading: '上传中',
  uploaded: '上传成功',
  parsing: '解析中',
  extracting: 'AI 提取中',
  completed: '已完成',
  failed: '失败',
};

function isPdf(file: File) {
  return file.name.toLowerCase().endsWith('.pdf') && (file.type === 'application/pdf' || file.type === '');
}

export function UploadClient() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const pushToast = useAppStore((state) => state.pushToast);

  function addFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    const items: QueueItem[] = files.map((file) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
      file,
      progress: 0,
      status: isPdf(file) ? 'waiting' : 'failed',
      message: isPdf(file) ? '已加入上传队列' : '仅支持 PDF 文件',
    }));
    setQueue((current) => [...items, ...current]);
  }

  function updateItem(id: string, patch: Partial<QueueItem>) {
    setQueue((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function startExtract(item: QueueItem, resume: ResumeDto) {
    updateItem(item.id, { status: 'extracting', message: 'AI 信息提取中', resume });
    const source = createEventSource(`/api/resumes/${resume.id}/extract/stream`);
    source.addEventListener('chunk', (event) => {
      const data = JSON.parse((event as MessageEvent).data);
      updateItem(item.id, { status: 'extracting', message: data.message ?? 'AI 正在处理' });
    });
    source.addEventListener('completed', () => {
      updateItem(item.id, { status: 'completed', progress: 100, message: 'AI 提取完成' });
      source.close();
    });
    source.addEventListener('error', (event) => {
      const message = (event as MessageEvent).data ? JSON.parse((event as MessageEvent).data).message : 'AI 提取失败';
      updateItem(item.id, { status: 'failed', message });
      source.close();
    });
  }

  async function upload() {
    const validItems = queue.filter((item) => item.status === 'waiting');
    if (!validItems.length) {
      pushToast({ type: 'error', message: '没有可上传的 PDF 文件' });
      return;
    }

    setUploading(true);
    validItems.forEach((item) => updateItem(item.id, { status: 'uploading', message: '上传中' }));
    const formData = new FormData();
    validItems.forEach((item) => formData.append('files', item.file));

    try {
      const resumes = await uploadWithProgress<ResumeDto[]>('/api/resumes/upload', formData, (progress) => {
        validItems.forEach((item) => updateItem(item.id, { progress }));
      });
      resumes.forEach((resume, index) => {
        const item = validItems[index];
        updateItem(item.id, {
          status: resume.parseStatus === 'parsed' ? 'uploaded' : 'failed',
          progress: 100,
          message: resume.parseStatus === 'parsed' ? 'PDF 解析完成' : 'PDF 解析失败',
          resume,
        });
        if (resume.parseStatus === 'parsed') startExtract(item, resume);
      });
      pushToast({ type: 'success', message: `已上传 ${resumes.length} 份简历` });
    } catch (err) {
      const message = err instanceof ClientApiError ? err.message : '上传失败';
      validItems.forEach((item) => updateItem(item.id, { status: 'failed', message }));
      pushToast({ type: 'error', message });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">简历上传</h1>
          <p className="mt-1 text-sm text-muted">支持拖拽和点击上传，单次批量可选择 5 份以上 PDF 简历。</p>
        </div>
        <Button onClick={upload} disabled={uploading}>
          <UploadCloud className="h-4 w-4" />
          {uploading ? '上传中...' : '开始上传'}
        </Button>
      </div>

      <Panel
        className={`flex min-h-56 flex-col items-center justify-center border-dashed p-8 text-center transition ${
          dragging ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950' : ''
        }`}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          className="hidden"
          onChange={(event) => event.target.files && addFiles(event.target.files)}
        />
        <UploadCloud className="h-10 w-10 text-cyan-600" />
        <p className="mt-3 text-lg font-medium">拖拽 PDF 到这里，或点击选择文件</p>
        <p className="mt-1 text-sm text-muted">后端会解析 PDF 文本，并通过 SSE 展示 AI 提取进度。</p>
        <Button className="mt-4" variant="secondary" onClick={() => inputRef.current?.click()}>
          选择 PDF
        </Button>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="border-b border-line p-4">
          <h2 className="font-semibold">上传队列</h2>
        </div>
        {queue.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">暂无文件，选择 PDF 后会显示进度。</div>
        ) : (
          <div className="divide-y divide-line">
            {queue.map((item) => (
              <div key={item.id} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_160px_120px] md:items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-cyan-600" />
                    <span className="truncate font-medium">{item.file.name}</span>
                    <Badge>{(item.file.size / 1024 / 1024).toFixed(2)} MB</Badge>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div className="h-full bg-cyan-600 transition-all" style={{ width: `${item.progress}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-muted">{item.message}</p>
                </div>
                <Badge
                  className={
                    item.status === 'failed'
                      ? 'border-red-200 text-red-700 dark:border-red-900 dark:text-red-200'
                      : item.status === 'completed'
                        ? 'border-emerald-200 text-emerald-700 dark:border-emerald-900 dark:text-emerald-200'
                        : 'border-cyan-200 text-cyan-700 dark:border-cyan-900 dark:text-cyan-200'
                  }
                >
                  {statusLabels[item.status]}
                </Badge>
                <div className="flex gap-2">
                  {item.resume ? (
                    <Link href={`/candidates/${item.resume.id}`}>
                      <Button variant="secondary">查看详情</Button>
                    </Link>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
