import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchKattisProblem,
  parseProblem,
  parseProblemId,
  parseProblemIds,
} from "./kattis";

// Same structure as an open.kattis.com problem page, with made-up text.
const PROBLEM_PAGE = `<html><body>
<h1 class="book-page-heading">Counting Sheep</h1>
<div class="problem-summary">
  <span class="problem-summary-item" title="CPU time limit: 1 second per test case">1 s</span>
  <span class="problem-summary-item" title="Memory limit: 1024 MB per test case">1024 MB</span>
</div>
<div class="problembody">
  <p>Count <span class="tex2jax_process">$N$</span> sheep.</p>
  <h2>Input</h2>
  <p>One integer <span class="tex2jax_process">$N$</span>.</p>
  <table class="sample" summary="sample data">
    <tr><th>Sample Input 1</th><th>Sample Output 1</th></tr>
    <tr><td><pre>
2
</pre></td><td><pre>
2 sheep
</pre></td></tr>
  </table>
</div></body></html>`;

function listPage(...ids: string[]): string {
  return ids.map((id) => `<a href="/problems/${id}">${id}</a>`).join("\n");
}

/** Serves canned bodies for exact URLs, like open.kattis.com would. */
function stubFetch(bodies: Record<string, string>): void {
  vi.stubGlobal("fetch", async (url: string) =>
    url in bodies
      ? new Response(bodies[url])
      : new Response("", { status: 404, statusText: "Not Found" }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("parseProblemId", () => {
  it("accepts a bare problem ID", () => {
    expect(parseProblemId("twostones")).toBe("twostones");
  });

  it("takes the ID from a pasted problem URL", () => {
    expect(parseProblemId("https://open.kattis.com/problems/twostones/")).toBe(
      "twostones",
    );
  });

  it("rejects IDs with characters Kattis does not use", () => {
    expect(parseProblemId("Two Stones")).toBeUndefined();
  });
});

describe("parseProblemIds", () => {
  it("lists each linked problem once", () => {
    expect(parseProblemIds(listPage("hello", "twostones", "hello"))).toEqual([
      "hello",
      "twostones",
    ]);
  });
});

describe("parseProblem", () => {
  it("takes the title from the page heading", () => {
    expect(parseProblem(PROBLEM_PAGE).title).toBe("Counting Sheep");
  });

  it("renders limits, sections, LaTeX, and numbered samples", () => {
    expect(parseProblem(PROBLEM_PAGE).problem).toBe(
      [
        "_CPU time limit: 1 second per test case, Memory limit: 1024 MB per test case_",
        "",
        "Count $N$ sheep.",
        "",
        "### Input",
        "",
        "One integer $N$.",
        "",
        "### Sample 1",
        "",
        "Input:",
        "",
        "```",
        "2",
        "```",
        "",
        "Output:",
        "",
        "```",
        "2 sheep",
        "```",
      ].join("\n"),
    );
  });

  it("rejects pages without a problem statement", () => {
    expect(() => parseProblem("<html><body>Not found</body></html>")).toThrow(
      "Could not find a problem statement on the Kattis page",
    );
  });
});

describe("fetchKattisProblem", () => {
  it("fetches a problem by ID", async () => {
    stubFetch({
      "https://open.kattis.com/problems/countingsheep": PROBLEM_PAGE,
    });

    const problem = await fetchKattisProblem("countingsheep");

    expect(problem.title).toBe("Counting Sheep");
  });

  it("halves the list page until it finds problems for a random pick", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    stubFetch({
      // Page 67 and 33 are empty, as if the list had shrunk.
      "https://open.kattis.com/problems?page=67": listPage(),
      "https://open.kattis.com/problems?page=33": listPage(),
      "https://open.kattis.com/problems?page=16": listPage("countingsheep"),
      "https://open.kattis.com/problems/countingsheep": PROBLEM_PAGE,
    });

    const problem = await fetchKattisProblem();

    expect(problem.id).toBe("countingsheep");
  });
});
