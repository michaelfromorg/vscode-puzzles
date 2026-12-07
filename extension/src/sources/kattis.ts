import { parse } from "node-html-parser";
import { Problem } from "../types";
import { fetchText, pickRandom } from "./http";
import { htmlToMarkdown, sampleBlock } from "./markdown";

const BASE_URL = "https://open.kattis.com";
// The problem list had pages 0-67 in December 2026. Random picks look only
// this far; if Kattis ever has fewer pages, empty ones are skipped below.
const LAST_KNOWN_LIST_PAGE = 67;

/** Accepts a problem ID ("twostones") or a pasted problem URL. */
export function parseProblemId(input: string): string | undefined {
  const id = input.trim().replace(/\/+$/, "").split("/").pop() ?? "";
  return /^[a-z0-9]+$/.test(id) ? id : undefined;
}

/** Problem IDs linked from a page of the problem list. */
export function parseProblemIds(html: string): string[] {
  return [
    ...new Set(
      [...html.matchAll(/href="\/problems\/([a-z0-9]+)"/g)].map((m) => m[1]!),
    ),
  ];
}

const samplePlaceholder = (index: number) => `PUZZLESSAMPLE${index}X`;

export function parseProblem(html: string): {
  title: string;
  problem: string;
} {
  const root = parse(html);
  const body = root.querySelector(".problembody");
  if (!body) {
    throw new Error("Could not find a problem statement on the Kattis page");
  }

  const title = root.querySelector("h1.book-page-heading")?.text.trim() ?? "";
  const limits = root
    .querySelectorAll(".problem-summary-item")
    .map((item) => item.getAttribute("title") ?? "")
    .filter(Boolean)
    .join(", ");

  // Samples are formatted separately and put back afterwards, so their raw
  // text skips the math and Markdown-escaping passes.
  const samples = body.querySelectorAll("table.sample").map((table, i) => {
    const [input, output] = table
      .querySelectorAll("pre")
      .map((pre) => pre.text);
    table.replaceWith(`<p>${samplePlaceholder(i)}</p>`);
    return [
      `### Sample ${i + 1}`,
      sampleBlock("Input", input ?? ""),
      sampleBlock("Output", output ?? ""),
    ].join("\n\n");
  });
  // The document title is the only h1 and "## Puzzle" an h2, so sections nest
  // under it.
  for (const heading of body.querySelectorAll("h2")) {
    heading.replaceWith(`<h3>${heading.text}</h3>`);
  }

  const markdown = htmlToMarkdown(body.toString(), {
    baseUrl: `${BASE_URL}/`,
    preserveMath: true,
  }).replace(
    /PUZZLESSAMPLE(\d+)X/g,
    (_, index: string) => samples[Number(index)] ?? "",
  );

  return {
    title,
    problem: [limits && `_${limits}_`, markdown].filter(Boolean).join("\n\n"),
  };
}

async function fetchRandomProblemId(): Promise<string> {
  let page = Math.floor(Math.random() * (LAST_KNOWN_LIST_PAGE + 1));
  for (;;) {
    const ids = parseProblemIds(
      await fetchText(`${BASE_URL}/problems?page=${page}`),
    );
    if (ids.length > 0) {
      return pickRandom(ids);
    }
    if (page === 0) {
      throw new Error("Kattis returned an empty problem list");
    }
    page = Math.floor(page / 2);
  }
}

/**
 * Fetch a Kattis problem.
 *
 * @param id a problem ID such as "twostones"; a random problem when omitted
 */
export async function fetchKattisProblem(id?: string): Promise<Problem> {
  const problemId =
    id === undefined ? await fetchRandomProblemId() : parseProblemId(id);
  if (!problemId) {
    throw new Error(
      `"${id}" is not a Kattis problem ID; use the name from its URL, like twostones`,
    );
  }

  const url = `${BASE_URL}/problems/${problemId}`;
  const { title, problem } = parseProblem(await fetchText(url));
  return { source: "kattis", id: problemId, title, url, problem };
}
