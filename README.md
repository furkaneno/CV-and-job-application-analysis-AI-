<img width="1920" height="857" alt="Ekran Görüntüsü (823)" src="https://github.com/user-attachments/assets/0c84f544-d4a7-493f-a2ba-04656d68d3fc" />
<img width="1920" height="855" alt="Ekran Görüntüsü (821)" src="https://github.com/user-attachments/assets/94348173-2d87-4cbe-9502-2f03811db016" />
<img width="1920" height="859" alt="Ekran Görüntüsü (822)" src="https://github.com/user-attachments/assets/dcffded0-d54d-4eba-a5bc-b87ba9ded10b" />


# CV Tailorer AI

An AI career advisor, ATS analyzer, and résumé optimization platform —
not just a résumé rewriter. Upload a résumé PDF and a job description
and it tells you exactly how you match, why, what's missing, and what to
do about it: skill-by-skill, experience-entry-by-entry, project-by-project,
plus new portfolio project ideas, a career roadmap, certification
recommendations, and likely interview questions. It works across any
industry — software, finance, healthcare, marketing, engineering, law,
sales, HR, education, construction, manufacturing, and beyond; nothing in
the analysis pipeline assumes a tech role.

The one thing it will still physically edit in your PDF, on request, is
the Summary and Skills text — in place, using your original document as
the template. It never fabricates experience, education, projects,
responsibilities, or certifications; anything you don't have is
reframed as something to learn, with a concrete plan for closing the gap.

## How the analysis pipeline works

Three Groq calls (JSON mode, temperature 0), orchestrated by a single
`/api/analyze` route:

1. **Candidate extraction** — parses the résumé's full text (via
   `pdf-parse`) into a structured profile: education, experience,
   projects, technical/soft skills, languages, certificates,
   achievements, tools, industries, years of experience, strengths,
   and weaknesses.
2. **Job extraction** — parses the job posting into required/preferred
   skills, experience, education, responsibilities, tools, keywords,
   important verbs/nouns, and priority vs. nice-to-have requirements.
   Runs concurrently with step 1.
3. **Synthesis** — compares both profiles and produces: match scores
   (overall + 7 sub-scores), strengths/weaknesses/risks, a
   current-vs-suggested Summary rewrite with explanations, a 4-way
   Skills breakdown (already present / safe to add / do not add /
   missing — each with a reason and impact level), per-experience-entry
   bullet rewrites with reasoning, per-project relevance and reorder
   guidance, new portfolio project ideas (with difficulty, time,
   technologies, and why each matters), a career roadmap, a tiered
   missing-skills breakdown, certification recommendations, and
   interview prep (likely topics, technical and behavioral questions,
   each with why it's likely to come up).

Every recommendation carries a short explanation. "Safe to add" skills
are only ones reasonably supported by evidence already in the résumé —
the model is explicitly instructed never to fabricate capability.

## How it edits the PDF (only when you ask)

On the Summary tab, "Apply suggested Summary & Skills to PDF" sends the
suggested summary and the already-present + safe-to-add skills through
the same in-place PDF editing pipeline as before — nothing else on the
page is touched:

1. `pdfjs-dist` extracts every text run and its precise coordinates.
2. A hierarchical, layout-aware locator (`lib/pdf/locate.ts`) finds the
   Summary and Skills regions — explicit headings first, then an
   intro-paragraph fallback (prose-shape detection) if there's no
   Summary heading, then a technical-block fallback (generic tech
   keyword + list-shape scoring) if there's no Skills heading, all of it
   column-aware so a two-column résumé's sidebar and main content are
   never confused with each other.
3. That geometry is hashed against the PDF's SHA-256 and cached in
   Firestore, so re-uploading the same file never re-analyzes it.
4. `pdf-lib` paints over the original region with a white rectangle and
   draws the new text in the same font/size, wrapped and auto-shrunk to
   fit the original space.

## Getting started

```bash
npm install
cp .env.example .env
# fill in GROQ_API_KEY and the Firebase values (see below)
npm run dev
```

Open http://localhost:3000.

### Groq

Get a free key at https://console.groq.com/keys and set `GROQ_API_KEY`.

### Firebase (free Spark plan)

1. Create a project at https://console.firebase.google.com
2. **Authentication → Sign-in method → Anonymous → Enable**
3. **Firestore Database → Create database** (production mode is fine)
4. Copy your web app config into the `NEXT_PUBLIC_FIREBASE_*` variables
5. Recommended Firestore rules (users only ever touch their own doc):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

The app also runs without Firebase configured — template caching and
history just get skipped, everything else still works.

### Job description scraping

Pasting URLs works out of the box: the app first tries a direct fetch,
then falls back to the free `r.jina.ai` reader for pages that block
scraping. If both fail, you're prompted to paste the text manually — the
app never crashes on a bad URL.

## Notes and limitations

- The PDF locator is a generic heuristic engine, not a universal résumé
  parser — it handles typical single- and two-column layouts with either
  explicit section headings or a clear intro paragraph / tech list well;
  an unusually designed résumé may still come back with a section
  correctly reported as "not found" rather than a guess.
- The Groq synthesis call returns a large JSON object; the parser is
  intentionally permissive (missing optional fields default to empty
  rather than failing the whole response) so a partial response still
  renders a usable dashboard instead of an error page.
- Every dollar figure, price, and time estimate in certifications /
  project ideas is the model's general knowledge, not a live price
  lookup — treat them as ballpark guidance.

### Debugging the locator

`lib/pdf/locate.ts` records a complete decision trace on every run: every
text block extracted (page/text/x/y/width/height), every column-split
candidate tested and why it was accepted or rejected, every line tested
against the heading vocabulary with its normalized form and match/no-match
reason, every candidate section built, and every rejection with its exact
cause. Nothing is ever silently dropped to `null`.

- It prints to the server console automatically (`npm run dev`'s
  terminal). Set `LOCATOR_DEBUG=0` in `.env` to silence it.
- It's also returned as `locatorDebug` in the `/api/pdf/analyze` JSON
  response, so you can inspect the full trace in the browser's Network
  tab without needing terminal access.
