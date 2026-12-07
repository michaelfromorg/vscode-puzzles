import { HTMLElement, parse } from "node-html-parser";
import { Problem } from "../types";
import { fetchText, pickRandom } from "./http";
import { htmlToMarkdown } from "./markdown";

const BASE_URL = "https://codeforces.com";
const SAMPLES_PLACEHOLDER = "PUZZLESSAMPLES";

export interface CodeforcesProblemId {
  contestId: number;
  index: string;
}

/** Accepts the forms people copy around: "1850B", "1850 B", "1850/b". */
export function parseProblemId(input: string): CodeforcesProblemId | undefined {
  const match = input.trim().match(/^(\d+)\s*\/?\s*([A-Za-z]\d?)$/);
  if (!match) {
    return undefined;
  }
  return { contestId: Number(match[1]), index: match[2]!.toUpperCase() };
}

export interface CodeforcesProblemSummary extends CodeforcesProblemId {
  name: string;
  rating?: number;
  tags: string[];
}

/** Problems from the official `problemset.problems` API response. */
export function parseProblemList(json: string): CodeforcesProblemSummary[] {
  const response = JSON.parse(json) as {
    status: string;
    comment?: string;
    result?: {
      problems: (Omit<CodeforcesProblemSummary, "contestId"> & {
        contestId?: number;
      })[];
    };
  };
  if (response.status !== "OK" || !response.result) {
    throw new Error(`Codeforces API error: ${response.comment ?? "unknown"}`);
  }
  return response.result.problems.flatMap(
    ({ contestId, index, name, rating, tags }) =>
      contestId === undefined ? [] : [{ contestId, index, name, rating, tags }],
  );
}

/**
 * What to show when the statement page can't be downloaded: Codeforces puts
 * problem pages behind a bot check that usually blocks the extension, while
 * the API (and so this summary) stays available.
 */
export function formatSummary(
  { rating, tags }: CodeforcesProblemSummary,
  url: string,
): string {
  const details = [
    rating === undefined ? "" : `Rating: ${rating}`,
    tags.length > 0 ? `Tags: ${tags.join(", ")}` : "",
  ].filter(Boolean);
  return [
    `Codeforces didn't let Puzzles download this statement. [Read the problem on Codeforces](${url}).`,
    ...details,
  ].join("\n\n");
}

function sampleText(pre: HTMLElement): string {
  // Newer problems split samples into one <div> per line but keep the raw
  // text in data-content; older ones use <br> line breaks.
  const raw =
    pre.getAttribute("data-content") ??
    parse(pre.innerHTML.replace(/<br\s*\/?>/g, "\n")).text;
  return raw.trim();
}

function formatSamples(statement: HTMLElement): string {
  const blocks = statement
    .querySelectorAll(".sample-test")
    .flatMap((test) => test.querySelectorAll(".input pre, .output pre"))
    .map((pre) => {
      const label = pre.parentNode.classList.contains("input")
        ? "Input"
        : "Output";
      return `${label}:\n\n\`\`\`\n${sampleText(pre)}\n\`\`\``;
    });
  return blocks.length > 0 ? `### Example\n\n${blocks.join("\n\n")}` : "";
}

export function parseProblem(html: string): {
  title: string;
  problem: string;
} {
  const statement = parse(html).querySelector(".problem-statement");
  if (!statement) {
    throw new Error(
      "Could not find a problem statement on the Codeforces page",
    );
  }

  const header = statement.querySelector(".header");
  const title = (header?.querySelector(".title")?.text ?? "")
    .replace(/^[A-Z]\d?\.\s*/, "")
    .trim();
  const limits = [".time-limit", ".memory-limit"]
    .map((selector) => {
      const limit = header?.querySelector(selector);
      const label = limit?.querySelector(".property-title")?.text ?? "";
      return limit ? `${label}: ${limit.text.replace(label, "").trim()}` : "";
    })
    .filter(Boolean)
    .join(", ");

  // Samples are formatted separately and put back afterwards, so their raw
  // text skips the math and Markdown-escaping passes.
  const samples = formatSamples(statement);
  header?.remove();
  statement
    .querySelector(".sample-tests")
    ?.replaceWith(`<p>${SAMPLES_PLACEHOLDER}</p>`);
  for (const sectionTitle of statement.querySelectorAll(".section-title")) {
    sectionTitle.replaceWith(`<h3>${sectionTitle.text}</h3>`);
  }

  // Codeforces writes inline math as $$$x$$$ and display math as $$$$$$x$$$$$$.
  const body = htmlToMarkdown(
    statement.toString().replaceAll("$$$$$$", "$$").replaceAll("$$$", "$"),
    { baseUrl: `${BASE_URL}/`, preserveMath: true },
  );

  return {
    title,
    problem: [
      limits && `_${limits}_`,
      body.replace(SAMPLES_PLACEHOLDER, samples),
    ]
      .filter(Boolean)
      .join("\n\n")
      .trim(),
  };
}

/**
 * Fetch a Codeforces problem. The statement page is often blocked by a bot
 * check; the problem file then gets a summary and a link instead.
 *
 * @param id a problem ID such as "1850B"; a random problem when omitted
 */
export async function fetchCodeforcesProblem(id?: string): Promise<Problem> {
  const requested = id === undefined ? undefined : parseProblemId(id);
  if (id !== undefined && !requested) {
    throw new Error(
      `"${id}" is not a Codeforces problem ID; use a contest number and letter, like 1850B`,
    );
  }

  const problems = parseProblemList(
    await fetchText(`${BASE_URL}/api/problemset.problems`),
  );
  const summary = requested
    ? problems.find(
        (p) =>
          p.contestId === requested.contestId && p.index === requested.index,
      )
    : pickRandom(problems);
  if (!summary) {
    throw new Error(`Codeforces problem ${id} does not exist`);
  }

  const { contestId, index } = summary;
  const url = `${BASE_URL}/problemset/problem/${contestId}/${index}`;
  const base = {
    source: "codeforces" as const,
    id: `${contestId}${index}`,
    title: summary.name,
    url,
  };

  let html: string;
  try {
    html = await fetchText(url);
  } catch {
    return {
      ...base,
      problem: formatSummary(summary, url),
      notice:
        "Codeforces blocked downloading the problem statement, so the file links to it instead.",
    };
  }
  return { ...base, problem: parseProblem(html).problem };
}
