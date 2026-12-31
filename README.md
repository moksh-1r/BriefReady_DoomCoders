# BriefReady — Turn Messy Messages into Clear Project Briefs

**Team:** Doom Coders (built for **MeetAndHack**)  
**Repository:** [github.com/moksh-1r/BriefReady_DoomCoders](https://github.com/moksh-1r/BriefReady_DoomCoders)

> Freelancers and small teams often receive vague requests like *"Build a modern website quickly."* Guessing missing details leads to unpaid rework and misaligned expectations. **BriefReady** turns pasted chats, emails, PDFs, or screenshots into clear, editable project briefs — without silently inventing facts.

---

## Team — Doom Coders

| Member | Role |
| --- | --- |
| Harshvardhan Bhosale | Leader & AI Prompting Lead |
| Atharva More | Full-Stack Integration & UI/UX |
| Moksh Jain | Backend, RAG & Deployment Lead |
| Chaitanya Jain | Research, QA Testing & Docs Lead |

---

## Why BriefReady?

- Industry benchmarks show **47% of unsuccessful projects** fail due to inaccurate requirements management (PMI), and while **83% of clients** think their briefs are clear, only **7% of builders** agree (BetterBriefs).
- Generic AI summarizers optimize for fluency and invent missing deadlines, page counts, and features. BriefReady treats uncertainty as a **first-class output** with deterministic verbatim quote verification.

---

## Key Features

- **Text, PDF & Image Ingestion** — Paste raw chat/email messages, upload selectable-text PDFs (parsed privately in-browser via `pdfjs-dist`, lazy-loaded for fast initial load), or attach screenshots/images (read via Gemini multimodal vision).
- **Color-Coded Highlights & Verbatim Verification** — Inline highlights separate:
  - **Green / Teal** — **Confirmed** requirements backed by exact verbatim quotes from the input
  - **Yellow** — **Unclear** or subjective wording (e.g., `"modern"`, `"quickly"`, `"ASAP"`, `"Budget TBD"`) flagged by both Gemini and a deterministic vague-term scanner
  - **Red** — **Missing** decisions (page count, deadline, budget, content ownership, hosting, definition of done)
  - Any AI-proposed Confirmed item whose quote cannot be found verbatim in the source text is **automatically demoted** to Unclear.
- **Follow-Up Conversation Thread** — Add client replies, extra notes, PDFs, or screenshots anytime. BriefReady re-analyzes the entire conversation together so newly answered details resolve earlier open gaps.
- **Fully Editable & Copy-Ready Output** — Inline-edit the brief title, findings, Draft Project Brief (`To be confirmed` defaults), Deliverables Checklist, and prioritized Client Questions. Promote resolved items to **Confirmed** and copy questions or the full brief in one click.
- **Local-First Privacy** — All saved briefs and conversation threads live strictly inside browser **IndexedDB** (`Dexie.js`). Zero server database and zero request-body logging.
- **Calm, Accessible Neumorphism UI** — Light & Dark modes matching device `prefers-color-scheme`, WCAG-compliant text contrast, non-blocking fonts, and responsive mobile support.
- **Built-in AI Caution Notice** — Explicitly reminds users below the highlighted output that AI can make mistakes and details should be reviewed before quoting or promising timelines.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, Lucide icons, `dexie` + `dexie-react-hooks` (IndexedDB), lazy-loaded `pdfjs-dist`
- **Backend / Serverless API:** Stateless Node.js / Express proxy (`helmet`, `cors`, `express-rate-limit`, `zod`) + Vercel serverless functions (`api/health.js`, `api/analyze.js`)
- **AI Engine:** Google Gemini (`gemini-3.5-flash-lite` via `@google/genai`) with structured JSON `responseSchema`, plus a deterministic local fallback analyzer when no API key is configured

---

## Project Structure

```text
├── api/                 # Vercel serverless functions (/api/health, /api/analyze)
├── public/              # Logo, robots.txt, llms.txt
├── server/              # Stateless Express API, Gemini client, verifier, local fallback
├── src/
│   ├── components/      # Header, LandingInput, BriefWorkspace, FollowUpSection, SavedDrawer
│   ├── db/              # Dexie IndexedDB schema & CRUD helpers
│   └── utils/           # Highlighting, export formatting, lazy PDF & image processing
├── index.html
├── vercel.json
└── vite.config.js
```

---

## Run Locally

```bash
git clone https://github.com/moksh-1r/BriefReady_DoomCoders.git
cd BriefReady_DoomCoders
npm install
```

Create a `.env` file in the project root with your free Google AI Studio key:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=3001
ALLOWED_ORIGIN=http://localhost:5173
```

Start both the React frontend and Express API:

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:3001`

### Build for Production

```bash
npm run build
npm run preview
```

---

## Deploying on Vercel

1. Push this repository to GitHub and import it into Vercel (Vite preset is already configured in `vercel.json`).
2. Add **Environment Variables** in Vercel → **Settings → Environment Variables**:
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite`
3. Deploy — `/api/health` and `/api/analyze` are served automatically as serverless functions.

---

## Responsible Design & AI Disclosure

- API keys stay strictly server-side in environment variables (`.env` is gitignored).
- Unverified quotes cannot render as **Confirmed**; unresolved fields default to `To be confirmed`.
- Saved briefs stay in browser IndexedDB with a one-click **Clear All Saved Briefs** action.
- BriefReady uses **Google Gemini (`gemini-3.5-flash-lite`)** for structured brief extraction and displays a clear AI caution notice under outputs. AI coding assistants were used during development for code generation, debugging, and documentation drafting.

---

## License

Built for **MeetAndHack** by **Doom Coders**. Open-source dependencies are used under their respective MIT / Apache-2.0 licenses.
