import { useState } from 'react';
import {
  FileSpreadsheet,
  Mail,
  MessageCircle,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ActivityEntry, ActivityType } from '../types';

interface ActivityViewProps {
  entries: ActivityEntry[];
  onClearActivity: () => void;
}

const FILTER_OPTIONS: Array<{ value: ActivityType | 'all'; label: string }> = [
  { value: 'all', label: 'All Activity' },
  { value: 'email', label: 'Emails' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'status', label: 'Status Updates' },
  { value: 'research', label: 'AI Research' },
  { value: 'discovery', label: 'Discovery' },
  { value: 'import', label: 'Imports' },
];

export function ActivityView({ entries, onClearActivity }: ActivityViewProps) {
  const [filter, setFilter] = useState<ActivityType | 'all'>('all');

  const visible =
    filter === 'all' ? entries : entries.filter((e) => e.type === filter);

  const renderIcon = (type: ActivityType) => {
    switch (type) {
      case 'email':
        return <Mail className="h-3.5 w-3.5 text-[#14532d]" />;
      case 'whatsapp':
        return <MessageCircle className="h-3.5 w-3.5 text-[#14532d]" />;
      case 'research':
      case 'discovery':
        return <Sparkles className="h-3.5 w-3.5 text-[#14532d]" />;
      case 'import':
        return <FileSpreadsheet className="h-3.5 w-3.5 text-slate-600" />;
      default:
        return <RefreshCw className="h-3.5 w-3.5 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
            Activity & Outreach Log
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Timestamped audit trail across outreach, research runs, imports, and status transitions.
          </p>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClearActivity}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-600 hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Log
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setFilter(opt.value)}
            className={`rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors ${
              filter === opt.value
                ? 'border-[#14532d] bg-[#14532d] text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {visible.length === 0 ? (
          <p className="px-5 py-10 text-center text-[13px] text-slate-500">
            No logged events match this filter yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((entry) => (
              <li
                key={entry.id}
                className="flex items-start gap-3 px-4 py-3.5 hover:bg-slate-50/60"
              >
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50">
                  {renderIcon(entry.type)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-slate-800">{entry.summary}</p>
                  <p className="mt-0.5 text-[11.5px] text-slate-400">
                    {entry.actor}
                    {entry.company ? ` · ${entry.company}` : ''} ·{' '}
                    <span className="tabular-nums">
                      {new Date(entry.timestamp).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
