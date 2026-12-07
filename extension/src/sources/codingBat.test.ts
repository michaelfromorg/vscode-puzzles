import { describe, expect, it } from "vitest";
import {
  formatProblem,
  parseCategoryPaths,
  parseProblem,
  parseProblemIds,
} from "./codingBat";

// Trimmed from a real codingbat.com problem page, unclosed tags and all.
const PROBLEM_PAGE = `<!doctype html><head><meta charset=utf-8 />
<title>CodingBat Java Warmup-1 sumDouble</title></head><body>
<p><table border=0><tr><td valign=top><div class=minh><p class=max2>Given two int values, return their sum. Unless the two values are the same, then return double their sum.</div><br>sumDouble(1, 2) &rarr; 3<br>sumDouble(2, 2) &rarr; 8<p><button class=go onclick='sendCodeAce(); return false;'>Go</button>
<form name=codeform><div id='ace_div'>public int sumDouble(int a, int b) {
  return 0;
}</div></form>`;

describe("parseProblem", () => {
  it("extracts the title, description, examples, and starter code", () => {
    expect(parseProblem(PROBLEM_PAGE)).toEqual({
      title: "Java Warmup-1 sumDouble",
      description:
        "Given two int values, return their sum. Unless the two values are the same, then return double their sum.",
      examples: ["sumDouble(1, 2) → 3", "sumDouble(2, 2) → 8"],
      starterCode: "public int sumDouble(int a, int b) {\n  return 0;\n}",
    });
  });

  it("rejects pages without a problem description", () => {
    expect(() => parseProblem("<html><body>Not found</body></html>")).toThrow(
      "Could not find a problem description on the CodingBat page",
    );
  });
});

describe("parseCategoryPaths", () => {
  it("lists each category of the requested track once", () => {
    const html = `<a href='/java/Warmup-1'>Warmup-1</a> <a href='/java/Warmup-1'>more</a>
      <a href='/java/String-2'>String-2</a> <a href='/python/List-1'>List-1</a>`;

    expect(parseCategoryPaths(html, "java")).toEqual([
      "/java/Warmup-1",
      "/java/String-2",
    ]);
  });
});

describe("parseProblemIds", () => {
  it("lists each linked problem once", () => {
    const html = `<a href='/prob/p187868'>sleepIn</a> <a href='/prob/p181646'>monkeyTrouble</a>
      <a href='/prob/p187868'>sleepIn</a>`;

    expect(parseProblemIds(html)).toEqual(["p187868", "p181646"]);
  });
});

describe("formatProblem", () => {
  it("renders examples as a list and the starter code as a fenced block", () => {
    const markdown = formatProblem(
      {
        title: "Python Warmup-1 makes10",
        description: "Return True if one of them is 10.",
        examples: ["makes10(9, 10) → True"],
        starterCode: "def makes10(a, b):",
      },
      "python",
    );

    expect(markdown).toBe(
      [
        "Return True if one of them is 10.",
        "",
        "Examples:",
        "",
        "- `makes10(9, 10) → True`",
        "",
        "Starter code:",
        "",
        "```python",
        "def makes10(a, b):",
        "```",
      ].join("\n"),
    );
  });
});
