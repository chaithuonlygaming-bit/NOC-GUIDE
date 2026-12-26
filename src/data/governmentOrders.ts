export interface GovtOrderRepository {
  id: string;
  name: string;
  description: string;
  url: string;
}

export interface GovtOrderEntry {
  id: string;
  department: 'fire' | 'environment' | 'pcb';
  scope: 'Central' | 'State';
  state: string;
  orderType: 'Act' | 'Rules' | 'Notification' | 'Amendment' | 'Standard / Code' | 'Government Order';
  reference: string;
  year: string;
  title: string;
  authority: string;
  summary: string;
  details: string;
  keyProvisions: string[];
  applicability: string;
  url: string;
}

// Synced directly from backend/data/governmentOrders.json (Central Acts/Rules + All 36 States & UTs × 3 Departments)
export const GOVT_ORDER_REPOSITORIES: GovtOrderRepository[] = [
  {
    "id": "repo-egazette",
    "name": "e-Gazette of India",
    "description": "Official digitally signed Acts, Notifications, S.O. & G.S.R. Government Orders.",
    "url": "https://egazette.gov.in"
  },
  {
    "id": "repo-indiacode",
    "name": "India Code Repository",
    "description": "Official central and state Acts, amendments, and statutory rules.",
    "url": "https://www.indiacode.nic.in"
  },
  {
    "id": "repo-moef",
    "name": "MoEFCC Notifications",
    "description": "Environment Clearance orders, EIA amendments, CRZ & Waste Rules.",
    "url": "https://moef.gov.in"
  },
  {
    "id": "repo-cpcb",
    "name": "CPCB Orders & Standards",
    "description": "Pollution Control Board directions, industry categorization & EPR rules.",
    "url": "https://cpcb.gov.in"
  },
  {
    "id": "repo-dgfs",
    "name": "DG Fire Services (MHA)",
    "description": "National fire service advisories, guidelines & model fire legislation.",
    "url": "https://dgfscdhg.gov.in"
  },
  {
    "id": "repo-bis",
    "name": "BIS / NBC Standards",
    "description": "National Building Code Part 4 (Fire & Life Safety) and IS codes.",
    "url": "https://www.bis.gov.in"
  }
];

export const GOVT_ORDERS: GovtOrderEntry[] = [
  {
    "id": "fire-nbc-2016",
    "department": "fire",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Standard / Code",
    "reference": "NBC 2016 · Part 4",
    "year": "2016",
    "title": "National Building Code of India — Part 4: Fire and Life Safety",
    "authority": "Bureau of Indian Standards (BIS)",
    "summary": "Primary national fire safety code governing building occupancy groups, exits, staircases, setbacks, hydrants, sprinklers, and alarms.",
    "details": "Defines fire prevention, life safety, and fire protection requirements for Occupancy Groups A through I (Residential, Educational, Institutional, Assembly, Business, Mercantile, Industrial, Storage, and Hazardous). Adopted legally through respective State Building Bye-laws and Fire Acts for Provisional and Final Fire NOC approvals.",
    "keyProvisions": [
      "Occupancy-based exit widths, travel distances, and staircase pressurization norms",
      "Fire resistance ratings, compartmentation, and refuge area rules for high-rise buildings",
      "Minimum requirements for wet risers, hydrants, automatic sprinklers, alarms, and fire water tanks"
    ],
    "applicability": "All commercial, residential high-rise, institutional, assembly, hospital, school, and industrial buildings.",
    "url": "https://www.bis.gov.in"
  },
  {
    "id": "fire-model-bill",
    "department": "fire",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Notification",
    "reference": "DGFSCDHG Model Advisory",
    "year": "Ongoing",
    "title": "Model Fire & Emergency Services Bill & MHA Safety Advisories",
    "authority": "DG Fire Services, Civil Defence & Home Guards (MHA)",
    "summary": "Central framework and advisories circulated to states for uniform Fire NOC inspections, audits, and emergency preparedness.",
    "details": "Because Fire Service is a state subject under the Constitution of India, the Ministry of Home Affairs via DGFSCDHG circulates model legislation and safety advisories (including hospital, school, high-rise, and coaching-centre fire audits) to harmonize Fire NOC certification across Indian states and UTs.",
    "keyProvisions": [
      "Standard framework for state fire service authorities and Fire Prevention Wings",
      "Mandatory periodic fire safety audits and renewal of Fire Safety Certificates",
      "Training, equipment modernization, and public emergency response guidelines"
    ],
    "applicability": "State Fire Services, Municipal Corporations, Hospitals, Schools, and High-Rise Building Owners.",
    "url": "https://dgfscdhg.gov.in"
  },
  {
    "id": "fire-factories-sec38",
    "department": "fire",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Act",
    "reference": "Factories Act, 1948 · Sec. 38",
    "year": "1948",
    "title": "Factories Act, 1948 — Section 38 (Precautions in Case of Fire)",
    "authority": "Ministry of Labour & Employment / State Directorates of Factories",
    "summary": "Statutory mandate requiring safe means of escape, warning alarms, free passageways, and firefighting appliances in factories.",
    "details": "Requires every factory in India to adopt all practicable measures to prevent outbreaks of fire and spread of smoke, provide unobstructed clearly marked exits, maintain effective warning systems, and ensure workers are familiar with evacuation drills. Enforced alongside State Factory Rules.",
    "keyProvisions": [
      "Safe, unobstructed means of escape for every worker with doors opening outward",
      "Clearly audible fire alarm signals and marked emergency exit signage",
      "Worker training in firefighting equipment operation and periodic mock drills"
    ],
    "applicability": "All registered factories and manufacturing units across India.",
    "url": "https://www.indiacode.nic.in"
  },
  {
    "id": "env-epa-1986",
    "department": "environment",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Act",
    "reference": "Act No. 29 of 1986",
    "year": "1986",
    "title": "Environment (Protection) Act, 1986 (EPA)",
    "authority": "MoEFCC, Government of India",
    "summary": "Umbrella central law authorizing EIA Notification, CRZ norms, Waste Rules, and national emission/effluent limits.",
    "details": "Enacted under Article 253 of the Constitution of India to protect and improve the environment. Empowers the Central Government under Section 3 to restrict areas, set environmental quality standards, issue binding directions, and notify sectoral clearance and waste management rules.",
    "keyProvisions": [
      "Statutory foundation for EIA 2006, CRZ 2019, and all major Waste Management Rules",
      "Empowers central authorities to issue closure/stoppage directions (Section 5)",
      "Establishes nationwide standards for effluent discharge and air emissions"
    ],
    "applicability": "All industries, infrastructure projects, urban developments, and regulated activities across India.",
    "url": "https://www.indiacode.nic.in"
  },
  {
    "id": "env-eia-2006",
    "department": "environment",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Notification",
    "reference": "S.O. 1533(E) · EIA 2006",
    "year": "2006",
    "title": "Environment Impact Assessment (EIA) Notification, 2006 (as amended)",
    "authority": "MoEFCC / SEIAA / PARIVESH",
    "summary": "Mandates prior Environmental Clearance (EC) for Category A and B projects listed in its Schedule.",
    "details": "Issued under Section 3 of EPA 1986. Classifies projects into Category A (appraised centrally by EAC/MoEFCC) and Category B1/B2 (appraised at state level by SEAC/SEIAA). Covers screening, scoping (ToR), public consultation, appraisal, EC grant, and six-monthly post-EC compliance via PARIVESH.",
    "keyProvisions": [
      "Prior EC mandatory before construction/expansion for scheduled projects (e.g., ≥20,000 sq.m under Item 8a)",
      "Four-stage process: Screening, Scoping (ToR), Public Consultation, and Appraisal",
      "Six-monthly post-EC compliance report submission on the PARIVESH portal"
    ],
    "applicability": "Industrial, mining, thermal/energy, infrastructure, and large building/township projects.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "env-crz-2019",
    "department": "environment",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Notification",
    "reference": "G.S.R. 37(E) · CRZ 2019",
    "year": "2019",
    "title": "Coastal Regulation Zone (CRZ) Notification, 2019",
    "authority": "MoEFCC / State Coastal Zone Management Authorities (SCZMA)",
    "summary": "Regulates construction, tourism, ports, and industrial activity along India's coastal stretches.",
    "details": "Supersedes CRZ 2011 under Section 3 of EPA 1986. Classifies coastal areas into CRZ-I (ecologically sensitive & intertidal), CRZ-II (developed urban shoreline), CRZ-III (rural coastal zones), and CRZ-IV (water areas), balancing marine conservation with coastal livelihoods.",
    "keyProvisions": [
      "Clear demarcation of No Development Zones (NDZ) and Hazard Lines",
      "Streamlined CRZ clearance procedures through SCZMA and PARIVESH",
      "Protection of mangroves, coral reefs, turtle nesting sites, and coastal ecosystems"
    ],
    "applicability": "All projects located within regulated coastal stretches in coastal states and UTs.",
    "url": "https://moef.gov.in"
  },
  {
    "id": "env-forest-2023",
    "department": "environment",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Amendment",
    "reference": "Act No. 15 of 2023",
    "year": "2023",
    "title": "Forest (Conservation) Amendment Act, 2023 (Van Sanrakshan Evam Samvardhan Adhiniyam)",
    "authority": "MoEFCC, Government of India",
    "summary": "Amends Forest (Conservation) Act 1980 clarifying applicability, carbon sink goals, and strategic exemptions.",
    "details": "Published in the Gazette of India (Extraordinary) on 4 August 2023. Updates scope to focus on climate/Net-Zero targets, clarifies recorded forest land applicability, permits specific linear/strategic security projects, and governs Forest Clearance (FC) filings via PARIVESH.",
    "keyProvisions": [
      "Clarifies forest land applicability categories post-1980",
      "Supports compensatory afforestation, eco-tourism, and Net-Zero carbon sink expansion",
      "Defines targeted exemptions for border security and essential linear utilities"
    ],
    "applicability": "Infrastructure, mining, energy, and development projects affecting forest land.",
    "url": "https://egazette.gov.in"
  },
  {
    "id": "env-ep-rules-1986",
    "department": "environment",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Rules",
    "reference": "E(P) Rules, 1986 · Sch. I–VI",
    "year": "1986",
    "title": "Environment (Protection) Rules, 1986 (Effluent & Emission Schedules)",
    "authority": "MoEFCC / CPCB",
    "summary": "Sets sector-specific discharge limits, general effluent standards (Schedule VI), and Form-V environmental statements.",
    "details": "Provides the technical enforcement standards under EPA 1986, including industry-specific effluent/emission standards (Schedule I), general discharge standards (Schedule VI), ambient noise/DG norms, and mandatory annual Environmental Statement (Form-V) filing.",
    "keyProvisions": [
      "General standards for discharge into inland surface water, public sewers, and land",
      "Mandatory annual Environmental Statement (Form-V) for regulated units",
      "Procedure for sampling, analysis, and statutory notices for non-compliance"
    ],
    "applicability": "All regulated industrial, manufacturing, utility, and commercial STP/ETP operators.",
    "url": "https://cpcb.gov.in"
  },
  {
    "id": "env-jan-vishwas-2023",
    "department": "environment",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Amendment",
    "reference": "Act No. 18 of 2023",
    "year": "2023",
    "title": "Jan Vishwas (Amendment of Provisions) Act, 2023",
    "authority": "Ministry of Law & Justice / MoEFCC",
    "summary": "Decriminalizes minor procedural environmental defaults, shifting toward adjudicated monetary penalties.",
    "details": "Published in the Gazette of India on 11 August 2023. Rationalizes minor offenses across 42 Central Acts including the EPA 1986 and Air Act 1981 to promote ease of doing business while strengthening environmental penalty enforcement.",
    "keyProvisions": [
      "Replaces imprisonment for specified minor/procedural defaults with monetary penalties",
      "Introduces Adjudicating Officers for faster environmental penalty disposal",
      "Links penalty proceeds toward environmental protection and remediation funds"
    ],
    "applicability": "Industries, commercial entities, and project proponents governed by EPA/Air Act.",
    "url": "https://egazette.gov.in"
  },
  {
    "id": "env-wildlife-1972",
    "department": "environment",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Act",
    "reference": "Act No. 53 of 1972",
    "year": "1972",
    "title": "Wild Life (Protection) Act, 1972 — Eco-Sensitive Zones & Wildlife Clearance",
    "authority": "MoEFCC / National Board for Wild Life (NBWL)",
    "summary": "Governs projects inside or near National Parks, Sanctuaries, and notified Eco-Sensitive Zones (ESZ).",
    "details": "Requires prior NBWL / Standing Committee wildlife clearance for scheduled development projects falling within protected areas or applicable Eco-Sensitive Zone buffers, submitted online via PARIVESH.",
    "keyProvisions": [
      "Prior Wildlife Clearance via PARIVESH for projects in/near protected areas",
      "Strict prohibition/regulation of polluting activities inside Eco-Sensitive Zones",
      "Conservation plan obligations where wildlife corridors are affected"
    ],
    "applicability": "Infrastructure, industrial, and real estate projects near National Parks or Sanctuaries.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "pcb-water-1974",
    "department": "pcb",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Act",
    "reference": "Act No. 6 of 1974",
    "year": "1974",
    "title": "Water (Prevention and Control of Pollution) Act, 1974",
    "authority": "CPCB & State Pollution Control Boards (SPCBs/PCCs)",
    "summary": "Core statute establishing CPCB/SPCBs and mandating Consent to Establish (CTE) & Operate (CTO) for water discharge.",
    "details": "Provides the statutory mandate for preventing and controlling water pollution, establishing CPCB and State PCBs/PCCs, prescribing effluent standards (pH, BOD, COD, TSS, O&G), and requiring prior consent before setting up or operating polluting outlets.",
    "keyProvisions": [
      "Establishes CPCB and State PCBs / UT PCCs",
      "Mandatory prior Consent to Establish (CTE) and Consent to Operate (CTO)",
      "Empowers boards to sample effluents, inspect plants, and order closure/power disconnection"
    ],
    "applicability": "All industries, hotels, hospitals, housing complexes (with STP), and commercial units discharging wastewater.",
    "url": "https://cpcb.gov.in"
  },
  {
    "id": "pcb-water-amend-2024",
    "department": "pcb",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Amendment",
    "reference": "Act No. 5 of 2024",
    "year": "2024",
    "title": "Water (Prevention and Control of Pollution) Amendment Act, 2024",
    "authority": "MoEFCC / CPCB / SPCBs",
    "summary": "Decriminalizes minor Water Act defaults and enables streamlined consent exemptions for low-pollution categories.",
    "details": "Published in the Gazette of India on 15 February 2024. Replaces imprisonment for certain technical/minor violations with substantial monetary penalties, strengthens central guidelines for SPCB chairman appointments, and streamlines consent processes for non-polluting industries.",
    "keyProvisions": [
      "Shifts minor/technical non-compliance from criminal jail terms to monetary penalties",
      "Enables central notification of exempt categories (such as White category) from prior CTE/CTO",
      "Establishes adjudicating mechanism for environmental penalty collection"
    ],
    "applicability": "Industries, commercial establishments, and SPCBs in adopting states and UTs.",
    "url": "https://egazette.gov.in"
  },
  {
    "id": "pcb-air-1981",
    "department": "pcb",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Act",
    "reference": "Act No. 14 of 1981",
    "year": "1981",
    "title": "Air (Prevention and Control of Pollution) Act, 1981",
    "authority": "CPCB & State Pollution Control Boards (SPCBs/PCCs)",
    "summary": "Regulates air quality, stack emissions (PM, SO2, NOx), DG sets, and mandates Air CTE/CTO consent.",
    "details": "Empowers CPCB and SPCBs/PCCs to declare air pollution control areas, set ambient air quality and stack emission limits, mandate Air Pollution Control Devices (APCDs), and issue combined Water + Air consents.",
    "keyProvisions": [
      "Mandatory prior Air Consent to Establish & Operate in air pollution control areas",
      "Stack height, emission limits (PM, SO2, NOx), and DG set acoustic/emission compliance",
      "Authority to inspect emissions and direct installation of APCDs"
    ],
    "applicability": "Industries, boilers, DG set operators, furnaces, construction sites, and commercial plants.",
    "url": "https://cpcb.gov.in"
  },
  {
    "id": "pcb-hw-2016",
    "department": "pcb",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Rules",
    "reference": "Hazardous Waste Rules, 2016",
    "year": "2016",
    "title": "Hazardous and Other Wastes (Management & Transboundary Movement) Rules, 2016",
    "authority": "MoEFCC / CPCB / SPCBs",
    "summary": "Regulates generation, storage, manifest tracking, recycling, and TSDF disposal of hazardous industrial waste.",
    "details": "Requires facilities generating hazardous waste (used oil, ETP sludge, solvents, chemical residues, batteries/filters) to obtain SPCB/PCC authorization, maintain secure storage, use Form-10 manifests, and send waste only to authorized recyclers or TSDFs.",
    "keyProvisions": [
      "Mandatory SPCB Authorization for hazardous waste generation/storage/handling",
      "Form-10 manifest tracking and Form-4 annual return submission",
      "Time-bound safe storage limits and authorized TSDF/recycler tie-ups"
    ],
    "applicability": "Manufacturing, chemical, pharma, auto service, plating, printing, and industrial plants.",
    "url": "https://cpcb.gov.in"
  },
  {
    "id": "pcb-ewaste-2022",
    "department": "pcb",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Rules",
    "reference": "E-Waste (Management) Rules, 2022",
    "year": "2022",
    "title": "E-Waste (Management) Rules, 2022 (EPR Framework)",
    "authority": "CPCB / SPCBs",
    "summary": "Establishes centralized online EPR registration, recycling targets, and safe disposal for electrical/electronic waste.",
    "details": "Covers manufacturers, producers, refurbishers, and recyclers of notified electrical and electronic equipment (including solar PV panels/modules). Shifts compliance to a digital Extended Producer Responsibility (EPR) certificate framework managed by CPCB.",
    "keyProvisions": [
      "Mandatory CPCB EPR Portal registration for producers, manufacturers & recyclers",
      "Annual e-waste recycling targets fulfilled through verified EPR certificates",
      "RoHS (reduction of hazardous substances) compliance and proper bulk consumer disposal"
    ],
    "applicability": "Electronics/solar producers, importers, refurbishers, recyclers, and bulk consumers.",
    "url": "https://cpcb.gov.in"
  },
  {
    "id": "pcb-battery-2022",
    "department": "pcb",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Rules",
    "reference": "Battery Waste Rules, 2022",
    "year": "2022",
    "title": "Battery Waste Management Rules, 2022",
    "authority": "CPCB / SPCBs",
    "summary": "Applies EPR obligations across all battery chemistries including EV, industrial, automotive, and portable batteries.",
    "details": "Requires battery producers, importers, and recyclers to register on the centralized CPCB Battery EPR portal, recover specified percentages of key materials (lithium, lead, cobalt, nickel), and file annual returns online.",
    "keyProvisions": [
      "Covers Li-ion, Lead-acid, Nickel-metal hydride, and all portable/EV/industrial batteries",
      "Centralized online EPR registration and tradable recycling certificates",
      "Prohibits landfilling or incineration of waste batteries"
    ],
    "applicability": "Battery/EV manufacturers, importers, fleet operators, recyclers, and refurbishers.",
    "url": "https://cpcb.gov.in"
  },
  {
    "id": "pcb-plastic-2016",
    "department": "pcb",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Rules",
    "reference": "PWM Rules, 2016 (amended)",
    "year": "2016",
    "title": "Plastic Waste Management Rules, 2016 & EPR / Single-Use Plastic Amendments",
    "authority": "MoEFCC / CPCB / SPCBs",
    "summary": "Bans identified single-use plastics and mandates EPR registration for plastic packaging producers, importers & brand owners.",
    "details": "Enforces minimum thickness norms, bans notified single-use plastic items, and requires PIBOs (Producers, Importers & Brand Owners) and Plastic Waste Processors to register on CPCB's centralized EPR portal and meet annual recycling/reuse targets.",
    "keyProvisions": [
      "Ban on identified single-use plastic items and strict carry-bag thickness norms",
      "Mandatory EPR portal registration & annual filing for PIBOs and recyclers",
      "Categorization across rigid, flexible, multilayered, and compostable plastics"
    ],
    "applicability": "Packaging producers, importers, brand owners, recyclers, and urban local bodies.",
    "url": "https://cpcb.gov.in"
  },
  {
    "id": "pcb-bmw-2016",
    "department": "pcb",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Rules",
    "reference": "G.S.R. 343(E) · BMW 2016",
    "year": "2016",
    "title": "Bio-Medical Waste Management Rules, 2016",
    "authority": "MoEFCC / CPCB / SPCBs",
    "summary": "Mandates color-coded segregation, barcode tracking, authorization, and CBWTF tie-ups for healthcare waste.",
    "details": "Notified on 28 March 2016 superseding the 1998 Rules. Extends coverage to hospitals, clinics, diagnostic labs, blood banks, dental clinics, and veterinary facilities, enforcing pre-treatment and authorized Common Bio-Medical Waste Treatment Facility (CBWTF) disposal.",
    "keyProvisions": [
      "Four-color segregation (Yellow, Red, White, Blue) at point of generation",
      "Mandatory SPCB Authorization and barcode-enabled CBWTF handover tracking",
      "Annual report filing and healthcare staff safety/immunization norms"
    ],
    "applicability": "All hospitals, nursing homes, clinics, pathology labs, blood banks, and veterinary units.",
    "url": "https://cpcb.gov.in"
  },
  {
    "id": "pcb-swm-2016",
    "department": "pcb",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Rules",
    "reference": "S.O. 1357(E) · SWM 2016",
    "year": "2016",
    "title": "Solid Waste Management Rules, 2016",
    "authority": "MoEFCC / CPCB / Local Bodies",
    "summary": "Mandates source segregation (wet, dry, domestic hazardous) and on-site composting for bulk waste generators.",
    "details": "Notified on 8 April 2016 extending beyond municipalities to townships, SEZs, industrial estates, hotels, and large residential complexes. Bulk waste generators must segregate waste at source and process biodegradable waste on-site or through approved facilities.",
    "keyProvisions": [
      "Mandatory 3-stream source segregation: Wet (biodegradable), Dry, Domestic Hazardous",
      "On-site composting/processing obligations for Bulk Waste Generators",
      "Ban on open burning, littering, and unsegregated dumping of solid waste"
    ],
    "applicability": "Municipal bodies, gated communities, hotels, malls, campuses, and industrial townships.",
    "url": "https://cpcb.gov.in"
  },
  {
    "id": "pcb-noise-2000",
    "department": "pcb",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Rules",
    "reference": "S.O. 123(E) · Noise 2000",
    "year": "2000",
    "title": "Noise Pollution (Regulation and Control) Rules, 2000",
    "authority": "MoEFCC / CPCB / State Authorities",
    "summary": "Sets day/night dB(A) ambient noise limits across Industrial, Commercial, Residential, and Silence Zones.",
    "details": "Notified on 14 February 2000 under EPA 1986. Establishes enforceable daytime (6 AM–10 PM) and nighttime (10 PM–6 AM) sound limits, restricts loudspeaker/PA use at night, and protects Silence Zones (100m around hospitals, courts, and educational institutions).",
    "keyProvisions": [
      "Ambient dB(A) Leq limits: Industrial 75/70, Commercial 65/55, Residential 55/45, Silence 50/40",
      "Nighttime restrictions on loudspeakers, horns, and loud construction/DG noise",
      "Enforced jointly by Police, District Magistrates, and SPCBs"
    ],
    "applicability": "Industrial units, DG set users, commercial venues, events, and urban developments.",
    "url": "https://egazette.gov.in"
  },
  {
    "id": "pcb-categorization",
    "department": "pcb",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Notification",
    "reference": "CPCB Directions (PI Score)",
    "year": "Ongoing",
    "title": "CPCB Industry Categorization Order (Red, Orange, Green, White)",
    "authority": "Central Pollution Control Board (CPCB)",
    "summary": "Pollution Index (0–100) scoring system determining CTE/CTO requirements, inspection frequency, and consent validity.",
    "details": "Classifies industrial sectors strictly by Pollution Index (PI) based on air emissions, water effluents, and hazardous waste generated. Used nationwide by SPCBs and PCCs to decide consent fees, siting criteria, validity periods (typically Red 5 yrs, Orange 10 yrs, Green 15 yrs), and White category exemptions.",
    "keyProvisions": [
      "Red (PI ≥ 60), Orange (41–59), Green (21–40), and White (≤ 20 non-polluting) slabs",
      "Red category units are prohibited in notified ecologically fragile/protected areas",
      "White category units are generally exempt from prior CTE/CTO (simple intimation applies)"
    ],
    "applicability": "All new, expanding, or existing industrial and manufacturing sectors across India.",
    "url": "https://cpcb.gov.in"
  },
  {
    "id": "fire-petroleum-electrical",
    "department": "fire",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Rules",
    "reference": "CEA 2023 & Petroleum Rules 2002",
    "year": "2023",
    "title": "Central Electricity Authority Safety Regulations & Petroleum/PESO Fire Norms",
    "authority": "CEA / PESO (Ministry of Power & DPIIT)",
    "summary": "Fire safety orders for electrical substations, transformers, DG sets, fuel storage, and pressurized gas cylinders.",
    "details": "Supplement NBC Part 4 for industrial and commercial facilities storing diesel/petroleum, LPG/CNG, or operating high-voltage transformers and switchgear. Requires earthing, fire separation walls, flameproof fittings, and statutory approvals where thresholds apply.",
    "keyProvisions": [
      "Fire barrier/separation norms for transformers, switchgear rooms, and DG enclosures",
      "PESO licensing thresholds for petroleum/diesel storage and gas cylinder banks",
      "Periodic electrical safety inspection and lightning protection compliance"
    ],
    "applicability": "Industrial plants, fuel depots, hospitals, data centres, malls, and commercial high-rises.",
    "url": "https://egazette.gov.in"
  },
  {
    "id": "pcb-cd-waste-2016",
    "department": "pcb",
    "scope": "Central",
    "state": "India (National Baseline)",
    "orderType": "Rules",
    "reference": "G.S.R. 317(E) · C&D Rules 2016",
    "year": "2016",
    "title": "Construction and Demolition (C&D) Waste Management Rules, 2016",
    "authority": "MoEFCC / CPCB / SPCBs / Local Bodies",
    "summary": "Mandates segregation, dust control, and approved disposal/recycling for construction and demolition debris.",
    "details": "Notified under EPA 1986 requiring generators producing ≥20 tonnes/day (or ≥300 tonnes/project per month) to submit a waste management plan and obtain local body clearance, preventing illegal dumping and reducing PM10/PM2.5 dust emissions.",
    "keyProvisions": [
      "Segregation of concrete, soil, steel, wood, plastics, bricks, and mortar on-site",
      "Mandatory waste management plan for large builders and bulk generators",
      "Dust suppression, covered transport, and handover to authorized C&D recyclers"
    ],
    "applicability": "Builders, contractors, infrastructure developers, and demolition projects.",
    "url": "https://cpcb.gov.in"
  },
  {
    "id": "fire-ap-act-1999",
    "department": "fire",
    "scope": "State",
    "state": "Andhra Pradesh",
    "orderType": "Act",
    "reference": "AP Fire Service Act, 1999",
    "year": "1999",
    "title": "Andhra Pradesh Fire Service Act, 1999 & NOC Orders",
    "authority": "AP State Disaster Response & Fire Services",
    "summary": "Governs building plan Fire NOC, occupancy clearances, and fire safety audits in Andhra Pradesh.",
    "details": "Mandates online scrutiny and field inspection of fire safety infrastructure before issuing Provisional and Occupancy No Objection Certificates for specified height and occupancy categories in Andhra Pradesh.",
    "keyProvisions": [
      "Provisional and Final Fire NOC linked with AP building approval workflows",
      "Compliance verification against NBC Part 4 exits, setbacks, risers, and detection systems",
      "Inspection powers and statutory renewal timelines for commercial and public buildings"
    ],
    "applicability": "High-rise, assembly, hospital, educational, and commercial buildings in Andhra Pradesh.",
    "url": "https://fire.ap.gov.in"
  },
  {
    "id": "ap-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Andhra Pradesh",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "Andhra Pradesh Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "SEIAA Andhra Pradesh (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Andhra Pradesh.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for Andhra Pradesh via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Andhra Pradesh)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Andhra Pradesh.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ap-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Andhra Pradesh",
    "orderType": "Government Order",
    "reference": "Andhra Pradesh SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Andhra Pradesh Pollution Control Board (APPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Andhra Pradesh Pollution Control Board (APPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Andhra Pradesh.",
    "details": "Administers statutory pollution control orders for Andhra Pradesh under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via APPCB Online Consent (OCMMS). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & APPCB Consent Rules",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Andhra Pradesh.",
    "url": "https://pcb.ap.gov.in"
  },
  {
    "id": "ar-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Arunachal Pradesh",
    "orderType": "Rules",
    "reference": "Arunachal Pradesh Fire Service Rules & NBC Part 4",
    "year": "Active",
    "title": "Arunachal Pradesh Fire Safety & Fire NOC Orders (Arunachal Pradesh Fire & Emergency Services)",
    "authority": "Arunachal Pradesh Fire & Emergency Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Arunachal Pradesh.",
    "details": "Official state regulatory framework for fire prevention and life safety in Arunachal Pradesh. Aligns local municipal/building bye-laws with NBC Part 4 standards through State EoDB Single Window. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Arunachal Pradesh Fire Service Rules & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Arunachal Pradesh.",
    "url": "https://eodb.arunachal.gov.in"
  },
  {
    "id": "ar-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Arunachal Pradesh",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Arunachal Pradesh Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Arunachal Pradesh (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Arunachal Pradesh.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Arunachal Pradesh via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA Arunachal Pradesh)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Arunachal Pradesh.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ar-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Arunachal Pradesh",
    "orderType": "Government Order",
    "reference": "Arunachal Pradesh SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Arunachal Pradesh State Pollution Control Board (APSPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Arunachal Pradesh State Pollution Control Board (APSPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Arunachal Pradesh.",
    "details": "Administers statutory pollution control orders for Arunachal Pradesh under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via Board Portal & Online Consent. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & APSPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Arunachal Pradesh.",
    "url": "https://apspcb.org"
  },
  {
    "id": "as-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Assam",
    "orderType": "Act",
    "reference": "Assam Fire Service Act & NBC Part 4",
    "year": "Active",
    "title": "Assam Fire Safety & Fire NOC Orders (Fire & Emergency Services, Assam)",
    "authority": "Fire & Emergency Services, Assam",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Assam.",
    "details": "Official state regulatory framework for fire prevention and life safety in Assam. Aligns local municipal/building bye-laws with NBC Part 4 standards through Assam EoDB Single Window. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Assam Fire Service Act & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Assam.",
    "url": "https://eodb.assam.gov.in"
  },
  {
    "id": "as-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Assam",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Assam Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Assam (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Assam.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Assam via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Assam)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Assam.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "as-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Assam",
    "orderType": "Government Order",
    "reference": "Assam SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Pollution Control Board, Assam (PCBA) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Pollution Control Board, Assam (PCBA)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Assam.",
    "details": "Administers statutory pollution control orders for Assam under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (asocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & PCBA Guidelines",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Assam.",
    "url": "https://pcb.assam.gov.in"
  },
  {
    "id": "fire-br-act-2014",
    "department": "fire",
    "scope": "State",
    "state": "Bihar",
    "orderType": "Act",
    "reference": "Bihar Fire Service Act, 2014",
    "year": "2014",
    "title": "Bihar Fire Service Act, 2014 & Online Fire NOC Rules",
    "authority": "Bihar Fire Service",
    "summary": "Governs building Fire NOC issuance, inspection, and safety audits across Bihar.",
    "details": "Provides the statutory framework for Fire Prevention and Life Safety NOCs in Bihar, enabling online submission and inspection tracking through the state Fire NOC portal.",
    "keyProvisions": [
      "Online Provisional and Final Fire NOC applications",
      "Periodic inspection and fire audit directives for multi-storeyed and public buildings",
      "Penalty and compliance notice powers for missing firefighting measures"
    ],
    "applicability": "Commercial, residential high-rise, institutional, and industrial buildings in Bihar.",
    "url": "https://firenoc.bihar.gov.in"
  },
  {
    "id": "br-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Bihar",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Bihar Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Bihar (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Bihar.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Bihar via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Bihar)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Bihar.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "br-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Bihar",
    "orderType": "Government Order",
    "reference": "Bihar SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Bihar State Pollution Control Board (BSPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Bihar State Pollution Control Board (BSPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Bihar.",
    "details": "Administers statutory pollution control orders for Bihar under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (bhocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & BSPCB Consent Rules",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Bihar.",
    "url": "https://bspcb.in"
  },
  {
    "id": "cg-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Chhattisgarh",
    "orderType": "Rules",
    "reference": "Chhattisgarh Fire Safety Norms & NBC Part 4",
    "year": "Active",
    "title": "Chhattisgarh Fire Safety & Fire NOC Orders (Chhattisgarh Fire & Emergency Services)",
    "authority": "Chhattisgarh Fire & Emergency Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Chhattisgarh.",
    "details": "Official state regulatory framework for fire prevention and life safety in Chhattisgarh. Aligns local municipal/building bye-laws with NBC Part 4 standards through State Fire NOC Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Chhattisgarh Fire Safety Norms & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Chhattisgarh.",
    "url": "https://firenoc.cg.gov.in"
  },
  {
    "id": "cg-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Chhattisgarh",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Chhattisgarh Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Chhattisgarh (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Chhattisgarh.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Chhattisgarh via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Chhattisgarh)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Chhattisgarh.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "cg-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Chhattisgarh",
    "orderType": "Government Order",
    "reference": "Chhattisgarh SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Chhattisgarh Environment Conservation Board (CECB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Chhattisgarh Environment Conservation Board (CECB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Chhattisgarh.",
    "details": "Administers statutory pollution control orders for Chhattisgarh under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (cgocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & CECB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Chhattisgarh.",
    "url": "https://cecb.cg.gov.in"
  },
  {
    "id": "fire-dl-act-2007",
    "department": "fire",
    "scope": "State",
    "state": "Delhi (NCT)",
    "orderType": "Act",
    "reference": "Delhi Fire Service Act, 2007 & Rules 2010",
    "year": "2007",
    "title": "Delhi Fire Service Act, 2007 & Delhi Fire Service Rules, 2010",
    "authority": "Delhi Fire Service (Govt. of NCT of Delhi)",
    "summary": "Governs Fire Safety Certificates (FSC), inspections, renewals, and compliance orders in NCT Delhi.",
    "details": "Statutory law empowering Delhi Fire Service to inspect specified occupancies, issue or refuse Fire Safety Certificates, enforce minimum fire prevention measures aligned with UBBL/NBC, and issue closure or sealing notices for non-compliant premises.",
    "keyProvisions": [
      "Mandatory Fire Safety Certificate before occupancy for covered building classes",
      "Periodic inspection and renewal requirements with self-declaration/audit options",
      "Enforcement powers for rectifying fire hazards and issuing compliance directives"
    ],
    "applicability": "Specified residential, commercial, hotel, hospital, school, and assembly buildings in Delhi.",
    "url": "https://dfs.delhi.gov.in"
  },
  {
    "id": "dl-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Delhi (NCT)",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Delhi (NCT) Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Delhi (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Delhi (NCT).",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Delhi (NCT) via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC NCT Delhi)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Delhi (NCT).",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "dl-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Delhi (NCT)",
    "orderType": "Government Order",
    "reference": "Delhi (NCT) SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Delhi Pollution Control Committee (DPCC) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Delhi Pollution Control Committee (DPCC)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Delhi (NCT).",
    "details": "Administers statutory pollution control orders for Delhi (NCT) under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via DPCC Online Consent Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & GRAP/DPCC Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Delhi (NCT).",
    "url": "https://www.dpcc.delhigovt.nic.in"
  },
  {
    "id": "ga-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Goa",
    "orderType": "Act",
    "reference": "Goa, Daman & Diu Fire Force Act & NBC Part 4",
    "year": "Active",
    "title": "Goa Fire Safety & Fire NOC Orders (Goa Directorate of Fire & Emergency Services)",
    "authority": "Goa Directorate of Fire & Emergency Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Goa.",
    "details": "Official state regulatory framework for fire prevention and life safety in Goa. Aligns local municipal/building bye-laws with NBC Part 4 standards through Goa Online Single Window. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Goa, Daman & Diu Fire Force Act & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Goa.",
    "url": "https://goaonline.gov.in"
  },
  {
    "id": "ga-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Goa",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "Goa Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "SEIAA Goa (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Goa.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for Goa via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 & CRZ Notifications (Goa)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Goa.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ga-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Goa",
    "orderType": "Government Order",
    "reference": "Goa SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Goa State Pollution Control Board (GSPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Goa State Pollution Control Board (GSPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Goa.",
    "details": "Administers statutory pollution control orders for Goa under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (goaocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & GSPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Goa.",
    "url": "https://goaspcb.gov.in"
  },
  {
    "id": "fire-gj-act-2013",
    "department": "fire",
    "scope": "State",
    "state": "Gujarat",
    "orderType": "Act",
    "reference": "Gujarat Act 11 of 2013",
    "year": "2013",
    "title": "Gujarat Fire Prevention and Life Safety Measures Act, 2013",
    "authority": "Gujarat Fire Safety Compliance Portal (GujFireSafetyCoP)",
    "summary": "Enforces online Fire Safety Certificates, renewal audits, and third-party fire safety officer checks in Gujarat.",
    "details": "Requires buildings covered under the Act and Rules to obtain and periodically renew Fire Safety Certificates through the GujFireSafetyCoP digital system, supported by empanelled Fire Safety Officers (FSOs).",
    "keyProvisions": [
      "Digital Fire Safety Certificate issuance and renewal via GujFireSafetyCoP",
      "Provision for empanelled Fire Safety Officers (FSOs) for ongoing compliance checks",
      "Clear statutory obligations for maintaining sprinklers, alarms, and evacuation routes"
    ],
    "applicability": "Covered commercial, residential high-rise, industrial, hospital, and school buildings in Gujarat.",
    "url": "https://gujfiresafetycop.in"
  },
  {
    "id": "gj-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Gujarat",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "Gujarat Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "SEIAA Gujarat (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Gujarat.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for Gujarat via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Gujarat)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Gujarat.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "gj-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Gujarat",
    "orderType": "Government Order",
    "reference": "Gujarat SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Gujarat Pollution Control Board (GPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Gujarat Pollution Control Board (GPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Gujarat.",
    "details": "Administers statutory pollution control orders for Gujarat under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via XGN Online Consent System. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & GPCB XGN Rules",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Gujarat.",
    "url": "https://gpcb.gujarat.gov.in"
  },
  {
    "id": "fire-hr-act-2022",
    "department": "fire",
    "scope": "State",
    "state": "Haryana",
    "orderType": "Act",
    "reference": "Haryana Act of 2022",
    "year": "2022",
    "title": "Haryana Fire and Emergency Services Act, 2022",
    "authority": "Haryana Fire & Emergency Services (ULB / SARAL)",
    "summary": "Modernized state law governing Fire Scheme approval, Fire Safety Certificates, and fire audits in Haryana.",
    "details": "Updates fire prevention governance in Haryana with risk-based classification, digital applications via Antyodaya SARAL, fire audit provisions, and standardized renewal cycles for commercial and industrial occupancies.",
    "keyProvisions": [
      "Online Fire Scheme Approval and Fire Safety Certificate applications via SARAL",
      "Mandatory fire prevention equipment upkeep and periodic third-party/department audits",
      "Compliance enforcement and penalties for non-compliant establishments"
    ],
    "applicability": "Commercial, industrial, residential high-rise, institutional, and warehouse premises in Haryana.",
    "url": "https://saralharyana.gov.in"
  },
  {
    "id": "hr-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Haryana",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Haryana Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Haryana (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Haryana.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Haryana via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Haryana)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Haryana.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "hr-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Haryana",
    "orderType": "Government Order",
    "reference": "Haryana SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Haryana State Pollution Control Board (HSPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Haryana State Pollution Control Board (HSPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Haryana.",
    "details": "Administers statutory pollution control orders for Haryana under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via HSPCB Online Consent (OCMMS). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & HSPCB/CAQM Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Haryana.",
    "url": "https://hspcb.org.in"
  },
  {
    "id": "hp-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Himachal Pradesh",
    "orderType": "Act",
    "reference": "HP Fire Fighting Services Act 1984 & NBC Part 4",
    "year": "1984",
    "title": "Himachal Pradesh Fire Safety & Fire NOC Orders (Himachal Pradesh Fire Services)",
    "authority": "Himachal Pradesh Fire Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Himachal Pradesh.",
    "details": "Official state regulatory framework for fire prevention and life safety in Himachal Pradesh. Aligns local municipal/building bye-laws with NBC Part 4 standards through e-District / Single Window. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: HP Fire Fighting Services Act 1984 & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Himachal Pradesh.",
    "url": "https://edistrict.hp.gov.in"
  },
  {
    "id": "hp-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Himachal Pradesh",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Himachal Pradesh Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Himachal Pradesh (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Himachal Pradesh.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Himachal Pradesh via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Himachal Pradesh)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Himachal Pradesh.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "hp-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Himachal Pradesh",
    "orderType": "Government Order",
    "reference": "Himachal Pradesh SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "HP State Pollution Control Board (HPSPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "HP State Pollution Control Board (HPSPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Himachal Pradesh.",
    "details": "Administers statutory pollution control orders for Himachal Pradesh under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (hpocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & HPSPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Himachal Pradesh.",
    "url": "https://hppcb.in"
  },
  {
    "id": "jh-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Jharkhand",
    "orderType": "Rules",
    "reference": "Jharkhand Fire Service Rules & NBC Part 4",
    "year": "Active",
    "title": "Jharkhand Fire Safety & Fire NOC Orders (Jharkhand Fire & Home Guard Services)",
    "authority": "Jharkhand Fire & Home Guard Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Jharkhand.",
    "details": "Official state regulatory framework for fire prevention and life safety in Jharkhand. Aligns local municipal/building bye-laws with NBC Part 4 standards through State Single Window / NSWS. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Jharkhand Fire Service Rules & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Jharkhand.",
    "url": "https://www.nsws.gov.in"
  },
  {
    "id": "jh-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Jharkhand",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Jharkhand Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Jharkhand (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Jharkhand.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Jharkhand via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Jharkhand)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Jharkhand.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "jh-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Jharkhand",
    "orderType": "Government Order",
    "reference": "Jharkhand SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Jharkhand State Pollution Control Board (JSPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Jharkhand State Pollution Control Board (JSPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Jharkhand.",
    "details": "Administers statutory pollution control orders for Jharkhand under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (jhkocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & JSPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Jharkhand.",
    "url": "https://www.jspcb.org"
  },
  {
    "id": "fire-ka-act-1964",
    "department": "fire",
    "scope": "State",
    "state": "Karnataka",
    "orderType": "Act",
    "reference": "Karnataka Fire Force Act, 1964",
    "year": "1964",
    "title": "Karnataka Fire Force Act, 1964 & KSFES NOC Rules",
    "authority": "Karnataka State Fire & Emergency Services",
    "summary": "Legal framework for high-rise and commercial Fire NOC clearance and renewal certificates in Karnataka.",
    "details": "Empowers Karnataka State Fire & Emergency Services to issue Advisory/NOC, Clearance Certificates, and periodic renewals aligned with NBC Part 4 and local municipal building bye-laws.",
    "keyProvisions": [
      "Advisory NOC prior to construction and Clearance Certificate prior to occupancy",
      "Online tracking and renewal filing through KSFES portal",
      "Mandatory verification of setbacks, aerial ladder access, water storage, and alarms"
    ],
    "applicability": "High-rise, IT park, commercial, hospital, school, and industrial buildings in Karnataka.",
    "url": "https://ksfesonline.karnataka.gov.in"
  },
  {
    "id": "ka-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Karnataka",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "Karnataka Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "SEIAA Karnataka (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Karnataka.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for Karnataka via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Karnataka)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Karnataka.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ka-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Karnataka",
    "orderType": "Government Order",
    "reference": "Karnataka SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Karnataka State Pollution Control Board (KSPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Karnataka State Pollution Control Board (KSPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Karnataka.",
    "details": "Administers statutory pollution control orders for Karnataka under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via KSPCB XGN Consent Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & KSPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Karnataka.",
    "url": "https://kspcb.karnataka.gov.in"
  },
  {
    "id": "kl-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Kerala",
    "orderType": "Rules",
    "reference": "Kerala Municipality Building Rules & NBC Part 4",
    "year": "Active",
    "title": "Kerala Fire Safety & Fire NOC Orders (Kerala Fire & Rescue Services)",
    "authority": "Kerala Fire & Rescue Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Kerala.",
    "details": "Official state regulatory framework for fire prevention and life safety in Kerala. Aligns local municipal/building bye-laws with NBC Part 4 standards through Online Fire NOC Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Kerala Municipality Building Rules & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Kerala.",
    "url": "https://nocrnwl.fire.kerala.gov.in"
  },
  {
    "id": "kl-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Kerala",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "Kerala Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "SEIAA Kerala (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Kerala.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for Kerala via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 & CRZ Rules (SEIAA Kerala)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Kerala.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "kl-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Kerala",
    "orderType": "Government Order",
    "reference": "Kerala SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Kerala State Pollution Control Board (KSPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Kerala State Pollution Control Board (KSPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Kerala.",
    "details": "Administers statutory pollution control orders for Kerala under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via KSPCB Online Consent Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & Kerala PCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Kerala.",
    "url": "https://keralapcb.nic.in"
  },
  {
    "id": "mp-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Madhya Pradesh",
    "orderType": "Rules",
    "reference": "MP Bhumi Vikas Rules & NBC Part 4",
    "year": "Active",
    "title": "Madhya Pradesh Fire Safety & Fire NOC Orders (MP Fire Services (e-Nagarpalika))",
    "authority": "MP Fire Services (e-Nagarpalika)",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Madhya Pradesh.",
    "details": "Official state regulatory framework for fire prevention and life safety in Madhya Pradesh. Aligns local municipal/building bye-laws with NBC Part 4 standards through e-Nagarpalika Module. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: MP Bhumi Vikas Rules & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Madhya Pradesh.",
    "url": "https://enagarpalika.mp.gov.in"
  },
  {
    "id": "mp-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Madhya Pradesh",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Madhya Pradesh Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Madhya Pradesh (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Madhya Pradesh.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Madhya Pradesh via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC MP)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Madhya Pradesh.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "mp-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Madhya Pradesh",
    "orderType": "Government Order",
    "reference": "Madhya Pradesh SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Madhya Pradesh Pollution Control Board (MPPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Madhya Pradesh Pollution Control Board (MPPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Madhya Pradesh.",
    "details": "Administers statutory pollution control orders for Madhya Pradesh under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via MPPCB XGN / Online Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & MPPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Madhya Pradesh.",
    "url": "https://mppcb.mp.gov.in"
  },
  {
    "id": "fire-mh-act-2006",
    "department": "fire",
    "scope": "State",
    "state": "Maharashtra",
    "orderType": "Act",
    "reference": "Maharashtra Act III of 2007",
    "year": "2006",
    "title": "Maharashtra Fire Prevention and Life Safety Measures Act, 2006",
    "authority": "Maharashtra Fire Services",
    "summary": "Mandates fire prevention installations, licensed agencies, Form-B half-yearly audits, and Fire NOC across Maharashtra.",
    "details": "Makes building owners and occupiers legally responsible for providing and maintaining active/passive fire safety systems in working order, engaging licensed agencies for inspection certificates, and complying with fire audit notices issued by the Chief Fire Officer.",
    "keyProvisions": [
      "Mandatory owner/occupier responsibility for maintaining fire protection systems",
      "Six-monthly certification by licensed agencies confirming equipment readiness",
      "Provisions for fire safety fee assessment, compliance notices, and penalties"
    ],
    "applicability": "High-rise, commercial, industrial, hospital, mall, and public buildings in Maharashtra.",
    "url": "https://www.mahafireservice.gov.in"
  },
  {
    "id": "mh-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Maharashtra",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "Maharashtra Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "SEIAA Maharashtra (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Maharashtra.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for Maharashtra via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Maharashtra)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Maharashtra.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "mh-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Maharashtra",
    "orderType": "Government Order",
    "reference": "Maharashtra SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Maharashtra Pollution Control Board (MPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Maharashtra Pollution Control Board (MPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Maharashtra.",
    "details": "Administers statutory pollution control orders for Maharashtra under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via MPCB ecmpcb Consent Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & MPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Maharashtra.",
    "url": "https://www.mpcb.gov.in"
  },
  {
    "id": "mn-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Manipur",
    "orderType": "Act",
    "reference": "Manipur Fire Service Act & NBC Part 4",
    "year": "Active",
    "title": "Manipur Fire Safety & Fire NOC Orders (Manipur Fire Service)",
    "authority": "Manipur Fire Service",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Manipur.",
    "details": "Official state regulatory framework for fire prevention and life safety in Manipur. Aligns local municipal/building bye-laws with NBC Part 4 standards through State Fire Service Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Manipur Fire Service Act & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Manipur.",
    "url": "https://manipurfireservice.gov.in"
  },
  {
    "id": "mn-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Manipur",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Manipur Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Manipur (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Manipur.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Manipur via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Manipur)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Manipur.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "mn-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Manipur",
    "orderType": "Government Order",
    "reference": "Manipur SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Manipur Pollution Control Board (MPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Manipur Pollution Control Board (MPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Manipur.",
    "details": "Administers statutory pollution control orders for Manipur under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via Board & Online Consent. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & Manipur PCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Manipur.",
    "url": "https://manipcb.nic.in"
  },
  {
    "id": "ml-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Meghalaya",
    "orderType": "Rules",
    "reference": "Meghalaya Fire Service Rules & NBC Part 4",
    "year": "Active",
    "title": "Meghalaya Fire Safety & Fire NOC Orders (Meghalaya Fire & Emergency Services)",
    "authority": "Meghalaya Fire & Emergency Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Meghalaya.",
    "details": "Official state regulatory framework for fire prevention and life safety in Meghalaya. Aligns local municipal/building bye-laws with NBC Part 4 standards through State Fire / Single Window. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Meghalaya Fire Service Rules & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Meghalaya.",
    "url": "https://megfireservice.gov.in"
  },
  {
    "id": "ml-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Meghalaya",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Meghalaya Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Meghalaya (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Meghalaya.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Meghalaya via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Meghalaya)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Meghalaya.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ml-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Meghalaya",
    "orderType": "Government Order",
    "reference": "Meghalaya SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Meghalaya State Pollution Control Board (MSPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Meghalaya State Pollution Control Board (MSPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Meghalaya.",
    "details": "Administers statutory pollution control orders for Meghalaya under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via MSPCB Online Consent. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & MSPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Meghalaya.",
    "url": "https://megspcb.gov.in"
  },
  {
    "id": "mz-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Mizoram",
    "orderType": "Act",
    "reference": "Mizoram Fire Service Act & NBC Part 4",
    "year": "Active",
    "title": "Mizoram Fire Safety & Fire NOC Orders (Mizoram Fire & Emergency Services)",
    "authority": "Mizoram Fire & Emergency Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Mizoram.",
    "details": "Official state regulatory framework for fire prevention and life safety in Mizoram. Aligns local municipal/building bye-laws with NBC Part 4 standards through FSOnline Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Mizoram Fire Service Act & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Mizoram.",
    "url": "https://fsonline.mizoram.gov.in"
  },
  {
    "id": "mz-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Mizoram",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Mizoram Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Mizoram (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Mizoram.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Mizoram via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Mizoram)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Mizoram.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "mz-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Mizoram",
    "orderType": "Government Order",
    "reference": "Mizoram SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Mizoram Pollution Control Board (MPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Mizoram Pollution Control Board (MPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Mizoram.",
    "details": "Administers statutory pollution control orders for Mizoram under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via MPCB Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & Mizoram PCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Mizoram.",
    "url": "https://mpcb.mizoram.gov.in"
  },
  {
    "id": "nl-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Nagaland",
    "orderType": "Rules",
    "reference": "Nagaland Fire Service Rules & NBC Part 4",
    "year": "Active",
    "title": "Nagaland Fire Safety & Fire NOC Orders (Nagaland Fire & Emergency Services)",
    "authority": "Nagaland Fire & Emergency Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Nagaland.",
    "details": "Official state regulatory framework for fire prevention and life safety in Nagaland. Aligns local municipal/building bye-laws with NBC Part 4 standards through NFES Official Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Nagaland Fire Service Rules & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Nagaland.",
    "url": "https://nfes.nagaland.gov.in"
  },
  {
    "id": "nl-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Nagaland",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Nagaland Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Nagaland (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Nagaland.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Nagaland via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Nagaland)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Nagaland.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "nl-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Nagaland",
    "orderType": "Government Order",
    "reference": "Nagaland SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Nagaland Pollution Control Board (NPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Nagaland Pollution Control Board (NPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Nagaland.",
    "details": "Administers statutory pollution control orders for Nagaland under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via NPCB Official Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & NPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Nagaland.",
    "url": "https://npcb.nagaland.gov.in"
  },
  {
    "id": "fire-od-rules-2017",
    "department": "fire",
    "scope": "State",
    "state": "Odisha",
    "orderType": "Rules",
    "reference": "Odisha Fire Safety Rules, 2017",
    "year": "2017",
    "title": "Odisha Fire Prevention and Fire Safety Rules, 2017",
    "authority": "Odisha Fire & Emergency Service",
    "summary": "Establishes mandatory Fire Safety Certificate filing, renewal timelines, and inspections across Odisha.",
    "details": "Operationalizes NBC Part 4 safety norms in Odisha, detailing building classes requiring Fire Safety Certificates, application checklists, online inspections, and renewal obligations.",
    "keyProvisions": [
      "Online Fire Safety Certificate applications and renewals",
      "Specific norms for clinical establishments, educational buildings, hotels, and high-rises",
      "Periodic audit and rectification notice provisions"
    ],
    "applicability": "High-rise, hospital, school, hotel, commercial, and industrial buildings in Odisha.",
    "url": "https://odishafshgscd.gov.in"
  },
  {
    "id": "od-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Odisha",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "Odisha Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "SEIAA Odisha (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Odisha.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for Odisha via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Odisha)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Odisha.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "od-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Odisha",
    "orderType": "Government Order",
    "reference": "Odisha SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Odisha State Pollution Control Board (OSPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Odisha State Pollution Control Board (OSPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Odisha.",
    "details": "Administers statutory pollution control orders for Odisha under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OSPCB Online Consent (OCMMS). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & OSPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Odisha.",
    "url": "https://ospcboard.org"
  },
  {
    "id": "fire-pb-act-2004",
    "department": "fire",
    "scope": "State",
    "state": "Punjab",
    "orderType": "Act",
    "reference": "Punjab Fire Prevention Act, 2004",
    "year": "2004",
    "title": "Punjab Fire Prevention and Fire Safety Act, 2004",
    "authority": "Punjab Fire & Emergency Services",
    "summary": "Requires Fire NOC approvals and annual/periodic renewals via Punjab Local Govt Fire Portal.",
    "details": "Establishes mandatory fire safety precautions for multi-storeyed, commercial, educational, and industrial premises in Punjab, processed online through the Local Government Fire NOC portal.",
    "keyProvisions": [
      "Online Fire NOC application and renewal workflow",
      "NBC Part 4 compliance checks on exits, hydrants, sprinklers, and alarms",
      "Inspection powers for urban local bodies and fire officers"
    ],
    "applicability": "High-rise, commercial, industrial, school, and hospital buildings in Punjab.",
    "url": "https://firenoc.lgpunjab.gov.in"
  },
  {
    "id": "pb-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Punjab",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Punjab Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Punjab (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Punjab.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Punjab via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Punjab)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Punjab.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "pb-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Punjab",
    "orderType": "Government Order",
    "reference": "Punjab SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Punjab Pollution Control Board (PPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Punjab Pollution Control Board (PPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Punjab.",
    "details": "Administers statutory pollution control orders for Punjab under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via PPCB Online Consent (OCMMS). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & PPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Punjab.",
    "url": "https://ppcb.punjab.gov.in"
  },
  {
    "id": "rj-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Rajasthan",
    "orderType": "Rules",
    "reference": "Rajasthan Municipal Fire Safety Rules & NBC Part 4",
    "year": "Active",
    "title": "Rajasthan Fire Safety & Fire NOC Orders (Rajasthan Fire Services (LSG via SSO))",
    "authority": "Rajasthan Fire Services (LSG via SSO)",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Rajasthan.",
    "details": "Official state regulatory framework for fire prevention and life safety in Rajasthan. Aligns local municipal/building bye-laws with NBC Part 4 standards through Rajasthan SSO / LSG Module. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Rajasthan Municipal Fire Safety Rules & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Rajasthan.",
    "url": "https://sso.rajasthan.gov.in"
  },
  {
    "id": "rj-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Rajasthan",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Rajasthan Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Rajasthan (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Rajasthan.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Rajasthan via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Rajasthan)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Rajasthan.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "rj-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Rajasthan",
    "orderType": "Government Order",
    "reference": "Rajasthan SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Rajasthan State Pollution Control Board (RSPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Rajasthan State Pollution Control Board (RSPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Rajasthan.",
    "details": "Administers statutory pollution control orders for Rajasthan under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via RSPCB Online Consent Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & RSPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Rajasthan.",
    "url": "https://environment.rajasthan.gov.in"
  },
  {
    "id": "sk-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Sikkim",
    "orderType": "Act",
    "reference": "Sikkim Fire Service Act & NBC Part 4",
    "year": "Active",
    "title": "Sikkim Fire Safety & Fire NOC Orders (Sikkim Fire & Emergency Services)",
    "authority": "Sikkim Fire & Emergency Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Sikkim.",
    "details": "Official state regulatory framework for fire prevention and life safety in Sikkim. Aligns local municipal/building bye-laws with NBC Part 4 standards through Online Fire NOC Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Sikkim Fire Service Act & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Sikkim.",
    "url": "https://firenoc.sikkim.gov.in"
  },
  {
    "id": "sk-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Sikkim",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Sikkim Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Sikkim (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Sikkim.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Sikkim via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Sikkim)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Sikkim.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "sk-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Sikkim",
    "orderType": "Government Order",
    "reference": "Sikkim SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "State Pollution Control Board, Sikkim — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "State Pollution Control Board, Sikkim",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Sikkim.",
    "details": "Administers statutory pollution control orders for Sikkim under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (skocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & Sikkim PCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Sikkim.",
    "url": "https://skocmms.nic.in"
  },
  {
    "id": "tn-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Tamil Nadu",
    "orderType": "Act",
    "reference": "Tamil Nadu Fire Service Act & TNCDBR / NBC Part 4",
    "year": "Active",
    "title": "Tamil Nadu Fire Safety & Fire NOC Orders (Tamil Nadu Fire & Rescue Services)",
    "authority": "Tamil Nadu Fire & Rescue Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Tamil Nadu.",
    "details": "Official state regulatory framework for fire prevention and life safety in Tamil Nadu. Aligns local municipal/building bye-laws with NBC Part 4 standards through TNFRS Online Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Tamil Nadu Fire Service Act & TNCDBR / NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Tamil Nadu.",
    "url": "https://tnfrs.tn.gov.in"
  },
  {
    "id": "tn-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Tamil Nadu",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "Tamil Nadu Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "SEIAA Tamil Nadu (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Tamil Nadu.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for Tamil Nadu via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 & CRZ (SEIAA Tamil Nadu)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Tamil Nadu.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "tn-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Tamil Nadu",
    "orderType": "Government Order",
    "reference": "Tamil Nadu SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Tamil Nadu Pollution Control Board (TNPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Tamil Nadu Pollution Control Board (TNPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Tamil Nadu.",
    "details": "Administers statutory pollution control orders for Tamil Nadu under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via TNPCB OCMMS Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & TNPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Tamil Nadu.",
    "url": "https://tnpcb.gov.in"
  },
  {
    "id": "fire-ts-act-1999",
    "department": "fire",
    "scope": "State",
    "state": "Telangana",
    "orderType": "Act",
    "reference": "Telangana Fire Service Act, 1999",
    "year": "1999",
    "title": "Telangana Fire Service Act, 1999 & Online Fire NOC Rules",
    "authority": "Telangana State Disaster Response & Fire Services",
    "summary": "Statutory basis for Provisional Fire NOC, Final Occupancy NOC, and periodic renewals in Telangana.",
    "details": "Regulates fire safety clearance for high-rise buildings, assembly halls, hospitals, schools, and hazardous/industrial units in Telangana through online scrutiny and inspection workflows linked with municipal building permissions.",
    "keyProvisions": [
      "Two-stage approval: Provisional Fire NOC (pre-construction) and Final Fire NOC (occupancy)",
      "Mandatory water storage, hydrant/sprinkler, alarm, and open setback checks per NBC Part 4",
      "Periodic renewal and compliance verification via the official Telangana Fire portal"
    ],
    "applicability": "Covered high-rise, public, commercial, institutional, and industrial buildings in Telangana.",
    "url": "https://fire.telangana.gov.in"
  },
  {
    "id": "ts-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Telangana",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Telangana Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Telangana (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Telangana.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Telangana via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Telangana)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Telangana.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ts-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Telangana",
    "orderType": "Government Order",
    "reference": "Telangana SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Telangana Pollution Control Board (TGPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Telangana Pollution Control Board (TGPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Telangana.",
    "details": "Administers statutory pollution control orders for Telangana under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via TGPCB Online Consent (OCMMS). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & TGPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Telangana.",
    "url": "https://tgpcb.cgg.gov.in"
  },
  {
    "id": "tr-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Tripura",
    "orderType": "Act",
    "reference": "Tripura Fire Service Act & NBC Part 4",
    "year": "Active",
    "title": "Tripura Fire Safety & Fire NOC Orders (Tripura Fire & Emergency Services)",
    "authority": "Tripura Fire & Emergency Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Tripura.",
    "details": "Official state regulatory framework for fire prevention and life safety in Tripura. Aligns local municipal/building bye-laws with NBC Part 4 standards through State Fire Service Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Tripura Fire Service Act & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Tripura.",
    "url": "https://fireservice.tripura.gov.in"
  },
  {
    "id": "tr-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Tripura",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Tripura Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Tripura (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Tripura.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Tripura via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Tripura)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Tripura.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "tr-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Tripura",
    "orderType": "Government Order",
    "reference": "Tripura SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Tripura State Pollution Control Board (TSPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Tripura State Pollution Control Board (TSPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Tripura.",
    "details": "Administers statutory pollution control orders for Tripura under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (tpocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & TSPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Tripura.",
    "url": "https://tspcb.tripura.gov.in"
  },
  {
    "id": "fire-up-act-2005",
    "department": "fire",
    "scope": "State",
    "state": "Uttar Pradesh",
    "orderType": "Act",
    "reference": "UP Fire Prevention & Safety Act, 2005",
    "year": "2005",
    "title": "Uttar Pradesh Fire Prevention and Fire Safety Act, 2005",
    "authority": "UP Fire & Emergency Services / Nivesh Mitra",
    "summary": "Mandates online Fire NOC approvals, renewals, and compliance audits through Nivesh Mitra in UP.",
    "details": "Establishes legal obligations for providing adequate fire prevention and life safety systems in multi-storeyed and public assembly buildings in Uttar Pradesh, with online filing routed through the Nivesh Mitra single-window portal.",
    "keyProvisions": [
      "Mandatory Fire Safety NOC for multi-storeyed, institutional, and industrial premises",
      "Single-window online submission and tracking via Nivesh Mitra",
      "Statutory inspection notices and rectification deadlines for safety deficiencies"
    ],
    "applicability": "High-rise, commercial, industrial, hospital, and educational premises in Uttar Pradesh.",
    "url": "https://niveshmitra.up.gov.in"
  },
  {
    "id": "up-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Uttar Pradesh",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Uttar Pradesh Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Uttar Pradesh (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Uttar Pradesh.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Uttar Pradesh via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC UP)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Uttar Pradesh.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "up-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Uttar Pradesh",
    "orderType": "Government Order",
    "reference": "Uttar Pradesh SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Uttar Pradesh Pollution Control Board (UPPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Uttar Pradesh Pollution Control Board (UPPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Uttar Pradesh.",
    "details": "Administers statutory pollution control orders for Uttar Pradesh under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via UPPCB OCMMS Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & UPPCB/CAQM Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Uttar Pradesh.",
    "url": "https://www.uppcb.com"
  },
  {
    "id": "uk-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Uttarakhand",
    "orderType": "Act",
    "reference": "Uttarakhand Fire & Emergency Service Act & NBC Part 4",
    "year": "Active",
    "title": "Uttarakhand Fire Safety & Fire NOC Orders (Uttarakhand Fire & Emergency Services)",
    "authority": "Uttarakhand Fire & Emergency Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Uttarakhand.",
    "details": "Official state regulatory framework for fire prevention and life safety in Uttarakhand. Aligns local municipal/building bye-laws with NBC Part 4 standards through Online Fire NOC Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Uttarakhand Fire & Emergency Service Act & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Uttarakhand.",
    "url": "https://ukfireservices.com"
  },
  {
    "id": "uk-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Uttarakhand",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Uttarakhand Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Uttarakhand (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Uttarakhand.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Uttarakhand via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Uttarakhand)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Uttarakhand.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "uk-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Uttarakhand",
    "orderType": "Government Order",
    "reference": "Uttarakhand SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Uttarakhand Pollution Control Board (UKPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Uttarakhand Pollution Control Board (UKPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Uttarakhand.",
    "details": "Administers statutory pollution control orders for Uttarakhand under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (ukocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & UKPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Uttarakhand.",
    "url": "https://ukpcb.uk.gov.in"
  },
  {
    "id": "fire-wb-act-1950",
    "department": "fire",
    "scope": "State",
    "state": "West Bengal",
    "orderType": "Act",
    "reference": "WB Fire Services Act, 1950",
    "year": "1950",
    "title": "West Bengal Fire Services Act, 1950 (as amended)",
    "authority": "West Bengal Fire & Emergency Services (WBFES)",
    "summary": "Governs Fire Safety Recommendations (FSR), Fire Safety Certificates (FSC), and licenses in West Bengal.",
    "details": "Mandates Fire Safety Recommendation prior to building plan sanction and Fire Safety Certificate before occupancy for covered buildings, plus licensing for hazardous/warehouse storage, integrated with Silpa Sathi / WBFES portals.",
    "keyProvisions": [
      "Fire Safety Recommendation (FSR) and Fire Safety Certificate (FSC) workflow",
      "Statutory renewal rules and fire license requirement for covered storage/hazards",
      "Inspection and compliance directives enforced by WBFES"
    ],
    "applicability": "High-rise, assembly, commercial, warehouse, and industrial premises in West Bengal.",
    "url": "https://www.wbfes.gov.in"
  },
  {
    "id": "wb-env-order",
    "department": "environment",
    "scope": "State",
    "state": "West Bengal",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "West Bengal Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "SEIAA West Bengal (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for West Bengal.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for West Bengal via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC West Bengal)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in West Bengal.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "wb-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "West Bengal",
    "orderType": "Government Order",
    "reference": "West Bengal SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "West Bengal Pollution Control Board (WBPCB) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "West Bengal Pollution Control Board (WBPCB)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in West Bengal.",
    "details": "Administers statutory pollution control orders for West Bengal under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via WBPCB Online Consent Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & WBPCB Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in West Bengal.",
    "url": "https://www.wbpcb.gov.in"
  },
  {
    "id": "an-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Andaman & Nicobar Islands",
    "orderType": "Rules",
    "reference": "A&N Fire Service Rules & NBC Part 4",
    "year": "Active",
    "title": "Andaman & Nicobar Islands Fire Safety & Fire NOC Orders (A&N Islands Fire Service)",
    "authority": "A&N Islands Fire Service",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Andaman & Nicobar Islands.",
    "details": "Official state regulatory framework for fire prevention and life safety in Andaman & Nicobar Islands. Aligns local municipal/building bye-laws with NBC Part 4 standards through Online FCC Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: A&N Fire Service Rules & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Andaman & Nicobar Islands.",
    "url": "https://andssw1.and.nic.in:8081/ospfire/"
  },
  {
    "id": "an-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Andaman & Nicobar Islands",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "Andaman & Nicobar Islands Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "SEIAA / MoEFCC A&N Islands (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Andaman & Nicobar Islands.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for Andaman & Nicobar Islands via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 & Island Coastal Regulation Zone (ICRZ)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Andaman & Nicobar Islands.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "an-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Andaman & Nicobar Islands",
    "orderType": "Government Order",
    "reference": "Andaman & Nicobar Islands SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "A&N Pollution Control Committee (ANPCC) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "A&N Pollution Control Committee (ANPCC)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Andaman & Nicobar Islands.",
    "details": "Administers statutory pollution control orders for Andaman & Nicobar Islands under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via ANI e-Seva Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & UT PCC Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Andaman & Nicobar Islands.",
    "url": "https://anieseva.andamannicobar.gov.in"
  },
  {
    "id": "ch-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Chandigarh",
    "orderType": "Rules",
    "reference": "Chandigarh Fire Safety Rules & NBC Part 4",
    "year": "Active",
    "title": "Chandigarh Fire Safety & Fire NOC Orders (Municipal Corporation Chandigarh (Fire Dept))",
    "authority": "Municipal Corporation Chandigarh (Fire Dept)",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Chandigarh.",
    "details": "Official state regulatory framework for fire prevention and life safety in Chandigarh. Aligns local municipal/building bye-laws with NBC Part 4 standards through Service Online Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Chandigarh Fire Safety Rules & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Chandigarh.",
    "url": "https://serviceonline.gov.in"
  },
  {
    "id": "ch-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Chandigarh",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Chandigarh Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Chandigarh (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Chandigarh.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Chandigarh via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC Chandigarh)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Chandigarh.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ch-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Chandigarh",
    "orderType": "Government Order",
    "reference": "Chandigarh SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Chandigarh Pollution Control Committee (CPCC) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Chandigarh Pollution Control Committee (CPCC)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Chandigarh.",
    "details": "Administers statutory pollution control orders for Chandigarh under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (chocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & CPCC Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Chandigarh.",
    "url": "https://chocmms.nic.in"
  },
  {
    "id": "dn-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Dadra & Nagar Haveli and Daman & Diu",
    "orderType": "Rules",
    "reference": "DNH & DD Fire Force Rules & NBC Part 4",
    "year": "Active",
    "title": "Dadra & Nagar Haveli and Daman & Diu Fire Safety & Fire NOC Orders (DNH & DD Fire and Emergency Services)",
    "authority": "DNH & DD Fire and Emergency Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Dadra & Nagar Haveli and Daman & Diu.",
    "details": "Official state regulatory framework for fire prevention and life safety in Dadra & Nagar Haveli and Daman & Diu. Aligns local municipal/building bye-laws with NBC Part 4 standards through FES DDD Official Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: DNH & DD Fire Force Rules & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Dadra & Nagar Haveli and Daman & Diu.",
    "url": "https://fes.ddd.gov.in"
  },
  {
    "id": "dn-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Dadra & Nagar Haveli and Daman & Diu",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "Dadra & Nagar Haveli and Daman & Diu Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "SEIAA DNH & DD (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Dadra & Nagar Haveli and Daman & Diu.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for Dadra & Nagar Haveli and Daman & Diu via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (UT DNH & DD)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Dadra & Nagar Haveli and Daman & Diu.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "dn-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Dadra & Nagar Haveli and Daman & Diu",
    "orderType": "Government Order",
    "reference": "Dadra & Nagar Haveli and Daman & Diu SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Pollution Control Committee, DD & DNH — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Pollution Control Committee, DD & DNH",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Dadra & Nagar Haveli and Daman & Diu.",
    "details": "Administers statutory pollution control orders for Dadra & Nagar Haveli and Daman & Diu under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (ddnocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & PCC DD & DNH Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Dadra & Nagar Haveli and Daman & Diu.",
    "url": "https://ddnocmms.nic.in"
  },
  {
    "id": "jk-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Jammu & Kashmir",
    "orderType": "Act",
    "reference": "J&K Fire Force Act & NBC Part 4",
    "year": "Active",
    "title": "Jammu & Kashmir Fire Safety & Fire NOC Orders (J&K Fire & Emergency Services)",
    "authority": "J&K Fire & Emergency Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Jammu & Kashmir.",
    "details": "Official state regulatory framework for fire prevention and life safety in Jammu & Kashmir. Aligns local municipal/building bye-laws with NBC Part 4 standards through J&K Single Window System. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: J&K Fire Force Act & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Jammu & Kashmir.",
    "url": "https://singlewindow.jk.gov.in"
  },
  {
    "id": "jk-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Jammu & Kashmir",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Jammu & Kashmir Environmental Clearance & SEIAA Orders",
    "authority": "SEIAA Jammu & Kashmir (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Jammu & Kashmir.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Jammu & Kashmir via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (SEIAA/SEAC J&K)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Jammu & Kashmir.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "jk-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Jammu & Kashmir",
    "orderType": "Government Order",
    "reference": "Jammu & Kashmir SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "J&K Pollution Control Committee (JKPCC) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "J&K Pollution Control Committee (JKPCC)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Jammu & Kashmir.",
    "details": "Administers statutory pollution control orders for Jammu & Kashmir under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (jkocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & JKPCC Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Jammu & Kashmir.",
    "url": "https://jkocmms.nic.in"
  },
  {
    "id": "la-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Ladakh",
    "orderType": "Rules",
    "reference": "UT Ladakh Fire Safety Guidelines & NBC Part 4",
    "year": "Active",
    "title": "Ladakh Fire Safety & Fire NOC Orders (Ladakh Fire & Emergency Services)",
    "authority": "Ladakh Fire & Emergency Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Ladakh.",
    "details": "Official state regulatory framework for fire prevention and life safety in Ladakh. Aligns local municipal/building bye-laws with NBC Part 4 standards through NSWS / UT Online Services. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: UT Ladakh Fire Safety Guidelines & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Ladakh.",
    "url": "https://www.nsws.gov.in"
  },
  {
    "id": "la-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Ladakh",
    "orderType": "Notification",
    "reference": "EIA 2006 · SEIAA (PARIVESH)",
    "year": "Active",
    "title": "Ladakh Environmental Clearance & SEIAA Orders",
    "authority": "UT Ladakh / MoEFCC (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Ladakh.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) for Ladakh via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 (High-altitude UT Ladakh norms)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Green belt, rainwater harvesting, STP, solid waste, and six-monthly compliance reporting"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Ladakh.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "la-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Ladakh",
    "orderType": "Government Order",
    "reference": "Ladakh SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Ladakh Pollution Control Committee (LPCC) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Ladakh Pollution Control Committee (LPCC)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Ladakh.",
    "details": "Administers statutory pollution control orders for Ladakh under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via UT Administration Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & LPCC Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Ladakh.",
    "url": "https://ladakh.gov.in"
  },
  {
    "id": "ld-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Lakshadweep",
    "orderType": "Rules",
    "reference": "UT Lakshadweep Fire Safety Guidelines & NBC Part 4",
    "year": "Active",
    "title": "Lakshadweep Fire Safety & Fire NOC Orders (Lakshadweep Fire & Police Services)",
    "authority": "Lakshadweep Fire & Police Services",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Lakshadweep.",
    "details": "Official state regulatory framework for fire prevention and life safety in Lakshadweep. Aligns local municipal/building bye-laws with NBC Part 4 standards through UT Administration Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: UT Lakshadweep Fire Safety Guidelines & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Lakshadweep.",
    "url": "https://lakshadweep.gov.in"
  },
  {
    "id": "ld-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Lakshadweep",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "Lakshadweep Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "UT Lakshadweep / MoEFCC (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Lakshadweep.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for Lakshadweep via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 & Island Coastal Regulation Zone (ICRZ)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Lakshadweep.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "ld-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Lakshadweep",
    "orderType": "Government Order",
    "reference": "Lakshadweep SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Lakshadweep Pollution Control Committee (LPCC) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Lakshadweep Pollution Control Committee (LPCC)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Lakshadweep.",
    "details": "Administers statutory pollution control orders for Lakshadweep under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via LPCC / CPCB UCAMS Portal. Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & UT LPCC Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Lakshadweep.",
    "url": "https://lpcc.utl.gov.in"
  },
  {
    "id": "py-fire-order",
    "department": "fire",
    "scope": "State",
    "state": "Puducherry",
    "orderType": "Rules",
    "reference": "Puducherry Fire Service Rules & NBC Part 4",
    "year": "Active",
    "title": "Puducherry Fire Safety & Fire NOC Orders (Puducherry Fire Service Department)",
    "authority": "Puducherry Fire Service Department",
    "summary": "Governs Provisional and Final Fire NOC issuance, building inspections, and safety renewals in Puducherry.",
    "details": "Official state regulatory framework for fire prevention and life safety in Puducherry. Aligns local municipal/building bye-laws with NBC Part 4 standards through Fire Dept / EoDB Portal. Confirm latest state government orders and fee circulars directly on the official portal.",
    "keyProvisions": [
      "Statutory framework: Puducherry Fire Service Rules & NBC Part 4",
      "Provisional NOC (pre-construction), Final Fire Safety Certificate & periodic renewals",
      "Exit widths, setbacks, fire water tanks, hydrants, sprinklers, and alarm inspections"
    ],
    "applicability": "High-rise, commercial, hospital, school, assembly, and industrial buildings in Puducherry.",
    "url": "https://fire.py.gov.in"
  },
  {
    "id": "py-env-order",
    "department": "environment",
    "scope": "State",
    "state": "Puducherry",
    "orderType": "Notification",
    "reference": "EIA 2006 · CRZ/ICRZ (PARIVESH)",
    "year": "Active",
    "title": "Puducherry Environmental Clearance & SEIAA Orders (incl. CRZ/ICRZ)",
    "authority": "SEIAA Puducherry (via PARIVESH)",
    "summary": "State-level Category B Environmental Clearance screening, appraisal, and post-EC compliance orders for Puducherry.",
    "details": "Implements MoEFCC EIA Notification 2006 (S.O. 1533(E)) and Coastal/Island Regulation Zone norms (CRZ/ICRZ) for Puducherry via the PARIVESH single-window portal. Covers ToR, Category B1/B2 EC grant conditions, amendments, and six-monthly compliance filings. Verify state-specific SEIAA office memoranda on PARIVESH.",
    "keyProvisions": [
      "State screening authority framework: EIA Notification 2006 & CRZ (SEIAA Puducherry)",
      "Mandatory prior EC for scheduled Category B projects (e.g., ≥20,000 sq.m construction under Item 8a)",
      "Coastal Zone / Island CRZ clearance through SCZMA & PARIVESH where applicable"
    ],
    "applicability": "Scheduled industrial, mining, infrastructure, and large building projects in Puducherry.",
    "url": "https://parivesh.nic.in"
  },
  {
    "id": "py-pcb-order",
    "department": "pcb",
    "scope": "State",
    "state": "Puducherry",
    "orderType": "Government Order",
    "reference": "Puducherry SPCB/PCC · CTE/CTO Orders",
    "year": "Active",
    "title": "Puducherry Pollution Control Committee (PPCC) — Consent (CTE/CTO), Emission & Waste Orders",
    "authority": "Puducherry Pollution Control Committee (PPCC)",
    "summary": "Enforces Water/Air Acts, Red/Orange/Green/White consent orders, discharge limits, and waste authorizations in Puducherry.",
    "details": "Administers statutory pollution control orders for Puducherry under the Water (Prevention and Control of Pollution) Act 1974 (as amended 2024), Air Act 1981, and Environment (Protection) Rules via OCMMS (ponocmms.nic.in). Confirm latest state board circulars, fee schedules, and category-specific directions on the official board portal.",
    "keyProvisions": [
      "Board framework: Water Act 1974, Air Act 1981 & PPCC Norms",
      "Consent to Establish (CTE/CFE), Consent to Operate (CTO/CFO), and periodic renewals",
      "Effluent (BOD/COD/TSS/pH), stack emission (PM/SO2/NOx), noise, and hazardous/bio-medical/e-waste authorizations"
    ],
    "applicability": "Industries, hospitals, hotels, housing STPs, and regulated commercial units in Puducherry.",
    "url": "https://ponocmms.nic.in"
  }
];
