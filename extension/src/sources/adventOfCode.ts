import { parse } from "node-html-parser";
import { Problem } from "../types";
import { fetchText } from "./http";
import { htmlToMarkdown } from "./markdown";

const BASE_URL = "https://adventofcode.com";

export interface AdventOfCodeDay {
  year: number;
  day: number;
}

const FIRST_YEAR = 2015;
// Advent of Code shortened to 12 puzzles a year starting in 2025.
const FIRST_TWELVE_DAY_YEAR = 2025;
// Puzzles unlock at midnight US Eastern Standard Time, which AoC treats as a
// fixed UTC-5 all December.
const UNLOCK_UTC_OFFSET_MS = -5 * 60 * 60 * 1000;

/**
 * The last day of `year` whose puzzle is out at `now`, or 0 if none are.
 */
export function latestReleasedDay(year: number, now: Date): number {
  if (year < FIRST_YEAR) {
    return 0;
  }
  const totalDays = year >= FIRST_TWELVE_DAY_YEAR ? 12 : 25;
  const unlockClock = new Date(now.getTime() + UNLOCK_UTC_OFFSET_MS);
  const currentYear = unlockClock.getUTCFullYear();

  if (year < currentYear) {
    return totalDays;
  }
  if (year > currentYear || unlockClock.getUTCMonth() !== 11) {
    return 0;
  }
  return Math.min(unlockClock.getUTCDate(), totalDays);
}

function withSession(session?: string): {
  headers: Record<string, string>;
} {
  return { headers: session ? { Cookie: `session=${session}` } : {} };
}

/**
 * Parse a puzzle page. Part two is a second `article.day-desc`, present only
 * when the page was fetched with the session of someone who solved part one.
 */
export function parsePuzzle(html: string): { title: string; problem: string } {
  // By default the parser keeps <pre> contents as raw text; parse them too so
  // the example code blocks can be cleaned up below.
  const root = parse(html, {
    blockTextElements: { script: true, noscript: true, style: true },
  });
  const articles = root.querySelectorAll("article.day-desc");
  if (articles.length === 0) {
    throw new Error(
      "Could not find a puzzle description on the Advent of Code page",
    );
  }

  // Headings look like "--- Day 1: Historian Hysteria ---". The day's title
  // becomes the document title, so drop it here; later ones ("Part Two") stay.
  const headings = articles.map((article) => article.querySelector("h2"));
  const [title = "", ...partTitles] = headings.map((heading) =>
    (heading?.text ?? "").replace(/^-+\s*|\s*-+$/g, "").trim(),
  );
  headings[0]?.remove();
  // Example blocks end with a newline, which would leave a blank last line.
  for (const article of articles) {
    for (const code of article.querySelectorAll("pre code")) {
      code.set_content(code.innerHTML.trimEnd());
    }
  }
  headings
    .slice(1)
    .forEach((heading, i) => heading?.set_content(partTitles[i] ?? ""));

  const problem = articles
    .map((article) =>
      htmlToMarkdown(article.toString(), { baseUrl: `${BASE_URL}/` }),
    )
    .join("\n\n");

  return { title, problem };
}

export async function fetchAdventOfCodePuzzle(
  { year, day }: AdventOfCodeDay,
  session?: string,
): Promise<Problem> {
  const url = `${BASE_URL}/${year}/day/${day}`;
  const { title, problem } = parsePuzzle(
    await fetchText(url, withSession(session)),
  );
  return {
    source: "adventOfCode",
    id: `${year}/${day}`,
    title,
    url,
    problem,
  };
}

/** Puzzle inputs differ per user, so this needs the user's session cookie. */
export async function fetchAdventOfCodeInput(
  { year, day }: AdventOfCodeDay,
  session: string,
): Promise<string> {
  return fetchText(
    `${BASE_URL}/${year}/day/${day}/input`,
    withSession(session),
  );
}
