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
  "India (National Baseline)",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi (NCT)",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman & Nicobar Islands",
  "Chandigarh",
  "Dadra & Nagar Haveli and Daman & Diu",
  "Jammu & Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry"
];

export interface StatePortalEntry {
  id: string;
  state: string;
  authority: string;
  department: 'fire' | 'environment' | 'pcb';
  categoryHint: string;
  portalMode: string;
  summary: string;
  description: string;
  keyServices: string[];
  applicableNorms: string[];
  filingProcess: string[];
  requiredDocuments: string[];
  renewalCycle: string;
  url: string;
  secondaryUrl?: string;
  secondaryLabel?: string;
}

// Synced directly from backend/data/officialPortals.json (all 37 states/UTs × 3 departments)
export const OFFICIAL_PORTALS: StatePortalEntry[] = [
  {
    "id": "in-fire",
    "state": "India (National Baseline)",
    "authority": "Bureau of Indian Standards (NBC Part 4) & DG Fire Services",
    "department": "fire",
    "categoryHint": "NBC Part 4 · Life Safety Codes",
    "portalMode": "National Code & Reference",
    "summary": "National technical codes for building exits, staircases, hydrants, sprinklers, alarms, and fire resistance.",
    "description": "Central reference framework published by the Bureau of Indian Standards (BIS) and Directorate General Fire Services (MHA). All state fire departments derive occupancy classifications, exit travel distances, firefighting water reserves, and alarm requirements from NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "National Building Code of India 2016 (Part 4: Fire & Life Safety) and BIS IS standards",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Baseline standard updated periodically by BIS; state NOC renewal follows state fire act (typically 1–5 years).",
    "url": "https://www.bis.gov.in",
    "secondaryUrl": "https://dgfscdhg.gov.in",
    "secondaryLabel": "DG Fire Services"
  },
  {
    "id": "in-env",
    "state": "India (National Baseline)",
    "authority": "MoEFCC PARIVESH Portal (Environment Clearance)",
    "department": "environment",
    "categoryHint": "EIA 2006 · Category A & B EC",
    "portalMode": "Central Single Window (PARIVESH)",
    "summary": "Unified central portal for Category A & B Environmental, Forest, Wildlife, and CRZ clearance filings.",
    "description": "Single-window online submission and tracking portal operated by the Ministry of Environment, Forest and Climate Change (MoEFCC) for ToR, Environmental Clearance (EC), amendments, extensions, and six-monthly compliance reporting across all Indian states and UTs.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "Environment (Protection) Act 1986 & EIA Notification 2006 (as amended)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity typically 7–10 years (sector-specific; extendable per MoEFCC norms) with six-monthly compliance reports.",
    "url": "https://parivesh.nic.in",
    "secondaryUrl": "https://moef.gov.in",
    "secondaryLabel": "MoEFCC Website"
  },
  {
    "id": "in-pcb",
    "state": "India (National Baseline)",
    "authority": "Central Pollution Control Board (CPCB)",
    "department": "pcb",
    "categoryHint": "Red/Orange/Green/White · Waste Rules",
    "portalMode": "Central Standards Portal",
    "summary": "National authority defining industry categorization, air/water/noise standards, and EPR waste frameworks.",
    "description": "Apex statutory body under MoEFCC coordinating State Pollution Control Boards and UT Pollution Control Committees. Publishes effluent discharge limits (BOD, COD, TSS, pH), stack emission limits, ambient air/noise standards, and EPR compliance portals.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981, EPA 1986, Hazardous/E-Waste/Plastic/BMW Rules",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "Sets national effluent, emission, noise, and EPR benchmarks; CTE/CTO renewals are issued by State PCBs/PCCs.",
    "url": "https://cpcb.gov.in",
    "secondaryUrl": "https://cpcb.nic.in",
    "secondaryLabel": "CPCB Legacy Mirror"
  },
  {
    "id": "ap-fire",
    "state": "Andhra Pradesh",
    "authority": "AP State Disaster Response & Fire Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Online Fire NOC Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Andhra Pradesh.",
    "description": "Official Fire Safety portal for Andhra Pradesh. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with AP Fire Service Act 1999 & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "AP Fire Service Act 1999 & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://fire.ap.gov.in"
  },
  {
    "id": "ap-env",
    "state": "Andhra Pradesh",
    "authority": "SEIAA Andhra Pradesh (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Andhra Pradesh.",
    "description": "Official Environmental Clearance pathway for Andhra Pradesh routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Andhra Pradesh)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ap-pcb",
    "state": "Andhra Pradesh",
    "authority": "Andhra Pradesh Pollution Control Board (APPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "APPCB Online Consent (OCMMS)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Andhra Pradesh.",
    "description": "Official Pollution Control Board / Committee portal for Andhra Pradesh. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & APPCB Consent Rules",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://pcb.ap.gov.in"
  },
  {
    "id": "ar-fire",
    "state": "Arunachal Pradesh",
    "authority": "Arunachal Pradesh Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "State EoDB Single Window",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Arunachal Pradesh.",
    "description": "Official Fire Safety portal for Arunachal Pradesh. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Arunachal Pradesh Fire Service Rules & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Arunachal Pradesh Fire Service Rules & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://eodb.arunachal.gov.in"
  },
  {
    "id": "ar-env",
    "state": "Arunachal Pradesh",
    "authority": "SEIAA Arunachal Pradesh (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Arunachal Pradesh.",
    "description": "Official Environmental Clearance pathway for Arunachal Pradesh routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA Arunachal Pradesh)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ar-pcb",
    "state": "Arunachal Pradesh",
    "authority": "Arunachal Pradesh State Pollution Control Board (APSPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "Board Portal & Online Consent",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Arunachal Pradesh.",
    "description": "Official Pollution Control Board / Committee portal for Arunachal Pradesh. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & APSPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://apspcb.org"
  },
  {
    "id": "as-fire",
    "state": "Assam",
    "authority": "Fire & Emergency Services, Assam",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Assam EoDB Single Window",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Assam.",
    "description": "Official Fire Safety portal for Assam. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Assam Fire Service Act & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Assam Fire Service Act & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://eodb.assam.gov.in"
  },
  {
    "id": "as-env",
    "state": "Assam",
    "authority": "SEIAA Assam (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Assam.",
    "description": "Official Environmental Clearance pathway for Assam routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Assam)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "as-pcb",
    "state": "Assam",
    "authority": "Pollution Control Board, Assam (PCBA)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (asocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Assam.",
    "description": "Official Pollution Control Board / Committee portal for Assam. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & PCBA Guidelines",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://pcb.assam.gov.in",
    "secondaryUrl": "https://asocmms.nic.in",
    "secondaryLabel": "ASOCMMS Portal"
  },
  {
    "id": "br-fire",
    "state": "Bihar",
    "authority": "Bihar Fire Service",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Online Fire NOC Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Bihar.",
    "description": "Official Fire Safety portal for Bihar. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Bihar Fire Service Act 2014 & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Bihar Fire Service Act 2014 & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://firenoc.bihar.gov.in",
    "secondaryUrl": "https://fireservice.bihar.gov.in",
    "secondaryLabel": "Fire Dept Website"
  },
  {
    "id": "br-env",
    "state": "Bihar",
    "authority": "SEIAA Bihar (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Bihar.",
    "description": "Official Environmental Clearance pathway for Bihar routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Bihar)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "br-pcb",
    "state": "Bihar",
    "authority": "Bihar State Pollution Control Board (BSPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (bhocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Bihar.",
    "description": "Official Pollution Control Board / Committee portal for Bihar. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & BSPCB Consent Rules",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://bspcb.in",
    "secondaryUrl": "https://bhocmms.nic.in",
    "secondaryLabel": "BHOCMMS Portal"
  },
  {
    "id": "cg-fire",
    "state": "Chhattisgarh",
    "authority": "Chhattisgarh Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "State Fire NOC Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Chhattisgarh.",
    "description": "Official Fire Safety portal for Chhattisgarh. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Chhattisgarh Fire Safety Norms & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Chhattisgarh Fire Safety Norms & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://firenoc.cg.gov.in"
  },
  {
    "id": "cg-env",
    "state": "Chhattisgarh",
    "authority": "SEIAA Chhattisgarh (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Chhattisgarh.",
    "description": "Official Environmental Clearance pathway for Chhattisgarh routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Chhattisgarh)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "cg-pcb",
    "state": "Chhattisgarh",
    "authority": "Chhattisgarh Environment Conservation Board (CECB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (cgocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Chhattisgarh.",
    "description": "Official Pollution Control Board / Committee portal for Chhattisgarh. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & CECB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://cecb.cg.gov.in",
    "secondaryUrl": "https://cgocmms.nic.in",
    "secondaryLabel": "CGOCMMS Portal"
  },
  {
    "id": "dl-fire",
    "state": "Delhi (NCT)",
    "authority": "Delhi Fire Service (DFS)",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Online FSC Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Delhi (NCT).",
    "description": "Official Fire Safety portal for Delhi (NCT). Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Delhi Fire Service Act 2007 & Rules 2010 / UBBL.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Delhi Fire Service Act 2007 & Rules 2010 / UBBL",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://dfs.delhi.gov.in"
  },
  {
    "id": "dl-env",
    "state": "Delhi (NCT)",
    "authority": "SEIAA Delhi (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Delhi (NCT).",
    "description": "Official Environmental Clearance pathway for Delhi (NCT) routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC NCT Delhi)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "dl-pcb",
    "state": "Delhi (NCT)",
    "authority": "Delhi Pollution Control Committee (DPCC)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "DPCC Online Consent Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Delhi (NCT).",
    "description": "Official Pollution Control Board / Committee portal for Delhi (NCT). Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & GRAP/DPCC Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://www.dpcc.delhigovt.nic.in"
  },
  {
    "id": "ga-fire",
    "state": "Goa",
    "authority": "Goa Directorate of Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Goa Online Single Window",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Goa.",
    "description": "Official Fire Safety portal for Goa. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Goa, Daman & Diu Fire Force Act & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Goa, Daman & Diu Fire Force Act & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://goaonline.gov.in"
  },
  {
    "id": "ga-env",
    "state": "Goa",
    "authority": "SEIAA Goa (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Goa.",
    "description": "Official Environmental Clearance pathway for Goa routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 & CRZ Notifications (Goa)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ga-pcb",
    "state": "Goa",
    "authority": "Goa State Pollution Control Board (GSPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (goaocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Goa.",
    "description": "Official Pollution Control Board / Committee portal for Goa. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & GSPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://goaspcb.gov.in",
    "secondaryUrl": "https://goaocmms.nic.in",
    "secondaryLabel": "Goa OCMMS"
  },
  {
    "id": "gj-fire",
    "state": "Gujarat",
    "authority": "Gujarat Fire Safety Compliance Portal",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "GujFireSafetyCoP Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Gujarat.",
    "description": "Official Fire Safety portal for Gujarat. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Gujarat Fire Prevention & Life Safety Measures Act 2013.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Gujarat Fire Prevention & Life Safety Measures Act 2013",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://gujfiresafetycop.in"
  },
  {
    "id": "gj-env",
    "state": "Gujarat",
    "authority": "SEIAA Gujarat (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Gujarat.",
    "description": "Official Environmental Clearance pathway for Gujarat routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Gujarat)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "gj-pcb",
    "state": "Gujarat",
    "authority": "Gujarat Pollution Control Board (GPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "XGN Online Consent System",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Gujarat.",
    "description": "Official Pollution Control Board / Committee portal for Gujarat. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & GPCB XGN Rules",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://gpcb.gujarat.gov.in"
  },
  {
    "id": "hr-fire",
    "state": "Haryana",
    "authority": "Haryana Fire & Emergency Services (ULB)",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Antyodaya SARAL Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Haryana.",
    "description": "Official Fire Safety portal for Haryana. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Haryana Fire and Emergency Services Act 2022 & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Haryana Fire and Emergency Services Act 2022 & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://saralharyana.gov.in",
    "secondaryUrl": "https://ulbharyana.gov.in",
    "secondaryLabel": "ULB Haryana"
  },
  {
    "id": "hr-env",
    "state": "Haryana",
    "authority": "SEIAA Haryana (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Haryana.",
    "description": "Official Environmental Clearance pathway for Haryana routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Haryana)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "hr-pcb",
    "state": "Haryana",
    "authority": "Haryana State Pollution Control Board (HSPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "HSPCB Online Consent (OCMMS)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Haryana.",
    "description": "Official Pollution Control Board / Committee portal for Haryana. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & HSPCB/CAQM Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://hspcb.org.in"
  },
  {
    "id": "hp-fire",
    "state": "Himachal Pradesh",
    "authority": "Himachal Pradesh Fire Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "e-District / Single Window",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Himachal Pradesh.",
    "description": "Official Fire Safety portal for Himachal Pradesh. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with HP Fire Fighting Services Act 1984 & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "HP Fire Fighting Services Act 1984 & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://edistrict.hp.gov.in",
    "secondaryUrl": "https://www.nsws.gov.in",
    "secondaryLabel": "NSWS Portal"
  },
  {
    "id": "hp-env",
    "state": "Himachal Pradesh",
    "authority": "SEIAA Himachal Pradesh (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Himachal Pradesh.",
    "description": "Official Environmental Clearance pathway for Himachal Pradesh routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Himachal Pradesh)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "hp-pcb",
    "state": "Himachal Pradesh",
    "authority": "HP State Pollution Control Board (HPSPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (hpocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Himachal Pradesh.",
    "description": "Official Pollution Control Board / Committee portal for Himachal Pradesh. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & HPSPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://hppcb.in",
    "secondaryUrl": "https://hpocmms.nic.in",
    "secondaryLabel": "HPOCMMS Portal"
  },
  {
    "id": "jh-fire",
    "state": "Jharkhand",
    "authority": "Jharkhand Fire & Home Guard Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "State Single Window / NSWS",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Jharkhand.",
    "description": "Official Fire Safety portal for Jharkhand. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Jharkhand Fire Service Rules & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Jharkhand Fire Service Rules & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://www.nsws.gov.in"
  },
  {
    "id": "jh-env",
    "state": "Jharkhand",
    "authority": "SEIAA Jharkhand (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Jharkhand.",
    "description": "Official Environmental Clearance pathway for Jharkhand routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Jharkhand)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "jh-pcb",
    "state": "Jharkhand",
    "authority": "Jharkhand State Pollution Control Board (JSPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (jhkocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Jharkhand.",
    "description": "Official Pollution Control Board / Committee portal for Jharkhand. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & JSPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://www.jspcb.org",
    "secondaryUrl": "https://jhkocmms.nic.in",
    "secondaryLabel": "JHK OCMMS"
  },
  {
    "id": "ka-fire",
    "state": "Karnataka",
    "authority": "Karnataka State Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "KSFES Online Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Karnataka.",
    "description": "Official Fire Safety portal for Karnataka. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Karnataka Fire Force Act 1964 & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Karnataka Fire Force Act 1964 & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://ksfesonline.karnataka.gov.in"
  },
  {
    "id": "ka-env",
    "state": "Karnataka",
    "authority": "SEIAA Karnataka (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Karnataka.",
    "description": "Official Environmental Clearance pathway for Karnataka routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Karnataka)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ka-pcb",
    "state": "Karnataka",
    "authority": "Karnataka State Pollution Control Board (KSPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "KSPCB XGN Consent Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Karnataka.",
    "description": "Official Pollution Control Board / Committee portal for Karnataka. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & KSPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://kspcb.karnataka.gov.in"
  },
  {
    "id": "kl-fire",
    "state": "Kerala",
    "authority": "Kerala Fire & Rescue Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Online Fire NOC Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Kerala.",
    "description": "Official Fire Safety portal for Kerala. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Kerala Municipality Building Rules & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Kerala Municipality Building Rules & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://nocrnwl.fire.kerala.gov.in"
  },
  {
    "id": "kl-env",
    "state": "Kerala",
    "authority": "SEIAA Kerala (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Kerala.",
    "description": "Official Environmental Clearance pathway for Kerala routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 & CRZ Rules (SEIAA Kerala)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "kl-pcb",
    "state": "Kerala",
    "authority": "Kerala State Pollution Control Board (KSPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "KSPCB Online Consent Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Kerala.",
    "description": "Official Pollution Control Board / Committee portal for Kerala. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & Kerala PCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://keralapcb.nic.in"
  },
  {
    "id": "mp-fire",
    "state": "Madhya Pradesh",
    "authority": "MP Fire Services (e-Nagarpalika)",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "e-Nagarpalika Module",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Madhya Pradesh.",
    "description": "Official Fire Safety portal for Madhya Pradesh. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with MP Bhumi Vikas Rules & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "MP Bhumi Vikas Rules & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://enagarpalika.mp.gov.in"
  },
  {
    "id": "mp-env",
    "state": "Madhya Pradesh",
    "authority": "SEIAA Madhya Pradesh (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Madhya Pradesh.",
    "description": "Official Environmental Clearance pathway for Madhya Pradesh routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC MP)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "mp-pcb",
    "state": "Madhya Pradesh",
    "authority": "Madhya Pradesh Pollution Control Board (MPPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "MPPCB XGN / Online Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Madhya Pradesh.",
    "description": "Official Pollution Control Board / Committee portal for Madhya Pradesh. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & MPPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://mppcb.mp.gov.in"
  },
  {
    "id": "mh-fire",
    "state": "Maharashtra",
    "authority": "Maharashtra Fire Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "MahaFireService Online",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Maharashtra.",
    "description": "Official Fire Safety portal for Maharashtra. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Maharashtra Fire Prevention & Life Safety Measures Act 2006.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Maharashtra Fire Prevention & Life Safety Measures Act 2006",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://www.mahafireservice.gov.in"
  },
  {
    "id": "mh-env",
    "state": "Maharashtra",
    "authority": "SEIAA Maharashtra (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Maharashtra.",
    "description": "Official Environmental Clearance pathway for Maharashtra routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Maharashtra)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "mh-pcb",
    "state": "Maharashtra",
    "authority": "Maharashtra Pollution Control Board (MPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "MPCB ecmpcb Consent Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Maharashtra.",
    "description": "Official Pollution Control Board / Committee portal for Maharashtra. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & MPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://www.mpcb.gov.in"
  },
  {
    "id": "mn-fire",
    "state": "Manipur",
    "authority": "Manipur Fire Service",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "State Fire Service Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Manipur.",
    "description": "Official Fire Safety portal for Manipur. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Manipur Fire Service Act & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Manipur Fire Service Act & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://manipurfireservice.gov.in"
  },
  {
    "id": "mn-env",
    "state": "Manipur",
    "authority": "SEIAA Manipur (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Manipur.",
    "description": "Official Environmental Clearance pathway for Manipur routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Manipur)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "mn-pcb",
    "state": "Manipur",
    "authority": "Manipur Pollution Control Board (MPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "Board & Online Consent",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Manipur.",
    "description": "Official Pollution Control Board / Committee portal for Manipur. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & Manipur PCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://manipcb.nic.in",
    "secondaryUrl": "https://manipurpollution.org",
    "secondaryLabel": "Board Info"
  },
  {
    "id": "ml-fire",
    "state": "Meghalaya",
    "authority": "Meghalaya Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "State Fire / Single Window",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Meghalaya.",
    "description": "Official Fire Safety portal for Meghalaya. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Meghalaya Fire Service Rules & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Meghalaya Fire Service Rules & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://megfireservice.gov.in",
    "secondaryUrl": "https://investmeghalaya.gov.in",
    "secondaryLabel": "Invest Meghalaya"
  },
  {
    "id": "ml-env",
    "state": "Meghalaya",
    "authority": "SEIAA Meghalaya (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Meghalaya.",
    "description": "Official Environmental Clearance pathway for Meghalaya routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Meghalaya)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ml-pcb",
    "state": "Meghalaya",
    "authority": "Meghalaya State Pollution Control Board (MSPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "MSPCB Online Consent",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Meghalaya.",
    "description": "Official Pollution Control Board / Committee portal for Meghalaya. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & MSPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://megspcb.gov.in"
  },
  {
    "id": "mz-fire",
    "state": "Mizoram",
    "authority": "Mizoram Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "FSOnline Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Mizoram.",
    "description": "Official Fire Safety portal for Mizoram. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Mizoram Fire Service Act & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Mizoram Fire Service Act & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://fsonline.mizoram.gov.in",
    "secondaryUrl": "https://fireservice.mizoram.gov.in",
    "secondaryLabel": "Dept Website"
  },
  {
    "id": "mz-env",
    "state": "Mizoram",
    "authority": "SEIAA Mizoram (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Mizoram.",
    "description": "Official Environmental Clearance pathway for Mizoram routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Mizoram)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "mz-pcb",
    "state": "Mizoram",
    "authority": "Mizoram Pollution Control Board (MPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "MPCB Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Mizoram.",
    "description": "Official Pollution Control Board / Committee portal for Mizoram. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & Mizoram PCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://mpcb.mizoram.gov.in"
  },
  {
    "id": "nl-fire",
    "state": "Nagaland",
    "authority": "Nagaland Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "NFES Official Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Nagaland.",
    "description": "Official Fire Safety portal for Nagaland. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Nagaland Fire Service Rules & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Nagaland Fire Service Rules & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://nfes.nagaland.gov.in"
  },
  {
    "id": "nl-env",
    "state": "Nagaland",
    "authority": "SEIAA Nagaland (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Nagaland.",
    "description": "Official Environmental Clearance pathway for Nagaland routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Nagaland)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "nl-pcb",
    "state": "Nagaland",
    "authority": "Nagaland Pollution Control Board (NPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "NPCB Official Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Nagaland.",
    "description": "Official Pollution Control Board / Committee portal for Nagaland. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & NPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://npcb.nagaland.gov.in"
  },
  {
    "id": "od-fire",
    "state": "Odisha",
    "authority": "Odisha Fire & Emergency Service",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "State Fire NOC Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Odisha.",
    "description": "Official Fire Safety portal for Odisha. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Odisha Fire Prevention & Fire Safety Rules 2017 & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Odisha Fire Prevention & Fire Safety Rules 2017 & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://odishafshgscd.gov.in"
  },
  {
    "id": "od-env",
    "state": "Odisha",
    "authority": "SEIAA Odisha (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Odisha.",
    "description": "Official Environmental Clearance pathway for Odisha routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Odisha)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "od-pcb",
    "state": "Odisha",
    "authority": "Odisha State Pollution Control Board (OSPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OSPCB Online Consent (OCMMS)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Odisha.",
    "description": "Official Pollution Control Board / Committee portal for Odisha. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & OSPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://ospcboard.org"
  },
  {
    "id": "pb-fire",
    "state": "Punjab",
    "authority": "Punjab Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Local Govt Fire NOC Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Punjab.",
    "description": "Official Fire Safety portal for Punjab. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Punjab Fire Prevention & Fire Safety Act 2004 & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Punjab Fire Prevention & Fire Safety Act 2004 & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://firenoc.lgpunjab.gov.in"
  },
  {
    "id": "pb-env",
    "state": "Punjab",
    "authority": "SEIAA Punjab (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Punjab.",
    "description": "Official Environmental Clearance pathway for Punjab routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Punjab)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "pb-pcb",
    "state": "Punjab",
    "authority": "Punjab Pollution Control Board (PPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "PPCB Online Consent (OCMMS)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Punjab.",
    "description": "Official Pollution Control Board / Committee portal for Punjab. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & PPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://ppcb.punjab.gov.in"
  },
  {
    "id": "rj-fire",
    "state": "Rajasthan",
    "authority": "Rajasthan Fire Services (LSG via SSO)",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Rajasthan SSO / LSG Module",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Rajasthan.",
    "description": "Official Fire Safety portal for Rajasthan. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Rajasthan Municipal Fire Safety Rules & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Rajasthan Municipal Fire Safety Rules & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://sso.rajasthan.gov.in"
  },
  {
    "id": "rj-env",
    "state": "Rajasthan",
    "authority": "SEIAA Rajasthan (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Rajasthan.",
    "description": "Official Environmental Clearance pathway for Rajasthan routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Rajasthan)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "rj-pcb",
    "state": "Rajasthan",
    "authority": "Rajasthan State Pollution Control Board (RSPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "RSPCB Online Consent Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Rajasthan.",
    "description": "Official Pollution Control Board / Committee portal for Rajasthan. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & RSPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://environment.rajasthan.gov.in"
  },
  {
    "id": "sk-fire",
    "state": "Sikkim",
    "authority": "Sikkim Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Online Fire NOC Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Sikkim.",
    "description": "Official Fire Safety portal for Sikkim. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Sikkim Fire Service Act & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Sikkim Fire Service Act & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://firenoc.sikkim.gov.in",
    "secondaryUrl": "https://sso.sikkim.gov.in",
    "secondaryLabel": "Sikkim SSO"
  },
  {
    "id": "sk-env",
    "state": "Sikkim",
    "authority": "SEIAA Sikkim (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Sikkim.",
    "description": "Official Environmental Clearance pathway for Sikkim routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Sikkim)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "sk-pcb",
    "state": "Sikkim",
    "authority": "State Pollution Control Board, Sikkim",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (skocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Sikkim.",
    "description": "Official Pollution Control Board / Committee portal for Sikkim. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & Sikkim PCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://skocmms.nic.in"
  },
  {
    "id": "tn-fire",
    "state": "Tamil Nadu",
    "authority": "Tamil Nadu Fire & Rescue Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "TNFRS Online Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Tamil Nadu.",
    "description": "Official Fire Safety portal for Tamil Nadu. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Tamil Nadu Fire Service Act & TNCDBR / NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Tamil Nadu Fire Service Act & TNCDBR / NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://tnfrs.tn.gov.in"
  },
  {
    "id": "tn-env",
    "state": "Tamil Nadu",
    "authority": "SEIAA Tamil Nadu (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Tamil Nadu.",
    "description": "Official Environmental Clearance pathway for Tamil Nadu routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 & CRZ (SEIAA Tamil Nadu)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "tn-pcb",
    "state": "Tamil Nadu",
    "authority": "Tamil Nadu Pollution Control Board (TNPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "TNPCB OCMMS Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Tamil Nadu.",
    "description": "Official Pollution Control Board / Committee portal for Tamil Nadu. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & TNPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://tnpcb.gov.in"
  },
  {
    "id": "ts-fire",
    "state": "Telangana",
    "authority": "Telangana State Disaster Response & Fire Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Online Provisional/Final NOC",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Telangana.",
    "description": "Official Fire Safety portal for Telangana. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Telangana Fire Service Act 1999 & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Telangana Fire Service Act 1999 & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://fire.telangana.gov.in"
  },
  {
    "id": "ts-env",
    "state": "Telangana",
    "authority": "SEIAA Telangana (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Telangana.",
    "description": "Official Environmental Clearance pathway for Telangana routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Telangana)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ts-pcb",
    "state": "Telangana",
    "authority": "Telangana Pollution Control Board (TGPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "TGPCB Online Consent (OCMMS)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Telangana.",
    "description": "Official Pollution Control Board / Committee portal for Telangana. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & TGPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://tgpcb.cgg.gov.in"
  },
  {
    "id": "tr-fire",
    "state": "Tripura",
    "authority": "Tripura Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "State Fire Service Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Tripura.",
    "description": "Official Fire Safety portal for Tripura. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Tripura Fire Service Act & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Tripura Fire Service Act & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://fireservice.tripura.gov.in"
  },
  {
    "id": "tr-env",
    "state": "Tripura",
    "authority": "SEIAA Tripura (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Tripura.",
    "description": "Official Environmental Clearance pathway for Tripura routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Tripura)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "tr-pcb",
    "state": "Tripura",
    "authority": "Tripura State Pollution Control Board (TSPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (tpocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Tripura.",
    "description": "Official Pollution Control Board / Committee portal for Tripura. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & TSPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://tspcb.tripura.gov.in",
    "secondaryUrl": "https://tpocmms.nic.in",
    "secondaryLabel": "TPOCMMS Portal"
  },
  {
    "id": "up-fire",
    "state": "Uttar Pradesh",
    "authority": "UP Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Nivesh Mitra Single Window",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Uttar Pradesh.",
    "description": "Official Fire Safety portal for Uttar Pradesh. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with UP Fire Prevention & Fire Safety Act 2005 & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "UP Fire Prevention & Fire Safety Act 2005 & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://niveshmitra.up.gov.in",
    "secondaryUrl": "http://upfireservice.gov.in",
    "secondaryLabel": "UP Fire Dept"
  },
  {
    "id": "up-env",
    "state": "Uttar Pradesh",
    "authority": "SEIAA Uttar Pradesh (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Uttar Pradesh.",
    "description": "Official Environmental Clearance pathway for Uttar Pradesh routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC UP)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "up-pcb",
    "state": "Uttar Pradesh",
    "authority": "Uttar Pradesh Pollution Control Board (UPPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "UPPCB OCMMS Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Uttar Pradesh.",
    "description": "Official Pollution Control Board / Committee portal for Uttar Pradesh. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & UPPCB/CAQM Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://www.uppcb.com"
  },
  {
    "id": "uk-fire",
    "state": "Uttarakhand",
    "authority": "Uttarakhand Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Online Fire NOC Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Uttarakhand.",
    "description": "Official Fire Safety portal for Uttarakhand. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Uttarakhand Fire & Emergency Service Act & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Uttarakhand Fire & Emergency Service Act & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://ukfireservices.com"
  },
  {
    "id": "uk-env",
    "state": "Uttarakhand",
    "authority": "SEIAA Uttarakhand (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Uttarakhand.",
    "description": "Official Environmental Clearance pathway for Uttarakhand routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Uttarakhand)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "uk-pcb",
    "state": "Uttarakhand",
    "authority": "Uttarakhand Pollution Control Board (UKPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (ukocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Uttarakhand.",
    "description": "Official Pollution Control Board / Committee portal for Uttarakhand. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & UKPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://ukpcb.uk.gov.in",
    "secondaryUrl": "https://ukocmms.nic.in",
    "secondaryLabel": "UKOCMMS Portal"
  },
  {
    "id": "wb-fire",
    "state": "West Bengal",
    "authority": "West Bengal Fire & Emergency Services (WBFES)",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "WBFES / Silpa Sathi",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for West Bengal.",
    "description": "Official Fire Safety portal for West Bengal. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with West Bengal Fire Services Act 1950 & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "West Bengal Fire Services Act 1950 & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://www.wbfes.gov.in"
  },
  {
    "id": "wb-env",
    "state": "West Bengal",
    "authority": "SEIAA West Bengal (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for West Bengal.",
    "description": "Official Environmental Clearance pathway for West Bengal routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC West Bengal)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "wb-pcb",
    "state": "West Bengal",
    "authority": "West Bengal Pollution Control Board (WBPCB)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "WBPCB Online Consent Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for West Bengal.",
    "description": "Official Pollution Control Board / Committee portal for West Bengal. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & WBPCB Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://www.wbpcb.gov.in"
  },
  {
    "id": "an-fire",
    "state": "Andaman & Nicobar Islands",
    "authority": "A&N Islands Fire Service",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Online FCC Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Andaman & Nicobar Islands.",
    "description": "Official Fire Safety portal for Andaman & Nicobar Islands. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with A&N Fire Service Rules & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "A&N Fire Service Rules & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://andssw1.and.nic.in:8081/ospfire/"
  },
  {
    "id": "an-env",
    "state": "Andaman & Nicobar Islands",
    "authority": "SEIAA / MoEFCC A&N Islands (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Andaman & Nicobar Islands.",
    "description": "Official Environmental Clearance pathway for Andaman & Nicobar Islands routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 & Island Coastal Regulation Zone (ICRZ)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "an-pcb",
    "state": "Andaman & Nicobar Islands",
    "authority": "A&N Pollution Control Committee (ANPCC)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "ANI e-Seva Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Andaman & Nicobar Islands.",
    "description": "Official Pollution Control Board / Committee portal for Andaman & Nicobar Islands. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & UT PCC Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://anieseva.andamannicobar.gov.in"
  },
  {
    "id": "ch-fire",
    "state": "Chandigarh",
    "authority": "Municipal Corporation Chandigarh (Fire Dept)",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Service Online Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Chandigarh.",
    "description": "Official Fire Safety portal for Chandigarh. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Chandigarh Fire Safety Rules & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Chandigarh Fire Safety Rules & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://serviceonline.gov.in",
    "secondaryUrl": "http://mcchandigarh.gov.in",
    "secondaryLabel": "MC Chandigarh"
  },
  {
    "id": "ch-env",
    "state": "Chandigarh",
    "authority": "SEIAA Chandigarh (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Chandigarh.",
    "description": "Official Environmental Clearance pathway for Chandigarh routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC Chandigarh)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ch-pcb",
    "state": "Chandigarh",
    "authority": "Chandigarh Pollution Control Committee (CPCC)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (chocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Chandigarh.",
    "description": "Official Pollution Control Board / Committee portal for Chandigarh. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & CPCC Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://chocmms.nic.in"
  },
  {
    "id": "dn-fire",
    "state": "Dadra & Nagar Haveli and Daman & Diu",
    "authority": "DNH & DD Fire and Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "FES DDD Official Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Dadra & Nagar Haveli and Daman & Diu.",
    "description": "Official Fire Safety portal for Dadra & Nagar Haveli and Daman & Diu. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with DNH & DD Fire Force Rules & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "DNH & DD Fire Force Rules & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://fes.ddd.gov.in"
  },
  {
    "id": "dn-env",
    "state": "Dadra & Nagar Haveli and Daman & Diu",
    "authority": "SEIAA DNH & DD (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Dadra & Nagar Haveli and Daman & Diu.",
    "description": "Official Environmental Clearance pathway for Dadra & Nagar Haveli and Daman & Diu routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (UT DNH & DD)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "dn-pcb",
    "state": "Dadra & Nagar Haveli and Daman & Diu",
    "authority": "Pollution Control Committee, DD & DNH",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (ddnocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Dadra & Nagar Haveli and Daman & Diu.",
    "description": "Official Pollution Control Board / Committee portal for Dadra & Nagar Haveli and Daman & Diu. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & PCC DD & DNH Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://ddnocmms.nic.in"
  },
  {
    "id": "jk-fire",
    "state": "Jammu & Kashmir",
    "authority": "J&K Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "J&K Single Window System",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Jammu & Kashmir.",
    "description": "Official Fire Safety portal for Jammu & Kashmir. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with J&K Fire Force Act & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "J&K Fire Force Act & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://singlewindow.jk.gov.in",
    "secondaryUrl": "https://www.fireandemergencyjk.co.in",
    "secondaryLabel": "Dept Info"
  },
  {
    "id": "jk-env",
    "state": "Jammu & Kashmir",
    "authority": "SEIAA Jammu & Kashmir (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Jammu & Kashmir.",
    "description": "Official Environmental Clearance pathway for Jammu & Kashmir routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (SEIAA/SEAC J&K)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "jk-pcb",
    "state": "Jammu & Kashmir",
    "authority": "J&K Pollution Control Committee (JKPCC)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (jkocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Jammu & Kashmir.",
    "description": "Official Pollution Control Board / Committee portal for Jammu & Kashmir. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & JKPCC Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://jkocmms.nic.in"
  },
  {
    "id": "la-fire",
    "state": "Ladakh",
    "authority": "Ladakh Fire & Emergency Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "NSWS / UT Online Services",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Ladakh.",
    "description": "Official Fire Safety portal for Ladakh. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with UT Ladakh Fire Safety Guidelines & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "UT Ladakh Fire Safety Guidelines & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://www.nsws.gov.in"
  },
  {
    "id": "la-env",
    "state": "Ladakh",
    "authority": "UT Ladakh / MoEFCC (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Ladakh.",
    "description": "Official Environmental Clearance pathway for Ladakh routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 (High-altitude UT Ladakh norms)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "la-pcb",
    "state": "Ladakh",
    "authority": "Ladakh Pollution Control Committee (LPCC)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "UT Administration Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Ladakh.",
    "description": "Official Pollution Control Board / Committee portal for Ladakh. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & LPCC Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://ladakh.gov.in"
  },
  {
    "id": "ld-fire",
    "state": "Lakshadweep",
    "authority": "Lakshadweep Fire & Police Services",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "UT Administration Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Lakshadweep.",
    "description": "Official Fire Safety portal for Lakshadweep. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with UT Lakshadweep Fire Safety Guidelines & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "UT Lakshadweep Fire Safety Guidelines & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://lakshadweep.gov.in"
  },
  {
    "id": "ld-env",
    "state": "Lakshadweep",
    "authority": "UT Lakshadweep / MoEFCC (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Lakshadweep.",
    "description": "Official Environmental Clearance pathway for Lakshadweep routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 & Island Coastal Regulation Zone (ICRZ)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ld-pcb",
    "state": "Lakshadweep",
    "authority": "Lakshadweep Pollution Control Committee (LPCC)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "LPCC / CPCB UCAMS Portal",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Lakshadweep.",
    "description": "Official Pollution Control Board / Committee portal for Lakshadweep. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & UT LPCC Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://lpcc.utl.gov.in"
  },
  {
    "id": "py-fire",
    "state": "Puducherry",
    "authority": "Puducherry Fire Service Department",
    "department": "fire",
    "categoryHint": "Provisional & Final Fire NOC",
    "portalMode": "Fire Dept / EoDB Portal",
    "summary": "Online Fire NOC applications, inspections, and safety renewals for Puducherry.",
    "description": "Official Fire Safety portal for Puducherry. Handles Provisional NOC before construction, Final Fire Safety Certificate / NOC before occupancy, fire system inspections, and periodic renewals aligned with Puducherry Fire Service Rules & NBC Part 4.",
    "keyServices": [
      "Provisional Fire NOC (plan scrutiny)",
      "Final Fire Safety Certificate / Occupancy NOC",
      "Periodic Fire NOC renewal & compliance audit",
      "High-rise, hospital, school & commercial safety inspection"
    ],
    "applicableNorms": [
      "Puducherry Fire Service Rules & NBC Part 4",
      "Setbacks, access road width (≥6m for high-rise), staircases & exit widths",
      "Hydrant, wet/dry riser, sprinkler, fire alarm & underground/overhead water tank norms"
    ],
    "filingProcess": [
      "Register on the official portal and select building occupancy & height category",
      "Upload scaled architectural/firefighting drawings and licensed engineer declaration",
      "Pay statutory inspection fee and schedule site verification",
      "Address any inspection observations and download signed Fire NOC"
    ],
    "requiredDocuments": [
      "Approved building layout & floor plans with exits/staircase widths",
      "Firefighting system schematic (hydrants, sprinklers, alarms, tanks)",
      "Ownership / lease deed & structural stability certificate",
      "Lift, DG set & electrical safety approvals (where applicable)"
    ],
    "renewalCycle": "Typically valid 1–5 years depending on building occupancy; confirm exact cycle on the state portal before renewal.",
    "url": "https://fire.py.gov.in",
    "secondaryUrl": "https://eodb.py.gov.in",
    "secondaryLabel": "EoDB Portal"
  },
  {
    "id": "py-env",
    "state": "Puducherry",
    "authority": "SEIAA Puducherry (via PARIVESH)",
    "department": "environment",
    "categoryHint": "SEIAA / Category B EC",
    "portalMode": "PARIVESH Single Window",
    "summary": "Environmental Clearance (EC), ToR screening, and compliance filing for Puducherry.",
    "description": "Official Environmental Clearance pathway for Puducherry routed through MoEFCC PARIVESH. Covers Category A (central MoEFCC) and Category B1/B2 (State SEIAA/SEAC) project screening, EIA/EMP appraisal, EC amendments, and six-monthly compliance reports.",
    "keyServices": [
      "Terms of Reference (ToR) & Category B1/B2 screening",
      "Prior Environmental Clearance (EC) application & appraisal",
      "EC extension, transfer, and amendment filings",
      "Six-monthly post-EC compliance reporting"
    ],
    "applicableNorms": [
      "EIA Notification 2006 & CRZ (SEIAA Puducherry)",
      "Built-up area thresholds (e.g., ≥20,000 sq.m construction projects under Item 8a)",
      "Green belt coverage, rainwater harvesting, STP, solid waste & energy conservation EMP"
    ],
    "filingProcess": [
      "Verify whether project falls under Category A, B1, or B2 under EIA Schedule",
      "Create project profile on PARIVESH and submit Form 1 / Form 1A / Conceptual Plan",
      "Complete SEAC/EAC appraisal (plus EIA & Public Hearing if Category A/B1)",
      "Obtain EC grant letter and file six-monthly compliance updates"
    ],
    "requiredDocuments": [
      "Form 1, Form 1A, and Conceptual Plan / Pre-Feasibility Report",
      "Site layout with green belt area, parking, STP & rainwater harvesting details",
      "Water balance, solid waste management & energy/solar plan",
      "Land ownership proof, KML boundary file & accredited EIA report (if B1/A)"
    ],
    "renewalCycle": "EC validity varies by sector (commonly 7–10 years); submit six-monthly compliance reports on PARIVESH.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "py-pcb",
    "state": "Puducherry",
    "authority": "Puducherry Pollution Control Committee (PPCC)",
    "department": "pcb",
    "categoryHint": "CTE / CTO · Consent & Waste",
    "portalMode": "OCMMS (ponocmms.nic.in)",
    "summary": "CTE/CTO consents, effluent & stack limits, and waste authorizations for Puducherry.",
    "description": "Official Pollution Control Board / Committee portal for Puducherry. Issues Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), Red/Orange/Green/White industry classification checks, and hazardous/bio-medical/e-waste authorizations.",
    "keyServices": [
      "Consent to Establish (CTE / CFE) before construction",
      "Consent to Operate (CTO / CFO) & periodic renewals",
      "Hazardous, Bio-Medical, E-Waste & Plastic Waste authorizations",
      "Online effluent/emission monitoring & annual environmental statements"
    ],
    "applicableNorms": [
      "Water Act 1974, Air Act 1981 & PPCC Norms",
      "CPCB Red / Orange / Green / White pollution index categorization",
      "Effluent discharge (pH, BOD, COD, TSS, O&G), stack PM/SO2/NOx & ambient noise limits"
    ],
    "filingProcess": [
      "Identify project category (Red, Orange, Green, or White) and capital investment slab",
      "Submit CTE online with manufacturing process, water/waste balance & ETP/STP design",
      "Install pollution control equipment before commissioning",
      "Apply for CTO with lab test reports and maintain Form-V annual statements"
    ],
    "requiredDocuments": [
      "Site plan, land documents & CA-certified capital investment certificate",
      "Process flow chart, raw material list & daily water/wastewater balance",
      "ETP / STP / APCD (air pollution control device) technical design & stack height",
      "Hazardous/solid waste storage & authorized recycler agreement (if applicable)"
    ],
    "renewalCycle": "CTO validity commonly depends on category (e.g., Red 5 yrs, Orange 10 yrs, Green 15 yrs; White exempted/intimation).",
    "url": "https://ponocmms.nic.in"
  }
];
