import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchProjectEulerProblem,
  parseProblem,
  parseProblemList,
} from "./projectEuler";

const PROBLEM_LIST = [
  "ID##Title##Published##Solved By",
  "1##Multiples of 3 or 5##2001-10-05 17:00:00##842484",
  "2##Even Fibonacci Numbers##2001-10-19 17:00:00##674527",
  "",
].join("\n");

/** Serves canned bodies for exact URLs, like projecteuler.net would. */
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

describe("parseProblemList", () => {
  it("parses IDs and titles, skipping the header and blank lines", () => {
    expect(parseProblemList(PROBLEM_LIST)).toEqual([
      { id: 1, title: "Multiples of 3 or 5" },
      { id: 2, title: "Even Fibonacci Numbers" },
    ]);
  });
});

describe("parseProblem", () => {
  it("drops tooltip definitions instead of inlining them", () => {
    const markdown = parseProblem(
      '<p>Find the <strong><span class="tooltip">smallest<span class="tooltiptext">least</span></span></strong> number.</p>',
    );

    expect(markdown).toBe("Find the **smallest** number.");
  });

  it("rejects the placeholder page served for unknown problems", () => {
    expect(() => parseProblem("Data for that problem cannot be found")).toThrow(
      "Project Euler returned no data for that problem",
    );
  });
});

describe("fetchProjectEulerProblem", () => {
  it("builds a problem from the listing title and the minimal page", async () => {
    stubFetch({
      "https://projecteuler.net/minimal=problems": PROBLEM_LIST,
      "https://projecteuler.net/minimal=2":
        "<p>Sum the even terms below $4 \\times 10^6$.</p>",
    });

    const problem = await fetchProjectEulerProblem(2);

    expect(problem).toEqual({
      source: "projectEuler",
      id: "2",
      title: "Even Fibonacci Numbers",
      url: "https://projecteuler.net/problem=2",
      problem: "Sum the even terms below $4 \\times 10^6$.",
    });
  });

  it("rejects problem numbers past the newest problem", async () => {
    stubFetch({ "https://projecteuler.net/minimal=problems": PROBLEM_LIST });

    await expect(fetchProjectEulerProblem(3)).rejects.toThrow(
      "Project Euler problem 3 does not exist (there are 2 problems)",
    );
  });
});
