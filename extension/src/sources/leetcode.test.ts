import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchLeetCodeDaily, parseDailyChallenge } from "./leetcode";

// Same shape as LeetCode's GraphQL response, with a made-up problem.
function dailyResponse(
  question: Partial<{
    content: string | null;
    codeSnippets: { langSlug: string; code: string }[] | null;
  }> = {},
): string {
  return JSON.stringify({
    data: {
      activeDailyCodingChallengeQuestion: {
        date: "2026-12-07",
        link: "/problems/count-sheep/",
        question: {
          questionFrontendId: "9001",
          title: "Count Sheep",
          difficulty: "Easy",
          isPaidOnly: false,
          content: "<p>Return the number of <code>sheep</code>.</p>",
          codeSnippets: [
            {
              langSlug: "python3",
              code: "class Solution:\n    def count(self) -> int:\n        ",
            },
            { langSlug: "java", code: "class Solution {\n}" },
          ],
          ...question,
        },
      },
    },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("parseDailyChallenge", () => {
  it("renders the statement with the starter code for the chosen language", () => {
    expect(parseDailyChallenge(dailyResponse(), "python")).toEqual({
      id: "9001",
      title: "Count Sheep",
      url: "https://leetcode.com/problems/count-sheep/",
      problem: [
        "_LeetCode daily problem for 2026-12-07, difficulty: Easy_",
        "",
        "Return the number of `sheep`.",
        "",
        "### Starter code",
        "",
        "```python",
        "class Solution:",
        "    def count(self) -> int:",
        "```",
      ].join("\n"),
    });
  });

  it("leaves out starter code LeetCode does not offer for the language", () => {
    const { problem } = parseDailyChallenge(dailyResponse(), "typescript");

    expect(problem).toBe(
      "_LeetCode daily problem for 2026-12-07, difficulty: Easy_\n\nReturn the number of `sheep`.",
    );
  });

  it("links to Premium-only problems instead of showing them", () => {
    const { problem } = parseDailyChallenge(
      dailyResponse({ content: null, codeSnippets: null }),
      "python",
    );

    expect(problem).toBe(
      "_LeetCode daily problem for 2026-12-07, difficulty: Easy_\n\nThis problem is only available to LeetCode Premium subscribers. [Open it on LeetCode](https://leetcode.com/problems/count-sheep/).",
    );
  });

  it("surfaces GraphQL errors", () => {
    expect(() =>
      parseDailyChallenge(
        JSON.stringify({ data: null, errors: [{ message: "rate limited" }] }),
        "python",
      ),
    ).toThrow("LeetCode did not return a daily problem: rate limited");
  });
});

describe("fetchLeetCodeDaily", () => {
  it("posts the daily-problem query to LeetCode's GraphQL endpoint", async () => {
    const requests: { url: string; method?: string; body?: string }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      requests.push({ url, method: init.method, body: String(init.body) });
      return new Response(dailyResponse());
    });

    await fetchLeetCodeDaily("python");

    expect(requests.map(({ url, method }) => `${method} ${url}`)).toEqual([
      "POST https://leetcode.com/graphql",
    ]);
  });
});
