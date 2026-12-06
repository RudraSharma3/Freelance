import type { ServiceId } from "./services";
import type { DisciplineId } from "./disciplines";

export interface Problem {
  id: ServiceId;
  question: string;
  label: string;
  roles: DisciplineId[];
}

/** The "Start here" brief: a problem in the visitor's words, what it becomes, and who picks it up. */
export const PROBLEMS: Problem[] = [
  { id: "website", question: "Our business needs a proper website", label: "Website or web app", roles: ["design", "dev", "qa"] },
  { id: "design", question: "We have an idea, but no design yet", label: "UI/UX design and a prototype", roles: ["design"] },
  { id: "testing", question: "Our app has bugs we can't pin down", label: "Testing and QA", roles: ["qa"] },
  { id: "automation", question: "We do the same task by hand every week", label: "Automation or an AI workflow", roles: ["data", "dev"] },
  { id: "data", question: "Our data is a mess", label: "Data cleaning and a pipeline", roles: ["data"] },
  { id: "portfolio", question: "I need a portfolio that shows my work", label: "Portfolio site", roles: ["design", "dev"] },
  { id: "project", question: "I have an academic project due", label: "Project build and walkthrough", roles: ["dev", "data"] },
  { id: "resume", question: "My resume isn't getting replies", label: "ATS resume and positioning", roles: ["content"] },
  { id: "linkedin", question: "My LinkedIn isn't working for me", label: "LinkedIn optimisation", roles: ["content"] },
  { id: "custom", question: "Something else entirely", label: "A custom solution, scoped first", roles: ["pm"] },
];
