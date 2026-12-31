import { useMemo, useState } from 'react';
import { Check, Copy, Printer } from 'lucide-react';
import type { AppSettings, LeadStatus, Prospect, TerresisProduct } from '../types';
import { LEAD_STATUSES } from '../data/products';
import {
  cleanNoEmDash,
  getContactMissingState,
} from '../services/scoringEngine';

interface AnalyticsViewProps {
  prospects: Prospect[];
  settings: AppSettings;
  onNotify: (title: string) => void;
}

export function AnalyticsView({ prospects, settings, onNotify }: AnalyticsViewProps) {
  const [copiedBrief, setCopiedBrief] = useState(false);

  const metrics = useMemo(() => {
    const total = prospects.length;
    const totalVol = prospects.reduce((sum, p) => sum + (p.estAnnualVolumeMt || 0), 0);
    const highPriority = prospects.filter((p) => p.priority === 'High Priority').length;
    const completeContacts = prospects.filter((p) => getContactMissingState(p) === 'none').length;
    const hygienePct = total ? Math.round((completeContacts / total) * 100) : 0;

    const byState = new Map<string, { count: number; vol: number }>();
    const byIndustry = new Map<string, { count: number; vol: number }>();
    const byProduct = new Map<TerresisProduct, { count: number; vol: number }>([
      ['Manmag', { count: 0, vol: 0 }],
      ['XPmag', { count: 0, vol: 0 }],
      ['XLcure', { count: 0, vol: 0 }],
    ]);
    const byStatus = new Map<LeadStatus, number>();
    LEAD_STATUSES.forEach((s) => byStatus.set(s, 0));

    for (const p of prospects) {
      const st = byState.get(p.state) || { count: 0, vol: 0 };
      st.count += 1;
      st.vol += p.estAnnualVolumeMt || 0;
      byState.set(p.state, st);

      const ind = byIndustry.get(p.industry) || { count: 0, vol: 0 };
      ind.count += 1;
      ind.vol += p.estAnnualVolumeMt || 0;
      byIndustry.set(p.industry, ind);

      const prod = byProduct.get(p.productMatch) || { count: 0, vol: 0 };
      prod.count += 1;
      prod.vol += p.estAnnualVolumeMt || 0;
      byProduct.set(p.productMatch, prod);

      byStatus.set(p.status, (byStatus.get(p.status) || 0) + 1);
    }

    const activeEngagement =
      (byStatus.get('Replied') || 0) +
      (byStatus.get('Sample Sent') || 0) +
      (byStatus.get('Won') || 0);
    const totalContacted =
      (byStatus.get('Contacted') || 0) +
      (byStatus.get('Follow-up') || 0) +
      activeEngagement;
    const responseRate = totalContacted
      ? Math.round((activeEngagement / totalContacted) * 100)
      : 0;

    return {
      total,
      totalVol,
      highPriority,
      completeContacts,
      hygienePct,
      responseRate,
      activeEngagement,
      totalContacted,
      states: Array.from(byState.entries()).sort((a, b) => b[1].vol - a[1].vol || b[1].count - a[1].count),
      industries: Array.from(byIndustry.entries()).sort((a, b) => b[1].count - a[1].count),
      products: Array.from(byProduct.entries()),
      statuses: LEAD_STATUSES.map((s) => ({ status: s, count: byStatus.get(s) || 0 })),
    };
  }, [prospects]);

  const maxStateCount = Math.max(1, ...metrics.states.map(([, v]) => v.count));
  const maxIndustryCount = Math.max(1, ...metrics.industries.map(([, v]) => v.count));
  const maxVol = Math.max(1, ...metrics.products.map(([, v]) => v.vol));

  const copyWeeklyBrief = async () => {
    const topState = metrics.states[0];
    const warmAccounts = prospects
      .filter((p) => ['Replied', 'Sample Sent', 'Won'].includes(p.status))
      .slice(0, 5)
      .map((p) => `- ${p.company} (${p.city}, ${p.productMatch}): ${p.status}`)
      .join('\n');

    const missingCount = metrics.total - metrics.completeContacts;
    const brief = cleanNoEmDash(
      `Terresis South Asia Weekly Pipeline Brief (${new Date().toLocaleDateString('en-IN')})\nPrepared by: ${settings.senderName || 'HarshilRaj'}\n\nPipeline Snapshot:\n- Total Accounts: ${metrics.total}\n- High Priority: ${metrics.highPriority}\n- Estimated Annual Demand: ${metrics.totalVol.toLocaleString()} MT\n- Outreach Response Rate: ${metrics.responseRate}% (${metrics.activeEngagement} engaged / ${metrics.totalContacted} touched)\n- Contact Data Hygiene: ${metrics.hygienePct}% complete (${missingCount} need phone/email enrichment)\n\nProduct Mix:\n${metrics.products.map(([name, val]) => `- ${name}: ${val.count} accounts (${val.vol.toLocaleString()} MT/yr est.)`).join('\n')}\n\nLeading Hub: ${topState ? `${topState[0]} (${topState[1].count} accounts, ${topState[1].vol.toLocaleString()} MT/yr)` : 'N/A'}\n\nActive / Warm Accounts:\n${warmAccounts || '- No warm replies logged yet.'}`,
    );

    try {
      await navigator.clipboard.writeText(brief);
      setCopiedBrief(true);
      onNotify('Weekly Manager Brief copied to clipboard');
      setTimeout(() => setCopiedBrief(false), 2000);
    } catch {
      onNotify('Clipboard unavailable in this browser context');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
            Territory & Commercial Analytics
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Executive summary of South Asia coverage, estimated magnesia volume, and pipeline health.
          </p>
        </div>
        <div className="no-print flex items-center gap-2">
          <button
            type="button"
            onClick={copyWeeklyBrief}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50"
          >
            {copiedBrief ? (
              <Check className="h-3.5 w-3.5 text-[#14532d]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedBrief ? 'Brief Copied' : 'Copy Manager Brief'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532d] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0f3f22]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </button>
        </div>
      </div>

      {/* Executive KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Est. Pipeline Volume
          </p>
          <p className="tabular-nums mt-1.5 text-[24px] font-semibold tracking-tight text-slate-900">
            {metrics.totalVol.toLocaleString()}{' '}
            <span className="text-[13px] font-medium text-slate-400">MT/yr</span>
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            Across {metrics.total} tracked plants
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Outreach Engagement
          </p>
          <p className="tabular-nums mt-1.5 text-[24px] font-semibold tracking-tight text-[#14532d]">
            {metrics.responseRate}%
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            {metrics.activeEngagement} engaged of {metrics.totalContacted} touched
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Data Hygiene Score
          </p>
          <p className="tabular-nums mt-1.5 text-[24px] font-semibold tracking-tight text-slate-900">
            {metrics.hygienePct}%
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            {metrics.completeContacts} of {metrics.total} ready on Email & WA
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            High-Priority Share
          </p>
          <p className="tabular-nums mt-1.5 text-[24px] font-semibold tracking-tight text-slate-900">
            {metrics.total ? Math.round((metrics.highPriority / metrics.total) * 100) : 0}%
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            {metrics.highPriority} priority target accounts
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Product Line Potential */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-[14px] font-semibold text-slate-900">
            Terresis Product Portfolio Fit (MT / yr)
          </h2>
          <p className="mt-0.5 text-[12px] text-slate-500">
            Estimated annual demand split across Manmag, XPmag, and XLcure
          </p>
          <div className="mt-5 space-y-4">
            {metrics.products.map(([name, val]) => {
              const pct = Math.round((val.vol / maxVol) * 100);
              const color =
                name === 'Manmag'
                  ? 'bg-[#14532d]'
                  : name === 'XPmag'
                    ? 'bg-slate-700'
                    : 'bg-teal-700';
              return (
                <div key={name}>
                  <div className="mb-1.5 flex items-baseline justify-between text-[12.5px]">
                    <span className="font-semibold text-slate-900">
                      {name}{' '}
                      <span className="font-normal text-slate-500">
                        · {val.count} account{val.count === 1 ? '' : 's'}
                      </span>
                    </span>
                    <span className="tabular-nums font-semibold text-slate-800">
                      {val.vol.toLocaleString()} MT
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${color}`}
                      style={{ width: `${Math.max(val.count ? 4 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Regional Hub Coverage */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-[14px] font-semibold text-slate-900">
            Territory Concentration by State / Hub
          </h2>
          <p className="mt-0.5 text-[12px] text-slate-500">
            Account density and addressable tonnage across Indian corridors
          </p>
          <div className="mt-5 space-y-3.5">
            {metrics.states.length === 0 ? (
              <p className="text-[12px] text-slate-400">No territory data yet.</p>
            ) : (
              metrics.states.map(([state, val]) => (
                <div key={state}>
                  <div className="mb-1 flex items-baseline justify-between text-[12.5px]">
                    <span className="font-medium text-slate-800">{state}</span>
                    <span className="tabular-nums text-slate-600">
                      <span className="font-semibold text-slate-900">{val.count}</span> accounts ·{' '}
                      {val.vol.toLocaleString()} MT
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#14532d]/85 transition-all duration-300"
                      style={{ width: `${Math.round((val.count / maxStateCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Industry Mix */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-[14px] font-semibold text-slate-900">
            Industry Segment Breakdown
          </h2>
          <p className="mt-0.5 text-[12px] text-slate-500">
            Distribution of target manufacturing verticals
          </p>
          <div className="mt-5 space-y-3">
            {metrics.industries.map(([industry, val]) => (
              <div key={industry} className="grid grid-cols-[150px_1fr_70px] items-center gap-3 text-[12px]">
                <span className="truncate font-medium text-slate-700">{industry}</span>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-600"
                    style={{ width: `${Math.round((val.count / maxIndustryCount) * 100)}%` }}
                  />
                </div>
                <span className="tabular-nums text-right text-slate-600">
                  {val.count} ({val.vol} MT)
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pipeline Stage Funnel */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-[14px] font-semibold text-slate-900">
            Commercial Pipeline Stages
          </h2>
          <p className="mt-0.5 text-[12px] text-slate-500">
            Live status distribution from initial identification to closed supply
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {metrics.statuses.map(({ status, count }) => (
              <div
                key={status}
                className="rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-3"
              >
                <p className="text-[11px] font-medium text-slate-500">{status}</p>
                <p className="tabular-nums mt-1 text-[22px] font-semibold text-slate-900">
                  {count}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
