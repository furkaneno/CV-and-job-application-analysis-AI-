import Groq from "groq-sdk";
import type {
  CandidateProfile,
  JobAnalysis,
  MatchAnalysis,
  Recommendations,
  NewProjectIdea,
  CareerRoadmap,
  MissingSkillsBreakdown,
  CertificationRecommendation,
  InterviewPrep,
  ImpactLevel,
  ConfidenceLevel,
  DifficultyLevel,
  RelevanceLevel,
  ReorderAction
} from "@/lib/types";

const MODEL = "llama-3.3-70b-versatile";

function getClient(): Groq {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY is missing. Add it to your .env file (see .env.example)."
    );
  }
  return new Groq({ apiKey });
}

async function completeJson(
  system: string,
  user: string,
  maxTokens: number
): Promise<unknown> {
  const client = getClient();
  const completion = await client.chat.completions.create({
    model: MODEL,
    temperature: 0,
    max_tokens: maxTokens,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user }
    ]
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) throw new Error("The AI returned an empty response.");

  try {
    return JSON.parse(raw);
  } catch {
    throw new Error("The AI returned malformed JSON. Please try again.");
  }
}

// ── Small, permissive coercion helpers ──────────────────────────────────
// The schemas below are large. Rather than rejecting an otherwise-useful
// response over one missing optional field, every field is coerced to a
// safe default so a partial AI response still renders a usable dashboard.
function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}
function strArr(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}
function num(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : fallback;
}
function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}
function obj(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {};
}
function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

const IMPACT_LEVELS = ["low", "medium", "high", "very-high"] as const;
const CONFIDENCE_LEVELS = ["low", "medium", "high"] as const;
const DIFFICULTY_LEVELS = ["beginner", "intermediate", "advanced"] as const;
const RELEVANCE_LEVELS = ["high", "medium", "low"] as const;
const REORDER_ACTIONS = ["move-up", "keep", "remove"] as const;

// ── Step 1: candidate profile extraction ───────────────────────────────
const CANDIDATE_SYSTEM_PROMPT = `You are an expert résumé parser that works across ALL industries
(software, finance, healthcare, marketing, engineering, law, sales, HR,
education, construction, manufacturing, and beyond). Never assume the
candidate is in tech.

Read the résumé text and extract a structured profile. Only use
information that is actually present or directly inferable (e.g. years
of experience computed from listed date ranges) — never invent
employers, degrees, projects, or skills.

Respond ONLY with a single minified JSON object, no markdown fences, no
commentary, with this exact shape:
{
  "personalInfo": {"name": string, "location": string, "email": string, "phone": string},
  "education": [{"degree": string, "institution": string, "field": string, "year": string}],
  "experience": [{"title": string, "company": string, "duration": string, "industry": string, "bullets": string[]}],
  "projects": [{"name": string, "description": string, "technologies": string[]}],
  "technicalSkills": string[],
  "softSkills": string[],
  "languages": string[],
  "certificates": string[],
  "achievements": string[],
  "responsibilities": string[],
  "leadership": string[],
  "tools": string[],
  "technologies": string[],
  "industries": string[],
  "domains": string[],
  "yearsOfExperience": number,
  "strengths": string[],
  "weaknesses": string[]
}
"weaknesses" should be gaps relevant to typical hiring in the candidate's
own field (e.g. limited leadership experience, no certifications) — never
personal or sensitive characteristics.`;

export async function extractCandidateProfile(resumeText: string): Promise<CandidateProfile> {
  const data = obj(
    await completeJson(
      CANDIDATE_SYSTEM_PROMPT,
      `RÉSUMÉ TEXT:\n${resumeText}`,
      4000
    )
  );

  const personal = obj(data.personalInfo);

  return {
    personalInfo: {
      name: str(personal.name),
      location: str(personal.location),
      email: str(personal.email),
      phone: str(personal.phone)
    },
    education: arr(data.education).map((e) => {
      const x = obj(e);
      return {
        degree: str(x.degree),
        institution: str(x.institution),
        field: str(x.field),
        year: str(x.year)
      };
    }),
    experience: arr(data.experience).map((e) => {
      const x = obj(e);
      return {
        title: str(x.title),
        company: str(x.company),
        duration: str(x.duration),
        industry: str(x.industry),
        bullets: strArr(x.bullets)
      };
    }),
    projects: arr(data.projects).map((p) => {
      const x = obj(p);
      return {
        name: str(x.name),
        description: str(x.description),
        technologies: strArr(x.technologies)
      };
    }),
    technicalSkills: strArr(data.technicalSkills),
    softSkills: strArr(data.softSkills),
    languages: strArr(data.languages),
    certificates: strArr(data.certificates),
    achievements: strArr(data.achievements),
    responsibilities: strArr(data.responsibilities),
    leadership: strArr(data.leadership),
    tools: strArr(data.tools),
    technologies: strArr(data.technologies),
    industries: strArr(data.industries),
    domains: strArr(data.domains),
    yearsOfExperience: typeof data.yearsOfExperience === "number" ? data.yearsOfExperience : 0,
    strengths: strArr(data.strengths),
    weaknesses: strArr(data.weaknesses)
  };
}

// ── Step 2: job posting analysis ────────────────────────────────────────
const JOB_SYSTEM_PROMPT = `You are an expert job-posting analyst that works across ALL industries.
Never assume the role is a software role.

Read the job posting text and extract a structured analysis. Only use
information stated or clearly implied in the posting.

Respond ONLY with a single minified JSON object, no markdown fences, no
commentary, with this exact shape:
{
  "requiredSkills": string[],
  "preferredSkills": string[],
  "requiredExperience": string,
  "preferredExperience": string,
  "requiredEducation": string,
  "responsibilities": string[],
  "tools": string[],
  "technologies": string[],
  "frameworks": string[],
  "certificates": string[],
  "softSkills": string[],
  "industry": string,
  "keywords": string[],
  "importantVerbs": string[],
  "importantNouns": string[],
  "priorityRequirements": string[],
  "niceToHaveRequirements": string[]
}`;

export async function extractJobAnalysis(jobDescription: string): Promise<JobAnalysis> {
  const data = obj(
    await completeJson(JOB_SYSTEM_PROMPT, `JOB POSTING:\n${jobDescription}`, 3000)
  );

  return {
    requiredSkills: strArr(data.requiredSkills),
    preferredSkills: strArr(data.preferredSkills),
    requiredExperience: str(data.requiredExperience),
    preferredExperience: str(data.preferredExperience),
    requiredEducation: str(data.requiredEducation),
    responsibilities: strArr(data.responsibilities),
    tools: strArr(data.tools),
    technologies: strArr(data.technologies),
    frameworks: strArr(data.frameworks),
    certificates: strArr(data.certificates),
    softSkills: strArr(data.softSkills),
    industry: str(data.industry),
    keywords: strArr(data.keywords),
    importantVerbs: strArr(data.importantVerbs),
    importantNouns: strArr(data.importantNouns),
    priorityRequirements: strArr(data.priorityRequirements),
    niceToHaveRequirements: strArr(data.niceToHaveRequirements)
  };
}

// ── Step 3+4: match analysis + full recommendation synthesis ───────────
const SYNTHESIS_SYSTEM_PROMPT = `You are simultaneously an experienced recruiter, a senior career coach,
and an ATS optimization expert, working across ALL industries (software,
finance, healthcare, marketing, engineering, law, sales, HR, education,
construction, manufacturing, and beyond). Never hardcode or assume a
software/tech context — adapt entirely to the candidate's actual field.

You will receive a CANDIDATE PROFILE (structured JSON) and a JOB ANALYSIS
(structured JSON), both already extracted from a résumé and a job
posting. Compare them deeply and produce match scoring plus complete,
actionable recommendations.

ABSOLUTE RULES — never violate these:
- Never fabricate experience, employers, education, projects,
  responsibilities, or certifications the candidate does not have.
- Every "safeToAdd" skill must be one the candidate could truthfully add
  based on evidence in their profile (e.g. clearly implied by a project
  or role) — never invent capability from nothing.
- Every recommendation must include a short, concrete explanation.
- For any gap, recommend LEARNING it (new project, certification, skill
  to develop) — never suggest pretending the candidate already has it.
- "impact" fields must be one of: "low", "medium", "high", "very-high".

Respond ONLY with a single minified JSON object, no markdown fences, no
commentary, with this exact shape:
{
  "matchAnalysis": {
    "overallScore": number, "technicalMatch": number, "experienceMatch": number,
    "educationMatch": number, "softSkillMatch": number, "keywordMatch": number,
    "industryMatch": number, "responsibilityMatch": number,
    "strengths": string[], "weaknesses": string[], "risks": string[],
    "confidenceLevel": "low"|"medium"|"high"
  },
  "recommendations": {
    "summary": {
      "current": string, "suggested": string, "changeExplanations": string[],
      "keywordsAdded": string[], "keywordsRemoved": string[], "atsImprovementNote": string
    },
    "skills": {
      "alreadyPresent": string[],
      "safeToAdd": [{"skill": string, "reason": string, "impact": "low"|"medium"|"high"|"very-high"}],
      "doNotAdd": [{"skill": string, "reason": string, "impact": "low"|"medium"|"high"|"very-high"}],
      "missing": [{"skill": string, "reason": string, "impact": "low"|"medium"|"high"|"very-high"}]
    },
    "experience": [{
      "title": string, "company": string, "originalBullets": string[],
      "suggestedBullets": string[], "reasoning": string[],
      "impact": "low"|"medium"|"high"|"very-high"
    }],
    "projects": [{
      "name": string, "relevance": "high"|"medium"|"low", "reorder": "move-up"|"keep"|"remove",
      "suggestion": string, "technologiesToEmphasize": string[]
    }]
  },
  "newProjectIdeas": [{
    "name": string, "difficulty": "beginner"|"intermediate"|"advanced",
    "estimatedTime": string, "technologies": string[], "skillsGained": string[],
    "atsReason": string, "recruiterValue": string, "githubValue": string,
    "resumeValue": string, "learningResources": string[]
  }],
  "careerRoadmap": {
    "currentLevel": string, "nextSkills": string[], "nextProjects": string[],
    "nextCertifications": string[], "estimatedAtsImprovement": string,
    "estimatedEmployabilityImprovement": string
  },
  "missingSkills": {
    "critical": string[], "important": string[], "optional": string[], "niceToHave": string[]
  },
  "certifications": [{
    "name": string, "difficulty": "beginner"|"intermediate"|"advanced",
    "price": string, "studyTime": string, "industryRecognition": string, "reason": string
  }],
  "interviewPrep": {
    "likelyTopics": string[],
    "technicalQuestions": [{"question": string, "why": string}],
    "behavioralQuestions": [{"question": string, "why": string}]
  }
}
Keep arrays reasonably sized (roughly 3-8 items each, "experience"
covering every entry given, "newProjectIdeas" 2-4 ideas,
"certifications" 2-4 items, 4-6 questions per interview category) so the
response stays well-formed JSON.`;

interface SynthesisResult {
  matchAnalysis: MatchAnalysis;
  recommendations: Recommendations;
  newProjectIdeas: NewProjectIdea[];
  careerRoadmap: CareerRoadmap;
  missingSkills: MissingSkillsBreakdown;
  certifications: CertificationRecommendation[];
  interviewPrep: InterviewPrep;
}

function coerceImpact(v: unknown): ImpactLevel {
  return oneOf(v, IMPACT_LEVELS, "medium");
}

export async function synthesizeAnalysis(
  candidateProfile: CandidateProfile,
  jobAnalysis: JobAnalysis
): Promise<SynthesisResult> {
  const data = obj(
    await completeJson(
      SYNTHESIS_SYSTEM_PROMPT,
      `CANDIDATE PROFILE:\n${JSON.stringify(candidateProfile)}\n\nJOB ANALYSIS:\n${JSON.stringify(
        jobAnalysis
      )}`,
      7000
    )
  );

  const ma = obj(data.matchAnalysis);
  const matchAnalysis: MatchAnalysis = {
    overallScore: num(ma.overallScore),
    technicalMatch: num(ma.technicalMatch),
    experienceMatch: num(ma.experienceMatch),
    educationMatch: num(ma.educationMatch),
    softSkillMatch: num(ma.softSkillMatch),
    keywordMatch: num(ma.keywordMatch),
    industryMatch: num(ma.industryMatch),
    responsibilityMatch: num(ma.responsibilityMatch),
    strengths: strArr(ma.strengths),
    weaknesses: strArr(ma.weaknesses),
    risks: strArr(ma.risks),
    confidenceLevel: oneOf<ConfidenceLevel>(ma.confidenceLevel, CONFIDENCE_LEVELS, "medium")
  };

  const rec = obj(data.recommendations);
  const summaryRec = obj(rec.summary);
  const skillsRec = obj(rec.skills);

  const recommendations: Recommendations = {
    summary: {
      current: str(summaryRec.current),
      suggested: str(summaryRec.suggested),
      changeExplanations: strArr(summaryRec.changeExplanations),
      keywordsAdded: strArr(summaryRec.keywordsAdded),
      keywordsRemoved: strArr(summaryRec.keywordsRemoved),
      atsImprovementNote: str(summaryRec.atsImprovementNote)
    },
    skills: {
      alreadyPresent: strArr(skillsRec.alreadyPresent),
      safeToAdd: arr(skillsRec.safeToAdd).map((s) => {
        const x = obj(s);
        return { skill: str(x.skill), reason: str(x.reason), impact: coerceImpact(x.impact) };
      }),
      doNotAdd: arr(skillsRec.doNotAdd).map((s) => {
        const x = obj(s);
        return { skill: str(x.skill), reason: str(x.reason), impact: coerceImpact(x.impact) };
      }),
      missing: arr(skillsRec.missing).map((s) => {
        const x = obj(s);
        return { skill: str(x.skill), reason: str(x.reason), impact: coerceImpact(x.impact) };
      })
    },
    experience: arr(rec.experience).map((e) => {
      const x = obj(e);
      return {
        title: str(x.title),
        company: str(x.company),
        originalBullets: strArr(x.originalBullets),
        suggestedBullets: strArr(x.suggestedBullets),
        reasoning: strArr(x.reasoning),
        impact: coerceImpact(x.impact)
      };
    }),
    projects: arr(rec.projects).map((p) => {
      const x = obj(p);
      return {
        name: str(x.name),
        relevance: oneOf<RelevanceLevel>(x.relevance, RELEVANCE_LEVELS, "medium"),
        reorder: oneOf<ReorderAction>(x.reorder, REORDER_ACTIONS, "keep"),
        suggestion: str(x.suggestion),
        technologiesToEmphasize: strArr(x.technologiesToEmphasize)
      };
    })
  };

  const newProjectIdeas: NewProjectIdea[] = arr(data.newProjectIdeas).map((p) => {
    const x = obj(p);
    return {
      name: str(x.name),
      difficulty: oneOf<DifficultyLevel>(x.difficulty, DIFFICULTY_LEVELS, "intermediate"),
      estimatedTime: str(x.estimatedTime),
      technologies: strArr(x.technologies),
      skillsGained: strArr(x.skillsGained),
      atsReason: str(x.atsReason),
      recruiterValue: str(x.recruiterValue),
      githubValue: str(x.githubValue),
      resumeValue: str(x.resumeValue),
      learningResources: strArr(x.learningResources)
    };
  });

  const roadmap = obj(data.careerRoadmap);
  const careerRoadmap: CareerRoadmap = {
    currentLevel: str(roadmap.currentLevel),
    nextSkills: strArr(roadmap.nextSkills),
    nextProjects: strArr(roadmap.nextProjects),
    nextCertifications: strArr(roadmap.nextCertifications),
    estimatedAtsImprovement: str(roadmap.estimatedAtsImprovement),
    estimatedEmployabilityImprovement: str(roadmap.estimatedEmployabilityImprovement)
  };

  const ms = obj(data.missingSkills);
  const missingSkills: MissingSkillsBreakdown = {
    critical: strArr(ms.critical),
    important: strArr(ms.important),
    optional: strArr(ms.optional),
    niceToHave: strArr(ms.niceToHave)
  };

  const certifications: CertificationRecommendation[] = arr(data.certifications).map((c) => {
    const x = obj(c);
    return {
      name: str(x.name),
      difficulty: oneOf<DifficultyLevel>(x.difficulty, DIFFICULTY_LEVELS, "intermediate"),
      price: str(x.price),
      studyTime: str(x.studyTime),
      industryRecognition: str(x.industryRecognition),
      reason: str(x.reason)
    };
  });

  const ip = obj(data.interviewPrep);
  const interviewPrep: InterviewPrep = {
    likelyTopics: strArr(ip.likelyTopics),
    technicalQuestions: arr(ip.technicalQuestions).map((q) => {
      const x = obj(q);
      return { question: str(x.question), why: str(x.why) };
    }),
    behavioralQuestions: arr(ip.behavioralQuestions).map((q) => {
      const x = obj(q);
      return { question: str(x.question), why: str(x.why) };
    })
  };

  return {
    matchAnalysis,
    recommendations,
    newProjectIdeas,
    careerRoadmap,
    missingSkills,
    certifications,
    interviewPrep
  };
}
