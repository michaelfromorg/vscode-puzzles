import * as fs from "fs";
import * as path from "path";
import * as vscode from "vscode";
import { Config } from "../config";
import { problemFiles } from "../problemFiles";
import { renderProblemMarkdown } from "../templates";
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
    const { statementName, solutionName, solutionCode } = problemFiles(
      problem,
      Config.getDefaultLanguage(),
    );

    const directory = path.join(workspaceFolder, dirName);
    const statementPath = path.join(directory, statementName);
    const solutionPath = path.join(directory, solutionName);

    // Refresh the statement and input, but never replace a solution the user
    // may have started.
    await Promise.all([
      fs.promises.writeFile(statementPath, markdown),
      writeFileIfMissing(solutionPath, solutionCode),
      options.input
        ? fs.promises.writeFile(
            path.join(directory, "input.txt"),
            options.input,
          )
        : undefined,
    ]);

    return { statementPath, solutionPath };
  }
}
