import { create } from "zustand";
import type { FullAnalysisResult, TemplateMetadata } from "@/lib/types";

export type UploadStatus = "idle" | "uploading" | "analyzing" | "ready" | "error";
export type AnalysisStatus = "idle" | "analyzing" | "done" | "error";
export type ApplyStatus = "idle" | "applying" | "done" | "error";
export type DashboardTab =
  | "overview"
  | "summary"
  | "skills"
  | "experience"
  | "projects"
  | "new-projects"
  | "roadmap"
  | "certifications"
  | "interview";

interface AppState {
  uid: string | null;
  setUid: (uid: string | null) => void;

  fileName: string | null;
  pdfBase64: string | null;
  templateHash: string | null;
  template: TemplateMetadata | null;
  uploadStatus: UploadStatus;
  uploadError: string | null;

  jobUrl: string;
  jobDescription: string;

  analysisStatus: AnalysisStatus;
  analysisError: string | null;
  analysis: FullAnalysisResult | null;
  activeTab: DashboardTab;

  applyStatus: ApplyStatus;
  editedPdfBase64: string | null;

  setUpload: (data: {
    fileName: string;
    pdfBase64: string;
    templateHash: string;
    template: TemplateMetadata;
  }) => void;
  setUploadStatus: (status: UploadStatus, error?: string | null) => void;
  setJobUrl: (url: string) => void;
  setJobDescription: (jd: string) => void;
  setAnalysisStatus: (status: AnalysisStatus, error?: string | null) => void;
  setAnalysis: (analysis: FullAnalysisResult) => void;
  setActiveTab: (tab: DashboardTab) => void;
  setApplyStatus: (status: ApplyStatus) => void;
  setEditedPdf: (base64: string) => void;
  reset: () => void;
}

const initialState = {
  uid: null,
  fileName: null,
  pdfBase64: null,
  templateHash: null,
  template: null,
  uploadStatus: "idle" as UploadStatus,
  uploadError: null,
  jobUrl: "",
  jobDescription: "",
  analysisStatus: "idle" as AnalysisStatus,
  analysisError: null,
  analysis: null,
  activeTab: "overview" as DashboardTab,
  applyStatus: "idle" as ApplyStatus,
  editedPdfBase64: null
};

export const useAppStore = create<AppState>((set) => ({
  ...initialState,

  setUid: (uid) => set({ uid }),

  setUpload: ({ fileName, pdfBase64, templateHash, template }) =>
    set({
      fileName,
      pdfBase64,
      templateHash,
      template,
      uploadStatus: "ready",
      uploadError: null,
      analysis: null,
      analysisStatus: "idle",
      editedPdfBase64: null,
      applyStatus: "idle"
    }),

  setUploadStatus: (uploadStatus, error = null) =>
    set({ uploadStatus, uploadError: error }),

  setJobUrl: (jobUrl) => set({ jobUrl }),
  setJobDescription: (jobDescription) => set({ jobDescription }),

  setAnalysisStatus: (analysisStatus, error = null) =>
    set({ analysisStatus, analysisError: error }),

  setAnalysis: (analysis) => set({ analysis, analysisStatus: "done", activeTab: "overview" }),

  setActiveTab: (activeTab) => set({ activeTab }),

  setApplyStatus: (applyStatus) => set({ applyStatus }),

  setEditedPdf: (editedPdfBase64) => set({ editedPdfBase64, applyStatus: "done" }),

  reset: () => set(initialState)
}));
