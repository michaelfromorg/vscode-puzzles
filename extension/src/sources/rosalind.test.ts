import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchRosalindProblem,
  parseProblem,
  parseProblemId,
  parseProblemIds,
} from "./rosalind";

// Same structure as a rosalind.info problem page, with made-up text.
const PROBLEM_PAGE = `<html><head><title>ROSALIND | Counting Sheep</title></head><body>
<div class="problem-statement problem-statement-bordered" problem="1">
<blockquote><h2 id="intro">A Woolly Introduction</h2><p>Sheep have been counted for centuries.</p></blockquote>
<h2 id="problem">Problem</h2>
<p>A <a class="term new" href="/glossary/sheep/" title="New term:
A woolly animal.">sheep</a> count is written <mathjax>$s_n$</mathjax>.</p>
<h2 id="sample-dataset">Sample Dataset</h2>
<div class="codehilite"><pre>3 1</pre></div>
</div></body></html>`;

/** Serves canned bodies for exact URLs, like rosalind.info would. */
function stubFetch(bodies: Record<string, string>): void {
  vi.stubGlobal("fetch", async (url: string) =>
    url in bodies
      ? new Response(bodies[url])
      : new Response("", { status: 404, statusText: "Not Found" }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("parseProblemId", () => {
  it("accepts a bare problem ID", () => {
    expect(parseProblemId("dna")).toBe("dna");
  });

  it("takes the ID from a pasted problem URL", () => {
    expect(parseProblemId("https://rosalind.info/problems/fib/")).toBe("fib");
  });

  it("rejects IDs with characters Rosalind does not use", () => {
    expect(parseProblemId("counting dna")).toBeUndefined();
  });
});

describe("parseProblemIds", () => {
  it("lists each problem once, skipping their recent-submissions pages", () => {
    const html = `<a href="/problems/dna/">DNA</a> <a href="/problems/dna/recent/">recent</a>
      <a href="/problems/fib/">FIB</a> <a href="/problems/dna/">DNA</a>`;

    expect(parseProblemIds(html)).toEqual(["dna", "fib"]);
  });
});

describe("parseProblem", () => {
  it("takes the title from the page title without the site name", () => {
    expect(parseProblem(PROBLEM_PAGE).title).toBe("Counting Sheep");
  });

  it("renders the story, sections, LaTeX, glossary links, and samples", () => {
    expect(parseProblem(PROBLEM_PAGE).problem).toBe(
      [
        "> ### A Woolly Introduction",
        "> ",
        "> Sheep have been counted for centuries.",
        "",
        "### Problem",
        "",
        "A [sheep](https://rosalind.info/glossary/sheep/) count is written $s_n$.",
        "",
        "### Sample Dataset",
        "",
        "```",
        "3 1",
        "```",
      ].join("\n"),
    );
  });
});

describe("fetchRosalindProblem", () => {
  it("picks a random problem from the problem list", async () => {
    stubFetch({
      "https://rosalind.info/problems/list-view/":
        '<a href="/problems/sheep/">Counting Sheep</a>',
      "https://rosalind.info/problems/sheep/": PROBLEM_PAGE,
    });

    const problem = await fetchRosalindProblem();

    expect(problem.url).toBe("https://rosalind.info/problems/sheep/");
  });
});
