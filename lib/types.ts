// ── PDF geometry / template types (unchanged — used by the PDF-apply step) ─

export interface TextRun {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontName: string;
}

export interface SectionRegion {
  /** 0-indexed page number */
  page: number;
  /** Bounding box in PDF user-space coordinates (origin bottom-left) */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Average font size detected inside the region */
  fontSize: number;
  /** Line height used to lay out replacement text */
  lineHeight: number;
  /** Font family guess: "helvetica" | "times" | "courier" */
  fontFamily: "helvetica" | "times" | "courier";
  bold: boolean;
  /** Original raw text captured from this region, for diffing/debugging */
  originalText: string;
}

export interface TemplateMetadata {
  hash: string;
  pageWidth: number;
  pageHeight: number;
  summaryRegion: SectionRegion | null;
  skillsRegion: SectionRegion | null;
  createdAt: number;
  updatedAt: number;
}

export interface LocatorDebugEntry {
  step: string;
  message: string;
  data?: unknown;
}

export interface AnalyzeResponseBody {
  hash: string;
  cached: boolean;
  template: TemplateMetadata;
  locatorDebug?: LocatorDebugEntry[];
}

export interface ApplyToPdfRequestBody {
  pdfBase64: string;
  template: TemplateMetadata;
  summary: string;
  skills: string[];
}

export interface HistoryEntry {
  id: string;
  templateHash: string;
  jobTitleGuess: string;
  matchScore: number;
  createdAt: number;
}

// ── Impact / difficulty scales used throughout recommendations ─────────────

export type ImpactLevel = "low" | "medium" | "high" | "very-high";
export type ConfidenceLevel = "low" | "medium" | "high";
export type DifficultyLevel = "beginner" | "intermediate" | "advanced";
export type RelevanceLevel = "high" | "medium" | "low";
export type ReorderAction = "move-up" | "keep" | "remove";

// ── Step 1: candidate profile (extracted from the résumé, industry-agnostic) ─

export interface CandidateExperienceEntry {
  title: string;
  company: string;
  duration: string;
  industry: string;
  bullets: string[];
}

export interface CandidateEducationEntry {
  degree: string;
  institution: string;
  field: string;
  year: string;
}

export interface CandidateProjectEntry {
  name: string;
  description: string;
  technologies: string[];
}

export interface CandidateProfile {
  personalInfo: {
    name: string;
    location: string;
    email: string;
    phone: string;
  };
  education: CandidateEducationEntry[];
  experience: CandidateExperienceEntry[];
  projects: CandidateProjectEntry[];
  technicalSkills: string[];
  softSkills: string[];
  languages: string[];
  certificates: string[];
  achievements: string[];
  responsibilities: string[];
  leadership: string[];
  tools: string[];
  technologies: string[];
  industries: string[];
  domains: string[];
  yearsOfExperience: number;
  strengths: string[];
  weaknesses: string[];
}

// ── Step 2: job posting analysis (industry-agnostic) ───────────────────────

export interface JobAnalysis {
  requiredSkills: string[];
  preferredSkills: string[];
  requiredExperience: string;
  preferredExperience: string;
  requiredEducation: string;
  responsibilities: string[];
  tools: string[];
  technologies: string[];
  frameworks: string[];
  certificates: string[];
  softSkills: string[];
  industry: string;
  keywords: string[];
  importantVerbs: string[];
  importantNouns: string[];
  priorityRequirements: string[];
  niceToHaveRequirements: string[];
}

// ── Step 3: match analysis ──────────────────────────────────────────────────

export interface MatchAnalysis {
  overallScore: number;
  technicalMatch: number;
  experienceMatch: number;
  educationMatch: number;
  softSkillMatch: number;
  keywordMatch: number;
  industryMatch: number;
  responsibilityMatch: number;
  strengths: string[];
  weaknesses: string[];
  risks: string[];
  confidenceLevel: ConfidenceLevel;
}

// ── Step 4: recommendations ─────────────────────────────────────────────────

export interface SummaryRecommendation {
  current: string;
  suggested: string;
  changeExplanations: string[];
  keywordsAdded: string[];
  keywordsRemoved: string[];
  atsImprovementNote: string;
}

export interface SkillRecommendationItem {
  skill: string;
  reason: string;
  impact: ImpactLevel;
}

export interface SkillsRecommendation {
  alreadyPresent: string[];
  safeToAdd: SkillRecommendationItem[];
  doNotAdd: SkillRecommendationItem[];
  missing: SkillRecommendationItem[];
}

export interface ExperienceRecommendation {
  title: string;
  company: string;
  originalBullets: string[];
  suggestedBullets: string[];
  reasoning: string[];
  impact: ImpactLevel;
}

export interface ProjectRecommendation {
  name: string;
  relevance: RelevanceLevel;
  reorder: ReorderAction;
  suggestion: string;
  technologiesToEmphasize: string[];
}

export interface Recommendations {
  summary: SummaryRecommendation;
  skills: SkillsRecommendation;
  experience: ExperienceRecommendation[];
  projects: ProjectRecommendation[];
}

// ── New portfolio project recommendations ───────────────────────────────────

export interface NewProjectIdea {
  name: string;
  difficulty: DifficultyLevel;
  estimatedTime: string;
  technologies: string[];
  skillsGained: string[];
  atsReason: string;
  recruiterValue: string;
  githubValue: string;
  resumeValue: string;
  learningResources: string[];
}

// ── Career roadmap ───────────────────────────────────────────────────────────

export interface CareerRoadmap {
  currentLevel: string;
  nextSkills: string[];
  nextProjects: string[];
  nextCertifications: string[];
  estimatedAtsImprovement: string;
  estimatedEmployabilityImprovement: string;
}

// ── Missing skills, tiered ───────────────────────────────────────────────────

export interface MissingSkillsBreakdown {
  critical: string[];
  important: string[];
  optional: string[];
  niceToHave: string[];
}

// ── Certification recommendations ───────────────────────────────────────────

export interface CertificationRecommendation {
  name: string;
  difficulty: DifficultyLevel;
  price: string;
  studyTime: string;
  industryRecognition: string;
  reason: string;
}

// ── Interview preparation ────────────────────────────────────────────────────

export interface InterviewQuestion {
  question: string;
  why: string;
}

export interface InterviewPrep {
  likelyTopics: string[];
  technicalQuestions: InterviewQuestion[];
  behavioralQuestions: InterviewQuestion[];
}

// ── The full analysis result, aggregating every step ────────────────────────

export interface FullAnalysisResult {
  candidateProfile: CandidateProfile;
  jobAnalysis: JobAnalysis;
  matchAnalysis: MatchAnalysis;
  recommendations: Recommendations;
  newProjectIdeas: NewProjectIdea[];
  careerRoadmap: CareerRoadmap;
  missingSkills: MissingSkillsBreakdown;
  certifications: CertificationRecommendation[];
  interviewPrep: InterviewPrep;
}

export interface AnalyzeCareerRequestBody {
  pdfBase64: string;
  jobDescription: string;
}
