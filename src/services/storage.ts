import { DEMO_PROSPECTS } from '../data/demoProspects';
import type { ActivityEntry, AppSettings, Prospect } from '../types';

const KEYS = {
  prospects: 'terresis_sa_prospects_v1',
  settings: 'terresis_sa_settings_v1',
  activity: 'terresis_sa_activity_v1',
};

export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

const DEPRECATED_MODELS = new Set([
  'gemini-2.5-pro',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
]);

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: '',
  geminiModel: DEFAULT_GEMINI_MODEL,
  useSearchGrounding: true,
  senderName: 'HarshilRaj',
  senderTitle: 'Business Development, South Asia',
  senderCompany: 'Terresis (Groupe Roullier)',
  senderEmail: '',
  senderPhone: '',
};

export function loadProspects(): Prospect[] {
  try {
    const raw = localStorage.getItem(KEYS.prospects);
    if (!raw) return DEMO_PROSPECTS;
    const parsed = JSON.parse(raw) as Prospect[];
    return Array.isArray(parsed) ? parsed : DEMO_PROSPECTS;
  } catch {
    return DEMO_PROSPECTS;
  }
}

export function saveProspects(prospects: Prospect[]): void {
  try {
    localStorage.setItem(KEYS.prospects, JSON.stringify(prospects));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const merged = { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
    if (!merged.geminiModel || DEPRECATED_MODELS.has(merged.geminiModel.trim())) {
      merged.geminiModel = DEFAULT_GEMINI_MODEL;
    }
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadActivity(): ActivityEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.activity);
    if (!raw) {
      return [
        {
          id: 'act-init-1',
          timestamp: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
          type: 'import',
          summary: 'Loaded 12 South Asia demo manufacturer accounts across Gujarat, Maharashtra, and Tamil Nadu',
          actor: 'System',
        },
        {
          id: 'act-init-2',
          timestamp: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
          type: 'status',
          summary: 'Marked Dakshin Precast Infra as Replied (requested ASTM C1260 dossier for XLcure)',
          prospectId: 'demo-10',
          company: 'Dakshin Precast Infra',
          actor: 'HarshilRaj',
        },
        {
          id: 'act-init-3',
          timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
          type: 'status',
          summary: 'Dispatched 5 kg XPmag sample pack to Apex DryMix & Mortars (Taloja R&D lab)',
          prospectId: 'demo-09',
          company: 'Apex DryMix & Mortars',
          actor: 'HarshilRaj',
        },
      ];
    }
    const parsed = JSON.parse(raw) as ActivityEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveActivity(entries: ActivityEntry[]): void {
  try {
    localStorage.setItem(KEYS.activity, JSON.stringify(entries.slice(0, 150)));
  } catch {
    // Ignore
  }
}

export function exportWorkspaceBackup(
  prospects: Prospect[],
  settings: AppSettings,
  activity: ActivityEntry[],
): void {
  // Never export raw API key in backup files for safety
  const safeSettings = { ...settings, geminiApiKey: '' };
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    prospects,
    settings: safeSettings,
    activity,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `terresis-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
