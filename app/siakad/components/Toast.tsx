'use client';

import { useEffect, useState } from 'react';

const TOAST_EVENT = 'siakad:toast';

export type ToastType = 'error' | 'success' | 'info';

export function showToast(message: string, type: ToastType = 'error') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { message, type } }));
}

export default function Toast() {
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const { message, type } = (e as CustomEvent).detail ?? {};
      if (message) {
        setToast({ message, type: type || 'error' });
        const t = setTimeout(() => setToast(null), 4000);
        return () => clearTimeout(t);
      }
    };
    window.addEventListener(TOAST_EVENT, handler);
    return () => window.removeEventListener(TOAST_EVENT, handler);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!toast) return null;

  const bg =
    toast.type === 'error'
      ? 'bg-red-600 text-white'
      : toast.type === 'success'
        ? 'bg-emerald-600 text-white'
        : 'bg-slate-700 text-white';

  return (
    <div
      className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 max-w-md animate-in fade-in slide-in-from-bottom-4 duration-300"
      role="alert"
    >
      <div className={`${bg} px-4 py-3 rounded-lg shadow-lg flex items-center gap-3`}>
        <span className="text-sm font-medium">{toast.message}</span>
      </div>
    </div>
  );
}
