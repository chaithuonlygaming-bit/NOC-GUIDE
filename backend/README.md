# Chaithu Backend Folder

This folder contains the complete standalone backend code and structured backend datasets for the **Chaithu** Fire Safety, Environment Clearance, and Pollution Control Board (PCB) NOC portal.

## Contents

- `server.ts` — Standalone Express API server (Node.js v22 compatible) loading all configuration and portal records from `./data/`.
- `data/officialPortals.json` — Complete registry of Indian States & UTs, supported languages (`en`, `te`, `hi`, `ta`), Central Government portals (`PARIVESH`, `CPCB`, `BIS NBC Part 4`, `MoEFCC`), State Fire/PCB/SEIAA portal mappings, and full portal directory descriptions.
- `data/complianceRules.json` — Allowed regulatory domains, file MIME rules, character/size/timeout/cache limits, model config (`gemini-3.5-flash-lite` for fast Quick Search, `gemini-helium` for web search/updates/audit), strict scope instructions (`"Coming soon"` for out-of-scope questions), and the JSON Schema for Data Checker reports.
- `package.json` — Standalone backend dependencies and scripts (`dev`, `start`, `check`).
- `tsconfig.json` — TypeScript configuration for the backend.
- `.env.example` — Placeholder environment variables (`GEMINI_API_KEY`, `PORT`, `APP_URL`).

## API Endpoints

- `GET /api/health` — Server health check.
- `GET /api/noc/official-portals?state=...&domain=...` — Returns matching Central and State board portal links.
- `GET /api/noc/portals-directory?state=...&domain=...` — Returns the full portal directory dataset with descriptions and category hints.
- `GET /api/search?q=...&domain=...&state=...&lang=...` — Fast search endpoint returning JSON (`answer`, `outOfScope`, `officialPortals`, `sources`, `latencyMs`).
- `POST /api/search` & `POST /api/noc/ask` — JSON search & Q&A endpoints.
- `POST /api/noc/ask-stream` — Real-time Server-Sent Events (SSE) streaming search & chat endpoint.
- `POST /api/noc/updates` — Regulatory updates briefing (15-minute TTL cache).
- `POST /api/noc/check` — Full NOC data checker supporting text + JPG/PNG/WebP/PDF attachments.

## Run Standalone

```bash
cd backend
npm install
cp .env.example .env
# Add your real GEMINI_API_KEY inside .env
npm run dev
```

For production on Node.js v22+:

```bash
npm start
```

> Note: The root `server.ts` remains in place so the live web application and Cloud Run deployment continue running unchanged.
