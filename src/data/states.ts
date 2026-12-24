import { LanguageCode } from '../types';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  promptName: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', promptName: 'English' },
  { code: 'te', label: 'తెలుగు', promptName: 'Telugu (keeping regulatory codes and numbers clear)' },
  { code: 'hi', label: 'हिन्दी', promptName: 'Hindi (keeping regulatory codes and numbers clear)' },
  { code: 'ta', label: 'தமிழ்', promptName: 'Tamil (keeping regulatory codes and numbers clear)' },
];

export const INDIA_STATES: string[] = [
  'India (National Baseline)',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi (NCT)',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman & Nicobar Islands',
  'Chandigarh',
  'Dadra & Nagar Haveli and Daman & Diu',
  'Jammu & Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

export interface StatePortalEntry {
  id: string;
  state: string;
  authority: string;
  department: 'fire' | 'environment' | 'pcb';
  description: string;
  url: string;
  categoryHint: string;
}

export const OFFICIAL_PORTALS: StatePortalEntry[] = [
  // National Baseline Portals
  {
    id: 'nat-env-parivesh',
    state: 'India (National Baseline)',
    authority: 'MoEFCC PARIVESH Portal',
    department: 'environment',
    description: 'Central single-window portal for Environmental Clearance (Category A & B), Forest, and Wildlife submissions.',
    url: 'https://parivesh.nic.in',
    categoryHint: 'EIA 2006 · EC Filing & Tracking',
  },
  {
    id: 'nat-pcb-cpcb',
    state: 'India (National Baseline)',
    authority: 'Central Pollution Control Board (CPCB)',
    department: 'pcb',
    description: 'National air/water standards, Red/Orange/Green/White industry classification, and compliance notifications.',
    url: 'https://cpcb.nic.in',
    categoryHint: 'Standards · Waste Rules · CPCB Circulars',
  },
  {
    id: 'nat-fire-nbc',
    state: 'India (National Baseline)',
    authority: 'Bureau of Indian Standards (NBC Part 4)',
    department: 'fire',
    description: 'National Building Code standards reference for Fire & Life Safety, exits, staircases, hydrants, and sprinklers.',
    url: 'https://www.bis.gov.in',
    categoryHint: 'NBC Part 4 · Fire Safety Codes',
  },
  {
    id: 'nat-env-moefcc',
    state: 'India (National Baseline)',
    authority: 'Ministry of Environment, Forest & Climate Change',
    department: 'environment',
    description: 'Official ministry notifications, amendments, environmental impact rules, and public consultation updates.',
    url: 'https://moef.gov.in',
    categoryHint: 'Notifications · Rules & Amendments',
  },

  // Telangana
  {
    id: 'ts-fire',
    state: 'Telangana',
    authority: 'Telangana State Disaster Response & Fire Services',
    department: 'fire',
    description: 'Online Provisional and Final Fire NOC applications, inspections, and renewal portal for Telangana.',
    url: 'https://fire.telangana.gov.in',
    categoryHint: 'Provisional & Final Fire NOC',
  },
  {
    id: 'ts-pcb',
    state: 'Telangana',
    authority: 'Telangana Pollution Control Board (TGPCB)',
    department: 'pcb',
    description: 'Consent for Establishment (CFE), Consent for Operation (CFO), and hazardous waste authorizations.',
    url: 'https://tgpcb.cgg.gov.in',
    categoryHint: 'CFE / CFO · Consent Management',
  },
  {
    id: 'ts-env',
    state: 'Telangana',
    authority: 'SEIAA Telangana (via PARIVESH)',
    department: 'environment',
    description: 'State-level Environment Impact Assessment Authority submissions for Category B projects in Telangana.',
    url: 'https://parivesh.nic.in',
    categoryHint: 'SEIAA Telangana · Category B EC',
  },

  // Andhra Pradesh
  {
    id: 'ap-fire',
    state: 'Andhra Pradesh',
    authority: 'AP State Disaster Response & Fire Services',
    department: 'fire',
    description: 'Fire NOC filing, building plan verification, and occupancy clearance services in Andhra Pradesh.',
    url: 'https://fire.ap.gov.in',
    categoryHint: 'Fire NOC · Plan Approval',
  },
  {
    id: 'ap-pcb',
    state: 'Andhra Pradesh',
    authority: 'Andhra Pradesh Pollution Control Board (APPCB)',
    department: 'pcb',
    description: 'Online consent portal (OCMMS) for CTE, CTO, effluent standards, and waste authorizations in AP.',
    url: 'https://pcb.ap.gov.in',
    categoryHint: 'CTE / CTO · Industry Consent',
  },
  {
    id: 'ap-env',
    state: 'Andhra Pradesh',
    authority: 'SEIAA Andhra Pradesh (via PARIVESH)',
    department: 'environment',
    description: 'State Environmental Clearance submissions and screening for Andhra Pradesh projects.',
    url: 'https://parivesh.nic.in',
    categoryHint: 'SEIAA AP · Environmental Clearance',
  },

  // Maharashtra
  {
    id: 'mh-pcb',
    state: 'Maharashtra',
    authority: 'Maharashtra Pollution Control Board (MPCB)',
    department: 'pcb',
    description: 'Consent to Establish/Operate, annual environmental statements, and industrial zoning norms.',
    url: 'https://www.mpcb.gov.in',
    categoryHint: 'CTE / CTO · ECMPPCB',
  },
  {
    id: 'mh-fire',
    state: 'Maharashtra',
    authority: 'Maharashtra Fire Services',
    department: 'fire',
    description: 'State fire safety guidelines, NOC compliance, and fire prevention standards for Maharashtra.',
    url: 'https://www.mahafireservice.gov.in',
    categoryHint: 'Fire Prevention & NOC',
  },

  // Karnataka
  {
    id: 'ka-pcb',
    state: 'Karnataka',
    authority: 'Karnataka State Pollution Control Board (KSPCB)',
    department: 'pcb',
    description: 'Online XGN consent filing, industry categorization, and water/air quality standards for Karnataka.',
    url: 'https://kspcb.karnataka.gov.in',
    categoryHint: 'CFE / CFO · XGN Portal',
  },
  {
    id: 'ka-fire',
    state: 'Karnataka',
    authority: 'Karnataka State Fire & Emergency Services',
    department: 'fire',
    description: 'High-rise and commercial Fire NOC applications, clearance certificates, and safety advisories.',
    url: 'https://ksfesonline.karnataka.gov.in',
    categoryHint: 'Fire Clearance & Renewal',
  },

  // Tamil Nadu
  {
    id: 'tn-pcb',
    state: 'Tamil Nadu',
    authority: 'Tamil Nadu Pollution Control Board (TNPCB)',
    department: 'pcb',
    description: 'Online Consent Management & Monitoring System (OCMMS) for CTE, CTO, and compliance reports.',
    url: 'https://tnpcb.gov.in',
    categoryHint: 'CTE / CTO · OCMMS',
  },
  {
    id: 'tn-fire',
    state: 'Tamil Nadu',
    authority: 'Tamil Nadu Fire & Rescue Services',
    department: 'fire',
    description: 'Fire safety NOC portal and inspection guidelines for public and commercial premises in Tamil Nadu.',
    url: 'https://tnfrs.tn.gov.in',
    categoryHint: 'Fire License & NOC',
  },

  // Gujarat
  {
    id: 'gj-pcb',
    state: 'Gujarat',
    authority: 'Gujarat Pollution Control Board (GPCB)',
    department: 'pcb',
    description: 'XGN portal for CTE/CCA applications, emission monitoring, and hazardous waste manifests.',
    url: 'https://gpcb.gujarat.gov.in',
    categoryHint: 'CTE / CCA · XGN Portal',
  },

  // Delhi (NCT)
  {
    id: 'dl-pcb',
    state: 'Delhi (NCT)',
    authority: 'Delhi Pollution Control Committee (DPCC)',
    department: 'pcb',
    description: 'Consent management for NCT Delhi industries, commercial establishments, and waste norms.',
    url: 'https://www.dpcc.delhigovt.nic.in',
    categoryHint: 'CTE / CTO · Delhi Norms',
  },
  {
    id: 'dl-fire',
    state: 'Delhi (NCT)',
    authority: 'Delhi Fire Service',
    department: 'fire',
    description: 'Fire Safety Certificate (FSC) applications, building inspections, and renewal notices in Delhi.',
    url: 'https://dfs.delhi.gov.in',
    categoryHint: 'Fire Safety Certificate',
  },

  // Kerala
  {
    id: 'kl-pcb',
    state: 'Kerala',
    authority: 'Kerala State Pollution Control Board',
    department: 'pcb',
    description: 'Online consent portal, green/orange/red norms, and municipal waste guidelines for Kerala.',
    url: 'https://keralapcb.nic.in',
    categoryHint: 'Consent to Establish / Operate',
  },

  // Uttar Pradesh
  {
    id: 'up-pcb',
    state: 'Uttar Pradesh',
    authority: 'Uttar Pradesh Pollution Control Board (UPPCB)',
    department: 'pcb',
    description: 'OCMMS consent applications, air/water compliance standards, and industrial notifications for UP.',
    url: 'https://www.uppcb.com',
    categoryHint: 'CTE / CTO · OCMMS UP',
  },

  // West Bengal
  {
    id: 'wb-pcb',
    state: 'West Bengal',
    authority: 'West Bengal Pollution Control Board (WBPCB)',
    department: 'pcb',
    description: 'Consent to Establish/Operate, monitoring data, and environmental guidelines in West Bengal.',
    url: 'https://www.wbpcb.gov.in',
    categoryHint: 'CFE / CFO · WBPCB',
  },
];
