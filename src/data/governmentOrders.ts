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

// Synced directly from backend/data/governmentOrders.json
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
  }
];
