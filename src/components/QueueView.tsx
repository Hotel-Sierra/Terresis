import React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Mail,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import type { Prospect } from '../types';
import { getContactMissingState } from '../services/scoringEngine';
import { MissingContactBadge, PriorityBadge, ProductBadge } from './ui/Badges';

interface QueueViewProps {
  prospects: Prospect[];
  onSelectProspect: (prospect: Prospect, focus?: 'email' | 'phone') => void;
  onEmail: (prospect: Prospect) => void;
  onWhatsApp: (prospect: Prospect) => void;
  onMarkStatus: (id: string, status: Prospect['status']) => void;
}

export function QueueView({
  prospects,
  onSelectProspect,
  onEmail,
  onWhatsApp,
  onMarkStatus,
}: QueueViewProps) {
  const today = new Date().toISOString().slice(0, 10);

  const dueOrOverdue = prospects
    .filter((p) => p.nextFollowUp && p.nextFollowUp <= today && p.status !== 'Won')
    .sort((a, b) => (a.nextFollowUp || '').localeCompare(b.nextFollowUp || ''));

  const highPriorityReady = prospects.filter(
    (p) =>
      p.status === 'New' &&
      (p.priority === 'High Priority' || p.priority === 'High Profile') &&
      getContactMissingState(p) === 'none',
  );

  const needsEnrichment = prospects.filter((p) => getContactMissingState(p) !== 'none');

  const renderRow = (p: Prospect, accentTag?: React.ReactNode) => {
    const missing = getContactMissingState(p);
    return (
      <div
        key={p.id}
        className="flex flex-col justify-between gap-3 border-b border-slate-100 px-4 py-3.5 last:border-b-0 hover:bg-slate-50/70 sm:flex-row sm:items-center"
      >
        <div
          className="min-w-0 flex-1 cursor-pointer"
          onClick={() =>
            onSelectProspect(p, missing === 'email' ? 'email' : missing === 'phone' ? 'phone' : undefined)
          }
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-[13.5px] font-semibold text-slate-900">
              {p.company}
            </span>
            <ProductBadge product={p.productMatch} />
            <PriorityBadge priority={p.priority} />
            {accentTag}
            <MissingContactBadge
              state={missing}
              onClick={(e) => {
                e.stopPropagation();
                onSelectProspect(p, missing === 'phone' ? 'phone' : 'email');
              }}
            />
          </div>
          <p className="mt-1 truncate text-[12px] text-slate-500">
            {p.name}
            {p.role ? ` (${p.role})` : ''} · {p.city ? `${p.city}, ` : ''}
            {p.state} · {p.requirement}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onEmail(p)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50"
          >
            <Mail className="h-3.5 w-3.5" />
            Email
          </button>
          <button
            type="button"
            onClick={() => onWhatsApp(p)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#14532d]" />
            WA
          </button>
          {p.status !== 'Won' && p.status !== 'Replied' && (
            <button
              type="button"
              onClick={() => onMarkStatus(p.id, 'Contacted')}
              className="inline-flex items-center gap-1 rounded-md bg-[#eef5f0] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#14532d] hover:bg-[#e1ede5]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark Done
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
          Daily Follow-up Queue
        </h1>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Prioritized daily execution view for reps and manager reviews.
        </p>
      </div>

      {/* Overdue & Due Today */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#14532d]" />
            <h2 className="text-[13.5px] font-semibold text-slate-900">
              Overdue & Due Today
            </h2>
          </div>
          <span className="tabular-nums rounded-full bg-slate-200/70 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            {dueOrOverdue.length}
          </span>
        </div>
        {dueOrOverdue.length ? (
          <div>
            {dueOrOverdue.map((p) => {
              const overdue = Boolean(p.nextFollowUp && p.nextFollowUp < today);
              return renderRow(
                p,
                <span
                  className={`tabular-nums rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                    overdue
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-[#c6dccd] bg-[#eef5f0] text-[#14532d]'
                  }`}
                >
                  {overdue ? `Overdue · ${p.nextFollowUp}` : 'Due Today'}
                </span>,
              );
            })}
          </div>
        ) : (
          <p className="px-4 py-6 text-[12.5px] text-slate-500">
            All scheduled follow-ups are clear for today.
          </p>
        )}
      </section>

      {/* High Priority Ready to Send */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#14532d]" />
            <h2 className="text-[13.5px] font-semibold text-slate-900">
              High-Priority Ready to Send
            </h2>
          </div>
          <span className="tabular-nums rounded-full bg-[#eef5f0] px-2 py-0.5 text-[11px] font-semibold text-[#14532d]">
            {highPriorityReady.length}
          </span>
        </div>
        {highPriorityReady.length ? (
          <div>{highPriorityReady.map((p) => renderRow(p))}</div>
        ) : (
          <p className="px-4 py-6 text-[12.5px] text-slate-500">
            No untouched high-priority accounts waiting with complete contact details.
          </p>
        )}
      </section>

      {/* Data Enrichment Queue */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 bg-amber-50/50 px-4 py-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h2 className="text-[13.5px] font-semibold text-slate-900">
              Missing Contact Info (Needs Enrichment)
            </h2>
          </div>
          <span className="tabular-nums rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
            {needsEnrichment.length}
          </span>
        </div>
        {needsEnrichment.length ? (
          <div>{needsEnrichment.map((p) => renderRow(p))}</div>
        ) : (
          <p className="px-4 py-6 text-[12.5px] text-[#14532d]">
            Every account on the board has a valid Email and WhatsApp number.
          </p>
        )}
      </section>
    </div>
  );
}
