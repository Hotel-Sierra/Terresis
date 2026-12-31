import React from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  CalendarClock,
  LayoutList,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import type { ActiveView, AppSettings } from '../types';
import { TerresisLogo } from './ui/Badges';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  settings: AppSettings;
  onOpenSettings: () => void;
  counts: {
    total: number;
    queueBadge: number;
    activityCount: number;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'board', label: 'Prospect Board', icon: LayoutList },
  { id: 'queue', label: 'Follow-up Queue', icon: CalendarClock },
  { id: 'analytics', label: 'Territory & Analytics', icon: BarChart3 },
  { id: 'playbook', label: 'Product Playbook', icon: BookOpen },
  { id: 'activity', label: 'Activity Log', icon: Activity },
];

export function Sidebar({
  activeView,
  onSelectView,
  settings,
  onOpenSettings,
  counts,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const aiConnected = Boolean(settings.geminiApiKey.trim());
  const initials = (settings.senderName || 'HR')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const content = (
    <aside className="flex h-full w-[236px] flex-col border-r border-slate-200 bg-white">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
        <div className="flex items-center gap-2.5">
          <TerresisLogo className="h-8 w-8 shrink-0" />
          <div className="leading-tight">
            <p className="text-[14px] font-semibold tracking-tight text-slate-900">
              Terresis
            </p>
            <p className="text-[11px] font-medium text-slate-500">
              South Asia · Roullier
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Commercial Workspace
        </p>
        <nav className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            const badge =
              item.id === 'board'
                ? counts.total
                : item.id === 'queue'
                  ? counts.queueBadge
                  : undefined;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onCloseMobile();
                }}
                className={`group flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-[#eef5f0] text-[#14532d]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? 'text-[#14532d]' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  {item.label}
                </span>
                {typeof badge === 'number' && badge > 0 && (
                  <span
                    className={`tabular-nums rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      item.id === 'queue' && !active
                        ? 'bg-amber-50 text-amber-800 border border-amber-200/80'
                        : active
                          ? 'bg-white/80 text-[#14532d]'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Product Scope Quick Reference */}
        <div className="mt-7 border-t border-slate-100 pt-5 px-2.5">
          <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Mineral Portfolio
          </p>
          <div className="space-y-2 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-800">Manmag</span>
              <span className="text-[11px] text-slate-400">MgO Industrial</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-800">XPmag</span>
              <span className="text-[11px] text-slate-400">Shrinkage Control</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-800">XLcure</span>
              <span className="text-[11px] text-slate-400">ASR Mitigation</span>
            </div>
          </div>
        </div>
      </div>

      {/* Mode & Account Footer */}
      <div className="border-t border-slate-100 p-3 space-y-2">
        <button
          type="button"
          onClick={onOpenSettings}
          className={`flex w-full items-center gap-2 rounded-md border px-2.5 py-2 text-left transition-colors ${
            aiConnected
              ? 'border-[#c6dccd] bg-[#eef5f0]/70 text-[#14532d] hover:bg-[#eef5f0]'
              : 'border-slate-200 bg-slate-50/80 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Sparkles
            className={`h-3.5 w-3.5 shrink-0 ${aiConnected ? 'text-[#14532d]' : 'text-slate-400'}`}
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold leading-tight truncate">
              {aiConnected ? 'Gemini AI Active' : 'Local Hybrid Mode'}
            </p>
            <p className="text-[10px] opacity-75 leading-tight truncate">
              {aiConnected
                ? settings.useSearchGrounding
                  ? 'Live web lookup enabled'
                  : settings.geminiModel
                : 'Add key for live search'}
            </p>
          </div>
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              aiConnected ? 'bg-[#14532d]' : 'bg-slate-300'
            }`}
          />
        </button>

        <div className="flex items-center justify-between rounded-md px-1.5 py-1">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#14532d] text-[11px] font-semibold text-white">
              {initials}
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[12px] font-medium text-slate-900">
                {settings.senderName || 'HarshilRaj'}
              </p>
              <p className="truncate text-[10px] text-slate-500">South Asia BD</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            title="Settings & API Key"
            aria-label="Open Settings"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Fixed Rail */}
      <div className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block">
        {content}
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="animate-backdrop fixed inset-0 bg-slate-900/30"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
