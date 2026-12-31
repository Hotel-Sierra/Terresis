export type Industry =
  | 'Rubber Compounding'
  | 'Specialty Chemicals'
  | 'Ceramics & Glass'
  | 'Sugar Refining'
  | 'Construction Chemicals'
  | 'Precast & Concrete'
  | 'Other Industrial';

export type IndianState =
  | 'Gujarat'
  | 'Maharashtra'
  | 'Tamil Nadu'
  | 'Karnataka'
  | 'Rajasthan'
  | 'Andhra Pradesh'
  | 'Telangana'
  | 'Other';

export type PriorityTier = 'High Priority' | 'High Profile' | 'Standard';

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Follow-up'
  | 'Replied'
  | 'Sample Sent'
  | 'Won';

export type TerresisProduct = 'Manmag' | 'XPmag' | 'XLcure';

export type ActivityType =
  | 'email'
  | 'whatsapp'
  | 'call'
  | 'research'
  | 'status'
  | 'import'
  | 'note'
  | 'discovery';

export interface ActivityEntry {
  id: string;
  timestamp: string;
  type: ActivityType;
  summary: string;
  prospectId?: string;
  company?: string;
  actor: string;
}

export interface IntelBrief {
  whatTheyMake: string;
  magnesiaNeed: string;
  buyerAngle: string;
  rationale?: string;
  targetRoles?: string[];
  sources?: Array<{ title: string; url: string }>;
  generatedAt: string;
  mode: 'ai' | 'local';
}

export interface Prospect {
  id: string;
  name: string;
  role: string;
  company: string;
  industry: Industry;
  city: string;
  state: IndianState;
  email: string;
  phone: string;
  website: string;
  requirement: string;
  productMatch: TerresisProduct;
  priority: PriorityTier;
  score: number;
  status: LeadStatus;
  estAnnualVolumeMt?: number;
  owner: string;
  nextFollowUp?: string;
  notes: string;
  tailoredSubject?: string;
  tailoredEmail?: string;
  tailoredWhatsApp?: string;
  intel?: IntelBrief;
  isDemo?: boolean;
  source: 'demo' | 'import' | 'paste' | 'url' | 'discovery' | 'manual';
  lastTouchAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DiscoveryResult {
  id: string;
  company: string;
  city: string;
  state: IndianState;
  industry: Industry;
  website: string;
  useCase: string;
  productMatch: TerresisProduct;
  priority: PriorityTier;
  estAnnualVolumeMt: number;
  targetRoles: string[];
  contactName?: string;
  contactRole?: string;
  contactEmail?: string;
  contactPhone?: string;
  emailSubject: string;
  emailBody: string;
  whatsappPitch: string;
  sources?: Array<{ title: string; url: string }>;
  mode: 'ai' | 'curated';
}

export interface AppSettings {
  geminiApiKey: string;
  geminiModel: string;
  useSearchGrounding: boolean;
  senderName: string;
  senderTitle: string;
  senderCompany: string;
  senderEmail: string;
  senderPhone: string;
}

export type ActiveView =
  | 'board'
  | 'analytics'
  | 'queue'
  | 'playbook'
  | 'activity';

export type EmailTemplateKey =
  | 'intro'
  | 'sample'
  | 'followup'
  | 'recap';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'warning' | 'info';
  title: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
}
