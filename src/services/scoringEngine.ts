import type {
  AppSettings,
  EmailTemplateKey,
  IndianState,
  Industry,
  IntelBrief,
  PriorityTier,
  Prospect,
  TerresisProduct,
} from '../types';

const CORE_HUBS: IndianState[] = ['Gujarat', 'Maharashtra', 'Tamil Nadu'];

const SENIOR_ROLE_RE = /\b(vp|vice president|director|head|chief|gm|general manager|founder|owner|partner|lead)\b/i;

export function inferIndustryFromText(text: string): Industry {
  const lower = text.toLowerCase();
  if (/(asr|alkali|silica|precast|ready[\s-]?mix|rmc|girder|sleeper|bridge|metro|concrete|culvert|slab)/.test(lower)) {
    return 'Precast & Concrete';
  }
  if (/(mortar|grout|screed|dry[\s-]?mix|waterproof|admixture|construction chemical|repair|flooring|tank|underlay)/.test(lower)) {
    return 'Construction Chemicals';
  }
  if (/(rubber|elastomer|gasket|hose|seal|polychloroprene|epdm|cpe|csm|vulcaniz|scorch|tyre|tire|compound|belt)/.test(lower)) {
    return 'Rubber Compounding';
  }
  if (/(sugar|cane|refiner|molasses|juice|evaporator|mill|crushing|tcd|sweetener)/.test(lower)) {
    return 'Sugar Refining';
  }
  if (/(ceramic|tile|vitrified|glass|borosilicate|fiberglass|refractory|kiln|porcelain|insulator|crucible)/.test(lower)) {
    return 'Ceramics & Glass';
  }
  if (/(chemical|stearate|catalyst|boiler|solvent|polymer|salt|acid|ph|synthesis|effluent|pharma|resin)/.test(lower)) {
    return 'Specialty Chemicals';
  }
  return 'Other Industrial';
}

export function inferProductMatch(industry: Industry, requirement: string): TerresisProduct {
  const lower = `${industry} ${requirement}`.toLowerCase();
  if (/(xlcure|asr|alkali[\s-]?silica|concrete cancer|reactive aggregate|railway sleeper|metro|bridge girder|port)/.test(lower)) {
    return 'XLcure';
  }
  if (/(xpmag|shrinkage|non[\s-]?shrink|grout|screed|dry[\s-]?mix|mortar|water[\s-]?retaining|curling|crack|waterproof|self[\s-]?level|underlay)/.test(lower)) {
    return 'XPmag';
  }
  if (industry === 'Precast & Concrete') {
    return /(slab|floor|tank|shrink|mortar)/.test(lower) ? 'XPmag' : 'XLcure';
  }
  if (industry === 'Construction Chemicals') {
    return /(asr|alkali)/.test(lower) ? 'XLcure' : 'XPmag';
  }
  return 'Manmag';
}

export function inferStateFromCity(cityOrState: string): IndianState {
  const lower = cityOrState.toLowerCase();
  if (/(gujarat|ahmedabad|vapi|ankleshwar|morbi|surat|vadodara|baroda|rajkot|bharuch|dahej|jamnagar|gandhinagar)/.test(lower)) {
    return 'Gujarat';
  }
  if (/(maharashtra|pune|mumbai|navi mumbai|taloja|nashik|kolhapur|aurangabad|chhatrapati|nagpur|thane|sangli|satara|solapur|chakan|panvel)/.test(lower)) {
    return 'Maharashtra';
  }
  if (/(tamil nadu|chennai|coimbatore|hosur|madurai|trichy|salem|tiruppur|ennore|ambattur|sriperumbudur|erode|vellore)/.test(lower)) {
    return 'Tamil Nadu';
  }
  if (/(karnataka|bengaluru|bangalore|mysuru|mysore|hubli|mangalore|belagavi|peenya|tumakuru)/.test(lower)) {
    return 'Karnataka';
  }
  if (/(rajasthan|jaipur|udaipur|jodhpur|kota|bhiwadi|neemrana|alwar|kishangarh)/.test(lower)) {
    return 'Rajasthan';
  }
  if (/(andhra|visakhapatnam|vizag|vijayawada|guntur|tirupati|nellore|sri city|kakinada)/.test(lower)) {
    return 'Andhra Pradesh';
  }
  if (/(telangana|hyderabad|secunderabad|warangal|patancheru|sangareddy)/.test(lower)) {
    return 'Telangana';
  }
  return 'Other';
}

export function calculateScoreAndPriority(prospect: Partial<Prospect>): {
  score: number;
  priority: PriorityTier;
} {
  let score = 42;
  const industry = prospect.industry || inferIndustryFromText(`${prospect.company ?? ''} ${prospect.requirement ?? ''}`);
  const state = prospect.state || inferStateFromCity(`${prospect.city ?? ''} ${prospect.state ?? ''}`);
  const req = (prospect.requirement ?? '').toLowerCase();

  // Industry fit
  if (industry !== 'Other Industrial') score += 16;
  if (['Rubber Compounding', 'Construction Chemicals', 'Precast & Concrete', 'Specialty Chemicals'].includes(industry)) {
    score += 6;
  }

  // Prime South Asia hub
  if (CORE_HUBS.includes(state)) score += 10;

  // Decision-maker seniority
  if (SENIOR_ROLE_RE.test(prospect.role ?? '')) score += 8;

  // Commercial urgency & volume cues
  if (/(urgent|trial|sample|tender|rfq|import|export|monthly|mt|ton|direct|coa|quote|price|bulk|jumbo)/.test(req)) {
    score += 10;
  }
  if (prospect.estAnnualVolumeMt && prospect.estAnnualVolumeMt >= 150) score += 8;
  else if (prospect.estAnnualVolumeMt && prospect.estAnnualVolumeMt >= 80) score += 4;

  // Contact readiness
  if (prospect.email?.trim()) score += 4;
  if (prospect.phone?.trim()) score += 3;

  // Clamp cleanly
  score = Math.max(25, Math.min(99, score));

  let priority: PriorityTier = 'Standard';
  if (score >= 82) priority = 'High Priority';
  else if (score >= 70) priority = 'High Profile';

  return { score, priority };
}

export function generateLocalIntelBrief(prospect: Prospect): IntelBrief {
  const product = prospect.productMatch || inferProductMatch(prospect.industry, prospect.requirement);
  const loc = [prospect.city, prospect.state].filter(Boolean).join(', ') || 'South Asia';

  const templates: Record<Industry, { make: string; need: string; angle: string; roles: string[] }> = {
    'Rubber Compounding': {
      make: `${prospect.company} manufactures technical rubber and elastomer compounds out of ${loc}.`,
      need: `Consistent high-reactivity MgO (${product}) for acid acceptance, scorch safety, and stable vulcanization across mixing lines.`,
      angle: 'Lead with batch-to-batch reactivity control, low impurity levels, and a fast COA plus lab sample comparison.',
      roles: ['Head of R&D', 'Chief Compounder', 'Procurement Manager'],
    },
    'Specialty Chemicals': {
      make: `${prospect.company} operates specialty chemical processing or intermediate manufacturing in ${loc}.`,
      need: `High-purity reactive magnesia (${product}) for chemical synthesis, progressive pH control, or boiler acid neutralization.`,
      angle: 'Highlight mine-to-plant Terresis consistency, low heavy-metal limits, and supply security versus brokered imports.',
      roles: ['VP Operations', 'Process Engineering Lead', 'Technical Buyer'],
    },
    'Ceramics & Glass': {
      make: `${prospect.company} produces ceramic, refractory, or specialty glass products serving industrial and export markets from ${loc}.`,
      need: `Controlled-impurity magnesia (${product}) to stabilize firing behavior, melt viscosity, thermal stability, and finished whiteness.`,
      angle: 'Frame the pitch around lower kiln rejection rates, consistent chemical purity, and bulk jumbo bag logistics.',
      roles: ['Technical Director', 'Ceramic Lab Head', 'Purchase Manager'],
    },
    'Sugar Refining': {
      make: `${prospect.company} runs sugar crushing or liquor refining operations in the ${loc} belt.`,
      need: `High-reactivity magnesia (${product}) for steady alkalinity adjustment, juice purification, and reduced evaporator scaling.`,
      angle: 'Position around fewer cleaning shutdowns and higher throughput ahead of peak crushing season.',
      roles: ['Chief Chemist', 'GM Works', 'Stores & Purchase Head'],
    },
    'Construction Chemicals': {
      make: `${prospect.company} formulates dry-mix mortars, grouts, screeds, or waterproofing systems in ${loc}.`,
      need: `Shrinkage-compensating mineral admixture (${product}) to reduce drying shrinkage, curling, and hairline cracking in cementitious SKUs.`,
      angle: 'Offer a lab expansion-curve benchmark against their existing expansive agent plus clear dosing guidelines.',
      roles: ['Head of Formulations', 'R&D Director', 'Strategic Sourcing Lead'],
    },
    'Precast & Concrete': {
      make: `${prospect.company} supplies precast structural elements or ready-mix concrete for infrastructure projects in ${loc}.`,
      need:
        product === 'XLcure'
          ? 'Targeted Alkali-Silica Reaction (ASR) mitigation (XLcure) to protect long-life concrete using local reactive aggregates.'
          : 'Dimensional stability and crack control (XPmag) for wide-joint industrial slabs, panels, and water-retaining structures.',
      angle:
        product === 'XLcure'
          ? 'Lead with tender-ready durability documentation and reduced aggregate haulage costs.'
          : 'Focus on wider joint spacing, fewer crack callbacks, and stronger waterproofing performance.',
      roles: ['QA/QC Director', 'Concrete Technology Head', 'Project Procurement'],
    },
    'Other Industrial': {
      make: `${prospect.company} is an industrial manufacturer operating in ${loc}.`,
      need: `Tailored magnesium oxide grade (${product}) matched to their specific thermal, neutralization, or formulation requirement.`,
      angle: 'Open with a concise qualification call to confirm grade spec, monthly volume, and current supplier pain points.',
      roles: ['Plant Head', 'R&D Manager', 'Procurement Lead'],
    },
  };

  const t = templates[prospect.industry] || templates['Other Industrial'];

  return {
    whatTheyMake: t.make,
    magnesiaNeed: t.need,
    buyerAngle: t.angle,
    rationale: `Keyword-scored offline fit for ${product} based on ${prospect.industry} profile and ${loc} hub presence.`,
    targetRoles: t.roles,
    generatedAt: new Date().toISOString(),
    mode: 'local',
  };
}

export function cleanNoEmDash(text: string): string {
  return text
    .replace(/\u2014/g, ', ')
    .replace(/\u2013/g, '-')
    .replace(/,\s*,/g, ',')
    .replace(/\s{2,}/g, ' ')
    .replace(/ \n/g, '\n')
    .trim();
}

export function buildEmailDraft(
  prospect: Prospect,
  settings: AppSettings,
  template: EmailTemplateKey = 'intro',
): { subject: string; body: string } {
  const firstName = prospect.name?.trim().split(/\s+/)[0] || 'Team';
  const sender = settings.senderName?.trim() || 'HarshilRaj';
  const senderTitle = settings.senderTitle?.trim() || 'Business Development, South Asia';
  const product = prospect.productMatch || 'Manmag';
  const city = prospect.city?.trim() || prospect.state || 'India';
  const reqSummary = prospect.requirement?.trim()
    ? prospect.requirement.trim().replace(/\.$/, '')
    : `${prospect.industry.toLowerCase()} applications`;

  const sig = `${sender}\n${senderTitle}\nTerresis (Groupe Roullier)${settings.senderPhone ? `\n${settings.senderPhone}` : ''}`;

  const productHook: Record<TerresisProduct, string> = {
    Manmag: `high-reactivity Manmag magnesium oxide grades`,
    XPmag: `XPmag shrinkage-compensating mineral admixture`,
    XLcure: `XLcure ASR-mitigation admixture`,
  };

  if (template === 'intro') {
    const subject = `${product} for ${prospect.company} (${city})`;
    const body = `Hi ${firstName},

I reach out from Terresis (Groupe Roullier), where we supply ${productHook[product]} directly from our own mining and processing facilities.

Noticed ${prospect.company}'s work in ${prospect.industry.toLowerCase()}, specifically around ${reqSummary}. Teams we work with in ${prospect.state || 'India'} generally value consistent batch reactivity and predictable direct supply rather than relying on variable brokered lots.

Would it be useful if I sent over our ${product} datasheet and COA profile for your team to review?

Best regards,
${sig}`;
    return { subject: cleanNoEmDash(subject), body: cleanNoEmDash(body) };
  }

  if (template === 'sample') {
    const subject = `Lab sample & COA offer: ${product} for ${prospect.company}`;
    const body = `Hi ${firstName},

To make evaluating ${product} straightforward for your technical team at ${prospect.company}, we can dispatch a small lab trial pack along with a full Certificate of Analysis.

If you share your target spec range or current reactivity benchmark for ${reqSummary}, we will match the closest Terresis grade before shipping.

Where should we address the sample and COA package?

Best regards,
${sig}`;
    return { subject: cleanNoEmDash(subject), body: cleanNoEmDash(body) };
  }

  if (template === 'followup') {
    const subject = `Quick follow-up: ${product} for ${prospect.company}`;
    const body = `Hi ${firstName},

Following up briefly on my note regarding ${product} for ${reqSummary}.

We are scheduling technical review calls and sample dispatches across ${prospect.state || 'South Asia'} over the next two weeks. Happy to share pricing indicators or set up a short 10 minute call if you are open to a backup supplier benchmark.

Let me know what timing works best.

Best regards,
${sig}`;
    return { subject: cleanNoEmDash(subject), body: cleanNoEmDash(body) };
  }

  const subject = `Summary and next steps: ${prospect.company} x Terresis`;
  const body = `Hi ${firstName},

Thank you for taking the time to connect regarding ${product} for ${prospect.company}.

Next steps on our side:
1. Share the matching ${product} technical datasheet and COA.
2. Confirm packaging preference (25 kg bags or 1 MT jumbo bags) and estimated monthly volume.
3. Align on sample dispatch details once your QC team reviews the specs.

Please reply if I missed any specific parameter your plant requires.

Best regards,
${sig}`;
  return { subject: cleanNoEmDash(subject), body: cleanNoEmDash(body) };
}

export function buildWhatsAppDraft(prospect: Prospect, settings: AppSettings): string {
  const firstName = prospect.name?.trim().split(/\s+/)[0] || 'there';
  const sender = settings.senderName?.trim() || 'HarshilRaj';
  const product = prospect.productMatch || 'Manmag';
  const shortReq = prospect.requirement?.trim()
    ? prospect.requirement.trim().slice(0, 72).replace(/[.,;:\s]+$/, '')
    : prospect.industry.toLowerCase();

  return cleanNoEmDash(
    `Hi ${firstName}, this is ${sender} from Terresis (Groupe Roullier). Reaching out regarding ${product} for ${prospect.company} (${shortReq}). Happy to share a COA and brief technical sheet if helpful.`,
  );
}

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function hasMissingEmail(p: Prospect): boolean {
  const e = p.email?.trim() || '';
  return !e || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

export function hasMissingPhone(p: Prospect): boolean {
  const digits = (p.phone || '').replace(/\D/g, '');
  return digits.length < 10;
}

export function getContactMissingState(p: Prospect): 'none' | 'email' | 'phone' | 'both' {
  const noEmail = hasMissingEmail(p);
  const noPhone = hasMissingPhone(p);
  if (noEmail && noPhone) return 'both';
  if (noEmail) return 'email';
  if (noPhone) return 'phone';
  return 'none';
}

export function buildGmailUrl(to: string, subject: string, body: string): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to,
    su: subject,
    body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function buildMailtoUrl(to: string, subject: string, body: string): string {
  const params = new URLSearchParams({
    subject,
    body,
  });
  // URLSearchParams encodes spaces as '+', which some desktop mail clients display literally
  return `mailto:${encodeURIComponent(to)}?${params.toString().replace(/\+/g, '%20')}`;
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const normalized = normalizeIndianPhone(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}
