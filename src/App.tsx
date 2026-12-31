import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Check,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Loader2,
  Mail,
  Menu,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ActiveView,
  ActivityEntry,
  ActivityType,
  AppSettings,
  DiscoveryResult,
  LeadStatus,
  Prospect,
  TerresisProduct,
  ToastMessage,
} from './types';
import { DEMO_PROSPECTS } from './data/demoProspects';
import {
  INDIAN_STATES,
  INDUSTRIES,
  LEAD_STATUSES,
  PRIORITY_TIERS,
} from './data/products';
import {
  calculateScoreAndPriority,
  generateLocalIntelBrief,
  getContactMissingState,
  hasMissingEmail,
  hasMissingPhone,
} from './services/scoringEngine';
import { researchProspectWithAI } from './services/geminiService';
import {
  downloadSampleCsv,
  exportProspectsToCsv,
  exportProspectsToExcel,
} from './services/importExport';
import {
  exportWorkspaceBackup,
  loadActivity,
  loadProspects,
  loadSettings,
  saveActivity,
  saveProspects,
  saveSettings,
} from './services/storage';
import { Sidebar } from './components/Sidebar';
import { DiscoveryPanel, type UrlIntelResult } from './components/DiscoveryPanel';
import { ProspectDrawer } from './components/ProspectDrawer';
import { EmailModal } from './components/EmailModal';
import { WhatsAppModal } from './components/WhatsAppModal';
import { ImportModal } from './components/ImportModal';
import { SettingsModal } from './components/SettingsModal';
import { AddProspectModal } from './components/AddProspectModal';
import { AnalyticsView } from './components/AnalyticsView';
import { QueueView } from './components/QueueView';
import { PlaybookView } from './components/PlaybookView';
import { ActivityView } from './components/ActivityView';
import {
  MissingContactBadge,
  PriorityBadge,
  ProductBadge,
  STATUS_STYLES,
  ToastStack,
} from './components/ui/Badges';

type SortKey = 'score' | 'company' | 'volume' | 'status' | 'followUp';
type KpiFilter = 'all' | 'highPriority' | 'new' | 'contacted' | 'replied';

export default function App() {
  const [prospects, setProspects] = useState<Prospect[]>(() => loadProspects());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [activity, setActivity] = useState<ActivityEntry[]>(() => loadActivity());
  const [activeView, setActiveView] = useState<ActiveView>('board');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState<string>('all');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [productFilter, setProductFilter] = useState<string>('all');
  const [missingOnly, setMissingOnly] = useState(false);
  const [kpiFilter, setKpiFilter] = useState<KpiFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('score');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Selection & Bulk Actions
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modals & Drawers
  const [drawerProspectId, setDrawerProspectId] = useState<string | null>(null);
  const [drawerFocusField, setDrawerFocusField] = useState<'email' | 'phone' | null>(null);
  const [emailProspect, setEmailProspect] = useState<Prospect | null>(null);
  const [waProspect, setWaProspect] = useState<Prospect | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  // Async states
  const [researchingId, setResearchingId] = useState<string | null>(null);
  const [bulkResearching, setBulkResearching] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const hasGeminiKey = Boolean(settings.geminiApiKey.trim());

  // Persist to localStorage
  useEffect(() => saveProspects(prospects), [prospects]);
  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveActivity(activity), [activity]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if (e.key === '/' && !isTyping && activeView === 'board') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setEmailProspect(null);
        setWaProspect(null);
        setImportOpen(false);
        setSettingsOpen(false);
        setAddOpen(false);
        setDrawerProspectId(null);
        setExportMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView]);

  // Close export dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    if (exportMenuOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [exportMenuOpen]);

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, toast.actionLabel ? 6500 : 3800);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const logEvent = (
    type: ActivityType,
    summary: string,
    extra?: { prospectId?: string; company?: string },
  ) => {
    const entry: ActivityEntry = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      type,
      summary,
      actor: settings.senderName || 'HarshilRaj',
      ...extra,
    };
    setActivity((prev) => [entry, ...prev].slice(0, 150));
  };

  const drawerProspect = useMemo(
    () => prospects.find((p) => p.id === drawerProspectId) || null,
    [prospects, drawerProspectId],
  );

  // Live KPI Counters
  const kpis = useMemo(() => {
    const total = prospects.length;
    const highPriority = prospects.filter((p) => p.priority === 'High Priority').length;
    const readyNew = prospects.filter((p) => p.status === 'New').length;
    const contacted = prospects.filter(
      (p) => p.status === 'Contacted' || p.status === 'Follow-up',
    ).length;
    const replied = prospects.filter(
      (p) => p.status === 'Replied' || p.status === 'Sample Sent' || p.status === 'Won',
    ).length;
    const missingContacts = prospects.filter((p) => getContactMissingState(p) !== 'none').length;
    const today = new Date().toISOString().slice(0, 10);
    const dueCount = prospects.filter(
      (p) => p.nextFollowUp && p.nextFollowUp <= today && p.status !== 'Won',
    ).length;
    const demoCount = prospects.filter((p) => p.isDemo).length;
    return {
      total,
      highPriority,
      readyNew,
      contacted,
      replied,
      missingContacts,
      dueCount,
      demoCount,
    };
  }, [prospects]);

  // Filtered & Sorted list
  const filteredProspects = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = prospects.filter((p) => {
      if (kpiFilter === 'highPriority' && p.priority !== 'High Priority') return false;
      if (kpiFilter === 'new' && p.status !== 'New') return false;
      if (kpiFilter === 'contacted' && p.status !== 'Contacted' && p.status !== 'Follow-up') {
        return false;
      }
      if (
        kpiFilter === 'replied' &&
        p.status !== 'Replied' &&
        p.status !== 'Sample Sent' &&
        p.status !== 'Won'
      ) {
        return false;
      }

      if (industryFilter !== 'all' && p.industry !== industryFilter) return false;
      if (stateFilter !== 'all' && p.state !== stateFilter) return false;
      if (priorityFilter !== 'all' && p.priority !== priorityFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (productFilter !== 'all' && p.productMatch !== productFilter) return false;
      if (missingOnly && getContactMissingState(p) === 'none') return false;

      if (q) {
        const hay = `${p.company} ${p.name} ${p.role} ${p.city} ${p.state} ${p.industry} ${p.requirement} ${p.productMatch} ${p.email} ${p.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...list].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'company':
          return a.company.localeCompare(b.company) * mul;
        case 'volume':
          return ((a.estAnnualVolumeMt || 0) - (b.estAnnualVolumeMt || 0)) * mul;
        case 'status':
          return a.status.localeCompare(b.status) * mul;
        case 'followUp':
          return (a.nextFollowUp || '9999-12-31').localeCompare(b.nextFollowUp || '9999-12-31') * mul;
        case 'score':
        default:
          return (a.score - b.score) * mul;
      }
    });

    return sorted;
  }, [
    prospects,
    kpiFilter,
    industryFilter,
    stateFilter,
    priorityFilter,
    statusFilter,
    productFilter,
    missingOnly,
    search,
    sortKey,
    sortDir,
  ]);

  const hasActiveFilters =
    search.trim() !== '' ||
    industryFilter !== 'all' ||
    stateFilter !== 'all' ||
    priorityFilter !== 'all' ||
    statusFilter !== 'all' ||
    productFilter !== 'all' ||
    missingOnly ||
    kpiFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setIndustryFilter('all');
    setStateFilter('all');
    setPriorityFilter('all');
    setStatusFilter('all');
    setProductFilter('all');
    setMissingOnly(false);
    setKpiFilter('all');
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir(key === 'company' ? 'asc' : 'desc');
    }
  };

  const openDrawer = (prospect: Prospect, focus?: 'email' | 'phone') => {
    setDrawerProspectId(prospect.id);
    setDrawerFocusField(focus || null);
  };

  const updateProspect = (id: string, patch: Partial<Prospect>, logLabel?: string) => {
    let targetCompany = '';
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        targetCompany = p.company;
        const next: Prospect = {
          ...p,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        if (
          ('email' in patch || 'phone' in patch || 'industry' in patch || 'state' in patch || 'requirement' in patch || 'estAnnualVolumeMt' in patch) &&
          !('score' in patch)
        ) {
          const calc = calculateScoreAndPriority(next);
          next.score = calc.score;
          if (!('priority' in patch)) next.priority = calc.priority;
        }
        return next;
      }),
    );
    if (logLabel) {
      logEvent('status', `${targetCompany}: ${logLabel}`, { prospectId: id, company: targetCompany });
    }
  };

  const handleDeleteProspect = (id: string) => {
    const target = prospects.find((p) => p.id === id);
    setProspects((prev) => prev.filter((p) => p.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (target) {
      addToast({ tone: 'info', title: `Removed ${target.company}` });
      logEvent('status', `Removed account ${target.company}`, { company: target.company });
    }
  };

  // Validate before Email / WhatsApp action
  const handleEmailAction = (prospect: Prospect) => {
    if (hasMissingEmail(prospect)) {
      addToast({
        tone: 'error',
        title: `Missing email address for ${prospect.name}`,
        detail: `${prospect.company} has no valid email on file. Add it to send outreach.`,
        actionLabel: 'Click to edit email',
        onAction: () => openDrawer(prospect, 'email'),
      });
      return;
    }
    setEmailProspect(prospect);
  };

  const handleWhatsAppAction = (prospect: Prospect) => {
    if (hasMissingPhone(prospect)) {
      addToast({
        tone: 'error',
        title: `Missing WhatsApp number for ${prospect.name}`,
        detail: `${prospect.company} needs a 10+ digit phone number before opening WhatsApp.`,
        actionLabel: 'Click to edit number',
        onAction: () => openDrawer(prospect, 'phone'),
      });
      return;
    }
    setWaProspect(prospect);
  };

  // Research single prospect (AI if key present, smart local engine otherwise)
  const researchProspect = async (prospect: Prospect, silent = false) => {
    setResearchingId(prospect.id);
    try {
      if (hasGeminiKey) {
        const res = await researchProspectWithAI(prospect, settings);
        updateProspect(prospect.id, {
          priority: res.priority,
          score: res.score,
          industry: res.industry,
          productMatch: res.productMatch,
          estAnnualVolumeMt: res.estAnnualVolumeMt,
          intel: res.intel,
          tailoredSubject: res.tailoredSubject,
          tailoredEmail: res.tailoredEmail,
          tailoredWhatsApp: res.tailoredWhatsApp,
        });
        logEvent(
          'research',
          `Gemini researched ${prospect.company}: ${res.priority} (${res.score}) · ${res.productMatch}`,
          { prospectId: prospect.id, company: prospect.company },
        );
        if (!silent) {
          addToast({
            tone: 'success',
            title: `AI brief updated for ${prospect.company}`,
            detail: `${res.priority} (${res.score}) · Matched ${res.productMatch}`,
          });
        }
      } else {
        const calc = calculateScoreAndPriority(prospect);
        const intel = generateLocalIntelBrief(prospect);
        updateProspect(prospect.id, {
          priority: calc.priority,
          score: calc.score,
          intel,
        });
        logEvent(
          'research',
          `Offline scored ${prospect.company}: ${calc.priority} (${calc.score}) · ${prospect.productMatch}`,
          { prospectId: prospect.id, company: prospect.company },
        );
        if (!silent) {
          addToast({
            tone: 'info',
            title: `Scored ${prospect.company} (Offline Mode)`,
            detail: `${calc.priority} (${calc.score}). Add a Gemini API key in Settings for live web research.`,
          });
        }
      }
    } catch (err) {
      if (!silent) {
        addToast({
          tone: 'error',
          title: `Research failed for ${prospect.company}`,
          detail: err instanceof Error ? err.message : 'Check your Gemini key.',
        });
      }
    } finally {
      setResearchingId(null);
    }
  };

  // Research batch (visible filtered OR selected rows)
  const runBatchResearch = async (targets: Prospect[]) => {
    if (!targets.length) return;
    setBulkResearching(true);
    const limit = hasGeminiKey ? targets.slice(0, 6) : targets;
    let done = 0;

    for (const p of limit) {
      await researchProspect(p, true);
      done += 1;
    }
    setBulkResearching(false);

    if (hasGeminiKey && targets.length > 6) {
      addToast({
        tone: 'success',
        title: `Researched ${done} accounts with Gemini`,
        detail: `Capped at 6 per batch to preserve API quota. Select remaining rows to continue.`,
      });
    } else {
      addToast({
        tone: hasGeminiKey ? 'success' : 'info',
        title: hasGeminiKey
          ? `AI research completed on ${done} accounts`
          : `Offline scoring refreshed on ${done} accounts`,
      });
    }
  };

  const handleImport = (
    newProspects: Prospect[],
    runAiResearch: boolean,
    sourceLabel: string,
  ) => {
    setProspects((prev) => [...newProspects, ...prev]);
    logEvent(
      'import',
      `Imported ${newProspects.length} account(s) from ${sourceLabel}`,
    );
    const missing = newProspects.filter((p) => getContactMissingState(p) !== 'none').length;
    addToast({
      tone: missing > 0 ? 'warning' : 'success',
      title: `Imported ${newProspects.length} accounts`,
      detail:
        missing > 0
          ? `${missing} row(s) flagged with missing email or WhatsApp contact info.`
          : 'All imported accounts passed contact validation.',
    });
    if (runAiResearch && hasGeminiKey) {
      void runBatchResearch(newProspects.slice(0, 5));
    }
  };

  const handleAddDiscoveryResults = (cards: DiscoveryResult[]) => {
    const now = new Date().toISOString();
    const added: Prospect[] = cards.map((c, idx) => ({
      id: `disc-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      name: c.contactName || 'Procurement Team',
      role: c.contactRole || c.targetRoles[0] || '',
      company: c.company,
      industry: c.industry,
      city: c.city,
      state: c.state,
      email: c.contactEmail || '',
      phone: c.contactPhone || '',
      website: c.website,
      requirement: c.useCase,
      productMatch: c.productMatch,
      priority: c.priority,
      score: c.priority === 'High Priority' ? 88 : c.priority === 'High Profile' ? 76 : 64,
      status: 'New',
      estAnnualVolumeMt: c.estAnnualVolumeMt || undefined,
      owner: settings.senderName || 'HarshilRaj',
      notes: '',
      tailoredSubject: c.emailSubject,
      tailoredEmail: c.emailBody,
      tailoredWhatsApp: c.whatsappPitch,
      intel: {
        whatTheyMake: `${c.company} operates in ${c.industry} out of ${c.city ? `${c.city}, ` : ''}${c.state}.`,
        magnesiaNeed: c.useCase,
        buyerAngle: `Engage ${c.targetRoles.join(', ')} with ${c.productMatch} technical specs and sample option.`,
        targetRoles: c.targetRoles,
        sources: c.sources,
        generatedAt: now,
        mode: c.mode === 'ai' ? 'ai' : 'local',
      },
      source: 'discovery',
      createdAt: now,
      updatedAt: now,
    }));

    setProspects((prev) => [...added, ...prev]);
    logEvent('discovery', `Added ${added.length} discovered account(s) to board`);
    addToast({
      tone: 'success',
      title: `Added ${added.length} account${added.length === 1 ? '' : 's'} to Prospect Board`,
      detail: 'Missing direct contact details are flagged for enrichment.',
    });
  };

  const handleAddUrlIntel = (intel: UrlIntelResult) => {
    const now = new Date().toISOString();
    const p: Prospect = {
      id: `url-${Date.now()}`,
      name: intel.personName || 'Procurement Team',
      role: intel.personRole || intel.targetRoles[0] || '',
      company: intel.company,
      industry: intel.industry,
      city: intel.city,
      state: intel.state,
      email: '',
      phone: '',
      website: intel.url,
      requirement: intel.requirement,
      productMatch: intel.productMatch,
      priority: 'High Profile',
      score: 76,
      status: 'New',
      estAnnualVolumeMt: intel.estAnnualVolumeMt,
      owner: settings.senderName || 'HarshilRaj',
      notes: `Added from link intel: ${intel.url}`,
      intel: {
        whatTheyMake: intel.whatTheyMake,
        magnesiaNeed: intel.magnesiaNeed,
        buyerAngle: intel.buyerAngle,
        targetRoles: intel.targetRoles,
        sources: intel.sources.length ? intel.sources : undefined,
        generatedAt: now,
        mode: intel.mode,
      },
      source: 'url',
      createdAt: now,
      updatedAt: now,
    };
    const calc = calculateScoreAndPriority(p);
    p.score = calc.score;
    p.priority = calc.priority;

    setProspects((prev) => [p, ...prev]);
    openDrawer(p, 'email');
    logEvent('discovery', `Added ${p.company} via Link Paste Intel`, { company: p.company });
    addToast({
      tone: 'info',
      title: `${p.company} added to board`,
      detail: 'Add buyer email and WhatsApp number inside the inspector.',
    });
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = filteredProspects.map((p) => p.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visibleIds));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkStatus = (status: LeadStatus) => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    setProspects((prev) =>
      prev.map((p) =>
        selectedIds.has(p.id)
          ? { ...p, status, updatedAt: new Date().toISOString() }
          : p,
      ),
    );
    logEvent('status', `Bulk updated ${ids.length} accounts to ${status}`);
    addToast({ tone: 'success', title: `Updated ${ids.length} accounts to ${status}` });
    setSelectedIds(new Set());
  };

  const handleBulkDelete = () => {
    const count = selectedIds.size;
    if (!count) return;
    setProspects((prev) => prev.filter((p) => !selectedIds.has(p.id)));
    logEvent('status', `Removed ${count} selected account(s)`);
    addToast({ tone: 'info', title: `Removed ${count} accounts` });
    setSelectedIds(new Set());
  };

  const handleClearDemoData = () => {
    const remaining = prospects.filter((p) => !p.isDemo);
    setProspects(remaining);
    setSelectedIds(new Set());
    logEvent('import', `Cleared ${kpis.demoCount} demo accounts`);
    addToast({
      tone: 'info',
      title: 'Demo dataset cleared',
      detail: 'Upload your own Excel/CSV sheet or restore demo data anytime.',
    });
  };

  const handleRestoreDemoData = () => {
    setProspects(DEMO_PROSPECTS);
    setSelectedIds(new Set());
    clearFilters();
    logEvent('import', 'Restored 12 South Asia demo accounts');
    addToast({ tone: 'success', title: 'Restored 12 demo accounts' });
  };

  const kpiCards: Array<{
    id: KpiFilter;
    label: string;
    value: number;
    sub: string;
    highlight?: boolean;
  }> = [
    {
      id: 'all',
      label: 'Total Accounts',
      value: kpis.total,
      sub:
        kpis.missingContacts > 0
          ? `${kpis.missingContacts} missing contact`
          : 'All contacts valid',
    },
    {
      id: 'highPriority',
      label: 'High Priority',
      value: kpis.highPriority,
      sub: 'Top score targets',
      highlight: true,
    },
    {
      id: 'new',
      label: 'Ready to Send',
      value: kpis.readyNew,
      sub: 'Status: New',
    },
    {
      id: 'contacted',
      label: 'Contacted / Sent',
      value: kpis.contacted,
      sub: 'Includes Follow-up',
    },
    {
      id: 'replied',
      label: 'Replied & Active',
      value: kpis.replied,
      sub: 'Replied · Sample · Won',
    },
  ];

  const allVisibleSelected =
    filteredProspects.length > 0 &&
    filteredProspects.every((p) => selectedIds.has(p.id));

  return (
    <div className="min-h-screen bg-[#f6f7f6] text-slate-900">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        settings={settings}
        onOpenSettings={() => setSettingsOpen(true)}
        counts={{
          total: kpis.total,
          queueBadge: kpis.dueCount + kpis.missingContacts,
          activityCount: activity.length,
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className="lg:pl-[236px]">
        {/* Mobile Top Bar */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-[14px] font-semibold tracking-tight text-slate-900">
              Terresis South Asia
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
            aria-label="Open settings"
          >
            <Settings className="h-4 w-4" />
          </button>
        </header>

        <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          {activeView === 'board' && (
            <div className="space-y-4">
              {/* Top Executive Header */}
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
                    Prospecting & Outreach Board
                  </h1>
                  <p className="mt-0.5 text-[13px] text-slate-500">
                    Terresis Industrial Minerals (Groupe Roullier) · Manmag, XPmag & XLcure pipeline across South Asia
                  </p>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  {kpis.demoCount > 0 ? (
                    <button
                      type="button"
                      onClick={handleClearDemoData}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    >
                      Clear Demo Data
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRestoreDemoData}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore Demo Data
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setImportOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Import Sheet
                  </button>

                  {/* Export Dropdown */}
                  <div className="relative" ref={exportMenuRef}>
                    <button
                      type="button"
                      onClick={() => setExportMenuOpen((o) => !o)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                    {exportMenuOpen && (
                      <div className="animate-modal absolute right-0 top-full z-30 mt-1.5 w-52 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                        <button
                          type="button"
                          onClick={() => {
                            exportProspectsToExcel(filteredProspects);
                            setExportMenuOpen(false);
                            addToast({
                              tone: 'success',
                              title: `Exported ${filteredProspects.length} rows to Excel`,
                            });
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-slate-700 hover:bg-slate-50"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-[#14532d]" />
                          Export Excel (.xlsx)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            exportProspectsToCsv(filteredProspects);
                            setExportMenuOpen(false);
                            addToast({
                              tone: 'success',
                              title: `Exported ${filteredProspects.length} rows to CSV`,
                            });
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-slate-700 hover:bg-slate-50"
                        >
                          <Download className="h-3.5 w-3.5 text-slate-500" />
                          Export CSV (Current View)
                        </button>
                        <div className="my-1 border-t border-slate-100" />
                        <button
                          type="button"
                          onClick={() => {
                            downloadSampleCsv();
                            setExportMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-slate-600 hover:bg-slate-50"
                        >
                          Download Sample CSV
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void runBatchResearch(filteredProspects)}
                    disabled={bulkResearching || !filteredProspects.length}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#c6dccd] bg-[#eef5f0] px-3 py-2 text-[12px] font-semibold text-[#14532d] hover:bg-[#e2eee6] disabled:opacity-50"
                  >
                    {bulkResearching ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {bulkResearching ? 'Scoring...' : 'Research & Score'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setAddOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532d] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#0f3f22]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Account
                  </button>
                </div>
              </div>

              {/* 5-Card Top KPI Bar */}
              <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                {kpiCards.map((card) => {
                  const active = kpiFilter === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setKpiFilter(active && card.id !== 'all' ? 'all' : card.id)}
                      className={`rounded-xl border px-4 py-3.5 text-left transition-all ${
                        active
                          ? 'border-[#14532d] bg-white ring-1 ring-[#14532d]/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                        {card.label}
                      </p>
                      <p
                        className={`tabular-nums mt-1 text-[24px] font-semibold leading-none tracking-tight ${
                          card.highlight ? 'text-[#14532d]' : 'text-slate-900'
                        }`}
                      >
                        {card.value}
                      </p>
                      <p className="mt-1.5 truncate text-[11px] text-slate-400">
                        {card.sub}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Live AI Discovery + Link Paste Intel Bar */}
              <DiscoveryPanel
                settings={settings}
                onAddDiscoveryResults={handleAddDiscoveryResults}
                onAddUrlIntel={handleAddUrlIntel}
                onOpenSettings={() => setSettingsOpen(true)}
                onError={(title, detail) => addToast({ tone: 'error', title, detail })}
                onLogDiscovery={(summary) => logEvent('discovery', summary)}
              />

              {/* Instant Filter Mode Toolbar */}
              <div className="rounded-xl border border-slate-200 bg-white">
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3">
                  <div className="relative min-w-[210px] flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search company, buyer, city, requirement... (press /)"
                      className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-1.5 pl-8.5 pr-3 text-[12.5px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#14532d] focus:bg-white"
                    />
                  </div>

                  <select
                    value={industryFilter}
                    onChange={(e) => setIndustryFilter(e.target.value)}
                    aria-label="Filter by industry"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-700 outline-none focus:border-[#14532d]"
                  >
                    <option value="all">All Industries</option>
                    {INDUSTRIES.map((i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>

                  <select
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                    aria-label="Filter by state"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-700 outline-none focus:border-[#14532d]"
                  >
                    <option value="all">All States / Hubs</option>
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <select
                    value={productFilter}
                    onChange={(e) => setProductFilter(e.target.value)}
                    aria-label="Filter by Terresis product"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-700 outline-none focus:border-[#14532d]"
                  >
                    <option value="all">All Products</option>
                    {(['Manmag', 'XPmag', 'XLcure'] as TerresisProduct[]).map((prod) => (
                      <option key={prod} value={prod}>
                        {prod}
                      </option>
                    ))}
                  </select>

                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    aria-label="Filter by priority"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-700 outline-none focus:border-[#14532d]"
                  >
                    <option value="all">All Priorities</option>
                    {PRIORITY_TIERS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter by status"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-700 outline-none focus:border-[#14532d]"
                  >
                    <option value="all">All Statuses</option>
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setMissingOnly((m) => !m)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                      missingOnly
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Missing Info
                  </button>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="text-[12px] font-medium text-[#14532d] hover:underline px-1"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {/* Bulk Action Toolbar */}
                {selectedIds.size > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c6dccd] bg-[#eef5f0] px-4 py-2 text-[12px]">
                    <span className="font-semibold text-[#14532d] tabular-nums">
                      {selectedIds.size} selected
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void runBatchResearch(
                            prospects.filter((p) => selectedIds.has(p.id)),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#c6dccd] bg-white px-2.5 py-1 font-medium text-[#14532d] hover:bg-slate-50"
                      >
                        <Sparkles className="h-3 w-3" />
                        Research Selected
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBulkStatus('Contacted')}
                        className="inline-flex items-center gap-1 rounded-md border border-[#c6dccd] bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Check className="h-3 w-3" />
                        Mark Contacted
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          exportProspectsToExcel(
                            prospects.filter((p) => selectedIds.has(p.id)),
                            'terresis-selected-accounts.xlsx',
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#c6dccd] bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Download className="h-3 w-3" />
                        Export Selected
                      </button>
                      <button
                        type="button"
                        onClick={handleBulkDelete}
                        className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 font-medium text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                    </div>
                  </div>
                )}

                {/* Main Data Table */}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1040px] border-collapse text-left">
                    <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="w-10 px-4 py-2.5">
                          <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAllVisible}
                            aria-label="Select all visible accounts"
                            className="h-3.5 w-3.5 rounded border-slate-300 text-[#14532d] focus:ring-[#14532d]"
                          />
                        </th>
                        <th className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => toggleSort('company')}
                            className="inline-flex items-center gap-1 hover:text-slate-900"
                          >
                            Account / Contact
                            <ArrowUpDown className="h-3 w-3 opacity-60" />
                          </button>
                        </th>
                        <th className="px-3 py-2.5">Hub & Industry</th>
                        <th className="px-3 py-2.5">Product & Requirement</th>
                        <th className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => toggleSort('score')}
                            className="inline-flex items-center gap-1 hover:text-slate-900"
                          >
                            Priority
                            <ArrowUpDown className="h-3 w-3 opacity-60" />
                          </button>
                        </th>
                        <th className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => toggleSort('volume')}
                            className="inline-flex items-center gap-1 hover:text-slate-900"
                          >
                            Vol (MT/yr)
                            <ArrowUpDown className="h-3 w-3 opacity-60" />
                          </button>
                        </th>
                        <th className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => toggleSort('status')}
                            className="inline-flex items-center gap-1 hover:text-slate-900"
                          >
                            Status
                            <ArrowUpDown className="h-3 w-3 opacity-60" />
                          </button>
                        </th>
                        <th className="no-print px-4 py-2.5 text-right">Outreach</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[13px]">
                      {filteredProspects.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="px-6 py-14 text-center">
                            <p className="text-[14px] font-medium text-slate-700">
                              No accounts match your current view
                            </p>
                            <p className="mt-1 text-[12.5px] text-slate-400">
                              Adjust filters, import an Excel/CSV sheet, or use the discovery bar above.
                            </p>
                            <div className="mt-4 flex justify-center gap-2">
                              {hasActiveFilters && (
                                <button
                                  type="button"
                                  onClick={clearFilters}
                                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  Clear Filters
                                </button>
                              )}
                              {kpis.total === 0 && (
                                <button
                                  type="button"
                                  onClick={handleRestoreDemoData}
                                  className="rounded-md bg-[#14532d] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0f3f22]"
                                >
                                  Load Demo Dataset
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredProspects.map((p) => {
                          const missing = getContactMissingState(p);
                          const noEmail = hasMissingEmail(p);
                          const noPhone = hasMissingPhone(p);
                          const isSelected = selectedIds.has(p.id);
                          const isResearching = researchingId === p.id;

                          return (
                            <tr
                              key={p.id}
                              onClick={() => openDrawer(p)}
                              className={`group cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-[#eef5f0]/55'
                                  : 'hover:bg-slate-50/80'
                              }`}
                            >
                              <td
                                className="px-4 py-3"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleSelectRow(p.id)}
                                  aria-label={`Select ${p.company}`}
                                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#14532d] focus:ring-[#14532d]"
                                />
                              </td>

                              <td className="px-3 py-3 align-top">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-semibold text-slate-900">
                                    {p.company}
                                  </span>
                                  <MissingContactBadge
                                    state={missing}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openDrawer(p, missing === 'phone' ? 'phone' : 'email');
                                    }}
                                  />
                                </div>
                                <p className="mt-0.5 text-[12px] text-slate-500">
                                  {p.name}
                                  {p.role ? ` · ${p.role}` : ''}
                                </p>
                              </td>

                              <td className="px-3 py-3 align-top">
                                <p className="text-[12.5px] font-medium text-slate-800">
                                  {p.city ? `${p.city}, ` : ''}
                                  {p.state}
                                </p>
                                <p className="mt-0.5 text-[11.5px] text-slate-500">
                                  {p.industry}
                                </p>
                              </td>

                              <td className="max-w-[300px] px-3 py-3 align-top">
                                <div className="flex items-center gap-2">
                                  <ProductBadge product={p.productMatch} />
                                  {p.intel?.mode === 'ai' && (
                                    <span className="text-[10px] font-medium text-[#14532d]">
                                      AI Verified
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-slate-600">
                                  {p.requirement}
                                </p>
                              </td>

                              <td className="px-3 py-3 align-top">
                                <PriorityBadge priority={p.priority} score={p.score} />
                              </td>

                              <td className="tabular-nums px-3 py-3 text-right align-top text-[12.5px] font-medium text-slate-700">
                                {p.estAnnualVolumeMt ? `${p.estAnnualVolumeMt}` : '-'}
                              </td>

                              <td
                                className="px-3 py-3 align-top"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <select
                                  value={p.status}
                                  onChange={(e) =>
                                    updateProspect(
                                      p.id,
                                      { status: e.target.value as LeadStatus },
                                      `Status updated to ${e.target.value}`,
                                    )
                                  }
                                  aria-label={`Status for ${p.company}`}
                                  className={`cursor-pointer rounded-md border px-2 py-1 text-[11.5px] font-semibold outline-none transition-colors ${STATUS_STYLES[p.status]}`}
                                >
                                  {LEAD_STATUSES.map((s) => (
                                    <option key={s} value={s} className="bg-white text-slate-800">
                                      {s}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              <td
                                className="no-print px-4 py-3 text-right align-top"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleEmailAction(p)}
                                    title={noEmail ? 'Email missing — click for alert' : 'Preview & Send Email'}
                                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors ${
                                      noEmail
                                        ? 'border-amber-200 bg-amber-50/80 text-amber-800 hover:bg-amber-100'
                                        : 'border-slate-200 bg-white text-slate-700 hover:border-[#14532d]/40 hover:bg-[#eef5f0] hover:text-[#14532d]'
                                    }`}
                                  >
                                    <Mail className="h-3.5 w-3.5" />
                                    Email
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleWhatsAppAction(p)}
                                    title={noPhone ? 'WhatsApp missing — click for alert' : 'Open WhatsApp Pitch'}
                                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-[11.5px] font-medium transition-colors ${
                                      noPhone
                                        ? 'border-amber-200 bg-amber-50/80 text-amber-800 hover:bg-amber-100'
                                        : 'border-slate-200 bg-white text-slate-700 hover:border-[#14532d]/40 hover:bg-[#eef5f0] hover:text-[#14532d]'
                                    }`}
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" />
                                    WA
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void researchProspect(p)}
                                    disabled={isResearching}
                                    title="Research & Score this account"
                                    className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-[#14532d]/40 hover:bg-[#eef5f0] hover:text-[#14532d] disabled:opacity-50"
                                  >
                                    {isResearching ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Sparkles className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Table Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-[11.5px] text-slate-500">
                  <span className="tabular-nums">
                    Showing <strong className="text-slate-700">{filteredProspects.length}</strong> of{' '}
                    <strong className="text-slate-700">{prospects.length}</strong> accounts
                  </span>
                  <span className="tabular-nums">
                    Total est. demand in view:{' '}
                    <strong className="text-slate-700">
                      {filteredProspects
                        .reduce((sum, p) => sum + (p.estAnnualVolumeMt || 0), 0)
                        .toLocaleString()}{' '}
                      MT/yr
                    </strong>
                  </span>
                </div>
              </div>

              <p className="text-center text-[11px] text-slate-400">
                Data persists privately in your browser (localStorage). API keys are never bundled or uploaded to GitHub Pages.
                {kpis.demoCount > 0 && ' Demo records use placeholder (.example.in) contacts for safe showcase.'}
              </p>
            </div>
          )}

          {activeView === 'queue' && (
            <QueueView
              prospects={prospects}
              onSelectProspect={openDrawer}
              onEmail={handleEmailAction}
              onWhatsApp={handleWhatsAppAction}
              onMarkStatus={(id, status) =>
                updateProspect(id, { status, lastTouchAt: new Date().toISOString() }, `Marked ${status} from Queue`)
              }
            />
          )}

          {activeView === 'analytics' && (
            <AnalyticsView
              prospects={prospects}
              settings={settings}
              onNotify={(title) => addToast({ tone: 'success', title })}
            />
          )}

          {activeView === 'playbook' && <PlaybookView />}

          {activeView === 'activity' && (
            <ActivityView
              entries={activity}
              onClearActivity={() => {
                setActivity([]);
                addToast({ tone: 'info', title: 'Activity log cleared' });
              }}
            />
          )}
        </div>
      </main>

      {/* Inspector Drawer */}
      <ProspectDrawer
        prospect={drawerProspect}
        focusField={drawerFocusField}
        researchingId={researchingId}
        hasGeminiKey={hasGeminiKey}
        onClose={() => {
          setDrawerProspectId(null);
          setDrawerFocusField(null);
        }}
        onUpdate={updateProspect}
        onResearch={(p) => void researchProspect(p)}
        onEmail={handleEmailAction}
        onWhatsApp={handleWhatsAppAction}
        onDelete={handleDeleteProspect}
      />

      {/* Modals */}
      <EmailModal
        prospect={emailProspect}
        settings={settings}
        onClose={() => setEmailProspect(null)}
        onNotify={(title) => addToast({ tone: 'success', title })}
        onSent={(id, subject, body, markSent, channel) => {
          const target = prospects.find((p) => p.id === id);
          updateProspect(id, {
            tailoredSubject: subject,
            tailoredEmail: body,
            lastTouchAt: new Date().toISOString(),
            ...(markSent ? { status: 'Contacted' as LeadStatus } : {}),
          });
          logEvent(
            'email',
            `Opened ${channel} draft for ${target?.company || 'account'}: "${subject}"${markSent ? ' (marked Contacted)' : ''}`,
            { prospectId: id, company: target?.company },
          );
          addToast({
            tone: 'success',
            title: `Opened in ${channel}`,
            detail: markSent ? 'Account status updated to Contacted.' : undefined,
          });
          setEmailProspect(null);
        }}
      />

      <WhatsAppModal
        prospect={waProspect}
        settings={settings}
        onClose={() => setWaProspect(null)}
        onNotify={(title) => addToast({ tone: 'success', title })}
        onSent={(id, message, markSent) => {
          const target = prospects.find((p) => p.id === id);
          updateProspect(id, {
            tailoredWhatsApp: message,
            lastTouchAt: new Date().toISOString(),
            ...(markSent ? { status: 'Contacted' as LeadStatus } : {}),
          });
          logEvent(
            'whatsapp',
            `Launched WhatsApp outreach for ${target?.company || 'account'}${markSent ? ' (marked Contacted)' : ''}`,
            { prospectId: id, company: target?.company },
          );
          addToast({
            tone: 'success',
            title: 'WhatsApp chat launched',
            detail: markSent ? 'Account status updated to Contacted.' : undefined,
          });
          setWaProspect(null);
        }}
      />

      <ImportModal
        open={importOpen}
        owner={settings.senderName || 'HarshilRaj'}
        hasGeminiKey={hasGeminiKey}
        onClose={() => setImportOpen(false)}
        onImport={handleImport}
      />

      <AddProspectModal
        open={addOpen}
        owner={settings.senderName || 'HarshilRaj'}
        onClose={() => setAddOpen(false)}
        onAdd={(p) => {
          setProspects((prev) => [p, ...prev]);
          logEvent('import', `Manually added ${p.company} (${p.city || p.state})`, {
            prospectId: p.id,
            company: p.company,
          });
          addToast({
            tone: 'success',
            title: `Added ${p.company}`,
            detail: `Matched ${p.productMatch} · ${p.priority} (${p.score})`,
          });
        }}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={(next) => {
          setSettings(next);
          addToast({
            tone: 'success',
            title: 'Settings saved',
            detail: next.geminiApiKey
              ? 'Live Gemini AI research & search enabled.'
              : 'Running in Local Hybrid Mode (zero API key required).',
          });
        }}
        onExportBackup={() => {
          exportWorkspaceBackup(prospects, settings, activity);
          addToast({
            tone: 'success',
            title: 'Workspace backup downloaded',
            detail: 'API key excluded for safety.',
          });
        }}
        onResetDemo={handleRestoreDemoData}
        onClearAll={() => {
          setProspects([]);
          setSelectedIds(new Set());
          logEvent('status', 'Cleared all workspace accounts');
          addToast({ tone: 'info', title: 'All accounts cleared' });
        }}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
