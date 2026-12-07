import { templates } from "./templates";
import { Problem, SupportedLanguage } from "./types";

const EXTENSIONS: Record<SupportedLanguage, string> = {
  python: "py",
  javascript: "js",
  typescript: "ts",
  java: "java",
  cpp: "cpp",
};

/** "day01" for Advent of Code, otherwise "<source>-<id>", e.g. "project-euler-1". */
function baseName(problem: Problem): string {
  if (problem.source === "adventOfCode") {
    const day = problem.id.split("/")[1];
    if (!day) {
      throw new Error(`Invalid Advent of Code problem ID: ${problem.id}`);
    }
    return `day${day.padStart(2, "0")}`;
  }

  const sourceSlug = problem.source.replace(/([A-Z])/g, "-$1").toLowerCase();
  return `${sourceSlug}-${problem.id}`;
}

/** "project-euler-1" -> "ProjectEuler1"; Java identifiers can't start with a digit. */
function toJavaClassName(name: string): string {
  const pascal = name
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join("");
  return /^\d/.test(pascal) ? `Problem${pascal}` : pascal;
}

/**
 * Names and starter code for a problem's files. Java requires a public class
 * to live in a file of the same name, so Java solutions get a PascalCase name
 * shared by the file and the class.
 */
export function problemFiles(
  problem: Problem,
  language: SupportedLanguage,
): { statementName: string; solutionName: string; solutionCode: string } {
  const name = baseName(problem);
  if (language === "java") {
    const className = toJavaClassName(name);
    return {
      statementName: `${name}.md`,
      solutionName: `${className}.java`,
      solutionCode: templates.java.replace(
        "public class Solution",
        `public class ${className}`,
      ),
    };
  }
  return {
    statementName: `${name}.md`,
    solutionName: `${name}.${EXTENSIONS[language]}`,
    solutionCode: templates[language],
  };
}
