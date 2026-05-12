'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppState {
  theme: 'light' | 'dark';
  candidateView: 'table' | 'card';
  compareIds: string[];
  toasts: ToastMessage[];
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setCandidateView: (view: 'table' | 'card') => void;
  toggleCompare: (id: string) => boolean;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      candidateView: 'table',
      compareIds: [],
      toasts: [],
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === 'dark' ? 'light' : 'dark' }),
      setCandidateView: (candidateView) => set({ candidateView }),
      toggleCompare: (id) => {
        const current = get().compareIds;
        if (current.includes(id)) {
          set({ compareIds: current.filter((item) => item !== id) });
          return true;
        }
        if (current.length >= 3) {
          get().pushToast({ type: 'error', message: '候选人对比最多选择 3 人' });
          return false;
        }
        set({ compareIds: [...current, id] });
        return true;
      },
      removeCompare: (id) => set({ compareIds: get().compareIds.filter((item) => item !== id) }),
      clearCompare: () => set({ compareIds: [] }),
      pushToast: (toast) =>
        set({ toasts: [...get().toasts, { ...toast, id: `${Date.now()}-${Math.random()}` }] }),
      removeToast: (id) => set({ toasts: get().toasts.filter((toast) => toast.id !== id) }),
    }),
    {
      name: 'ai-resume-ui',
      partialize: (state) => ({
        theme: state.theme,
        candidateView: state.candidateView,
        compareIds: state.compareIds,
      }),
    },
  ),
);
