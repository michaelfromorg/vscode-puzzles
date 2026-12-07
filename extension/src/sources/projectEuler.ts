import { parse } from "node-html-parser";
import { Problem } from "../types";
import { fetchText, pickRandom } from "./http";
import { htmlToMarkdown } from "./markdown";

const BASE_URL = "https://projecteuler.net";

interface ProblemSummary {
  id: number;
  title: string;
}

/**
 * Parse Project Euler's `minimal=problems` listing, which looks like:
 *
 *   ID##Title##Published##Solved By
 *   1##Multiples of 3 or 5##2001-10-05 17:00:00##842484
 */
export function parseProblemList(listing: string): ProblemSummary[] {
  return listing
    .split("\n")
    .slice(1)
    .map((line) => line.split("##"))
    .filter(([id, title]) => id && title && /^\d+$/.test(id))
    .map(([id, title]) => ({ id: Number(id), title: title as string }));
}

export function parseProblem(html: string): string {
  // projecteuler.net answers 200 with this message for unknown problems.
  if (html.includes("Data for that problem cannot be found")) {
    throw new Error("Project Euler returned no data for that problem");
  }
  // Hover definitions would otherwise be inlined into the sentence.
  const root = parse(html);
  root.querySelectorAll(".tooltiptext").forEach((tooltip) => tooltip.remove());
  return htmlToMarkdown(root.toString(), {
    baseUrl: `${BASE_URL}/`,
    preserveMath: true,
  });
}

/**
 * Fetch a Project Euler problem through its `minimal=` endpoints, which are
 * meant for programmatic access (the regular problem pages sit behind a bot
 * check).
 *
 * @param id the problem number; a random problem when omitted
 */
export async function fetchProjectEulerProblem(id?: number): Promise<Problem> {
  const problems = parseProblemList(
    await fetchText(`${BASE_URL}/minimal=problems`),
  );

  const summary =
    id === undefined ? pickRandom(problems) : problems.find((p) => p.id === id);
  if (!summary) {
    throw new Error(
      `Project Euler problem ${id} does not exist (there are ${problems.length} problems)`,
    );
  }

  const html = await fetchText(`${BASE_URL}/minimal=${summary.id}`);
  return {
    source: "projectEuler",
    id: String(summary.id),
    title: summary.title,
    url: `${BASE_URL}/problem=${summary.id}`,
    problem: parseProblem(html),
  };
}
