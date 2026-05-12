import type { ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes } from 'react';

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }) {
  const variants = {
    primary: 'bg-cyan-600 text-white hover:bg-cyan-500',
    secondary: 'border border-line bg-panel text-ink hover:bg-surface',
    danger: 'bg-red-600 text-white hover:bg-red-500',
    ghost: 'text-muted hover:bg-surface hover:text-ink',
  };
  return (
    <button
      {...props}
      className={`focus-ring inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
    />
  );
}

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`focus-ring h-9 rounded-md border border-line bg-panel px-3 text-sm text-ink placeholder:text-muted ${className}`}
    />
  );
}

export function Textarea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`focus-ring min-h-28 rounded-md border border-line bg-panel px-3 py-2 text-sm text-ink placeholder:text-muted ${className}`}
    />
  );
}

export function Panel({ className = '', ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <section {...props} className={`rounded-lg border border-line bg-panel shadow-sm ${className}`} />;
}

export function Badge({ className = '', ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      {...props}
      className={`inline-flex items-center rounded-md border border-line px-2 py-0.5 text-xs font-medium ${className}`}
    />
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-slate-200 dark:bg-slate-700 ${className}`} />;
}
