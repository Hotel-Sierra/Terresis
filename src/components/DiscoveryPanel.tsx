import { useState } from 'react';
import {
  Check,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  Plus,
  Search,
  Sparkles,
  UserSearch,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  DiscoveryResult,
  IndianState,
  Industry,
  TerresisProduct,
} from '../types';
import { CURATED_OFFLINE_DISCOVERIES } from '../data/demoProspects';
import {
  analyzeUrlWithAI,
  detectUrlKind,
  discoverPlantsWithAI,
  type DetectedUrlKind,
} from '../services/geminiService';
import {
  cleanNoEmDash,
  inferIndustryFromText,
  inferProductMatch,
  inferStateFromCity,
} from '../services/scoringEngine';
import { PriorityBadge, ProductBadge } from './ui/Badges';

export interface UrlIntelResult {
  url: string;
  urlKind: DetectedUrlKind;
  personName?: string;
  personRole?: string;
  company: string;
  city: string;
  state: IndianState;
  industry: Industry;
  productMatch: TerresisProduct;
  requirement: string;
  whatTheyMake: string;
  magnesiaNeed: string;
  buyerAngle: string;
  targetRoles: string[];
  estAnnualVolumeMt?: number;
  sources: Array<{ title: string; url: string }>;
  mode: 'ai' | 'local';
}

interface DiscoveryPanelProps {
  settings: AppSettings;
  onAddDiscoveryResults: (results: DiscoveryResult[]) => void;
  onAddUrlIntel: (intel: UrlIntelResult) => void;
  onOpenSettings: () => void;
  onError: (title: string, detail?: string) => void;
  onLogDiscovery: (summary: string) => void;
}

const EXAMPLE_PROMPTS = [
  'Rubber gasket manufacturers in Pune',
  'Ceramic & refractory plants in Morbi',
  'Precast & concrete admixture firms in Chennai',
  'Sugar mills in Kolhapur & Nashik',
];

const EXAMPLE_BUYER_QUERIES = [
  'Pidilite Industries',
  'SRF Limited',
  'Kajaria Ceramics',
  'Fosroc India',
];

const EXAMPLE_URLS = [
  'https://www.srf.com',
  'https://www.pidilite.com',
  'https://www.kajariaceramics.com',
];

function inferNameFromLinkedInSlug(rawUrl: string, kind: DetectedUrlKind): string {
  try {
    const u = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
    const match =
      kind === 'linkedin-person'
        ? u.pathname.match(/\/in\/([^/?#]+)/i)
        : u.pathname.match(/\/company\/([^/?#]+)/i);
    if (!match?.[1]) return '';
    // Strip trailing random LinkedIn hash segment like -a1b2c3d4
    const cleaned = decodeURIComponent(match[1])
      .replace(/-[0-9a-f]{6,}$/i, '')
      .replace(/-\d{4,}$/, '');
    return cleaned
      .split(/[-_]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  } catch {
    return '';
  }
}

function inferCompanyFromUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
    const host = u.hostname.replace(/^www\./i, '').split('.')[0] || 'company';
    return host
      .split(/[-_]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  } catch {
    return rawUrl.trim().slice(0, 32) || 'Target Account';
  }
}

export function DiscoveryPanel({
  settings,
  onAddDiscoveryResults,
  onAddUrlIntel,
  onOpenSettings,
  onError,
  onLogDiscovery,
}: DiscoveryPanelProps) {
  const [activeTool, setActiveTool] = useState<'discover' | 'people' | 'link'>('discover');
  const [query, setQuery] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<DiscoveryResult[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [urlResult, setUrlResult] = useState<UrlIntelResult | null>(null);
  const [urlAdded, setUrlAdded] = useState(false);

  const hasKey = Boolean(settings.geminiApiKey.trim());

  const runDiscovery = async (customQuery?: string) => {
    const q = (customQuery ?? query).trim();
    if (!q) return;
    setQuery(q);
    setLoading(true);
    setUrlResult(null);
    setAddedIds(new Set());

    try {
      if (hasKey) {
        const mode = activeTool === 'people' ? 'people' : 'plants';
        const cards = await discoverPlantsWithAI(q, mode, settings);
        setResults(cards);
        setSelectedIds(new Set(cards.map((c) => c.id)));
        onLogDiscovery(
          `AI ${mode === 'people' ? 'buyer lookup' : 'plant discovery'}: "${q}" (${cards.length} cards)`,
        );
      } else {
        // Offline curated directory filter so the demo never breaks without a key
        const lower = q.toLowerCase();
        const terms = lower.split(/\s+/).filter((t) => t.length > 2);
        const matches = CURATED_OFFLINE_DISCOVERIES.filter((item) => {
          const hay = `${item.company} ${item.city} ${item.state} ${item.industry} ${item.useCase} ${item.productMatch}`.toLowerCase();
          return terms.some((t) => hay.includes(t));
        });
        const finalCards = (matches.length ? matches : CURATED_OFFLINE_DISCOVERIES.slice(0, 4)).map(
          (c) => ({ ...c, id: `${c.id}-${Date.now()}` }),
        );
        setResults(finalCards);
        setSelectedIds(new Set(finalCards.map((c) => c.id)));
        onLogDiscovery(`Offline curated lookup for "${q}" (${finalCards.length} sample accounts)`);
      }
    } catch (err) {
      onError(
        'Discovery request failed',
        err instanceof Error ? err.message : 'Check your Gemini API key in Settings.',
      );
    } finally {
      setLoading(false);
    }
  };

  const runUrlIntel = async () => {
    const raw = urlInput.trim();
    if (!raw) return;
    // Prevent accidentally sending an API key as a URL
    if (/^(AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_-]{20,})$/.test(raw)) {
      setUrlInput('');
      onError(
        'That looks like an API key, not a URL',
        'Cleared the box for safety. Paste your Gemini API key inside Settings (bottom-left gear icon) instead.',
      );
      return;
    }
    const normalized = raw.startsWith('http') ? raw : `https://${raw}`;
    setLoading(true);
    setResults([]);
    setUrlAdded(false);

    try {
      const urlKind = detectUrlKind(normalized);
      if (hasKey) {
        const intel = await analyzeUrlWithAI(normalized, settings);
        setUrlResult({ ...intel, url: normalized, mode: 'ai' });
        onLogDiscovery(
          `AI ${urlKind === 'linkedin-person' ? 'LinkedIn buyer' : 'link'} intel analyzed: ${intel.personName || intel.company}`,
        );
      } else {
        const slugName =
          urlKind !== 'website' ? inferNameFromLinkedInSlug(normalized, urlKind) : '';
        const company =
          urlKind === 'linkedin-person'
            ? 'Verify Company'
            : slugName || inferCompanyFromUrl(normalized);
        const industry = inferIndustryFromText(raw);
        const state = inferStateFromCity(raw);
        const productMatch = inferProductMatch(industry, raw);
        setUrlResult({
          url: normalized,
          urlKind,
          personName: urlKind === 'linkedin-person' ? slugName || undefined : undefined,
          company,
          city: '',
          state,
          industry,
          productMatch,
          requirement: `${productMatch} evaluation inferred from URL keywords.`,
          whatTheyMake:
            urlKind === 'linkedin-person'
              ? `Detected LinkedIn profile for ${slugName || 'this contact'}. LinkedIn restricts direct scraping, so add a Gemini API key in Settings to search public mentions (news, company role, events) or paste their company website too.`
              : `${company} appears to operate in ${industry} (offline URL parse; add a Gemini API key in Settings for live website lookup).`,
          magnesiaNeed: `Potential ${productMatch} use case aligned to ${industry.toLowerCase()} production processes.`,
          buyerAngle:
            urlKind === 'linkedin-person'
              ? 'Verify their plant/role on LinkedIn first, then lead with a concise sample or COA offer relevant to their line.'
              : 'Open by asking which grade specs they currently buy and offer a COA benchmark.',
          targetRoles: ['Head of Procurement', 'R&D Manager', 'Plant Head'],
          sources: [],
          mode: 'local',
        });
        onLogDiscovery(`Offline URL parse completed for ${slugName || company}`);
      }
    } catch (err) {
      onError(
        'Could not analyze URL',
        err instanceof Error ? err.message : 'Verify the URL or Gemini API key.',
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const addSelected = () => {
    const chosen = results.filter((r) => selectedIds.has(r.id) && !addedIds.has(r.id));
    if (!chosen.length) return;
    onAddDiscoveryResults(chosen);
    setAddedIds((prev) => {
      const next = new Set(prev);
      chosen.forEach((c) => next.add(c.id));
      return next;
    });
  };

  return (
    <div className="no-print rounded-xl border border-slate-200 bg-white">
      {/* Compact Header Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setActiveTool('discover');
              setUrlResult(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
              activeTool === 'discover'
                ? 'bg-[#eef5f0] text-[#14532d]'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Discover Plants
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTool('people');
              setUrlResult(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
              activeTool === 'people'
                ? 'bg-[#eef5f0] text-[#14532d]'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <UserSearch className="h-3.5 w-3.5" />
            Find Buyers
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTool('link');
              setResults([]);
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
              activeTool === 'link'
                ? 'bg-[#eef5f0] text-[#14532d]'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            Link Paste Intel
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          {hasKey ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c6dccd] bg-[#eef5f0] px-2.5 py-0.5 font-medium text-[#14532d]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#14532d]" />
              Live Gemini {settings.useSearchGrounding ? '+ Search' : 'AI'}
            </span>
          ) : (
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-medium text-slate-600 hover:border-[#14532d]/40 hover:text-[#14532d]"
            >
              Demo mode · Connect Gemini key for live web search
            </button>
          )}
        </div>
      </div>

      {/* Input Area */}
      <div className="px-4 py-3">
        {activeTool === 'link' ? (
          <div className="space-y-2.5">
            <p className="text-[11.5px] text-slate-500">
              Paste a <span className="font-medium text-slate-700">company website</span> (best for instant 3-bullet briefs) or a <span className="font-medium text-slate-700">LinkedIn profile/company URL</span> (searches public web mentions only, since LinkedIn blocks private scraping).
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runUrlIntel();
              }}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <div className="relative flex-1">
                <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://www.srf.com  or  https://linkedin.com/in/..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#14532d] focus:bg-white focus:ring-2 focus:ring-[#14532d]/10"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !urlInput.trim()}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#14532d] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0f3f22] disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
                {loading ? 'Analyzing...' : 'Pull 3-Bullet Brief'}
              </button>
            </form>
            {!urlResult && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400">Sample sites:</span>
                {EXAMPLE_URLS.map((site) => (
                  <button
                    key={site}
                    type="button"
                    onClick={() => setUrlInput(site)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 transition-colors hover:border-[#14532d]/40 hover:bg-[#eef5f0] hover:text-[#14532d]"
                  >
                    {site.replace(/^https?:\/\/(www\.)?/, '')}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className="text-[11.5px] text-slate-500">
              {activeTool === 'people'
                ? 'Enter a specific company name to identify the exact buyer roles to contact (e.g. R&D Head, Procurement Manager), public leaders when available, and LinkedIn lookup shortcuts.'
                : 'Search an industry + city to discover target Indian plants matched to Manmag, XPmag, or XLcure with ready Email and WhatsApp pitches.'}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runDiscovery();
              }}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    activeTool === 'people'
                      ? 'Company name (e.g. "Pidilite Industries" or "SRF Limited")...'
                      : 'Industry & city (e.g. "Rubber gasket manufacturers in Pune")...'
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#14532d] focus:bg-white focus:ring-2 focus:ring-[#14532d]/10"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#14532d] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0f3f22] disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {loading
                  ? 'Searching...'
                  : activeTool === 'people'
                    ? 'Find Buyers'
                    : 'Discover & Pitch'}
              </button>
            </form>

            {activeTool === 'discover' && !results.length && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400">Try:</span>
                {EXAMPLE_PROMPTS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => void runDiscovery(sample)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 transition-colors hover:border-[#14532d]/40 hover:bg-[#eef5f0] hover:text-[#14532d]"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            )}

            {activeTool === 'people' && !results.length && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400">Try company:</span>
                {EXAMPLE_BUYER_QUERIES.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => void runDiscovery(`Procurement, R&D and technical buyer leads at ${sample} India`)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 transition-colors hover:border-[#14532d]/40 hover:bg-[#eef5f0] hover:text-[#14532d]"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* URL Intel Result Card */}
        {urlResult && (
          <div className="mt-3 rounded-lg border border-[#c6dccd] bg-[#eef5f0]/40 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-[14px] font-semibold text-slate-900">
                    {urlResult.urlKind === 'linkedin-person' && urlResult.personName
                      ? `${urlResult.personName}${urlResult.personRole ? ` · ${urlResult.personRole}` : ''}`
                      : urlResult.company}
                  </h4>
                  <ProductBadge product={urlResult.productMatch} />
                  <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                    {urlResult.urlKind === 'linkedin-person'
                      ? 'LinkedIn Profile'
                      : urlResult.urlKind === 'linkedin-company'
                        ? 'LinkedIn Company'
                        : 'Website'}
                    {' · '}
                    {urlResult.mode === 'ai' ? 'Gemini Web Intel' : 'Offline Preview'}
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-slate-500">
                  {urlResult.urlKind === 'linkedin-person' && urlResult.company ? `${urlResult.company} · ` : ''}
                  {urlResult.industry}
                  {urlResult.city ? ` · ${urlResult.city}` : ''}
                  {urlResult.state !== 'Other' ? `, ${urlResult.state}` : ''} · {urlResult.url}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={urlAdded}
                  onClick={() => {
                    onAddUrlIntel(urlResult);
                    setUrlAdded(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#14532d] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0f3f22] disabled:opacity-60"
                >
                  {urlAdded ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  {urlAdded ? 'Added to Board' : 'Add to Board'}
                </button>
                <button
                  type="button"
                  onClick={() => setUrlResult(null)}
                  className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <ul className="mt-3 space-y-1.5 text-[12.5px] leading-snug text-slate-700">
              <li>
                <span className="font-semibold text-slate-900">
                  {urlResult.urlKind === 'linkedin-person' ? 'Background & role:' : 'What they make:'}
                </span>{' '}
                {urlResult.whatTheyMake}
              </li>
              <li>
                <span className="font-semibold text-slate-900">Likely magnesium need:</span>{' '}
                {urlResult.magnesiaNeed}
              </li>
              <li>
                <span className="font-semibold text-slate-900">Suggested buyer angle:</span>{' '}
                {urlResult.buyerAngle}
              </li>
            </ul>

            <div className="mt-2.5 flex flex-wrap items-center gap-3 border-t border-[#c6dccd]/60 pt-2 text-[11px]">
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(`${urlResult.personName || ''} ${urlResult.company !== 'Verify Company' ? urlResult.company : ''} LinkedIn`.trim())}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#14532d]"
              >
                <Search className="h-3 w-3" />
                Search Public Mentions / LinkedIn
              </a>
              {urlResult.sources.map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#14532d] hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  {s.title.slice(0, 34)}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Discovery Cards Grid */}
        {results.length > 0 && (
          <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[12px] text-slate-600">
                <span className="font-semibold text-slate-900 tabular-nums">
                  {results.length} buyer cards
                </span>
                <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                  {results[0]?.mode === 'ai' ? 'Gemini Live Discovery' : 'Offline Curated Sample'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={addSelected}
                  disabled={!results.some((r) => selectedIds.has(r.id) && !addedIds.has(r.id))}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#14532d] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0f3f22] disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Selected to Board (
                  {results.filter((r) => selectedIds.has(r.id) && !addedIds.has(r.id)).length})
                </button>
                <button
                  type="button"
                  onClick={() => setResults([])}
                  className="rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] font-medium text-slate-600 hover:bg-slate-50"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {results.map((card) => {
                const selected = selectedIds.has(card.id);
                const added = addedIds.has(card.id);
                return (
                  <div
                    key={card.id}
                    className={`flex flex-col rounded-lg border p-3.5 transition-colors ${
                      added
                        ? 'border-[#c6dccd] bg-[#eef5f0]/40'
                        : selected
                          ? 'border-[#14532d]/40 bg-white'
                          : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex cursor-pointer items-start gap-2">
                        <input
                          type="checkbox"
                          checked={selected}
                          disabled={added}
                          onChange={() => toggleSelect(card.id)}
                          className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-[#14532d] focus:ring-[#14532d]"
                        />
                        <div>
                          <p className="text-[13.5px] font-semibold text-slate-900 leading-tight">
                            {card.company}
                          </p>
                          <p className="text-[11.5px] text-slate-500">
                            {card.city ? `${card.city}, ` : ''}
                            {card.state} · {card.industry}
                          </p>
                        </div>
                      </label>
                      <div className="flex flex-col items-end gap-1">
                        <ProductBadge product={card.productMatch} />
                        <PriorityBadge priority={card.priority} />
                      </div>
                    </div>

                    <p className="mt-2.5 text-[12px] leading-snug text-slate-700">
                      {cleanNoEmDash(card.useCase)}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {card.targetRoles.map((role) => (
                        <span
                          key={role}
                          className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600"
                        >
                          {role}
                        </span>
                      ))}
                      {card.estAnnualVolumeMt > 0 && (
                        <span className="tabular-nums text-[10.5px] font-medium text-slate-500 ml-auto">
                          ~{card.estAnnualVolumeMt} MT/yr
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                      <a
                        href={`https://www.google.com/search?q=${encodeURIComponent(`${card.contactName || card.targetRoles[0] || ''} ${card.company} LinkedIn`.trim())}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-w-0 items-center gap-1 truncate text-[11px] font-medium text-slate-500 hover:text-[#14532d]"
                        title="Find matching buyer profile on LinkedIn"
                      >
                        <Search className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {card.contactName
                            ? `${card.contactName}${card.contactRole ? ` · ${card.contactRole}` : ''}`
                            : 'Find buyer on LinkedIn'}
                        </span>
                      </a>
                      {added ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#14532d]">
                          <Check className="h-3.5 w-3.5" />
                          Added
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onAddDiscoveryResults([card]);
                            setAddedIds((prev) => new Set(prev).add(card.id));
                          }}
                          className="text-[11.5px] font-semibold text-[#14532d] hover:underline"
                        >
                          + Add Card
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
