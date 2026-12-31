import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';
import type {
  LeadStatus,
  PriorityTier,
  TerresisProduct,
  ToastMessage,
} from '../../types';

export function PriorityBadge({ priority, score }: { priority: PriorityTier; score?: number }) {
  const styles: Record<PriorityTier, string> = {
    'High Priority': 'bg-[#eef5f0] text-[#14532d] border-[#c6dccd]',
    'High Profile': 'bg-amber-50 text-amber-800 border-amber-200/80',
    Standard: 'bg-slate-50 text-slate-600 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${styles[priority]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          priority === 'High Priority'
            ? 'bg-[#14532d]'
            : priority === 'High Profile'
              ? 'bg-amber-500'
              : 'bg-slate-400'
        }`}
      />
      {priority}
      {typeof score === 'number' && (
        <span className="tabular-nums text-[10px] opacity-70">{score}</span>
      )}
    </span>
  );
}

export function ProductBadge({ product }: { product: TerresisProduct }) {
  const styles: Record<TerresisProduct, string> = {
    Manmag: 'bg-[#14532d]/8 text-[#14532d] border-[#14532d]/20',
    XPmag: 'bg-slate-100 text-slate-800 border-slate-300/80',
    XLcure: 'bg-teal-50 text-teal-800 border-teal-200/80',
  };

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap ${styles[product]}`}
    >
      {product}
    </span>
  );
}

export const STATUS_STYLES: Record<LeadStatus, string> = {
  New: 'bg-slate-100 text-slate-700 border-slate-200',
  Contacted: 'bg-amber-50 text-amber-800 border-amber-200/90',
  'Follow-up': 'bg-indigo-50 text-indigo-800 border-indigo-200/90',
  Replied: 'bg-emerald-50 text-[#14532d] border-emerald-200',
  'Sample Sent': 'bg-teal-50 text-teal-800 border-teal-200',
  Won: 'bg-[#14532d] text-white border-[#14532d]',
};

export function MissingContactBadge({
  state,
  onClick,
}: {
  state: 'none' | 'email' | 'phone' | 'both';
  onClick?: (e: React.MouseEvent) => void;
}) {
  if (state === 'none') return null;

  const isBoth = state === 'both';
  const label =
    state === 'both'
      ? 'No email / WA'
      : state === 'email'
        ? 'No email'
        : 'No WhatsApp';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap transition-colors ${
        isBoth
          ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
          : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
      }`}
      title="Click to add missing contact info"
    >
      {isBoth ? <AlertCircle className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
      {label}
    </button>
  );
}

export function TerresisLogo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#14532d" />
      <path
        d="M16 5.5L26 16L16 26.5L6 16L16 5.5Z"
        stroke="white"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M16 10.5L21 16L16 21.5L11 16L16 10.5Z"
        fill="white"
        fillOpacity="0.92"
      />
      <path
        d="M6 16H11M21 16H26"
        stroke="white"
        strokeOpacity="0.55"
        strokeWidth="1.4"
      />
    </svg>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (!toasts.length) return null;

  return (
    <div
      className="no-print fixed bottom-5 right-5 z-[100] flex max-w-sm flex-col gap-2.5"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="h-4 w-4 shrink-0 text-[#14532d]" />,
          error: <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />,
          warning: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />,
          info: <Info className="h-4 w-4 shrink-0 text-slate-600" />,
        };
        const borderMap = {
          success: 'border-[#c6dccd]',
          error: 'border-red-200',
          warning: 'border-amber-200',
          info: 'border-slate-200',
        };

        return (
          <div
            key={toast.id}
            className={`animate-modal flex items-start gap-2.5 rounded-lg border bg-white px-3.5 py-3 shadow-[0_10px_30px_rgba(15,23,42,0.09)] ${borderMap[toast.tone]}`}
          >
            <div className="mt-0.5">{iconMap[toast.tone]}</div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-slate-900 leading-snug">
                {toast.title}
              </p>
              {toast.detail && (
                <p className="mt-0.5 text-[12px] text-slate-500 leading-snug">
                  {toast.detail}
                </p>
              )}
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction?.();
                    onDismiss(toast.id);
                  }}
                  className="mt-2 text-[12px] font-semibold text-[#14532d] hover:underline"
                >
                  {toast.actionLabel}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
