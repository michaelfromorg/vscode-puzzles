import { describe, expect, it } from "vitest";
import { problemFiles } from "./problemFiles";
import { Problem } from "./types";

function aProblem(overrides: Partial<Problem> = {}): Problem {
  return {
    source: "projectEuler",
    id: "1",
    title: "Multiples of 3 or 5",
    url: "https://projecteuler.net/problem=1",
    problem: "Find the sum.",
    ...overrides,
  };
}

describe("problemFiles", () => {
  it("names files after the source and problem ID", () => {
    const { statementName, solutionName } = problemFiles(aProblem(), "python");

    expect([statementName, solutionName]).toEqual([
      "project-euler-1.md",
      "project-euler-1.py",
    ]);
  });

  it("names Advent of Code files after the zero-padded day", () => {
    const { solutionName } = problemFiles(
      aProblem({ source: "adventOfCode", id: "2024/3" }),
      "typescript",
    );

    expect(solutionName).toBe("day03.ts");
  });

  it("gives Java solutions a PascalCase file name", () => {
    const { solutionName } = problemFiles(
      aProblem({ source: "codeforces", id: "1850B" }),
      "java",
    );

    expect(solutionName).toBe("Codeforces1850B.java");
  });

  it("names the Java class after its file so it compiles", () => {
    const { solutionCode } = problemFiles(
      aProblem({ source: "codeforces", id: "1850B" }),
      "java",
    );

    expect(solutionCode).toContain("public class Codeforces1850B {");
  });

  it("keeps the Markdown statement's usual name for Java problems", () => {
    const { statementName } = problemFiles(
      aProblem({ source: "adventOfCode", id: "2024/3" }),
      "java",
    );

    expect(statementName).toBe("day03.md");
  });

  it("rejects malformed Advent of Code IDs", () => {
    expect(() =>
      problemFiles(aProblem({ source: "adventOfCode", id: "2024" }), "python"),
    ).toThrow("Invalid Advent of Code problem ID: 2024");
  });
});
