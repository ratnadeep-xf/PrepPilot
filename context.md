# PROJECT CONTEXT.md
## Personalized AI Study & Interview Coach — Full Project Context for LLM Handoff

> This document contains everything needed to understand, build, and deploy this project from scratch. If you are an LLM reading this for the first time, you have full context to begin implementation immediately — no prior conversation is needed.

---

## 1. BACKGROUND — WHY THIS PROJECT EXISTS

This is a submission for **Round 1 of a hackathon** (24-hour online hackathon, "Round 1 — Online 24 hour Hackathon," hosted on Unstop). Only top-performing teams from this round advance to a final 30-hour elite round.

### Official hackathon submission requirements
- Problem Statement
- Solution Overview
- Technical Approach
- PPT/PDF Presentation
- 5-Minute Demo/Explanation Video
- (Encouraged, not mandatory) A deployed project/demo URL and GitHub repository

### Official judging criteria (this determines every design decision in this document)
1. **Innovation** — is the idea/angle genuinely useful, not just generic?
2. **Technical feasibility** — does it actually run end-to-end, live, without crashing?
3. **Scalability** — can it credibly generalize to more users/topics/use cases?
4. **Execution capability** — polish: working demo, clean UI, no dead buttons or broken paths
5. **Real-world impact** — a story a non-technical judge immediately understands

### Hackathon domain tracks available
Generative AI, FinTech, Cybersecurity, Blockchain, Open Innovation, Startup Innovation Track.
**This project targets the Generative AI track** (also fits Open Innovation).

### Time constraint
Team has approximately **10 hours of actual build time** within the 24-hour window (accounting for planning, testing, demo prep, and submission). Every architectural decision below is optimized for a fully-working narrow product over a broken ambitious one, because judges punish half-working scope far more than they reward ambition.

### Team's prior technical background (relevant because it shaped stack choices)
The team has prior experience building:
- A **Smart Recruitment Assistant**: resume screening tool using LangChain, FAISS, Groq API (LLaMA-3.3-70B), HuggingFace embeddings (`all-MiniLM-L6-v2`), Streamlit.
- A **Meeting Assistant**: audio transcription via Groq Whisper, structured LLM analysis, RAG-based Q&A, refactored into an agent class pattern, deployed on Streamlit Cloud.
- Coding style preferences: beginner-readable code, plain loops/variables, single-responsibility separation between logic and UI, private helper methods with underscores, minimal changes over full rewrites, no unnecessary complexity.

---

## 2. THE OFFICIAL PROBLEM STATEMENT (verbatim, from hackathon brief)

**PROBLEM STATEMENT 2: PERSONALIZED AI STUDY & INTERVIEW COACH**

**Title:** Personalized AI Study & Interview Coach — Learn Smarter with Adaptive AI Guidance

**Description:** Create a GenAI-powered coach that generates personalized practice questions, evaluates written or spoken responses, and provides structured feedback. Identify strengths, highlight improvement areas, recommend learning resources, and adapt question difficulty based on user performance.

### Explicit requirements checklist extracted from the problem statement (all must be satisfied)
1. Generate personalized practice questions
2. Evaluate written (or spoken — **spoken input deliberately dropped, see Section 4**) responses
3. Provide structured feedback (strengths + improvement areas)
4. Recommend learning resources
5. Adapt question difficulty based on user performance

---

## 3. THE PRODUCT CONCEPT (as decided by the team)

An adaptive web app where a student:
1. Picks a **topic** (e.g., Dynamic Programming, System Design, Behavioral/HR) and a **mode**:
   - **Direct mode** — user already has prior knowledge of the topic, wants questions immediately
   - **Concept-first mode** — user wants a short concept primer before each question
2. Receives an AI-generated question (theory, coding, or behavioral type)
3. Answers via text (or a code editor for coding questions)
4. Receives structured AI feedback: score (0-10), strengths, improvement areas, ideal-answer summary
5. Sees the next question's difficulty adapt automatically based on that score (higher score → harder next question, lower score → easier)
6. Sees a live progress/mastery indicator (a visual ring/gauge) update after every answer
7. Gets curated learning resource links when improvement areas are flagged
8. Can say "I'm satisfied with this topic" at any point, which closes out that topic session and prompts them to pick a new one
9. All activity (questions, answers, scores, sessions) is persisted to a database, keyed by session, so history is queryable later

### The unique differentiating angle (for the "Innovation" judging criterion)
Most competing teams will likely build a generic "upload resume → get random questions → LLM grades you" tool. This project's differentiator is a **visible, transparent, rule-based adaptive difficulty engine** — the difficulty change is not a black box; it's demonstrable live in the demo (answer well → question visibly gets harder; struggle → it visibly eases and offers help). This is paired with genuine, curated resource recommendations tied to specific flagged weaknesses.

---

## 4. SCOPE DECISIONS — WHAT WAS DELIBERATELY CUT AND WHY

These cuts were made deliberately for build-time feasibility in a 10-hour hackathon window. State these openly in the submission's "Solution Overview" as a "next milestone" roadmap — judges give real credit for a credible scalability story even on unbuilt features, as long as it's honest about current state.

| Feature | Decision | Reasoning |
|---|---|---|
| **Spoken/voice answer input** | **Cut entirely** for this version. Text and code input only. | Judged impractical for the actual use case (most users will type, not record themselves out loud during practice), and removing it saves meaningful build time without weakening the core value proposition. |
| **Embedding-based RAG for resource recommendation** | Replaced with a **static keyword-to-link lookup table** (JSON map), not a vector search system. | A deterministic keyword lookup is more reliable in a live demo than a RAG call that could retrieve something irrelevant under time pressure. Mention "semantic RAG via FAISS/pgvector" as a future upgrade in the pitch. |
| **Cross-session "past doubt" memory** (i.e., if a user hits a similar knowledge gap in the future, surface their past related mistake) | **Not built.** Described only as a roadmap item in the pitch/PPT. | This is a genuinely strong differentiating idea but is high-risk to get working reliably in the time available; a half-broken memory feature demoing incorrectly live is worse than not showing it at all. If schema is built (see Section 6, `responses.embedding` column), this can be added later without a redesign. |
| **User authentication** | **Not built.** Single anonymous session per browser, tracked via a client-generated session/user ID. | Full auth is out of scope for a 10-hour hackathon MVP and does not affect any judging criterion. |

---

## 5. TECH STACK (final, do not substitute)

- **Framework:** Next.js 14+ (App Router), TypeScript
- **Styling:** Tailwind CSS
- **LLM Provider:** Groq API, model `llama-3.3-70b-versatile`
- **Database:** Supabase (Postgres)
- **Code editor component (for coding-type questions):** `@monaco-editor/react`
- **Charts (progress/mastery gauge):** `recharts`
- **Deployment:** Vercel

### Why this stack (important context if a different LLM questions the choices)
- **Streamlit was explicitly ruled out** for this build. It was the team's original preferred stack (they have prior Streamlit experience), but **Streamlit cannot be deployed on Vercel** — Streamlit requires a long-running Python process with persistent WebSocket connections, while Vercel is a serverless/edge platform built around short-lived function invocations. This is an architectural incompatibility, not a config issue. Since the team wants to deploy on Vercel from the start, the stack was switched to Next.js (React frontend + API routes as serverless functions), which is natively compatible with Vercel.
- **Groq** is used (not OpenAI or another provider) because the team has existing familiarity with Groq's API from prior projects, it's fast/cheap, and `llama-3.3-70b-versatile` has more than sufficient context window for this use case (each call involves only a few hundred tokens of question/answer/history — token/context limits are not a concern here; the real risk is **rate limiting** on a free/dev tier during a live demo, which is why retry-with-backoff and graceful fallback UI states are mandatory, not optional).
- **Supabase** (not Firebase or a custom backend) because it's Postgres-based (familiar SQL), has a generous free tier, and (optionally, for future RAG) supports `pgvector` for embeddings without needing a separate vector DB.
- **Monaco editor** (not a custom code input) because it's a drop-in React component providing a real code-editor feel (syntax highlighting, VS Code-like experience) with near-zero build cost.

---

## 6. DATABASE SCHEMA (Supabase / Postgres)

Run this SQL in the Supabase SQL editor to set up the database:

```sql
create table users (
  id uuid primary key default gen_random_uuid(),
  session_name text,
  created_at timestamp default now()
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  topic text not null,
  mode text check (mode in ('direct', 'concept_first')) not null,
  status text check (status in ('active', 'completed')) default 'active',
  started_at timestamp default now(),
  ended_at timestamp
);

create table questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id),
  difficulty int check (difficulty between 1 and 5) not null,
  type text check (type in ('theory', 'coding', 'behavioral')) not null,
  question_text text not null,
  expected_points text,
  created_at timestamp default now()
);

create table responses (
  id uuid primary key default gen_random_uuid(),
  question_id uuid references questions(id),
  answer_text text not null,
  score int check (score between 0 and 10),
  strengths text[],
  improvement_areas text[],
  ideal_answer_summary text,
  next_difficulty int,
  created_at timestamp default now()
  -- future: embedding vector(384) column here, for pgvector-based
  -- cross-session "past doubt" semantic memory lookup (see Section 4)
);

create table progress_snapshots (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id),
  mastery_pct int,
  summary_text text,
  created_at timestamp default now()
);
```

---

## 7. ENVIRONMENT VARIABLES

```
GROQ_API_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```
Document these in a committed `.env.example` with blank values. Never commit real keys. Set real values directly in the Vercel dashboard for deployment.

---

## 8. PROJECT FOLDER STRUCTURE

```
/app
  /api/generate-question/route.ts
  /api/evaluate-answer/route.ts
  /api/resources/route.ts
  /api/session/route.ts
  page.tsx
  layout.tsx
/components
  TopicPicker.tsx
  QuestionCard.tsx
  AnswerInput.tsx
  CodeEditor.tsx
  FeedbackCard.tsx
  DifficultyBadge.tsx
  ProgressRing.tsx
  ResourceLinks.tsx
/lib
  groq.ts
  supabase.ts
  difficulty.ts
  resources.ts
  types.ts
```

---

## 9. DETAILED SPEC FOR EACH PIECE

### 9.1 `lib/groq.ts` — Groq client wrapper
A function `callGroq(systemPrompt: string, userPrompt: string): Promise<string>` that calls Groq's chat completion endpoint with `llama-3.3-70b-versatile`, temperature ~0.7. Must include retry-with-backoff (max 2 retries) on rate-limit/network errors. Must never throw an unhandled exception to the caller — always resolve to either a valid string result or a typed error object.

### 9.2 `/api/generate-question` (POST)
**Input:**
```json
{
  "topic": "string",
  "difficulty": "number (1-5)",
  "mode": "direct | concept_first",
  "previousQuestions": ["string"],
  "questionType": "theory | coding | behavioral"
}
```
**Behavior:** System prompt instructs the model to act as an expert interviewer/coach for the given topic, generate ONE question at the specified difficulty, avoid repeating `previousQuestions`, match the requested `questionType`. If `mode === 'concept_first'`, include a 2-3 sentence concept primer before the question.

**Model must respond ONLY with valid JSON** (no markdown fences, no preamble):
```json
{
  "conceptPrimer": "string or null",
  "question": "string",
  "type": "theory | coding | behavioral",
  "expectedPoints": ["string", "..."]
}
```
On JSON parse failure: retry once with a stricter prompt reminder; on second failure, return a clean typed error (never crash the UI). Save the generated question to the `questions` table; return the saved record (with its `id`) to the frontend.

### 9.3 `/api/evaluate-answer` (POST)
**Input:**
```json
{
  "questionId": "string",
  "question": "string",
  "expectedPoints": ["string"],
  "answer": "string",
  "questionType": "string"
}
```
**Behavior:** System prompt instructs the model to act as a strict but fair evaluator, comparing the answer against `expectedPoints`. **Must respond ONLY with valid JSON:**
```json
{
  "score": 0,
  "strengths": ["string"],
  "improvementAreas": ["string"],
  "idealAnswerSummary": "string",
  "nextDifficulty": "easier | same | harder"
}
```
Score range 0-10. The prompt must explicitly instruct that blank/off-topic/nonsensical answers score 0-2 (not be graded generously) — this edge case must be tested before demo day. Save the response to the `responses` table linked to `questionId`. Return the evaluation JSON to the frontend.

### 9.4 `lib/difficulty.ts` — Difficulty engine (pure logic, NO LLM call)
```typescript
function updateDifficulty(currentDifficulty: number, lastScore: number): number {
  // score >= 7  -> increase by 1 (max 5)
  // score <= 4  -> decrease by 1 (min 1)
  // else        -> no change
}
```
This must be a simple, transparent, unit-testable function — this transparency is itself part of the "Innovation" pitch (adaptive difficulty the judge can see and understand, not a black box).

### 9.5 `lib/resources.ts` + `/api/resources` (POST) — Static resource lookup
`lib/resources.ts` is a static JSON map from topic/weak-area keywords to 2-3 curated resource links each. Minimum coverage: dynamic programming, arrays/strings, trees/graphs, system design basics, behavioral/STAR method, OOP concepts.

`/api/resources` takes `{ improvementAreas: string[] }` and returns matching links via simple keyword/substring matching (deliberately NOT embeddings/vector search — see Section 4 for reasoning). Code comments should note this is a placeholder for future embedding-based RAG.

### 9.6 `/api/session` (POST for create, PATCH for complete)
- `POST`: creates a new `sessions` row (topic, mode, user_id).
- `PATCH`: marks a session `completed`, sets `ended_at`, and triggers one more Groq call to generate a 2-3 sentence overall performance summary (input: all scores + improvement areas from the session), saved as a `progress_snapshots` row.

### 9.7 UI Components

- **`TopicPicker.tsx`** — topic dropdown/buttons, mode toggle (direct vs concept-first), "Start Session" button (calls `/api/session` POST).
- **`QuestionCard.tsx`** — displays concept primer (if present), question text, difficulty badge.
- **`AnswerInput.tsx`** — textarea + submit button for theory/behavioral questions. Disabled + loading state while evaluation is in-flight.
- **`CodeEditor.tsx`** — wraps `@monaco-editor/react`, shown instead of `AnswerInput` when `questionType === 'coding'`. Language selectable via small dropdown (JS/Python minimum). Submit sends editor content as the answer through the same evaluation flow.
- **`FeedbackCard.tsx`** — score prominently displayed, strengths as green-tagged list, improvement areas as amber-tagged list, ideal-answer summary in a collapsible section.
- **`DifficultyBadge.tsx`** — visual indicator (e.g., 1-5 dots or labeled badge) that visibly updates after each answer.
- **`ProgressRing.tsx`** — `recharts` RadialBarChart showing session mastery % (rolling average of recent scores × 10).
- **`ResourceLinks.tsx`** — renders resource links from `/api/resources`, shown only when `improvementAreas` is non-empty, appearing after the feedback card.

### 9.8 Main orchestration — `app/page.tsx`
React state: current topic, mode, difficulty, question history, current question object, session id, score history array.

**Full user flow:**
1. `TopicPicker` selection → `/api/session` POST creates session → `/api/generate-question` called
2. `QuestionCard` renders → user answers via `AnswerInput` or `CodeEditor` → `/api/evaluate-answer` called
3. `FeedbackCard` renders → `updateDifficulty()` computed client-side → `ProgressRing` updates → `/api/resources` called if `improvementAreas` non-empty
4. "Next Question" button → `/api/generate-question` called again with updated difficulty + question history
5. "I'm satisfied with this topic" button → `/api/session` PATCH marks completed + saves final snapshot → returns user to `TopicPicker` for a new topic

---

## 10. ERROR HANDLING REQUIREMENTS (non-negotiable, treat as its own build step)

- Every Groq call and every Supabase call wrapped in try/catch.
- Every API route returns a consistent shape: `{ success: boolean, data?: ..., error?: string }`.
- Frontend must never show a raw crash or blank screen — always a friendly inline error message with a retry option.
- All LLM JSON output must be schema-validated before use; on failure, auto-retry the Groq call once with a stricter prompt reminder before surfacing an error to the user.
- Every async action (question generation, evaluation, resource fetch, session completion) must have a visible loading state.

This matters disproportionately for a hackathon demo: an unhandled exception at the wrong live moment is the single most common way teams lose points on "technical feasibility" and "execution capability."

---

## 11. DEPLOYMENT STEPS

1. Confirm `.env.example` is committed with blank values (no real secrets in the repo).
2. Push repo to GitHub.
3. Connect the GitHub repo to Vercel.
4. Add the four real environment variable values in the Vercel project dashboard (not in code).
5. Deploy an empty/blank scaffold to Vercel **first, before writing real features** — this confirms the deployment pipeline works early, so a deployment failure can never be discovered at the last hour.
6. After full build, do a final `vercel --prod` deploy and smoke-test the live URL end-to-end: create session → answer question (both text and code types) → get feedback → confirm difficulty changes → confirm resource links appear → mark topic satisfied → switch topic.

---

## 12. RECOMMENDED BUILD ORDER (do in this exact sequence; confirm each step works before the next)

1. Scaffold Next.js + TypeScript + Tailwind project; push blank deploy to Vercel to confirm pipeline
2. Supabase schema (Section 6) + `lib/supabase.ts` helper functions (createSession, saveQuestion, saveResponse, completeSession, saveSnapshot, getSessionHistory)
3. `lib/groq.ts` wrapper; test standalone with a throwaway script/route
4. `/api/generate-question` — test via curl/Postman with dummy input before building any UI
5. `/api/evaluate-answer` — test with a deliberately bad, medium, and excellent dummy answer to confirm scoring behaves sensibly (this is where most teams lose time if skipped — do not skip)
6. `lib/difficulty.ts` — pure function, unit-testable
7. Core UI components + wire the full loop end-to-end using text answers only (this is the safety-checkpoint milestone — a fully working, if unpolished, product should exist here)
8. Add Monaco code editor for coding-type questions
9. Add static resource lookup (`lib/resources.ts`) + `ResourceLinks` component
10. Add `ProgressRing` + mastery percentage calculation
11. Add "I'm satisfied" / session completion flow (`/api/session` PATCH + AI summary generation)
12. Full error-handling pass across every API route and every component (Section 10)
13. Final deploy + full smoke test on the live Vercel URL

---

## 13. WHAT NOT TO BUILD (explicit out-of-scope list — do not let scope creep back in)

- No voice/audio input — text and code only (see Section 4)
- No embedding-based RAG or vector search — static keyword lookup only (see Section 4)
- No user authentication system — single anonymous client-side session ID is sufficient
- No cross-session "past doubt" semantic memory retrieval — mention only as a future roadmap item in the pitch deck, backed by the `responses` table already being schema-ready for an `embedding` column later

---

## 14. SUBMISSION PACKAGE CHECKLIST (final deliverables required by the hackathon)

- [ ] Problem Statement (Section 2 of this doc, verbatim)
- [ ] Solution Overview — explicitly reference each judging criterion (Section 1): name the innovation angle, state feasibility (fully working live demo), state scalability (pluggable topics, static-to-RAG upgrade path, schema-ready for cross-session memory), state real-world impact (personalized, low-cost interview/exam prep)
- [ ] Technical Approach — summarize the stack (Section 5) and architecture (Sections 6-9)
- [ ] PPT/PDF Presentation
- [ ] 5-Minute Demo/Explanation Video — script should show: topic selection → answer a question well → show difficulty increase live → answer a question poorly → show difficulty decrease + resource links appear → show a coding-type question in the Monaco editor → mark topic satisfied and switch topics
- [ ] GitHub repository link
- [ ] Deployed Vercel URL

---

*End of context document. Any LLM reading this has full context to scaffold, build, and deploy this project from a completely cold start.*
