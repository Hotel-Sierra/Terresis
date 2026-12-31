import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import type { Prospect } from '../types';
import {
  autoMapHeaders,
  buildProspectsFromRows,
  downloadSampleCsv,
  MAPPING_FIELD_LABELS,
  parsePastedText,
  parseSpreadsheetFile,
  type MappingField,
  type ParsedSheetData,
} from '../services/importExport';

interface ImportModalProps {
  open: boolean;
  owner: string;
  hasGeminiKey: boolean;
  onClose: () => void;
  onImport: (newProspects: Prospect[], runAiResearch: boolean, sourceLabel: string) => void;
}

const ORDERED_FIELDS: MappingField[] = [
  'company',
  'name',
  'role',
  'email',
  'phone',
  'requirement',
  'location',
  'industry',
  'website',
  'volume',
  'notes',
];

export function ImportModal({
  open,
  owner,
  hasGeminiKey,
  onClose,
  onImport,
}: ImportModalProps) {
  const [tab, setTab] = useState<'file' | 'paste'>('file');
  const [dragActive, setDragActive] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [error, setError] = useState('');
  const [parsed, setParsed] = useState<ParsedSheetData | null>(null);
  const [mapping, setMapping] = useState<Record<MappingField, string> | null>(null);
  const [autoResearch, setAutoResearch] = useState(hasGeminiKey);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const reset = () => {
    setParsed(null);
    setMapping(null);
    setError('');
  };

  const handleClose = () => {
    reset();
    setPasteText('');
    onClose();
  };

  const loadFile = async (file: File) => {
    setError('');
    try {
      const data = await parseSpreadsheetFile(file);
      setParsed(data);
      setMapping(autoMapHeaders(data.headers));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse spreadsheet file.');
    }
  };

  const handlePasteParse = () => {
    setError('');
    try {
      const data = parsePastedText(pasteText);
      setParsed(data);
      setMapping(autoMapHeaders(data.headers));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not parse pasted rows.');
    }
  };

  const handleConfirmImport = () => {
    if (!parsed || !mapping) return;
    if (!mapping.company && !mapping.name) {
      setError('Map at least the Company or Contact Name column before importing.');
      return;
    }
    const source = tab === 'paste' ? 'paste' : 'import';
    const prospects = buildProspectsFromRows(parsed.rows, mapping, owner, source);
    if (!prospects.length) {
      setError('No valid rows found to import.');
      return;
    }
    onImport(prospects, autoResearch, parsed.fileName || 'Spreadsheet');
    handleClose();
  };

  const missingEmailCount =
    parsed && mapping
      ? parsed.rows.filter((r) => !(mapping.email && r[mapping.email]?.trim())).length
      : 0;
  const missingPhoneCount =
    parsed && mapping
      ? parsed.rows.filter((r) => !(mapping.phone && r[mapping.phone]?.trim())).length
      : 0;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="animate-backdrop fixed inset-0 bg-slate-900/35" onClick={handleClose} />
      <div className="animate-modal relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-[#14532d]" />
              <h2 className="text-[15px] font-semibold text-slate-900">
                Import Excel, CSV or Google Sheets
              </h2>
            </div>
            <p className="mt-0.5 text-[12px] text-slate-500">
              Smart case-insensitive mapping with automatic missing-contact flags and priority scoring.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close import modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!parsed ? (
            <>
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTab('file');
                      setError('');
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors ${
                      tab === 'file'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload .xlsx / .csv
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('paste');
                      setError('');
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors ${
                      tab === 'paste'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    Paste from Google Sheets
                  </button>
                </div>

                <button
                  type="button"
                  onClick={downloadSampleCsv}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Sample CSV
                </button>
              </div>

              {tab === 'file' ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void loadFile(file);
                  }}
                  onClick={() => inputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
                    dragActive
                      ? 'border-[#14532d] bg-[#eef5f0]/50'
                      : 'border-slate-300 bg-slate-50/50 hover:border-slate-400 hover:bg-slate-50'
                  }`}
                >
                  <input
                    ref={inputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv,.tsv"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void loadFile(file);
                    }}
                  />
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white">
                    <FileSpreadsheet className="h-5 w-5 text-[#14532d]" />
                  </div>
                  <p className="text-[14px] font-medium text-slate-900">
                    Drop an Excel (.xlsx) or CSV file here, or click to browse
                  </p>
                  <p className="mt-1 text-[12px] text-slate-500">
                    Auto-detects Name, Company, Email, Phone/WhatsApp, Requirement, and City/State
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <textarea
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    rows={8}
                    placeholder={`Copy rows directly from Google Sheets or Excel (including headers) and paste here...\n\nName\tCompany\tEmail\tPhone\tRequirement\tCity/State\nAnil Sharma\tWestCoast Rubbertech\tanil@example.in\t+91 98251 11234\tMgO for CR hoses\tVapi, Gujarat`}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 font-mono text-[12px] text-slate-800 outline-none focus:border-[#14532d] focus:ring-2 focus:ring-[#14532d]/10"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handlePasteParse}
                      className="rounded-md bg-[#14532d] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#0f3f22]"
                    >
                      Preview & Map Columns
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <div className="text-[12px] text-slate-700">
                  <span className="font-semibold text-slate-900">{parsed.fileName}</span>
                  {' · '}
                  <span className="tabular-nums font-medium">{parsed.rows.length}</span> rows detected
                </div>
                <button
                  type="button"
                  onClick={reset}
                  className="text-[12px] font-medium text-[#14532d] hover:underline"
                >
                  Choose another source
                </button>
              </div>

              {(missingEmailCount > 0 || missingPhoneCount > 0) && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-[12px] text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p>
                    Validation preview: <span className="font-semibold tabular-nums">{missingEmailCount}</span> row(s) missing email and{' '}
                    <span className="font-semibold tabular-nums">{missingPhoneCount}</span> row(s) missing phone/WhatsApp. These will be imported and clearly flagged on the board.
                  </p>
                </div>
              )}

              {/* Column mapping grid */}
              <div>
                <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-slate-500">
                  Column Mapping
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {ORDERED_FIELDS.map((field) => (
                    <div key={field}>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        {MAPPING_FIELD_LABELS[field]}
                      </label>
                      <select
                        value={mapping?.[field] || ''}
                        onChange={(e) =>
                          setMapping((prev) =>
                            prev ? { ...prev, [field]: e.target.value } : prev,
                          )
                        }
                        className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-800 outline-none focus:border-[#14532d]"
                      >
                        <option value="">Ignore</option>
                        {parsed.headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sample rows preview */}
              <div>
                <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-slate-500">
                  Preview (First {Math.min(4, parsed.rows.length)} Rows)
                </h3>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-[12px]">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <tr>
                        <th className="px-3 py-2">Company</th>
                        <th className="px-3 py-2">Contact</th>
                        <th className="px-3 py-2">Email</th>
                        <th className="px-3 py-2">Phone / WA</th>
                        <th className="px-3 py-2">Location</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsed.rows.slice(0, 4).map((r, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2 font-medium text-slate-900">
                            {(mapping?.company && r[mapping.company]) || '-'}
                          </td>
                          <td className="px-3 py-2 text-slate-700">
                            {(mapping?.name && r[mapping.name]) || '-'}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {(mapping?.email && r[mapping.email]) || (
                              <span className="text-amber-700">Missing</span>
                            )}
                          </td>
                          <td className="px-3 py-2 tabular-nums text-slate-600">
                            {(mapping?.phone && r[mapping.phone]) || (
                              <span className="text-amber-700">Missing</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {(mapping?.location && r[mapping.location]) || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-slate-700">
                <input
                  type="checkbox"
                  checked={autoResearch}
                  onChange={(e) => setAutoResearch(e.target.checked)}
                  disabled={!hasGeminiKey}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#14532d] focus:ring-[#14532d] disabled:opacity-50"
                />
                <span>
                  Auto-research & enrich imported rows with Gemini AI{' '}
                  {!hasGeminiKey && (
                    <span className="text-slate-400">(offline keyword scoring active until key added)</span>
                  )}
                </span>
              </label>
            </div>
          )}

          {error && (
            <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md border border-slate-200 bg-white px-3.5 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          {parsed && (
            <button
              type="button"
              onClick={handleConfirmImport}
              className="rounded-md bg-[#14532d] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#0f3f22]"
            >
              Import {parsed.rows.length} Accounts
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
