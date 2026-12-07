export interface Problem {
  source: ProblemSource;
  id: string;
  title: string;
  url: string;
  /** The puzzle statement, as Markdown. */
  problem: string;
  /** Something the user should know about this problem, e.g. that only a link could be saved. */
  notice?: string;
}

export type ProblemSource =
  | "projectEuler"
  | "codingBat"
  | "adventOfCode"
  | "codeforces"
  | "kattis"
  | "leetcode"
  | "rosalind";

export type SupportedLanguage =
  "python" | "javascript" | "typescript" | "java" | "cpp";
export type TemplateFormat = "markdown" | "text";
