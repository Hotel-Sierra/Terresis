import type {
  AppSettings,
  DiscoveryResult,
  IndianState,
  Industry,
  IntelBrief,
  PriorityTier,
  Prospect,
  TerresisProduct,
} from '../types';
import {
  cleanNoEmDash,
  inferIndustryFromText,
  inferProductMatch,
  inferStateFromCity,
} from './scoringEngine';

interface GeminiPart {
  text?: string;
}

interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: GeminiPart[] };
    groundingMetadata?: {
      groundingChunks?: GroundingChunk[];
    };
  }>;
  error?: { message?: string; code?: number };
}

function extractJson<T>(raw: string): T {
  const cleaned = raw
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  // Try direct parse first
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Fallback: locate outer JSON object or array
    const objStart = cleaned.indexOf('{');
    const arrStart = cleaned.indexOf('[');
    let start = -1;
    let end = -1;

    if (arrStart !== -1 && (objStart === -1 || arrStart < objStart)) {
      start = arrStart;
      end = cleaned.lastIndexOf(']');
    } else if (objStart !== -1) {
      start = objStart;
      end = cleaned.lastIndexOf('}');
    }

    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('AI response did not contain valid JSON.');
  }
}

const FALLBACK_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.7-flash',
  'gemini-3.5-flash',
  'gemini-3.1-pro-preview',
];

function isRetryableModelError(status: number, message: string): boolean {
  if (status === 503 || status === 500 || status === 429) return true;
  return /high demand|overloaded|unavailable|try again later|no longer available|not found|capacity/i.test(
    message,
  );
}

async function requestGeminiSingle(
  apiKey: string,
  model: string,
  prompt: string,
  useSearch: boolean,
  jsonMode: boolean,
  temperature: number,
): Promise<{ text: string; sources: Array<{ title: string; url: string }>; usedModel: string }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const isGemini3 = /^gemini-3/i.test(model);

  const generationConfig: Record<string, unknown> = {
    ...(!useSearch && jsonMode ? { responseMimeType: 'application/json' } : {}),
  };

  if (isGemini3) {
    generationConfig.thinkingConfig = {
      thinkingLevel: !useSearch && temperature === 0 ? 'LOW' : 'MEDIUM',
    };
  } else {
    generationConfig.temperature = temperature;
  }

  const body: Record<string, unknown> = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig,
    ...(useSearch ? { tools: [{ google_search: {} }] } : {}),
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = (await res.json()) as GeminiResponse;

  if (!res.ok) {
    const msg = data.error?.message || `Gemini API returned HTTP ${res.status}`;
    // Retry without google_search if search tool is unsupported OR hits free-tier grounding quota
    if (
      useSearch &&
      (res.status === 429 ||
        /google_search|tool|not supported|unknown|quota|billing|rate[\s-]?limit/i.test(msg))
    ) {
      return requestGeminiSingle(apiKey, model, prompt, false, jsonMode, temperature);
    }
    if (isGemini3 && /thinking|unknown name/i.test(msg)) {
      const retryRes = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: !useSearch && jsonMode ? { responseMimeType: 'application/json' } : {},
          ...(useSearch ? { tools: [{ google_search: {} }] } : {}),
        }),
      });
      const retryData = (await retryRes.json()) as GeminiResponse;
      if (retryRes.ok) {
        return parseCandidateResponse(retryData, model);
      }
      const err = new Error(retryData.error?.message || msg) as Error & { status?: number };
      err.status = retryRes.status;
      throw err;
    }
    const err = new Error(msg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  return parseCandidateResponse(data, model);
}

function parseCandidateResponse(
  data: GeminiResponse,
  usedModel: string,
): { text: string; sources: Array<{ title: string; url: string }>; usedModel: string } {
  const candidate = data.candidates?.[0];
  const text = (candidate?.content?.parts || []).map((p) => p.text || '').join('\n').trim();
  if (!text) {
    throw new Error('Empty response received from Gemini.');
  }

  const sources: Array<{ title: string; url: string }> = [];
  const seen = new Set<string>();
  for (const chunk of candidate?.groundingMetadata?.groundingChunks || []) {
    const uri = chunk.web?.uri;
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      sources.push({ title: chunk.web?.title || uri, url: uri });
    }
  }

  return { text, sources: sources.slice(0, 5), usedModel };
}

async function callGemini(
  settings: AppSettings,
  prompt: string,
  options?: { useSearch?: boolean; jsonMode?: boolean; temperature?: number },
): Promise<{ text: string; sources: Array<{ title: string; url: string }>; usedModel: string }> {
  const apiKey = settings.geminiApiKey.trim();
  if (!apiKey) {
    throw new Error('No Gemini API key configured. Open Settings to add your key.');
  }

  const primary = settings.geminiModel?.trim() || 'gemini-3.8-flash';
  const useSearch = options?.useSearch ?? settings.useSearchGrounding;
  const jsonMode = options?.jsonMode !== false;
  const temperature = options?.temperature ?? 0.35;

  const queue = [primary, ...FALLBACK_MODELS.filter((m) => m !== primary)];
  let lastError: unknown;

  for (const model of queue) {
    try {
      return await requestGeminiSingle(apiKey, model, prompt, useSearch, jsonMode, temperature);
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status ?? 0;
      const message = err instanceof Error ? err.message : String(err);
      if (!isRetryableModelError(status, message)) {
        throw err;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('All configured Gemini models are temporarily unavailable.');
}

export async function testGeminiConnection(settings: AppSettings): Promise<string> {
  const { text, usedModel } = await callGemini(
    settings,
    'Reply with a short JSON object: {"status":"ok","message":"Connected"}',
    { useSearch: false, jsonMode: true, temperature: 0 },
  );
  const parsed = extractJson<{ status?: string; message?: string }>(text);
  const note = usedModel !== settings.geminiModel ? ` (auto-switched to ${usedModel})` : '';
  return `${parsed.message || 'Connected to Gemini successfully.'}${note}`;
}

const PRODUCT_CONTEXT = `
Terresis (Groupe Roullier, Industrial Minerals division) product matching rules:
- Manmag: High-reactivity magnesium oxide (MgO) for rubber compounding (acid acceptor/scorch retardant in CR/CPE/CSM), specialty chemicals (synthesis, magnesium salts, catalysts, pH control, boiler fuel additives), ceramics/glass/refractories (fluxing, thermal stability), and sugar refining (alkalinity control & juice purification).
- XPmag: Shrinkage-compensating inorganic mineral admixture for dry-mix mortars, repair mortars, self-leveling screeds, non-shrink grouts, large slabs, waterproofing, and water-retaining concrete structures.
- XLcure: Alkali-Silica Reaction (ASR) mitigation admixture (e.g. XLcure N30) for reactive aggregate concrete, bridges, metros, ports, dams, and precast segments.

Writing rules for emails and WhatsApp:
- Short, natural, human B2B sales tone.
- NEVER use em-dashes or en-dashes. Use commas, periods, or colons.
- NEVER use clichés like "synergy", "leverage", "game-changer", "circle back", "unlock", or "hope this email finds you well".
`.trim();

export async function researchProspectWithAI(
  prospect: Prospect,
  settings: AppSettings,
): Promise<{
  priority: PriorityTier;
  score: number;
  productMatch: TerresisProduct;
  industry: Industry;
  estAnnualVolumeMt?: number;
  intel: IntelBrief;
  tailoredSubject: string;
  tailoredEmail: string;
  tailoredWhatsApp: string;
}> {
  const sender = settings.senderName || 'HarshilRaj';
  const prompt = `You are a senior B2B commercial research analyst for Terresis South Asia (Groupe Roullier).
${PRODUCT_CONTEXT}

Research this Indian industrial prospect (use web search if available to verify real company products, plants, and buyer roles):
- Company: ${prospect.company}
- Contact: ${prospect.name} (${prospect.role || 'Role unknown'})
- Location: ${prospect.city}, ${prospect.state}
- Industry hint: ${prospect.industry}
- Website: ${prospect.website || 'Not provided'}
- Requirement hint: ${prospect.requirement || 'Not provided'}
- Sender Name: ${sender}

Return ONLY raw valid JSON matching this exact schema:
{
  "priority": "High Priority" | "High Profile" | "Standard",
  "score": number (40 to 98),
  "industry": "Rubber Compounding" | "Specialty Chemicals" | "Ceramics & Glass" | "Sugar Refining" | "Construction Chemicals" | "Precast & Concrete" | "Other Industrial",
  "productMatch": "Manmag" | "XPmag" | "XLcure",
  "estAnnualVolumeMt": number (conservative realistic estimate in metric tons/year, or 0 if unclear),
  "whatTheyMake": "concise 1 sentence factual summary of products",
  "magnesiaNeed": "concise 1 sentence explaining the specific MgO or admixture fit",
  "buyerAngle": "concise 1 sentence recommending how ${sender} should open the pitch",
  "rationale": "concise 1 sentence explaining the priority tier",
  "targetRoles": ["Role 1", "Role 2", "Role 3"],
  "tailoredSubject": "short natural subject line (max 8 words, no em-dash)",
  "tailoredEmail": "short 4-line B2B email body signed by ${sender}, Terresis (Groupe Roullier), no em-dash",
  "tailoredWhatsApp": "polite 2-line WhatsApp intro message referencing their requirement, no em-dash"
}`;

  const { text, sources } = await callGemini(settings, prompt, { jsonMode: true, temperature: 0.3 });
  const parsed = extractJson<Record<string, unknown>>(text);

  const validIndustry = (parsed.industry as Industry) || prospect.industry || inferIndustryFromText(prospect.requirement);
  const validProduct = (['Manmag', 'XPmag', 'XLcure'].includes(String(parsed.productMatch))
    ? parsed.productMatch
    : inferProductMatch(validIndustry, prospect.requirement)) as TerresisProduct;
  const validPriority = (['High Priority', 'High Profile', 'Standard'].includes(String(parsed.priority))
    ? parsed.priority
    : 'High Profile') as PriorityTier;
  const score = Math.max(40, Math.min(99, Number(parsed.score) || 78));
  const vol = Number(parsed.estAnnualVolumeMt);

  return {
    priority: validPriority,
    score,
    industry: validIndustry,
    productMatch: validProduct,
    estAnnualVolumeMt: vol > 0 ? Math.round(vol) : prospect.estAnnualVolumeMt,
    intel: {
      whatTheyMake: cleanNoEmDash(String(parsed.whatTheyMake || `${prospect.company} manufactures industrial products.`)),
      magnesiaNeed: cleanNoEmDash(String(parsed.magnesiaNeed || `Potential fit for ${validProduct}.`)),
      buyerAngle: cleanNoEmDash(String(parsed.buyerAngle || 'Offer a technical datasheet and COA benchmark.')),
      rationale: cleanNoEmDash(String(parsed.rationale || `Scored ${score} based on industrial fit and regional hub.`)),
      targetRoles: Array.isArray(parsed.targetRoles)
        ? parsed.targetRoles.map((r) => cleanNoEmDash(String(r))).slice(0, 4)
        : ['Procurement Manager', 'R&D Head'],
      sources: sources.length ? sources : undefined,
      generatedAt: new Date().toISOString(),
      mode: 'ai',
    },
    tailoredSubject: cleanNoEmDash(String(parsed.tailoredSubject || `${validProduct} for ${prospect.company}`)),
    tailoredEmail: cleanNoEmDash(String(parsed.tailoredEmail || '')),
    tailoredWhatsApp: cleanNoEmDash(String(parsed.tailoredWhatsApp || '')),
  };
}

export type DetectedUrlKind = 'website' | 'linkedin-person' | 'linkedin-company';

export function detectUrlKind(urlInput: string): DetectedUrlKind {
  const lower = urlInput.toLowerCase();
  if (/linkedin\.com\/in\//.test(lower)) return 'linkedin-person';
  if (/linkedin\.com\/company\//.test(lower)) return 'linkedin-company';
  return 'website';
}

export async function analyzeUrlWithAI(
  urlInput: string,
  settings: AppSettings,
): Promise<{
  urlKind: DetectedUrlKind;
  personName?: string;
  personRole?: string;
  company: string;
  city: string;
  state: IndianState;
  industry: Industry;
  productMatch: TerresisProduct;
  whatTheyMake: string;
  magnesiaNeed: string;
  buyerAngle: string;
  targetRoles: string[];
  requirement: string;
  estAnnualVolumeMt?: number;
  sources: Array<{ title: string; url: string }>;
}> {
  const urlKind = detectUrlKind(urlInput);

  const taskInstruction =
    urlKind === 'linkedin-person'
      ? `The URL is a LinkedIn PERSON profile (${urlInput}). LinkedIn blocks direct scraping, so use web search ONLY for publicly indexed information about this person/name and their company (press releases, public bio snippets, events). Do NOT invent fake employment history, email addresses, or phone numbers. If public details are limited, clearly note that and derive the likely commercial angle honestly.`
      : urlKind === 'linkedin-company'
        ? `The URL is a LinkedIn COMPANY page (${urlInput}). Use web search to identify what this company manufactures, their Indian plants/cities, and likely Terresis mineral fit.`
        : `Analyze this company website (${urlInput}) using web search to summarize what they manufacture, their Indian footprint, and likely Terresis mineral fit.`;

  const prompt = `You are a commercial intelligence analyst for Terresis South Asia (Groupe Roullier).
${PRODUCT_CONTEXT}

${taskInstruction}

Extract a concise 3-bullet commercial brief for a Terresis sales rep.
Return ONLY raw valid JSON:
{
  "personName": "publicly verified full name if linkedin-person, else empty string",
  "personRole": "publicly verified title/role if linkedin-person, else empty string",
  "company": "company name (or 'Verify Company' if not publicly confirmed)",
  "city": "Indian city or headquarter city (empty string if unknown)",
  "state": "Gujarat" | "Maharashtra" | "Tamil Nadu" | "Karnataka" | "Rajasthan" | "Andhra Pradesh" | "Telangana" | "Other",
  "industry": "Rubber Compounding" | "Specialty Chemicals" | "Ceramics & Glass" | "Sugar Refining" | "Construction Chemicals" | "Precast & Concrete" | "Other Industrial",
  "productMatch": "Manmag" | "XPmag" | "XLcure",
  "requirement": "1 concise sentence describing likely magnesia/admixture requirement",
  "whatTheyMake": "bullet 1: for website/company = what they make; for person = publicly found background & company role (be honest if limited)",
  "magnesiaNeed": "bullet 2: likely magnesium oxide or admixture use case",
  "buyerAngle": "bullet 3: suggested B2B opener tailored to this person or buyer team",
  "targetRoles": ["Role 1", "Role 2", "Role 3"],
  "estAnnualVolumeMt": number (0 if unclear)
}`;

  const { text, sources } = await callGemini(settings, prompt, { jsonMode: true, temperature: 0.25 });
  const parsed = extractJson<Record<string, unknown>>(text);

  const industry = (parsed.industry as Industry) || inferIndustryFromText(String(parsed.whatTheyMake || urlInput));
  const state = (parsed.state as IndianState) || inferStateFromCity(String(parsed.city || ''));
  const productMatch = (['Manmag', 'XPmag', 'XLcure'].includes(String(parsed.productMatch))
    ? parsed.productMatch
    : inferProductMatch(industry, String(parsed.requirement || ''))) as TerresisProduct;
  const vol = Number(parsed.estAnnualVolumeMt);

  return {
    urlKind,
    personName: cleanNoEmDash(String(parsed.personName || '')) || undefined,
    personRole: cleanNoEmDash(String(parsed.personRole || '')) || undefined,
    company: cleanNoEmDash(String(parsed.company || 'Unknown Company')),
    city: cleanNoEmDash(String(parsed.city || '')),
    state,
    industry,
    productMatch,
    requirement: cleanNoEmDash(String(parsed.requirement || `${productMatch} evaluation for ${industry.toLowerCase()}.`)),
    whatTheyMake: cleanNoEmDash(String(parsed.whatTheyMake || 'Industrial manufacturing operations.')),
    magnesiaNeed: cleanNoEmDash(String(parsed.magnesiaNeed || `Potential ${productMatch} fit.`)),
    buyerAngle: cleanNoEmDash(String(parsed.buyerAngle || 'Share COA and propose a quick qualification call.')),
    targetRoles: Array.isArray(parsed.targetRoles)
      ? parsed.targetRoles.map((r) => cleanNoEmDash(String(r))).slice(0, 4)
      : ['Head of Procurement', 'R&D Manager'],
    estAnnualVolumeMt: vol > 0 ? Math.round(vol) : undefined,
    sources,
  };
}

export async function discoverPlantsWithAI(
  query: string,
  mode: 'plants' | 'people',
  settings: AppSettings,
): Promise<DiscoveryResult[]> {
  const sender = settings.senderName || 'HarshilRaj';

  const searchInstruction =
    mode === 'people'
      ? `Find key commercial buyers, technical heads, procurement managers, or plant leaders at the company or segment described below in India. Only include verified public names from search results; if a specific person's name or email is not publicly verifiable, leave contactName/contactEmail empty and list the targetRoles clearly so the rep does not get fabricated emails.`
      : `Find 5 real Indian industrial manufacturers or plants matching the query below. Prioritize manufacturers in Gujarat, Maharashtra, Tamil Nadu, or the requested city/state. Verify real company websites when search is available. Do NOT fabricate fake personal emails or phone numbers; leave contactEmail/contactPhone empty unless publicly listed on the company website.`;

  const prompt = `You are a B2B prospecting assistant for Terresis South Asia (Groupe Roullier).
${PRODUCT_CONTEXT}

Task: ${searchInstruction}
User Query: "${query}"
Sender Name: ${sender}

Return ONLY a raw JSON array of 4 to 5 objects matching this exact schema:
[
  {
    "company": "Real Company Name",
    "city": "City",
    "state": "Gujarat" | "Maharashtra" | "Tamil Nadu" | "Karnataka" | "Rajasthan" | "Andhra Pradesh" | "Telangana" | "Other",
    "industry": "Rubber Compounding" | "Specialty Chemicals" | "Ceramics & Glass" | "Sugar Refining" | "Construction Chemicals" | "Precast & Concrete" | "Other Industrial",
    "website": "https://... or empty string",
    "useCase": "Specific magnesia or admixture application for this company",
    "productMatch": "Manmag" | "XPmag" | "XLcure",
    "priority": "High Priority" | "High Profile" | "Standard",
    "estAnnualVolumeMt": number,
    "targetRoles": ["Role 1", "Role 2"],
    "contactName": "Publicly verified buyer name or empty string",
    "contactRole": "Role of contact or empty string",
    "contactEmail": "Publicly listed corporate email (like info@/sales@) or empty string",
    "contactPhone": "Publicly listed phone or empty string",
    "emailSubject": "short natural subject line, no em-dash",
    "emailBody": "short 4-line B2B email signed by ${sender}, Terresis (Groupe Roullier), no em-dash",
    "whatsappPitch": "polite 2-line WhatsApp intro, no em-dash"
  }
]`;

  const { text, sources } = await callGemini(settings, prompt, { jsonMode: true, temperature: 0.35 });
  const list = extractJson<Array<Record<string, unknown>>>(text);
  if (!Array.isArray(list)) {
    throw new Error('Expected a list of buyer cards from Gemini.');
  }

  return list.slice(0, 6).map((item, idx) => {
    const industry = (item.industry as Industry) || inferIndustryFromText(String(item.useCase || query));
    const state = (item.state as IndianState) || inferStateFromCity(String(item.city || query));
    const productMatch = (['Manmag', 'XPmag', 'XLcure'].includes(String(item.productMatch))
      ? item.productMatch
      : inferProductMatch(industry, String(item.useCase || ''))) as TerresisProduct;
    const priority = (['High Priority', 'High Profile', 'Standard'].includes(String(item.priority))
      ? item.priority
      : 'High Profile') as PriorityTier;

    return {
      id: `ai-${Date.now()}-${idx}`,
      company: cleanNoEmDash(String(item.company || 'Unnamed Account')),
      city: cleanNoEmDash(String(item.city || '')),
      state,
      industry,
      website: String(item.website || '').trim(),
      useCase: cleanNoEmDash(String(item.useCase || `${productMatch} industrial fit`)),
      productMatch,
      priority,
      estAnnualVolumeMt: Math.max(0, Math.round(Number(item.estAnnualVolumeMt) || 80)),
      targetRoles: Array.isArray(item.targetRoles)
        ? item.targetRoles.map((r) => cleanNoEmDash(String(r))).slice(0, 4)
        : ['Procurement Manager', 'R&D Head'],
      contactName: cleanNoEmDash(String(item.contactName || '')),
      contactRole: cleanNoEmDash(String(item.contactRole || '')),
      contactEmail: String(item.contactEmail || '').trim(),
      contactPhone: String(item.contactPhone || '').trim(),
      emailSubject: cleanNoEmDash(String(item.emailSubject || `${productMatch} for ${String(item.company || 'your plant')}`)),
      emailBody: cleanNoEmDash(String(item.emailBody || '')),
      whatsappPitch: cleanNoEmDash(String(item.whatsappPitch || '')),
      sources: sources.length ? sources : undefined,
      mode: 'ai' as const,
    };
  });
}
