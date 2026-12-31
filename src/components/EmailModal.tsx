import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Mail, X } from 'lucide-react';
import type { AppSettings, EmailTemplateKey, Prospect } from '../types';
import {
  buildEmailDraft,
  buildGmailUrl,
  buildMailtoUrl,
  cleanNoEmDash,
} from '../services/scoringEngine';

interface EmailModalProps {
  prospect: Prospect | null;
  settings: AppSettings;
  onClose: () => void;
  onSent: (prospectId: string, subject: string, body: string, markSent: boolean, channel: string) => void;
  onNotify: (title: string) => void;
}

const TEMPLATES: Array<{ key: EmailTemplateKey; label: string }> = [
  { key: 'intro', label: 'Intro Outreach' },
  { key: 'sample', label: 'Sample & COA Offer' },
  { key: 'followup', label: 'Follow-up #1' },
  { key: 'recap', label: 'Post-Call Recap' },
];

export function EmailModal({
  prospect,
  settings,
  onClose,
  onSent,
  onNotify,
}: EmailModalProps) {
  const [template, setTemplate] = useState<EmailTemplateKey>('intro');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [autoMarkSent, setAutoMarkSent] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!prospect) return;
    setTemplate('intro');
    if (prospect.tailoredSubject && prospect.tailoredEmail) {
      setSubject(cleanNoEmDash(prospect.tailoredSubject));
      setBody(cleanNoEmDash(prospect.tailoredEmail));
    } else {
      const draft = buildEmailDraft(prospect, settings, 'intro');
      setSubject(draft.subject);
      setBody(draft.body);
    }
    setCopied(false);
  }, [prospect, settings]);

  if (!prospect) return null;

  const applyTemplate = (key: EmailTemplateKey) => {
    setTemplate(key);
    const draft = buildEmailDraft(prospect, settings, key);
    setSubject(draft.subject);
    setBody(draft.body);
  };

  const handleCopy = async () => {
    const cleanSub = cleanNoEmDash(subject);
    const cleanBod = cleanNoEmDash(body);
    try {
      await navigator.clipboard.writeText(`Subject: ${cleanSub}\n\n${cleanBod}`);
      setCopied(true);
      onNotify('Email copied to clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Select text to copy manually');
    }
  };

  const handleOpenGmail = () => {
    const cleanSub = cleanNoEmDash(subject);
    const cleanBod = cleanNoEmDash(body);
    window.open(buildGmailUrl(prospect.email, cleanSub, cleanBod), '_blank', 'noopener,noreferrer');
    onSent(prospect.id, cleanSub, cleanBod, autoMarkSent, 'Gmail Web');
  };

  const handleOpenMailto = () => {
    const cleanSub = cleanNoEmDash(subject);
    const cleanBod = cleanNoEmDash(body);
    window.location.href = buildMailtoUrl(prospect.email, cleanSub, cleanBod);
    onSent(prospect.id, cleanSub, cleanBod, autoMarkSent, 'Mail App');
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="animate-backdrop fixed inset-0 bg-slate-900/35" onClick={onClose} />
      <div className="animate-modal relative z-10 flex w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#14532d]" />
              <h2 className="text-[15px] font-semibold text-slate-900">
                Email Preview · {prospect.company}
              </h2>
            </div>
            <p className="mt-0.5 text-[12px] text-slate-500">
              To: <span className="font-medium text-slate-700">{prospect.name}</span> ({prospect.email})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close email preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Templates */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5">
          <span className="mr-1 text-[11px] font-medium text-slate-500">Template:</span>
          {TEMPLATES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => applyTemplate(item.key)}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                template === item.key
                  ? 'border-[#14532d] bg-[#14532d] text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Fields */}
        <div className="space-y-4 px-5 py-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-[13px] font-medium text-slate-900 outline-none focus:border-[#14532d] focus:ring-2 focus:ring-[#14532d]/10"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Message Body
              </label>
              <span className="text-[11px] text-slate-400">
                Clean B2B tone · Auto-sanitized (no em-dashes)
              </span>
            </div>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={9}
              className="w-full resize-none rounded-md border border-slate-200 px-3 py-2.5 text-[13px] leading-relaxed text-slate-800 outline-none focus:border-[#14532d] focus:ring-2 focus:ring-[#14532d]/10"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-slate-600">
            <input
              type="checkbox"
              checked={autoMarkSent}
              onChange={(e) => setAutoMarkSent(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-[#14532d] focus:ring-[#14532d]"
            />
            Automatically mark status as <span className="font-semibold text-slate-800">Contacted</span> when opened
          </label>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#14532d]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Email'}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenMailto}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
            >
              <Mail className="h-3.5 w-3.5" />
              Default Mail App
            </button>
            <button
              type="button"
              onClick={handleOpenGmail}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#14532d] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#0f3f22]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open in Gmail Web
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
