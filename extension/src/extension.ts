import * as vscode from "vscode";
import { getAdventOfCodeProblem } from "./commands/adventOfCode";
import { setDefaultLanguage } from "./commands/defaultLanguage";
import { Config } from "./config";
import AuthSettings from "./services/auth";
import { FileService } from "./services/file";
import {
  fetchAdventOfCodeInput,
  fetchAdventOfCodePuzzle,
} from "./sources/adventOfCode";
import {
  fetchCodeforcesProblem,
  parseProblemId as parseCodeforcesProblemId,
} from "./sources/codeforces";
import { fetchCodingBatProblem } from "./sources/codingBat";
import {
  fetchKattisProblem,
  parseProblemId as parseKattisProblemId,
} from "./sources/kattis";
import { fetchLeetCodeDaily } from "./sources/leetcode";
import { fetchProjectEulerProblem } from "./sources/projectEuler";
import {
  fetchRosalindProblem,
  parseProblemId as parseRosalindProblemId,
} from "./sources/rosalind";
import { Problem } from "./types";
import { Logger } from "./utils/logger";

export function activate(context: vscode.ExtensionContext): void {
  AuthSettings.init(context);
  const authSettings = AuthSettings.instance;
  const logger = Logger.getInstance();
  const fileService = FileService.getInstance();

  logger.info("Puzzles extension is now active!");

  async function createProblem(
    fetchProblem: () => Promise<Problem>,
    options: { date?: Date; input?: string } = {},
  ): Promise<void> {
    try {
      const problem = await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: "Fetching puzzle...",
        },
        fetchProblem,
      );
      const { statementPath, solutionPath } =
        await fileService.createProblemFiles(problem, options);
      // Solution on the left, rendered problem statement beside it.
      await vscode.window.showTextDocument(vscode.Uri.file(solutionPath), {
        viewColumn: vscode.ViewColumn.One,
      });
      await vscode.commands.executeCommand(
        "markdown.showPreviewToSide",
        vscode.Uri.file(statementPath),
      );
      if (problem.notice) {
        void vscode.window
          .showWarningMessage(problem.notice, "Open in Browser")
          .then((choice) => {
            if (choice) {
              void vscode.env.openExternal(vscode.Uri.parse(problem.url));
            }
          });
      }
    } catch (error) {
      logger.error("Failed to create problem", error);
      vscode.window.showErrorMessage(
        `Failed to create problem: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async function promptForAoCSession(): Promise<string | undefined> {
    const session = await vscode.window.showInputBox({
      prompt: "Enter your Advent of Code session cookie",
      password: true,
      placeHolder: "Paste your session cookie here",
      ignoreFocusOut: true,
    });
    if (!session) {
      return undefined;
    }

    try {
      await fetchAdventOfCodeInput({ year: 2015, day: 1 }, session);
    } catch (error) {
      logger.error("Advent of Code session check failed", error);
      vscode.window.showErrorMessage(
        "Invalid session cookie. Please check your cookie and try again.",
      );
      return undefined;
    }

    await authSettings.storeAoCSession(session);
    vscode.window.showInformationMessage(
      "Advent of Code session cookie saved successfully!",
    );
    return session;
  }

  const commandHandlers: Record<string, () => Promise<unknown>> = {
    "extsn.setLanguage": setDefaultLanguage,
    "extsn.getProjectEuler": async () => {
      const id = await vscode.window.showInputBox({
        prompt: "Enter a problem number, or leave empty for a random problem",
        validateInput: (value) =>
          value === "" || /^\d+$/.test(value)
            ? null
            : "Enter a positive whole number",
      });
      if (id === undefined) {
        return;
      }
      await createProblem(() =>
        fetchProjectEulerProblem(id === "" ? undefined : Number(id)),
      );
    },
    "extsn.getCodingBat": () =>
      createProblem(() =>
        fetchCodingBatProblem(
          Config.getDefaultLanguage() === "python" ? "python" : "java",
        ),
      ),
    "extsn.getCodeforces": async () => {
      const id = await vscode.window.showInputBox({
        prompt:
          "Enter a problem ID (like 1850B), or leave empty for a random problem",
        validateInput: (value) =>
          value === "" || parseCodeforcesProblemId(value)
            ? null
            : "Use a contest number and problem letter, like 1850B",
      });
      if (id === undefined) {
        return;
      }
      await createProblem(() => fetchCodeforcesProblem(id || undefined));
    },
    "extsn.getKattis": async () => {
      const id = await vscode.window.showInputBox({
        prompt:
          "Enter a problem ID (like twostones) or URL, or leave empty for a random problem",
        validateInput: (value) =>
          value === "" || parseKattisProblemId(value)
            ? null
            : "Use the problem's ID from its URL, like twostones",
      });
      if (id === undefined) {
        return;
      }
      await createProblem(() => fetchKattisProblem(id || undefined));
    },
    "extsn.getLeetCodeDaily": () =>
      createProblem(() => fetchLeetCodeDaily(Config.getDefaultLanguage())),
    "extsn.getRosalind": async () => {
      const id = await vscode.window.showInputBox({
        prompt:
          "Enter a problem ID (like dna) or URL, or leave empty for a random problem",
        validateInput: (value) =>
          value === "" || parseRosalindProblemId(value)
            ? null
            : "Use the problem's ID from its URL, like dna",
      });
      if (id === undefined) {
        return;
      }
      await createProblem(() => fetchRosalindProblem(id || undefined));
    },
    "extsn.setAoCSession": promptForAoCSession,
    "extsn.getAdventOfCode": async () => {
      const day = await getAdventOfCodeProblem();
      if (!day) {
        return;
      }

      let session = await authSettings.getAoCSession();
      if (!session) {
        const answer = await vscode.window.showInformationMessage(
          "Set your Advent of Code session cookie to also download your puzzle input?",
          "Yes",
          "No",
        );
        if (answer === "Yes") {
          session = await promptForAoCSession();
        }
      }

      let input: string | undefined;
      if (session) {
        try {
          input = await fetchAdventOfCodeInput(day, session);
        } catch (error) {
          logger.error("Failed to fetch Advent of Code input", error);
          vscode.window.showWarningMessage(
            "Could not download your puzzle input; your session cookie may have expired. Run 'Puzzles: Set Advent of Code Session' to update it.",
          );
        }
      }

      await createProblem(() => fetchAdventOfCodePuzzle(day, session), {
        date: new Date(day.year, 11, day.day),
        input,
      });
    },
  };

  for (const [command, handler] of Object.entries(commandHandlers)) {
    context.subscriptions.push(
      vscode.commands.registerCommand(command, handler),
    );
  }
}

export function deactivate(): void {
  Logger.getInstance().info("Puzzles extension is now deactivated!");
}
