"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useAppStore, type DashboardTab } from "@/lib/store";
import { OverviewTab } from "./OverviewTab";
import { SummaryTab } from "./SummaryTab";
import { SkillsTab } from "./SkillsTab";
import { ExperienceTab } from "./ExperienceTab";
import { ProjectsTab } from "./ProjectsTab";
import { NewProjectsTab } from "./NewProjectsTab";
import { RoadmapTab } from "./RoadmapTab";
import { CertificationsTab } from "./CertificationsTab";
import { InterviewTab } from "./InterviewTab";

const TABS: { id: DashboardTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "summary", label: "Summary" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "new-projects", label: "New Projects" },
  { id: "roadmap", label: "Roadmap" },
  { id: "certifications", label: "Certifications" },
  { id: "interview", label: "Interview Prep" }
];

const TAB_COMPONENTS: Record<DashboardTab, React.ComponentType> = {
  overview: OverviewTab,
  summary: SummaryTab,
  skills: SkillsTab,
  experience: ExperienceTab,
  projects: ProjectsTab,
  "new-projects": NewProjectsTab,
  roadmap: RoadmapTab,
  certifications: CertificationsTab,
  interview: InterviewTab
};

export function Dashboard() {
  const { activeTab, setActiveTab, analysis } = useAppStore();
  if (!analysis) return null;

  const ActiveComponent = TAB_COMPONENTS[activeTab];

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="scrollbar-thin flex gap-1 overflow-x-auto rounded-full bg-panel-light p-1 dark:bg-panel-dark">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`relative shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? "text-white"
                : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-neutral-100"
            }`}
          >
            {activeTab === tab.id && (
              <motion.span
                layoutId="active-tab-pill"
                className="absolute inset-0 rounded-full bg-accent"
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
            <span className="relative">{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto pr-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <ActiveComponent />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
