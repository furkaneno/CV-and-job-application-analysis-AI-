"use client";

import { useAppStore } from "@/lib/store";
import { ExpandableCard } from "./ExpandableCard";

function QuestionList({
  questions
}: {
  questions: { question: string; why: string }[];
}) {
  return (
    <div className="space-y-2">
      {questions.map((q, i) => (
        <ExpandableCard key={i} title={q.question}>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            <span className="font-semibold text-neutral-800 dark:text-neutral-100">
              Why this is likely:{" "}
            </span>
            {q.why}
          </p>
        </ExpandableCard>
      ))}
    </div>
  );
}

export function InterviewTab() {
  const analysis = useAppStore((s) => s.analysis);
  if (!analysis) return null;
  const ip = analysis.interviewPrep;

  return (
    <div className="space-y-6">
      {ip.likelyTopics.length > 0 && (
        <div className="rounded-xl2 border border-border-light bg-white p-4 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark">
          <p className="mb-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Likely topics
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ip.likelyTopics.map((t) => (
              <span
                key={t}
                className="inline-flex items-center rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      )}

      {ip.technicalQuestions.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Technical questions
          </p>
          <QuestionList questions={ip.technicalQuestions} />
        </div>
      )}

      {ip.behavioralQuestions.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Behavioral questions
          </p>
          <QuestionList questions={ip.behavioralQuestions} />
        </div>
      )}
    </div>
  );
}
