import { parse } from "node-html-parser";
import { Problem } from "../types";
import { fetchText, pickRandom } from "./http";
import { htmlToMarkdown } from "./markdown";

const BASE_URL = "https://rosalind.info";

/** Accepts a problem ID ("dna") or a pasted problem URL. */
export function parseProblemId(input: string): string | undefined {
  const id = input.trim().replace(/\/+$/, "").split("/").pop() ?? "";
  return /^[a-z0-9]+$/.test(id) ? id.toLowerCase() : undefined;
}

/** Problem IDs linked from the problem list (not their "recent" pages). */
export function parseProblemIds(html: string): string[] {
  return [
    ...new Set(
      [...html.matchAll(/href="\/problems\/([a-z0-9]+)\/"/g)].map((m) => m[1]!),
    ),
  ];
}

export function parseProblem(html: string): {
  title: string;
  problem: string;
} {
  const root = parse(html);
  const statement = root.querySelector(".problem-statement");
  if (!statement) {
    throw new Error("Could not find a problem statement on the Rosalind page");
  }

  const title = (root.querySelector("title")?.text ?? "")
    .replace(/^ROSALIND\s*\|\s*/, "")
    .trim();
  // Glossary links carry their definition as a multi-line tooltip, which
  // would clutter every link in the Markdown.
  for (const term of statement.querySelectorAll("a.term")) {
    term.removeAttribute("title");
  }
  // The document title is the only h1 and "## Puzzle" an h2, so sections nest
  // under it.
  for (const heading of statement.querySelectorAll("h2")) {
    heading.replaceWith(`<h3>${heading.text}</h3>`);
  }

  return {
    title,
    problem: htmlToMarkdown(statement.toString(), {
      baseUrl: `${BASE_URL}/`,
      preserveMath: true,
    }),
  };
}

/**
 * Fetch a Rosalind problem.
 *
 * @param id a problem ID such as "dna"; a random problem when omitted
 */
export async function fetchRosalindProblem(id?: string): Promise<Problem> {
  const problemId =
    id === undefined
      ? pickRandom(
          parseProblemIds(await fetchText(`${BASE_URL}/problems/list-view/`)),
        )
      : parseProblemId(id);
  if (!problemId) {
    throw new Error(
      `"${id}" is not a Rosalind problem ID; use the name from its URL, like dna`,
    );
  }

  const url = `${BASE_URL}/problems/${problemId}/`;
  const { title, problem } = parseProblem(await fetchText(url));
  return { source: "rosalind", id: problemId, title, url, problem };
}
