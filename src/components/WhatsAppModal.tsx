import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, X } from 'lucide-react';
import type { AppSettings, Prospect } from '../types';
import {
  buildWhatsAppDraft,
  buildWhatsAppUrl,
  cleanNoEmDash,
  normalizeIndianPhone,
} from '../services/scoringEngine';

interface WhatsAppModalProps {
  prospect: Prospect | null;
  settings: AppSettings;
  onClose: () => void;
  onSent: (prospectId: string, message: string, markSent: boolean) => void;
  onNotify: (title: string) => void;
}

export function WhatsAppModal({
  prospect,
  settings,
  onClose,
  onSent,
  onNotify,
}: WhatsAppModalProps) {
  const [message, setMessage] = useState('');
  const [autoMarkSent, setAutoMarkSent] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!prospect) return;
    setMessage(
      prospect.tailoredWhatsApp
        ? cleanNoEmDash(prospect.tailoredWhatsApp)
        : buildWhatsAppDraft(prospect, settings),
    );
    setCopied(false);
  }, [prospect, settings]);

  if (!prospect) return null;

  const normalized = normalizeIndianPhone(prospect.phone);

  const handleLaunch = () => {
    const clean = cleanNoEmDash(message);
    window.open(buildWhatsAppUrl(prospect.phone, clean), '_blank', 'noopener,noreferrer');
    onSent(prospect.id, clean, autoMarkSent);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanNoEmDash(message));
      setCopied(true);
      onNotify('WhatsApp message copied');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Select text to copy manually');
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="animate-backdrop fixed inset-0 bg-slate-900/35" onClick={onClose} />
      <div className="animate-modal relative z-10 flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-[#14532d]" />
              <h2 className="text-[15px] font-semibold text-slate-900">
                WhatsApp Outreach · {prospect.company}
              </h2>
            </div>
            <p className="mt-0.5 text-[12px] text-slate-500">
              {prospect.name} · <span className="tabular-nums font-medium text-slate-700">+{normalized}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close WhatsApp preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 px-5 py-4">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Polite 2-Line Pitch
              </label>
              <span className="tabular-nums text-[11px] text-slate-400">
                {message.length} chars
              </span>
            </div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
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
            Mark status as <span className="font-semibold text-slate-800">Contacted</span> when opened
          </label>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#14532d]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Text'}
          </button>

          <button
            type="button"
            onClick={handleLaunch}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#14532d] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#0f3f22]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open in WhatsApp (wa.me)
          </button>
        </div>
      </div>
    </div>
  );
}
