import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { AppSettings } from '../types';
import { testGeminiConnection } from '../services/geminiService';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onClose: () => void;
  onSave: (next: AppSettings) => void;
  onExportBackup: () => void;
  onResetDemo: () => void;
  onClearAll: () => void;
}

const PRESET_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.7-flash',
  'gemini-3.5-flash',
  'gemini-3.1-pro-preview',
];

export function SettingsModal({
  open,
  settings,
  onClose,
  onSave,
  onExportBackup,
  onResetDemo,
  onClearAll,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [customModelMode, setCustomModelMode] = useState(
    () => !PRESET_MODELS.includes(settings.geminiModel),
  );
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  React.useEffect(() => {
    if (open) {
      setDraft(settings);
      setCustomModelMode(!PRESET_MODELS.includes(settings.geminiModel));
      setTestResult(null);
    }
  }, [open, settings]);

  if (!open) return null;

  const handleTest = async () => {
    if (!draft.geminiApiKey.trim()) {
      setTestResult({ ok: false, msg: 'Enter a Gemini API key first.' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const msg = await testGeminiConnection(draft);
      setTestResult({ ok: true, msg: `Connected (${draft.geminiModel}): ${msg}` });
    } catch (err) {
      setTestResult({
        ok: false,
        msg: err instanceof Error ? err.message : 'Failed to verify key.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      geminiApiKey: draft.geminiApiKey.trim(),
      senderName: draft.senderName.trim() || 'HarshilRaj',
    });
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="animate-backdrop fixed inset-0 bg-slate-900/35" onClick={onClose} />
      <form
        onSubmit={handleSave}
        className="animate-modal relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Workspace Settings</h2>
            <p className="mt-0.5 text-[12px] text-slate-500">
              Configure Gemini live search, sender signature, and local workspace data.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* AI Key Section */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#14532d]" />
              <h3 className="text-[13px] font-semibold text-slate-900">
                Gemini API (Live AI Research & Search)
              </h3>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-[#c6dccd] bg-[#eef5f0]/70 px-3 py-2 text-[11.5px] text-[#14532d]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>
                Your API key is stored <strong>only in this browser&apos;s localStorage</strong> and never hardcoded or pushed to GitHub Pages. Requests go directly from your browser to Google Gemini.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Gemini API Key
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={draft.geminiApiKey}
                    onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
                    placeholder="AIzaSy..."
                    autoComplete="off"
                    className="w-full rounded-md border border-slate-200 py-2 pl-3 pr-9 font-mono text-[12px] text-slate-900 outline-none focus:border-[#14532d] focus:ring-2 focus:ring-[#14532d]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle API key visibility"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleTest}
                  disabled={testing}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {testing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Test Key
                </button>
              </div>
              {testResult && (
                <p
                  className={`mt-2 flex items-center gap-1.5 text-[12px] ${
                    testResult.ok ? 'text-[#14532d]' : 'text-red-600'
                  }`}
                >
                  {testResult.ok && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                  {testResult.msg}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Gemini Model
                </label>
                <select
                  value={customModelMode ? 'custom' : draft.geminiModel}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'custom') {
                      setCustomModelMode(true);
                    } else {
                      setCustomModelMode(false);
                      setDraft({ ...draft, geminiModel: val });
                    }
                    setTestResult(null);
                  }}
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-[12px] text-slate-800 outline-none focus:border-[#14532d]"
                >
                  <option value="gemini-3.8-flash">gemini-3.8-flash (Recommended)</option>
                  <option value="gemini-3.7-flash">gemini-3.7-flash (Fast Alternative)</option>
                  <option value="gemini-3.5-flash">gemini-3.5-flash (Balanced Flash)</option>
                  <option value="gemini-3.1-pro-preview">gemini-3.1-pro-preview (Deep Reasoning)</option>
                  <option value="custom">Custom Model ID</option>
                </select>
                {customModelMode && (
                  <input
                    type="text"
                    value={draft.geminiModel}
                    onChange={(e) => setDraft({ ...draft, geminiModel: e.target.value })}
                    placeholder="e.g. gemini-3.8-flash"
                    className="mt-2 w-full rounded-md border border-slate-200 px-3 py-1.5 font-mono text-[11.5px] text-slate-800 outline-none focus:border-[#14532d]"
                  />
                )}
              </div>
              <div className="flex items-end pb-1.5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-slate-700">
                  <input
                    type="checkbox"
                    checked={draft.useSearchGrounding}
                    onChange={(e) => setDraft({ ...draft, useSearchGrounding: e.target.checked })}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-[#14532d] focus:ring-[#14532d]"
                  />
                  Enable Google Search live lookup
                </label>
              </div>
            </div>
          </section>

          {/* Sender Profile */}
          <section className="space-y-3 border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-[#14532d]" />
              <h3 className="text-[13px] font-semibold text-slate-900">
                Sender Profile (Email & WhatsApp Signature)
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Sender Name
                </label>
                <input
                  type="text"
                  value={draft.senderName}
                  onChange={(e) => setDraft({ ...draft, senderName: e.target.value })}
                  placeholder="HarshilRaj"
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-[12px] text-slate-900 outline-none focus:border-[#14532d]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Title / Role
                </label>
                <input
                  type="text"
                  value={draft.senderTitle}
                  onChange={(e) => setDraft({ ...draft, senderTitle: e.target.value })}
                  placeholder="Business Development, South Asia"
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-[12px] text-slate-900 outline-none focus:border-[#14532d]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Email (optional)
                </label>
                <input
                  type="email"
                  value={draft.senderEmail}
                  onChange={(e) => setDraft({ ...draft, senderEmail: e.target.value })}
                  placeholder="name@terresis.com"
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-[12px] text-slate-900 outline-none focus:border-[#14532d]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Phone in Signature (optional)
                </label>
                <input
                  type="text"
                  value={draft.senderPhone}
                  onChange={(e) => setDraft({ ...draft, senderPhone: e.target.value })}
                  placeholder="+91 ..."
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-[12px] text-slate-900 outline-none focus:border-[#14532d]"
                />
              </div>
            </div>
          </section>

          {/* Workspace Data Management */}
          <section className="space-y-3 border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#14532d]" />
              <h3 className="text-[13px] font-semibold text-slate-900">Data Management</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Backup JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore Demo Dataset
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50/70 px-3 py-1.5 text-[12px] font-medium text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All Accounts
              </button>
            </div>
          </section>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 bg-white px-3.5 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-md bg-[#14532d] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#0f3f22]"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
