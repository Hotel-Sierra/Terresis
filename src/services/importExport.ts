import * as XLSX from 'xlsx';
import type { IndianState, Industry, Prospect } from '../types';
import {
  calculateScoreAndPriority,
  generateLocalIntelBrief,
  inferIndustryFromText,
  inferProductMatch,
  inferStateFromCity,
} from './scoringEngine';

export interface ParsedSheetData {
  headers: string[];
  rows: Record<string, string>[];
  fileName?: string;
}

export type MappingField =
  | 'name'
  | 'role'
  | 'company'
  | 'email'
  | 'phone'
  | 'requirement'
  | 'location'
  | 'industry'
  | 'website'
  | 'volume'
  | 'notes';

export const MAPPING_FIELD_LABELS: Record<MappingField, string> = {
  company: 'Company *',
  name: 'Contact Name',
  role: 'Role / Title',
  email: 'Email',
  phone: 'Phone / WhatsApp',
  requirement: 'Requirement',
  location: 'City / State',
  industry: 'Industry',
  website: 'Website',
  volume: 'Annual Vol (MT)',
  notes: 'Notes',
};

const HEADER_ALIASES: Record<MappingField, RegExp[]> = {
  company: [/^company/, /^account/, /^org/, /^firm/, /^plant/, /^manufacturer/, /^business/],
  name: [/^name$/, /^contact\s*name/, /^person/, /^full\s*name/, /^buyer/, /^lead\s*name/, /^poc$/],
  role: [/^role/, /^title/, /^designation/, /^position/, /^job/],
  email: [/email/, /e-mail/, /^mail$/],
  phone: [/phone/, /whatsapp/, /mobile/, /^wa$/, /^tel/, /contact\s*no/, /number/],
  requirement: [/requirement/, /^req/, /product\s*need/, /use\s*case/, /application/, /inquiry/, /enquiry/, /interest/, /spec/],
  location: [/city.*state/, /state.*city/, /location/, /^city/, /^state/, /^hub/, /^region/, /address/],
  industry: [/industry/, /sector/, /vertical/, /segment/, /category/],
  website: [/website/, /^web$/, /^url$/, /domain/, /site/],
  volume: [/volume/, /\bmt\b/, /ton/, /consumption/, /qty/, /quantity/],
  notes: [/note/, /comment/, /remark/, /context/],
};

export function autoMapHeaders(headers: string[]): Record<MappingField, string> {
  const mapping: Record<MappingField, string> = {
    company: '',
    name: '',
    role: '',
    email: '',
    phone: '',
    requirement: '',
    location: '',
    industry: '',
    website: '',
    volume: '',
    notes: '',
  };

  const used = new Set<string>();
  const fields = Object.keys(HEADER_ALIASES) as MappingField[];

  for (const field of fields) {
    for (const pattern of HEADER_ALIASES[field]) {
      const match = headers.find(
        (h) => !used.has(h) && pattern.test(h.trim().toLowerCase()),
      );
      if (match) {
        mapping[field] = match;
        used.add(match);
        break;
      }
    }
  }

  return mapping;
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedSheetData> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded file contains no sheets.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  if (!rawRows.length) {
    throw new Error('No data rows found in the first sheet.');
  }

  const headers = Object.keys(rawRows[0]).map((h) => h.trim()).filter(Boolean);
  const rows = rawRows
    .map((r) => {
      const clean: Record<string, string> = {};
      for (const [k, v] of Object.entries(r)) {
        clean[k.trim()] = String(v ?? '').trim();
      }
      return clean;
    })
    .filter((r) => Object.values(r).some((v) => v.length > 0));

  return { headers, rows, fileName: file.name };
}

export function parsePastedText(text: string): ParsedSheetData {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Paste tab-separated rows from Google Sheets or Excel.');
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('Include a header row plus at least one data row.');
  }

  const firstLine = lines[0];
  const delimiter = firstLine.includes('\t') ? '\t' : ',';

  const splitRow = (line: string): string[] => {
    if (delimiter === '\t') {
      return line.split('\t').map((c) => c.trim().replace(/^"|"$/g, ''));
    }
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitRow(lines[0]).map((h, i) => h || `Column ${i + 1}`);
  const rows = lines.slice(1).map((line) => {
    const vals = splitRow(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i] ?? '';
    });
    return obj;
  });

  return { headers, rows, fileName: 'Pasted Sheet' };
}

function splitCityAndState(location: string): { city: string; state: IndianState } {
  if (!location.trim()) return { city: '', state: 'Other' };
  const parts = location.split(/[,/|;-]+/).map((s) => s.trim()).filter(Boolean);
  const city = parts[0] || '';
  const state = inferStateFromCity(location);
  return { city, state };
}

export function buildProspectsFromRows(
  rows: Record<string, string>[],
  mapping: Record<MappingField, string>,
  owner: string,
  source: 'import' | 'paste',
): Prospect[] {
  const now = new Date().toISOString();

  return rows
    .map((row, index) => {
      const get = (field: MappingField) => (mapping[field] ? (row[mapping[field]] || '').trim() : '');
      const company = get('company') || `Imported Account ${index + 1}`;
      const name = get('name') || 'Procurement Team';
      const role = get('role');
      const email = get('email');
      const phone = get('phone');
      const requirement = get('requirement');
      const locRaw = get('location');
      const { city, state } = splitCityAndState(locRaw);
      const rawIndustry = get('industry');
      const industry: Industry = rawIndustry
        ? inferIndustryFromText(`${rawIndustry} ${requirement}`)
        : inferIndustryFromText(`${company} ${requirement}`);
      const productMatch = inferProductMatch(industry, requirement);
      const website = get('website');
      const notes = get('notes');
      const volRaw = parseFloat(get('volume').replace(/[^0-9.]/g, ''));
      const estAnnualVolumeMt = Number.isFinite(volRaw) && volRaw > 0 ? Math.round(volRaw) : undefined;

      const base: Prospect = {
        id: `${source}-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        role,
        company,
        industry,
        city,
        state,
        email,
        phone,
        website,
        requirement: requirement || `${productMatch} evaluation`,
        productMatch,
        priority: 'Standard',
        score: 50,
        status: 'New',
        estAnnualVolumeMt,
        owner: owner || 'HarshilRaj',
        notes,
        source,
        createdAt: now,
        updatedAt: now,
      };

      const { score, priority } = calculateScoreAndPriority(base);
      base.score = score;
      base.priority = priority;
      base.intel = generateLocalIntelBrief(base);
      return base;
    })
    .filter((p) => p.company && (p.company !== 'Imported Account' || p.email || p.phone));
}

export function downloadSampleCsv(): void {
  const sampleRows = [
    {
      Name: 'Anil Sharma',
      Role: 'Head of Purchase',
      Company: 'WestCoast Rubbertech Pvt Ltd',
      Email: 'anil.sharma@westcoastrubber.example.in',
      'Phone/WhatsApp': '+91 98251 11234',
      Requirement: 'High-activity MgO scorch retardant for polychloroprene hoses, ~10 MT/month',
      'City/State': 'Vapi, Gujarat',
      Industry: 'Rubber Compounding',
      'Est. Volume (MT)': '120',
      Notes: 'Currently importing via Mumbai trader',
    },
    {
      Name: 'Deepa Nair',
      Role: 'R&D Manager',
      Company: 'Malabar DryMix Mortars',
      Email: 'd.nair@malabardrymix.example.in',
      'Phone/WhatsApp': '',
      Requirement: 'Shrinkage-compensating admixture for non-shrink grouts and repair mortars',
      'City/State': 'Chennai, Tamil Nadu',
      Industry: 'Construction Chemicals',
      'Est. Volume (MT)': '90',
      Notes: 'Need WhatsApp contact before field visit',
    },
    {
      Name: 'Manoj Bhosale',
      Role: 'Chief Chemist',
      Company: 'Sahyadri Sugar & Energy',
      Email: '',
      'Phone/WhatsApp': '+91 94220 55419',
      Requirement: 'Magnesium oxide for juice purification and evaporator scale reduction',
      'City/State': 'Kolhapur, Maharashtra',
      Industry: 'Sugar Refining',
      'Est. Volume (MT)': '150',
      Notes: 'Pre-season quote required',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'terresis-south-asia-sample.csv');
}

export function exportProspectsToCsv(prospects: Prospect[], filename = 'terresis-south-asia-prospects.csv'): void {
  const data = prospects.map(formatProspectForExport);
  const ws = XLSX.utils.json_to_sheet(data);
  const csv = XLSX.utils.sheet_to_csv(ws);
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), filename);
}

export function exportProspectsToExcel(prospects: Prospect[], filename = 'terresis-south-asia-prospects.xlsx'): void {
  const data = prospects.map(formatProspectForExport);
  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = [
    { wch: 26 }, // Company
    { wch: 20 }, // Contact
    { wch: 22 }, // Role
    { wch: 20 }, // Industry
    { wch: 15 }, // City
    { wch: 15 }, // State
    { wch: 15 }, // Priority
    { wch: 8 },  // Score
    { wch: 12 }, // Product
    { wch: 14 }, // Status
    { wch: 12 }, // Vol MT
    { wch: 30 }, // Email
    { wch: 18 }, // Phone
    { wch: 26 }, // Website
    { wch: 42 }, // Requirement
    { wch: 14 }, // Next Follow-up
    { wch: 14 }, // Owner
    { wch: 40 }, // Notes
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Prospects');
  XLSX.writeFile(wb, filename);
}

function formatProspectForExport(p: Prospect) {
  return {
    Company: p.company,
    'Contact Name': p.name,
    Role: p.role,
    Industry: p.industry,
    City: p.city,
    State: p.state,
    Priority: p.priority,
    Score: p.score,
    'Terresis Product': p.productMatch,
    Status: p.status,
    'Est. Annual Vol (MT)': p.estAnnualVolumeMt ?? '',
    Email: p.email,
    'Phone / WhatsApp': p.phone,
    Website: p.website,
    Requirement: p.requirement,
    'Next Follow-up': p.nextFollowUp ?? '',
    Owner: p.owner,
    Notes: p.notes,
  };
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
