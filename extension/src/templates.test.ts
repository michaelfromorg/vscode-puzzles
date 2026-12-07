import { describe, expect, it } from "vitest";
import { renderProblemMarkdown } from "./templates";

describe("renderProblemMarkdown", () => {
  it("fills in the problem without HTML-escaping it", () => {
    const markdown = renderProblemMarkdown(
      {
        source: "projectEuler",
        id: "99",
        title: "Euler's Largest Exponential",
        url: "https://projecteuler.net/problem=99",
        problem: "Compare $2^{11}$ & $3^7$.",
      },
      "2026-12-06",
    );

    expect(markdown).toBe(
      [
        "# Euler's Largest Exponential",
        "",
        "Created: 2026-12-06 by [Puzzles](https://github.com/michaelfromorg/vscode-puzzles)",
        "",
        "Source: [projectEuler 99](https://projecteuler.net/problem=99)",
        "",
        "## Puzzle",
        "",
        "Compare $2^{11}$ & $3^7$.",
        "",
      ].join("\n"),
    );
  });
});
