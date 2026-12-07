export interface Problem {
  source: ProblemSource;
  id: string;
  title: string;
  url: string;
  /** The puzzle statement, as Markdown. */
  problem: string;
}

export type ProblemSource = "projectEuler" | "codingBat" | "adventOfCode";

export type SupportedLanguage =
  | "python"
  | "javascript"
  | "typescript"
  | "java"
  | "cpp";
export type TemplateFormat = "markdown" | "text";
