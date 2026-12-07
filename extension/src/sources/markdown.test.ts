import { describe, expect, it } from "vitest";
import { htmlToMarkdown } from "./markdown";

describe("htmlToMarkdown", () => {
  it("keeps LaTeX verbatim when preserving math", () => {
    const markdown = htmlToMarkdown(
      "<p>Find $\\sum_{k=2}^{25} a_k$ where $$a_1 \\le a_2$$.</p>",
      { baseUrl: "https://example.com/", preserveMath: true },
    );

    expect(markdown).toBe(
      "Find $\\sum_{k=2}^{25} a_k$ where $$a_1 \\le a_2$$.",
    );
  });

  it("collapses line wrapping inside preserved math", () => {
    const markdown = htmlToMarkdown("<p>Given $(1\n    \\leq N)$ stones.</p>", {
      baseUrl: "https://example.com/",
      preserveMath: true,
    });

    expect(markdown).toBe("Given $(1 \\leq N)$ stones.");
  });

  it("keeps the line breaks of preformatted blocks that contain markup", () => {
    const markdown = htmlToMarkdown(
      "<pre>\n<strong>Input:</strong> n = 2\n<strong>Output:</strong> 4\n</pre>",
      { baseUrl: "https://example.com/" },
    );

    expect(markdown).toBe("```\nInput: n = 2\nOutput: 4\n```");
  });

  it("writes superscripts inside inline code as carets", () => {
    const markdown = htmlToMarkdown(
      "<p><code>n &lt;= 10<sup>5</sup></code></p>",
      {
        baseUrl: "https://example.com/",
      },
    );

    expect(markdown).toBe("`n <= 10^5`");
  });

  it("resolves relative image URLs against the base URL", () => {
    const markdown = htmlToMarkdown(
      '<img src="resources/images/0150.gif" alt="">',
      { baseUrl: "https://projecteuler.net/" },
    );

    expect(markdown).toBe(
      "![](https://projecteuler.net/resources/images/0150.gif)",
    );
  });

  it("resolves root-relative links against the base URL", () => {
    const markdown = htmlToMarkdown('<a href="/2024/day/1/input">input</a>', {
      baseUrl: "https://adventofcode.com/",
    });

    expect(markdown).toBe("[input](https://adventofcode.com/2024/day/1/input)");
  });

  it("keeps subscripts and superscripts as inline HTML", () => {
    const markdown = htmlToMarkdown("<p>s<sub>k</sub> in ±2<sup>19</sup></p>", {
      baseUrl: "https://example.com/",
    });

    expect(markdown).toBe("s<sub>k</sub> in ±2<sup>19</sup>");
  });
});
