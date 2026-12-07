import { parse } from "node-html-parser";
import { Problem } from "../types";
import { fetchText, pickRandom } from "./http";

const BASE_URL = "https://codingbat.com";

export type CodingBatTrack = "java" | "python";

export interface CodingBatProblem {
  title: string;
  description: string;
  examples: string[];
  starterCode: string;
}

function uniqueMatches(html: string, pattern: RegExp): string[] {
  return [...new Set([...html.matchAll(pattern)].map((match) => match[1]!))];
}

/** Category paths such as `/java/Warmup-1` linked from a track's index page. */
export function parseCategoryPaths(
  html: string,
  track: CodingBatTrack,
): string[] {
  return uniqueMatches(
    html,
    new RegExp(`href=['"]?(/${track}/[A-Za-z0-9-]+)['" >]`, "g"),
  );
}

/** Problem IDs such as `p187868` linked from a category page. */
export function parseProblemIds(html: string): string[] {
  return uniqueMatches(html, /href=['"]?\/prob\/(p\d+)['" >]/g);
}

/**
 * CodingBat's markup is unclosed table soup, so the examples (the `<br>`
 * separated lines between the description and the "Go" button) are cut out
 * of the raw HTML rather than walked as a DOM.
 */
export function parseProblem(html: string): CodingBatProblem {
  const root = parse(html);
  const description = root.querySelector("div.minh")?.text.trim();
  if (!description) {
    throw new Error(
      "Could not find a problem description on the CodingBat page",
    );
  }

  const title = (root.querySelector("title")?.text ?? "")
    .replace(/^CodingBat\s+/, "")
    .trim();
  const examplesHtml =
    html.match(
      /class=['"]?minh['"]?[\s\S]*?<\/div>([\s\S]*?)<(?:p|button)\b/,
    )?.[1] ?? "";
  const examples = examplesHtml
    .split(/<br\s*\/?>/)
    .map((line) => parse(line).text.trim())
    .filter(Boolean);
  const starterCode = root.querySelector("#ace_div")?.text.trim() ?? "";

  return { title, description, examples, starterCode };
}

export function formatProblem(
  { description, examples, starterCode }: CodingBatProblem,
  track: CodingBatTrack,
): string {
  const sections = [description];
  if (examples.length > 0) {
    sections.push(
      `Examples:\n\n${examples.map((e) => `- \`${e}\``).join("\n")}`,
    );
  }
  if (starterCode) {
    sections.push(`Starter code:\n\n\`\`\`${track}\n${starterCode}\n\`\`\``);
  }
  return sections.join("\n\n");
}

/**
 * Fetch a CodingBat problem.
 *
 * @param track which CodingBat track to pick a random problem from
 * @param id a problem ID such as `p187868`; a random problem when omitted
 */
export async function fetchCodingBatProblem(
  track: CodingBatTrack,
  id?: string,
): Promise<Problem> {
  let problemId = id;
  if (!problemId) {
    const categories = parseCategoryPaths(
      await fetchText(`${BASE_URL}/${track}`),
      track,
    );
    const category = pickRandom(categories);
    problemId = pickRandom(
      parseProblemIds(await fetchText(`${BASE_URL}${category}`)),
    );
  }

  const url = `${BASE_URL}/prob/${problemId}`;
  const problem = parseProblem(await fetchText(url));
  return {
    source: "codingBat",
    id: problemId,
    title: problem.title,
    url,
    problem: formatProblem(problem, track),
  };
}
