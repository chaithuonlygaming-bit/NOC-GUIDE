# Chaithu NOC Guide

Chaithu is an AI-assisted guide to Indian Fire Safety NOCs, Environment Clearance, and Pollution Control Board (PCB) consents. It brings together a question-answering agent, document checks, regulatory updates, and links to state and central government portals.

> AI responses are guidance, not official approvals or legal advice. Verify requirements with the relevant government authority before filing.

## What it does

- **NOC Agent:** Ask questions about fire safety, environment clearance, and PCB requirements. Answers can include links to official sources.
- **Streaming answers:** Receive NOC Agent responses as they are generated.
- **Data Checker:** Review submitted project details and optionally attach a JPG, PNG, WebP, or PDF for an AI-assisted compliance review.
- **Daily updates:** Request a briefing across fire, environment, and PCB topics.
- **State portals:** Find state and central portal links and browse the portal directory.
- **Government orders:** Browse the curated order and repository directory.
- **Languages:** The backend includes English, Telugu, Hindi, and Tamil language instructions.

## Built with

- React 19, TypeScript, and Vite
- Express on Node.js
- Google Gemini API (`@google/genai`)
- Tailwind CSS 4

## Requirements

- Node.js 22.6 or later
- npm
- A Gemini API key for AI-powered endpoints

## Run locally

From the repository root:

```powershell
npm install
Copy-Item .env.example .env
```

Edit `.env` and set `GEMINI_API_KEY` to your key. Keep the real key in the server environment; do not add it to frontend variables or commit it.

Start the app:

```powershell
npm run dev
```

Open `http://localhost:3000`.

The root server runs the Vite development middleware and the Express API together. For the standalone API package, see [`backend/README.md`](backend/README.md).

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the full app in development mode. |
| `npm run build` | Build the Vite frontend into `dist/`. |
| `npm start` | Start the production server after building. |
| `npm run lint` | Run the TypeScript compiler check. |

For a local production run:

```powershell
npm run build
npm start
```

## API overview

The frontend calls same-origin `/api` routes.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check. |
| `GET` | `/api/noc/official-portals` | Central and state portal links. |
| `GET` | `/api/noc/portals-directory` | Portal directory records. |
| `GET` | `/api/noc/orders` | Government order records. |
| `GET`, `POST` | `/api/search` | Search and NOC Agent answer. |
| `POST` | `/api/noc/ask` | JSON NOC Agent answer. |
| `POST` | `/api/noc/ask-stream` | Streaming NOC Agent answer (SSE). |
| `GET`, `POST` | `/api/noc/updates` | Daily regulatory briefing. |
| `POST` | `/api/noc/check` | Project data and optional attachment review. |

See [`backend/README.md`](backend/README.md) for more endpoint details.

## Repository layout

```text
.
├── backend/
│   ├── data/             # Portal, order, and compliance-rule JSON datasets
│   └── server.ts         # Standalone Express API
├── public/               # Static assets, robots.txt, and sitemap.xml
├── src/                  # React application and UI components
├── server.ts             # Full app server: Vite + Express API
├── vite.config.ts        # Vite and Tailwind configuration
└── package.json          # Root app scripts and dependencies
```

The root server reads the structured datasets from `backend/data/`. The separate backend package contains its own server and package configuration for API-only deployments.

## Deploying to Vercel

The app needs both its Vite frontend and Express API. Configure them as Vercel Services in one project: use the repository root for the frontend, `backend/` for the API, and route `/api/*` to the backend before the frontend catch-all. This repository does not yet contain the required `vercel.json`. Vercel Services is currently in beta; check its current availability and limits before deploying.

The detailed deployment checklist and suggested `vercel.json` configuration are in the local `steps.md` file in this working copy. That file is intentionally ignored by Git. See the official [Vercel Services guide](https://vercel.com/docs/services) and [configuration reference](https://vercel.com/docs/services/config-reference).

Before making a Vercel deployment public:

1. Add `GEMINI_API_KEY` in the Vercel project environment settings. Do not use a `VITE_` prefix.
2. Update `public/robots.txt` and `public/sitemap.xml` to use the final public domain; they currently reference a Cloud Run address.
3. Test the health endpoint, normal and streaming AI requests, portal pages, updates, and document checks.
4. Check attachment uploads against Vercel's request-body limit. The app currently permits files up to 4 MiB and sends them as base64 inside JSON, which can exceed Vercel Functions' default 4.5 MiB request limit. See [Vercel Function limits](https://vercel.com/docs/functions/limitations) before relying on larger uploads.

## Configuration

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | For AI features | Server-side Google Gemini API key. |
| `APP_URL` | Optional | Public app URL used by the app's URL-related configuration. |
| `PORT` | Optional | Local server port; defaults to `3000`. |

The root `.env.example` documents the app-level variables. The backend also has [`backend/.env.example`](backend/.env.example) for standalone API use.

## Data and compliance notes

Portal listings, government orders, model settings, and compliance behavior are maintained in JSON files under `backend/data/`. Review those records and official source links when requirements change. AI output can be incomplete or out of date, so confirm filing requirements with the applicable central or state authority.
