import type { Industry, TerresisProduct } from '../types';

export interface ProductProfile {
  id: TerresisProduct;
  name: string;
  category: string;
  tagline: string;
  chemistry: string;
  keySpecs: Array<{ label: string; value: string }>;
  targetIndustries: Industry[];
  applications: string[];
  valueProps: string[];
  discoveryQuestions: string[];
  objections: Array<{ objection: string; response: string }>;
  typicalDosage: string;
  buyerRoles: string[];
}

export const TERRESIS_PRODUCTS: Record<TerresisProduct, ProductProfile> = {
  Manmag: {
    id: 'Manmag',
    name: 'Manmag',
    category: 'Industrial Magnesium Oxide & Mineral Solutions',
    tagline: 'High-reactivity magnesia grades for elastomers, chemicals, ceramics, and process refining.',
    chemistry: 'Caustic-calcined and reactive magnesium oxide (MgO) engineered with controlled surface area, purity, and reactivity.',
    keySpecs: [
      { label: 'Core Active', value: 'High-purity reactive MgO' },
      { label: 'Grades', value: 'Light, medium & heavy reactivity' },
      { label: 'Packaging', value: '25 kg bags / 1 MT jumbo bags' },
      { label: 'Supply Model', value: 'Vertically integrated mine-to-plant' },
    ],
    targetIndustries: [
      'Rubber Compounding',
      'Specialty Chemicals',
      'Ceramics & Glass',
      'Sugar Refining',
      'Other Industrial',
    ],
    applications: [
      'Rubber compounding: acid acceptor and scorch retardant in polychloroprene (CR), CPE, and CSM elastomers',
      'Specialty chemicals: synthesis feedstock for magnesium salts, stearates, catalyst supports, and pH stabilization',
      'Industrial boilers: neutralizing agent against sulfur corrosion and slag formation',
      'Ceramics, glass & refractories: fluxing agent improving firing behavior, thermal stability, and strength',
      'Sugar refining: alkalinity control and impurity precipitation during juice purification',
    ],
    valueProps: [
      'Batch-to-batch reactivity consistency prevents scorching in rubber lines and variability in chemical synthesis',
      'Direct Groupe Roullier / Terresis mine-to-customer supply cuts broker volatility and ensures steady lead times',
      'Lower impurity profiles (low CaO, Fe2O3, heavy metals) reduce downstream fouling and discoloration',
      'Technical application support from Terresis engineers for trial formulation and grade matching',
    ],
    discoveryQuestions: [
      'Which MgO reactivity class or iodine number are your lines currently running, and how tight is your tolerance?',
      'Are you experiencing scorch consistency issues, batch discoloration, or lead-time gaps with your current supplier?',
      'What is your approximate monthly consumption (MT/month) and preferred pack size?',
      'Do you require specific low-impurity limits (iron, silica, chloride, or heavy metals) for export compliance?',
    ],
    objections: [
      {
        objection: 'We already source lower-cost local MgO.',
        response: 'Low unit price often masks higher dosing rates, off-spec scorch rejects, or downtime from impurity buildup. We can run a small controlled batch comparison so your lab measures total cost per ton of finished product.',
      },
      {
        objection: 'Switching mineral suppliers requires long R&D qualification.',
        response: 'We send a full COA and matching sample lot right away so your QC team can benchmark reactivity and impurity levels on paper before scheduling any line trial.',
      },
    ],
    typicalDosage: '1.5 to 5 phr (rubber) · Process-specific stoichiometric dosing (chemicals/refining)',
    buyerRoles: ['Head of R&D', 'Chief Chemist', 'Plant Procurement Manager', 'VP Operations'],
  },
  XPmag: {
    id: 'XPmag',
    name: 'XPmag',
    category: 'Shrinkage-Compensating Mineral Admixture',
    tagline: 'Inorganic MgO-based expansive additive to control drying shrinkage, curling, and cracking.',
    chemistry: 'Engineered reactive magnesium oxide shrinkage-compensating mineral admixture for cementitious formulations.',
    keySpecs: [
      { label: 'Function', value: 'Controlled expansion / crack reduction' },
      { label: 'Compatibility', value: 'OPC, blended cements, dry-mix mortars' },
      { label: 'Target Use', value: 'Slabs, grouts, screeds & water tanks' },
      { label: 'Durability', value: 'Long-term dimensional stability' },
    ],
    targetIndustries: ['Construction Chemicals', 'Precast & Concrete'],
    applications: [
      'Dry-mix repair mortars, self-leveling screeds, underlayments, and non-shrink grouts',
      'Large industrial warehouse slabs and heavily restrained structural pours',
      'Water-retaining structures: STP/ETP tanks, dams, reservoirs, and waterproofing systems',
      'Precast concrete panels, rigid pavements, airport runways, and parking decks',
    ],
    valueProps: [
      'Controlled hydration expansion offsets drying shrinkage, minimizing cracking, curling, and warping',
      'Allows wider joint spacing and reduced steel reinforcement congestion on large floor slabs',
      'Inorganic, thermally stable mineral performance without relying solely on short-term organic admixtures',
      'Improves watertightness and lowers lifecycle maintenance costs for infrastructure owners',
    ],
    discoveryQuestions: [
      'Which SKUs face the most customer callbacks around shrinkage cracking or curling (grouts, screeds, slabs, or repair mortars)?',
      'Are you currently using CSA/type-K expansive agents or polypropylene fibers to manage shrinkage?',
      'Do your upcoming projects involve water-retaining structures or large jointless industrial flooring?',
      'What binder blend (OPC, PPC, GGBS, fly ash) do you standardize on?',
    ],
    objections: [
      {
        objection: 'We already use calcium sulfoaluminate (CSA) expansive agents.',
        response: 'XPmag offers smoother, more controllable expansion timing across ambient Indian temperatures and pairs cleanly with common cement blends. We can benchmark expansion curves in your lab alongside your existing agent.',
      },
      {
        objection: 'Clients are sensitive to admixture cost per cubic meter.',
        response: 'When factored against fewer control joints, lower crack-repair callbacks, and tighter waterproofing guarantees, XPmag typically lowers total installed cost on critical slabs and tanks.',
      },
    ],
    typicalDosage: '3% to 8% by weight of cementitious binder (mix-specific verification advised)',
    buyerRoles: ['Formulation Head', 'Technical Director', 'R&D Manager', 'Strategic Sourcing Lead'],
  },
  XLcure: {
    id: 'XLcure',
    name: 'XLcure',
    category: 'Alkali-Silica Reaction (ASR) Mitigation',
    tagline: 'Specialized admixture engineered to halt destructive ASR expansion in concrete.',
    chemistry: 'Dedicated ASR-mitigating mineral/liquid admixture family (including XLcure N30) for reactive aggregate systems.',
    keySpecs: [
      { label: 'Core Benefit', value: 'ASR mitigation ("concrete cancer" control)' },
      { label: 'Key Grade', value: 'XLcure N30 & reactive-aggregate formulations' },
      { label: 'Target Assets', value: 'High-alkali & long-life civil infrastructure' },
      { label: 'Performance', value: 'Maintains structural integrity over decades' },
    ],
    targetIndustries: ['Precast & Concrete', 'Construction Chemicals'],
    applications: [
      'Concrete made with potentially reactive local aggregates (granite, quartzite, gneiss regions in India)',
      'Bridges, metros, highways, coastal ports, dams, and power-plant foundations',
      'Precast railway sleepers, box culverts, and structural segments requiring 50 to 100 year design life',
      'Ready-mix plants facing inconsistent aggregate alkali test results',
    ],
    valueProps: [
      'Directly suppresses internal expansive gel formation caused by Alkali-Silica Reaction (ASR)',
      'Lets RMC and precast producers utilize locally available aggregates safely instead of hauling distant quarry stone',
      'Supports strict durability specifications on government, metro, and EPC infrastructure tenders',
      'Backed by Terresis industrial mineral engineering and standardized laboratory testing protocols',
    ],
    discoveryQuestions: [
      'Have any of your quarries or aggregate sources tested borderline or reactive for ASR under IS 2386 / ASTM C1260?',
      'Are you bidding on metro, bridge, port, or dam tenders with strict 75+ year durability clauses?',
      'Are you currently relying on high fly-ash or GGBS substitution ratios alone to control alkali risk?',
      'How do you handle aggregate variability when scaling precast production?',
    ],
    objections: [
      {
        objection: 'We already mitigate ASR using GGBS or fly ash.',
        response: 'SCM availability and quality fluctuate by region. XLcure gives formulation teams a predictable, targeted lever when reactive aggregates show up or when early-age strength limits high SCM replacement.',
      },
    ],
    typicalDosage: 'Project-specific dosage validated via ASTM C1260 / C1567 mortar bar testing',
    buyerRoles: ['Concrete Technology Head', 'QA/QC Director', 'Precast Plant Head', 'Chief Materials Engineer'],
  },
};

export const PRODUCT_LIST = Object.values(TERRESIS_PRODUCTS);

export const INDUSTRIES: Industry[] = [
  'Rubber Compounding',
  'Specialty Chemicals',
  'Ceramics & Glass',
  'Sugar Refining',
  'Construction Chemicals',
  'Precast & Concrete',
  'Other Industrial',
];

export const INDIAN_STATES = [
  'Gujarat',
  'Maharashtra',
  'Tamil Nadu',
  'Karnataka',
  'Rajasthan',
  'Andhra Pradesh',
  'Telangana',
  'Other',
] as const;

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Follow-up',
  'Replied',
  'Sample Sent',
  'Won',
] as const;

export const PRIORITY_TIERS = ['High Priority', 'High Profile', 'Standard'] as const;
