import { describe, expect, it } from "vitest";
import { parsePuzzle } from "./adventOfCode";

// Same structure as adventofcode.com puzzle pages, with made-up text.
const PART_ONE = `<article class="day-desc"><h2>--- Day 3: Tinsel Tangle ---</h2><p>The elves need <em>help</em>.</p><pre><code>1 2
3 4
</code></pre></article>`;
const PART_TWO = `<article class="day-desc"><h2 id="part2">--- Part Two ---</h2><p>Now do it <em>backwards</em>.</p></article>`;

function page(...articles: string[]): string {
  return `<html><body><main>${articles.join('<p class="day-success">...</p>')}</main></body></html>`;
}

describe("parsePuzzle", () => {
  it("takes the title from the day heading without its dashes", () => {
    expect(parsePuzzle(page(PART_ONE)).title).toBe("Day 3: Tinsel Tangle");
  });

  it("renders part one without repeating the title", () => {
    expect(parsePuzzle(page(PART_ONE)).problem).toBe(
      "The elves need _help_.\n\n```\n1 2\n3 4\n```",
    );
  });

  it("appends part two under a plain heading when the page has it", () => {
    expect(parsePuzzle(page(PART_ONE, PART_TWO)).problem).toBe(
      "The elves need _help_.\n\n```\n1 2\n3 4\n```\n\n## Part Two\n\nNow do it _backwards_.",
    );
  });

  it("rejects pages without a puzzle, such as days that are not out yet", () => {
    expect(() => parsePuzzle(page())).toThrow(
      "Could not find a puzzle description on the Advent of Code page",
    );
  });
});
