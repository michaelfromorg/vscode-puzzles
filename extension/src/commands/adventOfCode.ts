import * as vscode from "vscode";
import { AdventOfCodeDay, latestReleasedDay } from "../sources/adventOfCode";

function parseWholeNumber(value: string): number | undefined {
  return /^\d+$/.test(value) ? Number(value) : undefined;
}

/** Ask for a year and day whose puzzle is already out; undefined if cancelled. */
export async function getAdventOfCodeProblem(): Promise<
  AdventOfCodeDay | undefined
> {
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const defaultYear =
    latestReleasedDay(currentYear, now) > 0 ? currentYear : currentYear - 1;

  const yearInput = await vscode.window.showInputBox({
    title: "Advent of Code Year",
    prompt: `Enter a year (2015-${defaultYear})`,
    placeHolder: `${defaultYear}`,
    validateInput: (value) => {
      if (value === "") {
        return null;
      }
      const year = parseWholeNumber(value);
      if (year === undefined || latestReleasedDay(year, now) === 0) {
        return `Enter a year from 2015 to ${defaultYear}`;
      }
      return null;
    },
  });
  if (yearInput === undefined) {
    return undefined;
  }
  const year = yearInput === "" ? defaultYear : Number(yearInput);

  const lastDay = latestReleasedDay(year, now);
  const dayInput = await vscode.window.showInputBox({
    title: "Advent of Code Day",
    prompt: `Enter a day (1-${lastDay})`,
    placeHolder: `${lastDay}`,
    validateInput: (value) => {
      if (value === "") {
        return null;
      }
      const day = parseWholeNumber(value);
      if (day === undefined || day < 1 || day > lastDay) {
        return `Enter a day from 1 to ${lastDay}; puzzles unlock at midnight EST`;
      }
      return null;
    },
  });
  if (dayInput === undefined) {
    return undefined;
  }
  const day = dayInput === "" ? lastDay : Number(dayInput);

  return { year, day };
}
