import { NodeHtmlMarkdown } from "node-html-markdown";
import { parse } from "node-html-parser";

// Markdown has no sub/superscript syntax, but VS Code's preview renders inline HTML.
const nhm = new NodeHtmlMarkdown(
  {},
  {
    sub: { prefix: "<sub>", postfix: "</sub>" },
    sup: { prefix: "<sup>", postfix: "</sup>" },
  },
);

const MATH_PATTERN = /\$\$[\s\S]+?\$\$|\$[^$]+?\$/g;

interface HtmlToMarkdownOptions {
  /** Relative image and link URLs are resolved against this. */
  baseUrl: string;
  /**
   * Keep `$...$` and `$$...$$` LaTeX verbatim. Without this, Markdown escaping
   * turns `$a_1 \le b$` into `$a\_1 \\le b$`, which no longer renders as math.
   */
  preserveMath?: boolean;
}

export function htmlToMarkdown(
  html: string,
  { baseUrl, preserveMath = false }: HtmlToMarkdownOptions,
): string {
  const root = parse(html);
  for (const [selector, attribute] of [
    ["img", "src"],
    ["a", "href"],
  ] as const) {
    for (const element of root.querySelectorAll(selector)) {
      const url = element.getAttribute(attribute);
      if (url) {
        element.setAttribute(attribute, new URL(url, baseUrl).href);
      }
    }
  }

  let source = root.toString();
  const mathSegments: string[] = [];
  if (preserveMath) {
    source = source.replace(MATH_PATTERN, (segment) => {
      // Source HTML often wraps lines inside formulas; TeX ignores the
      // whitespace, but Markdown would carry the indentation along.
      mathSegments.push(segment.replace(/\s+/g, " "));
      return `PUZZLESMATH${mathSegments.length - 1}X`;
    });
  }

  const markdown = nhm.translate(source);
  return markdown.replace(
    /PUZZLESMATH(\d+)X/g,
    (_, index: string) => mathSegments[Number(index)] ?? "",
  );
}

/** A labelled fenced block for sample input or output, kept verbatim. */
export function sampleBlock(label: string, text: string): string {
  return `${label}:\n\n\`\`\`\n${text.trim()}\n\`\`\``;
}
