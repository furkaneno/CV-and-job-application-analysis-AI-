import type { SectionRegion, TextRun, LocatorDebugEntry } from "@/lib/types";
import type { PageRuns } from "./extract";
import { GENERIC_TECH_KEYWORDS, PROSE_SIGNAL_WORDS } from "./keywords";

// ── Debug instrumentation ────────────────────────────────────────────────
// Every decision the locator makes is recorded here — which headings were
// found, which candidate sections were built, which were rejected and why,
// every text block that was extracted, and every normalized heading
// comparison. Nothing is ever silently dropped: if a region ends up null,
// the log always contains the reason. Set LOCATOR_DEBUG=0 to silence the
// console output (the structured log is still returned either way so the
// API route can surface it).
const CONSOLE_ENABLED = process.env.LOCATOR_DEBUG !== "0";

export class LocatorDebug {
  entries: LocatorDebugEntry[] = [];

  log(step: string, message: string, data?: unknown): void {
    this.entries.push({ step, message, data });
    if (CONSOLE_ENABLED) {
      // eslint-disable-next-line no-console
      console.log(`[locator:${step}] ${message}`, data !== undefined ? data : "");
    }
  }
}

// ── Heading vocabularies (Priority 1) ──────────────────────────────────
const SUMMARY_HEADINGS = [
  "summary",
  "professional summary",
  "career summary",
  "profile",
  "professional profile",
  "about me",
  "career objective",
  "objective",
  "personal statement",
  "executive summary"
];

const SKILLS_HEADINGS = [
  "skills",
  "technical skills",
  "core skills",
  "key skills",
  "core competencies",
  "competencies",
  "technologies",
  "technical proficiencies",
  "areas of expertise"
];

// Headings that mark "we've left whatever section we were scanning" —
// used both to stop an explicit-heading section and to bound the
// Priority 2 intro-paragraph search.
const MAJOR_SECTION_HEADINGS = [
  ...SUMMARY_HEADINGS,
  ...SKILLS_HEADINGS,
  "experience",
  "work experience",
  "professional experience",
  "employment history",
  "education",
  "projects",
  "certifications",
  "licenses",
  "languages",
  "awards",
  "honors",
  "publications",
  "references",
  "interests",
  "hobbies",
  "volunteer",
  "volunteering",
  "activities",
  "achievements",
  "training",
  "contact",
  "contact information"
];

// ── Low-level line model ────────────────────────────────────────────────
interface Line {
  page: number;
  y: number;
  x: number;
  maxX: number;
  fontSize: number;
  maxFontSize: number;
  text: string;
  runs: TextRun[];
}

function groupIntoLines(page: number, runs: TextRun[]): Line[] {
  const sorted = [...runs].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: Line[] = [];
  const Y_TOLERANCE = 2.5;

  for (const run of sorted) {
    const last = lines[lines.length - 1];
    // Only fold a run into the previous line if it's on the same
    // baseline AND horizontally contiguous with it. Two runs can share
    // a y-coordinate while belonging to entirely different columns (a
    // sidebar heading lining up with a body paragraph, for example) —
    // without the horizontal-gap check those would wrongly merge into
    // one "line" that spans both columns, corrupting column detection
    // and section boundaries downstream.
    const gapThreshold = Math.max(last?.maxFontSize ?? 0, run.fontSize) * 6;
    const gap = last ? run.x - last.maxX : Infinity;
    const isContiguous = gap > -1.5 && gap < gapThreshold;

    if (last && Math.abs(last.y - run.y) <= Y_TOLERANCE && isContiguous) {
      last.text += (last.text.endsWith(" ") ? "" : " ") + run.text;
      last.maxX = Math.max(last.maxX, run.x + run.width);
      last.fontSize = Math.min(last.fontSize, run.fontSize);
      last.maxFontSize = Math.max(last.maxFontSize, run.fontSize);
      last.runs.push(run);
    } else {
      lines.push({
        page,
        y: run.y,
        x: run.x,
        maxX: run.x + run.width,
        fontSize: run.fontSize,
        maxFontSize: run.fontSize,
        text: run.text,
        runs: [run]
      });
    }
  }
  // Re-sort: the same-y-different-column case above can leave two lines
  // for one visual row in insertion (not strict y/x) order; downstream
  // column detection sorts within each column again, so this only needs
  // to be a stable global top-to-bottom ordering.
  return lines.sort((a, b) => b.y - a.y || a.x - b.x);
}

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/[:•\-–—]+$/g, "").trim();
}

/**
 * Same matching rule as before, but returns the full comparison detail
 * (normalized text, which heading — if any — matched, and why) so every
 * call site can log it instead of only a boolean.
 */
function matchExplain(
  line: string,
  headings: string[]
): { normalized: string; matched: string | null; reason: string } {
  const n = normalize(line);
  if (n.length === 0) {
    return { normalized: n, matched: null, reason: "empty after normalization" };
  }
  for (const h of headings) {
    // Exact match has no length limit — a heading is a heading no matter
    // how long its full text is. This matches the original (pre-rewrite)
    // behavior; the fuzzy startsWith match below still caps at 40 chars
    // so we don't accidentally treat a long sentence that merely begins
    // with a heading word (e.g. "Skills I've picked up over many years
    // include...") as a section heading.
    if (n === h) return { normalized: n, matched: h, reason: "exact match" };
    if (n === h.replace(/\s+/g, "")) {
      return { normalized: n, matched: h, reason: "collapsed-whitespace match" };
    }
  }
  if (n.length > 40) {
    return { normalized: n, matched: null, reason: `normalized length ${n.length} > 40 cap (fuzzy match only)` };
  }
  for (const h of headings) {
    if (n.startsWith(h)) return { normalized: n, matched: h, reason: "starts-with match" };
  }
  return { normalized: n, matched: null, reason: "no heading matched" };
}

function matchesAny(line: string, headings: string[]): boolean {
  return matchExplain(line, headings).matched !== null;
}

function guessFontFamily(fontName: string): "helvetica" | "times" | "courier" {
  const n = fontName.toLowerCase();
  if (n.includes("times") || n.includes("serif") || n.includes("georgia")) return "times";
  if (n.includes("courier") || n.includes("mono")) return "courier";
  return "helvetica";
}

function lineSummary(l: Line) {
  return {
    page: l.page,
    text: l.text,
    x: Math.round(l.x * 10) / 10,
    y: Math.round(l.y * 10) / 10,
    width: Math.round((l.maxX - l.x) * 10) / 10,
    height: Math.round(l.maxFontSize * 10) / 10
  };
}

// ── Priority 4: column detection ────────────────────────────────────────
// Resumes are not guaranteed to read top-to-bottom across the full page
// width. Before looking for any section, we detect whether the page is
// laid out as one column or two, and split lines accordingly so every
// later step scans each column independently in its own reading order.
interface ColumnBand {
  x0: number;
  x1: number;
  lines: Line[];
}

function detectColumnSplit(lines: Line[], pageWidth: number, dbg: LocatorDebug): number | null {
  if (lines.length < 10) {
    dbg.log(
      "column-detect",
      `Only ${lines.length} lines on this page (< 10 minimum) — skipping column detection, treating as single column.`
    );
    return null;
  }

  const loBound = pageWidth * 0.28;
  const hiBound = pageWidth * 0.72;
  const step = pageWidth * 0.02;
  const margin = pageWidth * 0.01;

  let best: { split: number; crossingRatio: number; balance: number } | null = null;
  const candidates: { split: number; left: number; right: number; crossing: number; crossingRatio: number; rejected: string | null }[] = [];

  for (let split = loBound; split <= hiBound; split += step) {
    let left = 0;
    let right = 0;
    let crossing = 0;

    for (const line of lines) {
      const startsLeft = line.x < split - margin;
      const endsRight = line.maxX > split + margin;
      if (startsLeft && endsRight) {
        crossing++;
      } else if (endsRight) {
        right++;
      } else {
        left++;
      }
    }

    const crossingRatio = crossing / lines.length;
    let rejected: string | null = null;
    if (left < 4) rejected = `left count ${left} < 4`;
    else if (right < 4) rejected = `right count ${right} < 4`;
    else if (crossingRatio > 0.12) rejected = `crossing ratio ${crossingRatio.toFixed(2)} > 0.12`;

    const balance = Math.abs(left - right) / lines.length;
    candidates.push({ split: Math.round(split), left, right, crossing, crossingRatio: Math.round(crossingRatio * 100) / 100, rejected });

    if (rejected) continue;

    if (
      !best ||
      crossingRatio < best.crossingRatio - 0.02 ||
      (Math.abs(crossingRatio - best.crossingRatio) <= 0.02 && balance < best.balance)
    ) {
      best = { split, crossingRatio, balance };
    }
  }

  dbg.log("column-detect", `Tested ${candidates.length} candidate split positions on a ${Math.round(pageWidth)}pt-wide page.`, candidates);

  if (best) {
    dbg.log("column-detect", `Chose two-column split at x=${Math.round(best.split)} (crossingRatio=${best.crossingRatio.toFixed(2)}).`);
  } else {
    dbg.log("column-detect", "No candidate split satisfied the left>=4/right>=4/crossingRatio<=0.12 thresholds — treating page as single column.");
  }

  return best ? best.split : null;
}

/** Splits a page's lines into one or two column bands, in reading order. */
function detectColumns(pageData: PageRuns, lines: Line[], dbg: LocatorDebug): ColumnBand[] {
  const split = detectColumnSplit(lines, pageData.width, dbg);
  if (split === null) {
    const band = { x0: 0, x1: pageData.width, lines: [...lines].sort((a, b) => b.y - a.y) };
    dbg.log("column-assign", `Single column band with ${band.lines.length} lines.`, band.lines.map(lineSummary));
    return [band];
  }

  const left: Line[] = [];
  const right: Line[] = [];
  for (const line of lines) {
    const center = (line.x + line.maxX) / 2;
    (center < split ? left : right).push(line);
  }
  left.sort((a, b) => b.y - a.y);
  right.sort((a, b) => b.y - a.y);

  const bands: ColumnBand[] = [];
  if (left.length > 0) {
    bands.push({ x0: 0, x1: split, lines: left });
    dbg.log("column-assign", `Left column band (x < ${Math.round(split)}): ${left.length} lines.`, left.map(lineSummary));
  }
  if (right.length > 0) {
    bands.push({ x0: split, x1: pageData.width, lines: right });
    dbg.log("column-assign", `Right column band (x >= ${Math.round(split)}): ${right.length} lines.`, right.map(lineSummary));
  }
  return bands;
}

// ── Region construction ─────────────────────────────────────────────────
function buildRegion(pageIdx: number, bodyLines: Line[]): SectionRegion | null {
  if (bodyLines.length === 0) return null;

  const allX = bodyLines.map((l) => l.x);
  const allMaxX = bodyLines.map((l) => l.maxX);
  const first = bodyLines[0]!;
  const last = bodyLines[bodyLines.length - 1]!;
  const top = first.y + first.maxFontSize;
  const bottom = last.y;
  const fontSizes = bodyLines.flatMap((l) => l.runs.map((r) => r.fontSize));
  const avgFontSize = fontSizes.reduce((a, b) => a + b, 0) / Math.max(fontSizes.length, 1);
  const lineHeight =
    bodyLines.length > 1
      ? (first.y - last.y) / (bodyLines.length - 1)
      : avgFontSize * 1.4;
  const firstFontName = bodyLines[0]?.runs[0]?.fontName ?? "";

  return {
    page: pageIdx,
    x: Math.min(...allX),
    y: bottom,
    width: Math.max(...allMaxX) - Math.min(...allX),
    height: Math.max(top - bottom, avgFontSize),
    fontSize: Math.round(avgFontSize * 10) / 10 || 10,
    lineHeight: Math.round(lineHeight * 10) / 10 || avgFontSize * 1.4 || 12,
    fontFamily: guessFontFamily(firstFontName),
    bold: /bold/i.test(firstFontName),
    originalText: bodyLines.map((l) => l.text.trim()).join("\n")
  };
}

// ── Priority 1: explicit heading detection (scoped to one column) ──────
interface HeadingMatch {
  page: number;
  headingIndex: number;
  region: SectionRegion;
}

function findExplicitSections(
  pageIdx: number,
  columnLines: Line[],
  headings: string[],
  label: string,
  dbg: LocatorDebug
): HeadingMatch[] {
  const matches: HeadingMatch[] = [];

  for (let i = 0; i < columnLines.length; i++) {
    const line = columnLines[i];
    if (!line) continue;

    const explain = matchExplain(line.text, headings);
    dbg.log(
      `heading-scan:${label}`,
      `page ${pageIdx} line "${line.text}" → normalized "${explain.normalized}" → ${
        explain.matched ? `MATCHED "${explain.matched}" (${explain.reason})` : `no match (${explain.reason})`
      }`
    );
    if (!explain.matched) continue;

    dbg.log(`heading-found:${label}`, `Explicit heading found: "${line.text}" on page ${pageIdx} at y=${Math.round(line.y)}.`);

    const bodyLines: Line[] = [];
    let lastY = line.y;

    for (let j = i + 1; j < columnLines.length; j++) {
      const next = columnLines[j];
      if (!next) break;

      const stopExplain = matchExplain(next.text, MAJOR_SECTION_HEADINGS);
      if (stopExplain.matched) {
        dbg.log(
          `body-collect:${label}`,
          `Stopped collecting body for "${line.text}": next line "${next.text}" matched major-section heading "${stopExplain.matched}".`
        );
        break;
      }

      const gap = lastY - next.y;
      if (bodyLines.length > 0 && gap > next.maxFontSize * 3) {
        dbg.log(
          `body-collect:${label}`,
          `Stopped collecting body for "${line.text}": vertical gap ${Math.round(gap)} to line "${next.text}" exceeds ${Math.round(
            next.maxFontSize * 3
          )} (3x font size).`
        );
        break;
      }

      dbg.log(`body-collect:${label}`, `Accepted body line for "${line.text}": "${next.text}"`, lineSummary(next));
      bodyLines.push(next);
      lastY = next.y;
    }

    if (bodyLines.length === 0) {
      dbg.log(
        `rejected:${label}`,
        `REJECTED candidate section for heading "${line.text}": zero body lines were collected (heading was immediately followed by another major-section heading, or was the last line in its column).`
      );
      continue;
    }

    const region = buildRegion(pageIdx, bodyLines);
    if (region) {
      dbg.log(`candidate:${label}`, `Candidate section built for heading "${line.text}".`, {
        heading: line.text,
        bodyLineCount: bodyLines.length,
        originalText: region.originalText,
        box: { page: region.page, x: region.x, y: region.y, width: region.width, height: region.height }
      });
      matches.push({ page: pageIdx, headingIndex: i, region });
    }
  }

  return matches;
}

// ── Priority 2: introductory paragraph (no Summary heading present) ────
const EMAIL_RE = /\S+@\S+\.\S+/;
const PHONE_RE = /(\+?\d[\d\-\s().]{7,}\d)/;
const URL_RE = /https?:\/\/|linkedin\.com|github\.com|www\./i;

function isContactLikeLine(text: string): boolean {
  return EMAIL_RE.test(text) || PHONE_RE.test(text) || URL_RE.test(text);
}

function looksLikeProseBlock(lines: Line[], dbg: LocatorDebug): boolean {
  if (lines.length === 0) {
    dbg.log("intro-paragraph", "REJECTED: candidate block is empty.");
    return false;
  }
  const text = lines.map((l) => l.text).join(" ");
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 8 || words.length > 220) {
    dbg.log("intro-paragraph", `REJECTED: word count ${words.length} outside the 8-220 prose range.`);
    return false;
  }

  const commas = (text.match(/,/g) || []).length;
  const bulletish = lines.filter((l) => /^[•\-*▪◦]/.test(l.text.trim())).length;
  if (bulletish / lines.length > 0.3) {
    dbg.log("intro-paragraph", `REJECTED: ${bulletish}/${lines.length} lines look like bullet points, not prose.`);
    return false;
  }

  const stopwordHits = words.filter((w) =>
    PROSE_SIGNAL_WORDS.has(w.toLowerCase().replace(/[^a-z]/g, ""))
  ).length;
  const stopwordRatio = stopwordHits / words.length;

  if (!(stopwordRatio > 0.08 && commas < words.length * 0.4)) {
    dbg.log(
      "intro-paragraph",
      `REJECTED: stopwordRatio=${stopwordRatio.toFixed(2)} (need >0.08) / commas=${commas} vs limit ${(words.length * 0.4).toFixed(1)}.`
    );
    return false;
  }

  dbg.log("intro-paragraph", `ACCEPTED as prose block: stopwordRatio=${stopwordRatio.toFixed(2)}, commas=${commas}, words=${words.length}.`);
  return true;
}

/**
 * Finds the block of text that sits below the contact/header area and
 * above the first recognized major-section heading, in the column most
 * likely to be the résumé's main content flow. This is the fallback used
 * when no explicit Summary/Profile/Objective heading exists.
 */
function findIntroParagraph(
  pageIdx: number,
  columnLines: Line[],
  dbg: LocatorDebug
): SectionRegion | null {
  let start = 0;
  while (start < columnLines.length && start < 8) {
    const line = columnLines[start];
    if (!line) break;
    const wordCount = line.text.split(/\s+/).filter(Boolean).length;
    const isShortHeaderish = start < 3 && wordCount <= 5 && line.maxFontSize >= 9;
    if (isContactLikeLine(line.text) || isShortHeaderish) {
      dbg.log("intro-paragraph", `Skipping header-block line ${start}: "${line.text}" (contact-like or short header line).`);
      start++;
      continue;
    }
    break;
  }

  const candidate: Line[] = [];
  for (let i = start; i < columnLines.length; i++) {
    const line = columnLines[i];
    if (!line) break;
    const stopExplain = matchExplain(line.text, MAJOR_SECTION_HEADINGS);
    if (stopExplain.matched) {
      dbg.log("intro-paragraph", `Stopped gathering candidate at line "${line.text}" — matched major-section heading "${stopExplain.matched}".`);
      break;
    }
    candidate.push(line);
    if (candidate.length >= 10) break;
  }

  dbg.log("intro-paragraph", `Candidate block (page ${pageIdx}): ${candidate.length} lines.`, candidate.map(lineSummary));

  if (!looksLikeProseBlock(candidate, dbg)) return null;
  return buildRegion(pageIdx, candidate);
}

// ── Priority 3: technical skills block (no Skills heading present) ─────
function scoreLineAsSkillsList(text: string): number {
  const tokens = text
    .split(/[,•|/]/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length < 2) return 0;

  let techHits = 0;
  let shortTokens = 0;
  for (const token of tokens) {
    const norm = token.toLowerCase();
    if (GENERIC_TECH_KEYWORDS.has(norm)) techHits++;
    if (token.split(/\s+/).length <= 2 && token.length <= 20) shortTokens++;
  }

  return techHits * 2 + (shortTokens / tokens.length) * tokens.length * 0.5;
}

/**
 * Scans a column for a contiguous run of lines that reads like a
 * technology/tool list (comma- or pipe-separated short tokens, high hit
 * rate against a generic technology vocabulary) rather than prose. Used
 * only when no explicit Skills/Technologies heading was found.
 */
function findTechnicalBlock(pageIdx: number, columnLines: Line[], dbg: LocatorDebug): SectionRegion | null {
  const scored = columnLines.map((line) => scoreLineAsSkillsList(line.text));
  dbg.log(
    "tech-block",
    `Scored ${columnLines.length} lines for skills-list-likeness on page ${pageIdx}.`,
    columnLines.map((l, i) => ({ text: l.text, score: Math.round((scored[i] ?? 0) * 100) / 100 }))
  );

  let bestStart = -1;
  let bestEnd = -1;
  let bestScore = 0;
  let curStart = -1;
  let curScore = 0;

  for (let i = 0; i < columnLines.length; i++) {
    const s = scored[i] ?? 0;
    if (s > 0.5) {
      if (curStart === -1) curStart = i;
      curScore += s;
    } else if (curStart !== -1) {
      if (curScore > bestScore) {
        bestScore = curScore;
        bestStart = curStart;
        bestEnd = i - 1;
      }
      curStart = -1;
      curScore = 0;
    }
  }
  if (curStart !== -1 && curScore > bestScore) {
    bestScore = curScore;
    bestStart = curStart;
    bestEnd = columnLines.length - 1;
  }

  if (bestStart === -1 || bestScore < 2) {
    dbg.log("tech-block", `REJECTED: best contiguous score ${bestScore.toFixed(2)} < required minimum 2.`);
    return null;
  }

  const bodyLines = columnLines.slice(bestStart, bestEnd + 1);
  dbg.log("tech-block", `ACCEPTED technical block: lines ${bestStart}-${bestEnd}, score ${bestScore.toFixed(2)}.`, bodyLines.map(lineSummary));
  return buildRegion(pageIdx, bodyLines);
}

// ── Public API ───────────────────────────────────────────────────────────
export interface LocatedSections {
  summaryRegion: SectionRegion | null;
  skillsRegion: SectionRegion | null;
  debug: LocatorDebugEntry[];
}

/**
 * Hierarchical, layout-aware section locator.
 *
 * 1) Explicit heading match (Summary/Profile/Objective, Skills/Technologies…)
 * 2) If no Summary heading: the introductory paragraph below the contact
 *    block and above the first major section, detected by prose shape.
 * 3) If no Skills heading: the densest technology/tool list block,
 *    detected by generic keyword + short-token scoring.
 * 4) Column-aware: page layout is split into 1 or 2 columns first, and
 *    every step above runs independently per column in its own reading
 *    order — nothing assumes a single linear top-to-bottom flow.
 * 5) Only returns null for a section when no explicit heading AND no
 *    layout-based candidate could be found anywhere in the document —
 *    and every step of that decision is recorded in the debug log.
 *
 * This is a generic heuristic engine — it contains no logic tied to any
 * individual résumé's wording or layout.
 */
export function locateSections(pages: PageRuns[]): LocatedSections {
  const dbg = new LocatorDebug();
  const explicitSummary: HeadingMatch[] = [];
  const explicitSkills: HeadingMatch[] = [];
  const columnsByPage: { pageIdx: number; columns: ColumnBand[] }[] = [];

  for (const pageData of pages) {
    dbg.log("extract", `Page ${pageData.page}: ${pageData.runs.length} raw text runs, ${pageData.width}x${pageData.height}pt.`);
    const lines = groupIntoLines(pageData.page, pageData.runs);
    dbg.log("extract", `Page ${pageData.page}: grouped into ${lines.length} text lines.`, lines.map(lineSummary));

    const columns = detectColumns(pageData, lines, dbg);
    columnsByPage.push({ pageIdx: pageData.page, columns });

    for (const [colIdx, column] of columns.entries()) {
      explicitSummary.push(
        ...findExplicitSections(pageData.page, column.lines, SUMMARY_HEADINGS, `summary/p${pageData.page}c${colIdx}`, dbg)
      );
      explicitSkills.push(
        ...findExplicitSections(pageData.page, column.lines, SKILLS_HEADINGS, `skills/p${pageData.page}c${colIdx}`, dbg)
      );
    }
  }

  let summaryRegion = explicitSummary[0]?.region ?? null;
  let skillsRegion = explicitSkills[0]?.region ?? null;

  dbg.log(
    "priority-1-result",
    `Explicit heading pass complete: ${explicitSummary.length} summary candidate(s), ${explicitSkills.length} skills candidate(s).`
  );

  // Priority 2 fallback: introductory paragraph.
  if (!summaryRegion) {
    dbg.log("priority-2", "No explicit Summary heading found anywhere — falling back to intro-paragraph detection.");
    outer: for (const { pageIdx, columns } of columnsByPage) {
      const ordered = [...columns].sort((a, b) => b.x1 - b.x0 - (a.x1 - a.x0));
      for (const column of ordered) {
        const found = findIntroParagraph(pageIdx, column.lines, dbg);
        if (found) {
          summaryRegion = found;
          dbg.log("priority-2", `Intro-paragraph fallback succeeded on page ${pageIdx}.`);
          break outer;
        }
      }
    }
    if (!summaryRegion) {
      dbg.log("priority-2", "Intro-paragraph fallback FAILED on every column of every page — summaryRegion will be null.");
    }
  }

  // Priority 3 fallback: technical/tools list block.
  if (!skillsRegion) {
    dbg.log("priority-3", "No explicit Skills heading found anywhere — falling back to technical-block detection.");
    let best: { region: SectionRegion; score: number } | null = null;
    for (const { pageIdx, columns } of columnsByPage) {
      for (const column of columns) {
        const found = findTechnicalBlock(pageIdx, column.lines, dbg);
        if (found) {
          const score = found.originalText.length;
          if (!best || score > best.score) best = { region: found, score };
        }
      }
    }
    skillsRegion = best?.region ?? null;
    if (skillsRegion) {
      dbg.log("priority-3", "Technical-block fallback succeeded.");
    } else {
      dbg.log("priority-3", "Technical-block fallback FAILED on every column of every page — skillsRegion will be null.");
    }
  }

  dbg.log("final", `RESULT: summaryRegion=${summaryRegion ? "FOUND" : "NULL"}, skillsRegion=${skillsRegion ? "FOUND" : "NULL"}.`);

  return { summaryRegion, skillsRegion, debug: dbg.entries };
}

// Backwards-compatible named exports for callers that only need one region.
export function locateSummaryRegion(pages: PageRuns[]): SectionRegion | null {
  return locateSections(pages).summaryRegion;
}

export function locateSkillsRegion(pages: PageRuns[]): SectionRegion | null {
  return locateSections(pages).skillsRegion;
}
