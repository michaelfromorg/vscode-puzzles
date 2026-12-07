import * as fs from "fs";
import * as path from "path";
import * as vscode from "vscode";
import { Config } from "../config";
import { renderProblemMarkdown, templates } from "../templates";
import { Problem } from "../types";
import { writeFileIfMissing } from "../utils/fs";
import { Logger } from "../utils/logger";

interface CreateProblemOptions {
  date?: Date;
  input?: string;
}

export class FileService {
  private static instance: FileService;
  private logger = Logger.getInstance();

  private constructor() {}

  static getInstance(): FileService {
    if (!FileService.instance) {
      FileService.instance = new FileService();
    }
    return FileService.instance;
  }

  /** Writes the problem's files and returns the paths of the statement and solution. */
  async createProblemFiles(
    problem: Problem,
    options: CreateProblemOptions = {},
  ): Promise<{ statementPath: string; solutionPath: string }> {
    const workspaceFolder = this.getWorkspaceFolder();
    if (!workspaceFolder) {
      throw new Error("No workspace folder open");
    }

    const dirName = this.createDirectory(workspaceFolder, options.date);
    return this.writeFiles(problem, dirName, workspaceFolder, options);
  }

  private getWorkspaceFolder(): string | undefined {
    return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  }

  private createDirectory(workspaceFolder: string, date?: Date): string {
    const targetDate = date || new Date();
    const dirName = this.formatDate(targetDate);
    if (!dirName) {
      throw new Error("Failed to get directory name");
    }

    const dirPath = path.join(workspaceFolder, dirName);
    try {
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }
      return dirName;
    } catch (error) {
      this.logger.error("Failed to create directory", error);
      throw error;
    }
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  private async writeFiles(
    problem: Problem,
    dirName: string,
    workspaceFolder: string,
    options: CreateProblemOptions = {},
  ): Promise<{ statementPath: string; solutionPath: string }> {
    const markdown = renderProblemMarkdown(
      problem,
      this.formatDate(new Date()),
    );
    const code = templates[Config.getDefaultLanguage()];

    const directory = path.join(workspaceFolder, dirName);
    const statementPath = path.join(directory, this.getFileName(problem, "md"));
    const solutionPath = path.join(
      directory,
      this.getFileName(problem, this.getFileExtension()),
    );

    // Refresh the statement and input, but never replace a solution the user
    // may have started.
    await Promise.all([
      fs.promises.writeFile(statementPath, markdown),
      writeFileIfMissing(solutionPath, code),
      options.input
        ? fs.promises.writeFile(
            path.join(directory, "input.txt"),
            options.input,
          )
        : undefined,
    ]);

    return { statementPath, solutionPath };
  }

  private getFileExtension(): string {
    const language = Config.getDefaultLanguage();
    const extensions: Record<string, string> = {
      python: "py",
      javascript: "js",
      typescript: "ts",
      java: "java",
      cpp: "cpp",
    };
    return extensions[language] || "txt";
  }

  private getFileName(problem: Problem, extension: string): string {
    if (problem.source === "adventOfCode") {
      const [, dayNumber] = problem.id.split("/");
      if (!dayNumber) {
        throw new Error("Invalid Advent of Code problem ID");
      }

      // Handle if dayNumber already includes "day" prefix
      const cleanDay = dayNumber.replace(/^day/, "");
      return `day${cleanDay.padStart(2, "0")}.${extension}`;
    }

    // For other sources, create a slug from the source name
    const sourceSlug = problem.source
      .replace(/([A-Z])/g, "-$1")
      .toLowerCase()
      .replace(/^-/, "");

    if (problem.id) {
      return `${sourceSlug}-${problem.id}.${extension}`;
    }

    return `${sourceSlug}.${extension}`;
  }
}
