import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchCodeforcesProblem,
  parseProblem,
  parseProblemId,
  parseProblemList,
} from "./codeforces";

// Same structure as a codeforces.com problem page, with made-up text.
const PROBLEM_PAGE = `<html><body><div class="problem-statement">
<div class="header"><div class="title">B. Counting Sheep</div>
<div class="time-limit"><div class="property-title">time limit per test</div>1 second</div>
<div class="memory-limit"><div class="property-title">memory limit per test</div>256 megabytes</div></div>
<div><p>Count $$$n$$$ sheep where $$$a_i \\le 10$$$.</p></div>
<div class="input-specification"><div class="section-title">Input</div><p>One integer $$$n$$$.</p></div>
<div class="sample-tests"><div class="section-title">Example</div><div class="sample-test">
<div class="input"><div class="title">Input</div><pre data-content="2
1 2
"><div class="test-example-line">2</div><div class="test-example-line">1 2</div></pre></div>
<div class="output"><div class="title">Output</div><pre>
3
</pre></div></div></div>
<div class="note"><div class="section-title">Note</div><p>Two sheep, three legs.</p></div>
</div></body></html>`;

const API_RESPONSE = JSON.stringify({
  status: "OK",
  result: {
    problems: [
      {
        contestId: 1850,
        index: "B",
        name: "Counting Sheep",
        rating: 800,
        tags: ["implementation", "sortings"],
      },
      { index: "A", name: "Problem outside any contest", tags: [] },
    ],
  },
});

/** Serves canned responses for exact URLs, like codeforces.com would. */
function stubFetch(responses: Record<string, Response>): void {
  vi.stubGlobal(
    "fetch",
    async (url: string) =>
      responses[url] ??
      new Response("", { status: 404, statusText: "Not Found" }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("parseProblemId", () => {
  it("reads a contest number and letter written together", () => {
    expect(parseProblemId("1850B")).toEqual({ contestId: 1850, index: "B" });
  });

  it("reads a lowercase letter after a slash", () => {
    expect(parseProblemId("1850/b")).toEqual({ contestId: 1850, index: "B" });
  });

  it("reads a split problem such as F2", () => {
    expect(parseProblemId("1900 F2")).toEqual({ contestId: 1900, index: "F2" });
  });

  it("rejects text that is not a problem ID", () => {
    expect(parseProblemId("watermelon")).toBeUndefined();
  });
});

describe("parseProblemList", () => {
  it("keeps problems that belong to a contest", () => {
    expect(parseProblemList(API_RESPONSE)).toEqual([
      {
        contestId: 1850,
        index: "B",
        name: "Counting Sheep",
        rating: 800,
        tags: ["implementation", "sortings"],
      },
    ]);
  });

  it("surfaces API errors", () => {
    expect(() =>
      parseProblemList(
        JSON.stringify({ status: "FAILED", comment: "Call limit exceeded" }),
      ),
    ).toThrow("Codeforces API error: Call limit exceeded");
  });
});

describe("parseProblem", () => {
  it("takes the title without the problem letter", () => {
    expect(parseProblem(PROBLEM_PAGE).title).toBe("Counting Sheep");
  });

  it("renders limits, sections, standard LaTeX, and samples in page order", () => {
    expect(parseProblem(PROBLEM_PAGE).problem).toBe(
      [
        "_time limit per test: 1 second, memory limit per test: 256 megabytes_",
        "",
        "Count $n$ sheep where $a_i \\le 10$.",
        "",
        "### Input",
        "",
        "One integer $n$.",
        "",
        "### Example",
        "",
        "Input:",
        "",
        "```",
        "2",
        "1 2",
        "```",
        "",
        "Output:",
        "",
        "```",
        "3",
        "```",
        "",
        "### Note",
        "",
        "Two sheep, three legs.",
      ].join("\n"),
    );
  });
});

describe("fetchCodeforcesProblem", () => {
  it("uses the statement page when Codeforces serves it", async () => {
    stubFetch({
      "https://codeforces.com/api/problemset.problems": new Response(
        API_RESPONSE,
      ),
      "https://codeforces.com/problemset/problem/1850/B": new Response(
        PROBLEM_PAGE,
      ),
    });

    const problem = await fetchCodeforcesProblem("1850B");

    expect(problem.problem.startsWith("_time limit per test: 1 second")).toBe(
      true,
    );
  });

  it("falls back to a summary and link when the statement page is blocked", async () => {
    stubFetch({
      "https://codeforces.com/api/problemset.problems": new Response(
        API_RESPONSE,
      ),
      "https://codeforces.com/problemset/problem/1850/B": new Response(
        "Just a moment...",
        { status: 403, statusText: "Forbidden" },
      ),
    });

    const problem = await fetchCodeforcesProblem("1850B");

    expect(problem).toEqual({
      source: "codeforces",
      id: "1850B",
      title: "Counting Sheep",
      url: "https://codeforces.com/problemset/problem/1850/B",
      problem: [
        "Codeforces didn't let Puzzles download this statement. [Read the problem on Codeforces](https://codeforces.com/problemset/problem/1850/B).",
        "",
        "Rating: 800",
        "",
        "Tags: implementation, sortings",
      ].join("\n"),
      notice:
        "Codeforces blocked downloading the problem statement, so the file links to it instead.",
    });
  });

  it("rejects problem IDs the API does not list", async () => {
    stubFetch({
      "https://codeforces.com/api/problemset.problems": new Response(
        API_RESPONSE,
      ),
    });

    await expect(fetchCodeforcesProblem("1850Z")).rejects.toThrow(
      "Codeforces problem 1850Z does not exist",
    );
  });
});
