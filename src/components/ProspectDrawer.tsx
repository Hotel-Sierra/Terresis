import { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MessageCircle,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  IndianState,
  Industry,
  LeadStatus,
  PriorityTier,
  Prospect,
  TerresisProduct,
} from '../types';
import {
  INDIAN_STATES,
  INDUSTRIES,
  LEAD_STATUSES,
  PRIORITY_TIERS,
} from '../data/products';
import {
  getContactMissingState,
  hasMissingEmail,
  hasMissingPhone,
} from '../services/scoringEngine';
import { PriorityBadge, ProductBadge } from './ui/Badges';

interface ProspectDrawerProps {
  prospect: Prospect | null;
  focusField?: 'email' | 'phone' | null;
  researchingId: string | null;
  hasGeminiKey: boolean;
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<Prospect>, logLabel?: string) => void;
  onResearch: (prospect: Prospect) => void;
  onEmail: (prospect: Prospect) => void;
  onWhatsApp: (prospect: Prospect) => void;
  onDelete: (id: string) => void;
}

export function ProspectDrawer({
  prospect,
  focusField,
  researchingId,
  hasGeminiKey,
  onClose,
  onUpdate,
  onResearch,
  onEmail,
  onWhatsApp,
  onDelete,
}: ProspectDrawerProps) {
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!prospect || !focusField) return;
    const t = setTimeout(() => {
      if (focusField === 'email') emailRef.current?.focus();
      if (focusField === 'phone') phoneRef.current?.focus();
    }, 120);
    return () => clearTimeout(t);
  }, [prospect?.id, focusField]);

  if (!prospect) return null;

  const missingState = getContactMissingState(prospect);
  const noEmail = hasMissingEmail(prospect);
  const noPhone = hasMissingPhone(prospect);
  const isResearching = researchingId === prospect.id;

  const linkedinQuery = encodeURIComponent(`${prospect.company} ${prospect.city} ${prospect.name !== 'Procurement Team' ? prospect.name : 'procurement'}`);

  return (
    <div className="no-print fixed inset-0 z-40 flex justify-end">
      <div className="animate-backdrop fixed inset-0 bg-slate-900/20" onClick={onClose} />
      <aside className="animate-panel relative z-10 flex h-full w-full max-w-[460px] flex-col border-l border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div className="min-w-0 pr-3">
            <div className="flex flex-wrap items-center gap-2">
              <ProductBadge product={prospect.productMatch} />
              <PriorityBadge priority={prospect.priority} score={prospect.score} />
            </div>
            <h2 className="mt-2 truncate text-[17px] font-semibold tracking-tight text-slate-900">
              {prospect.company}
            </h2>
            <p className="text-[12px] text-slate-500">
              {prospect.city ? `${prospect.city}, ` : ''}
              {prospect.state} · {prospect.industry}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Actions Bar */}
        <div className="grid grid-cols-3 gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <button
            type="button"
            onClick={() => onEmail(prospect)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-2 text-[12px] font-medium transition-colors ${
              noEmail
                ? 'border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100'
                : 'border-[#14532d] bg-[#14532d] text-white hover:bg-[#0f3f22]'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            Email
          </button>
          <button
            type="button"
            onClick={() => onWhatsApp(prospect)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-2 text-[12px] font-medium transition-colors ${
              noPhone
                ? 'border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100'
                : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#14532d]" />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={() => onResearch(prospect)}
            disabled={isResearching}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-[12px] font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            {isResearching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#14532d]" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-[#14532d]" />
            )}
            {isResearching ? 'Scoring...' : 'Research'}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {missingState !== 'none' && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/90 px-3 py-2.5 text-[12px] text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>
                {missingState === 'both'
                  ? 'Both email and WhatsApp number are missing. Add them below to unlock 1-click outreach.'
                  : missingState === 'email'
                    ? 'Email address is missing or invalid. Update it below before sending.'
                    : 'WhatsApp number is missing. Add a 10+ digit Indian or international number below.'}
              </p>
            </div>
          )}

          {/* Commercial Intel Brief */}
          <section className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Commercial Intel Brief
              </h3>
              <span className="text-[10px] font-medium text-slate-400">
                {prospect.intel?.mode === 'ai'
                  ? 'Gemini Verified'
                  : hasGeminiKey
                    ? 'Local · Click Research for live AI'
                    : 'Offline Keyword Brief'}
              </span>
            </div>
            {prospect.intel ? (
              <ul className="space-y-2 text-[12.5px] leading-snug text-slate-700">
                <li>
                  <span className="font-semibold text-slate-900">What they make:</span>{' '}
                  {prospect.intel.whatTheyMake}
                </li>
                <li>
                  <span className="font-semibold text-slate-900">Likely need:</span>{' '}
                  {prospect.intel.magnesiaNeed}
                </li>
                <li>
                  <span className="font-semibold text-slate-900">Buyer angle:</span>{' '}
                  {prospect.intel.buyerAngle}
                </li>
              </ul>
            ) : (
              <p className="text-[12px] text-slate-500">
                Click Research to generate a 3-bullet commercial brief and tailored outreach.
              </p>
            )}

            {prospect.intel?.targetRoles && prospect.intel.targetRoles.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/80 pt-2.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Target Buyers:
                </span>
                {prospect.intel.targetRoles.map((role) => (
                  <span
                    key={role}
                    className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                  >
                    {role}
                  </span>
                ))}
              </div>
            )}

            {prospect.intel?.sources && prospect.intel.sources.length > 0 && (
              <div className="mt-2.5 border-t border-slate-200/80 pt-2">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Web Sources
                </p>
                <div className="flex flex-wrap gap-2">
                  {prospect.intel.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#14532d] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {src.title.slice(0, 32)}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3 flex items-center gap-3 border-t border-slate-200/80 pt-2.5 text-[11px]">
              <a
                href={`https://www.google.com/search?q=${linkedinQuery}+LinkedIn`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#14532d]"
              >
                <Search className="h-3 w-3" />
                Find Buyer on LinkedIn
              </a>
              {prospect.website && (
                <a
                  href={prospect.website.startsWith('http') ? prospect.website : `https://${prospect.website}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#14532d]"
                >
                  <Globe className="h-3 w-3" />
                  Website
                </a>
              )}
            </div>
          </section>

          {/* Editable Pipeline Fields */}
          <section className="space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Pipeline & Qualification
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">Status</label>
                <select
                  value={prospect.status}
                  onChange={(e) =>
                    onUpdate(
                      prospect.id,
                      { status: e.target.value as LeadStatus },
                      `Status changed to ${e.target.value}`,
                    )
                  }
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-800 outline-none focus:border-[#14532d]"
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">Priority</label>
                <select
                  value={prospect.priority}
                  onChange={(e) =>
                    onUpdate(prospect.id, { priority: e.target.value as PriorityTier })
                  }
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-800 outline-none focus:border-[#14532d]"
                >
                  {PRIORITY_TIERS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Terresis Product
                </label>
                <select
                  value={prospect.productMatch}
                  onChange={(e) =>
                    onUpdate(prospect.id, { productMatch: e.target.value as TerresisProduct })
                  }
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-800 outline-none focus:border-[#14532d]"
                >
                  <option value="Manmag">Manmag</option>
                  <option value="XPmag">XPmag</option>
                  <option value="XLcure">XLcure</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Est. Annual Vol (MT)
                </label>
                <input
                  type="number"
                  min={0}
                  value={prospect.estAnnualVolumeMt ?? ''}
                  onChange={(e) =>
                    onUpdate(prospect.id, {
                      estAnnualVolumeMt: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  placeholder="e.g. 120"
                  className="tabular-nums w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] text-slate-800 outline-none focus:border-[#14532d]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Next Follow-up
                </label>
                <input
                  type="date"
                  value={prospect.nextFollowUp || ''}
                  onChange={(e) =>
                    onUpdate(prospect.id, { nextFollowUp: e.target.value || undefined })
                  }
                  className="tabular-nums w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] text-slate-800 outline-none focus:border-[#14532d]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">Owner</label>
                <input
                  type="text"
                  value={prospect.owner}
                  onChange={(e) => onUpdate(prospect.id, { owner: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] text-slate-800 outline-none focus:border-[#14532d]"
                />
              </div>
            </div>
          </section>

          {/* Contact Details */}
          <section className="space-y-3 border-t border-slate-100 pt-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Account & Contact Details
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-slate-600">Company</label>
                <input
                  type="text"
                  value={prospect.company}
                  onChange={(e) => onUpdate(prospect.id, { company: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] text-slate-800 outline-none focus:border-[#14532d]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Contact Name
                </label>
                <input
                  type="text"
                  value={prospect.name}
                  onChange={(e) => onUpdate(prospect.id, { name: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] text-slate-800 outline-none focus:border-[#14532d]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">Role</label>
                <input
                  type="text"
                  value={prospect.role}
                  onChange={(e) => onUpdate(prospect.id, { role: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] text-slate-800 outline-none focus:border-[#14532d]"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Email {noEmail && <span className="text-amber-700">(Missing)</span>}
                </label>
                <input
                  ref={emailRef}
                  type="email"
                  value={prospect.email}
                  onChange={(e) => onUpdate(prospect.id, { email: e.target.value })}
                  placeholder="buyer@company.in"
                  className={`w-full rounded-md border px-2.5 py-1.5 text-[12px] text-slate-800 outline-none focus:border-[#14532d] ${
                    noEmail ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200'
                  }`}
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Phone / WhatsApp {noPhone && <span className="text-amber-700">(Missing)</span>}
                </label>
                <input
                  ref={phoneRef}
                  type="text"
                  value={prospect.phone}
                  onChange={(e) => onUpdate(prospect.id, { phone: e.target.value })}
                  placeholder="+91 98XXX XXXXX"
                  className={`tabular-nums w-full rounded-md border px-2.5 py-1.5 text-[12px] text-slate-800 outline-none focus:border-[#14532d] ${
                    noPhone ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200'
                  }`}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">City</label>
                <input
                  type="text"
                  value={prospect.city}
                  onChange={(e) => onUpdate(prospect.id, { city: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] text-slate-800 outline-none focus:border-[#14532d]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">State</label>
                <select
                  value={prospect.state}
                  onChange={(e) =>
                    onUpdate(prospect.id, { state: e.target.value as IndianState })
                  }
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-800 outline-none focus:border-[#14532d]"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-slate-600">Industry</label>
                <select
                  value={prospect.industry}
                  onChange={(e) =>
                    onUpdate(prospect.id, { industry: e.target.value as Industry })
                  }
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-800 outline-none focus:border-[#14532d]"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Requirement / Application
                </label>
                <textarea
                  rows={2}
                  value={prospect.requirement}
                  onChange={(e) => onUpdate(prospect.id, { requirement: e.target.value })}
                  className="w-full resize-none rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] leading-relaxed text-slate-800 outline-none focus:border-[#14532d]"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Commercial Notes & Call Summary
                </label>
                <textarea
                  rows={3}
                  value={prospect.notes}
                  onChange={(e) => onUpdate(prospect.id, { notes: e.target.value })}
                  placeholder="Record lab specs, current supplier price, sample dispatch details, or next steps..."
                  className="w-full resize-none rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] leading-relaxed text-slate-800 outline-none focus:border-[#14532d]"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onDelete(prospect.id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove Account
          </button>
          <span className="text-[11px] text-slate-400">Saved locally automatically</span>
        </div>
      </aside>
    </div>
  );
}
