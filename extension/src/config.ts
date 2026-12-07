import * as vscode from "vscode";
import { SupportedLanguage } from "./types";

const SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
  "python",
  "javascript",
  "typescript",
  "java",
  "cpp",
];

export class Config {
  private static readonly SECTION = "puzzles";

  static getDefaultLanguage(): SupportedLanguage {
    const language = vscode.workspace
      .getConfiguration(this.SECTION)
      .get<string>("defaultLanguage", "python");

    // settings.json is hand-editable, so the value may be anything.
    if (!SUPPORTED_LANGUAGES.includes(language as SupportedLanguage)) {
      vscode.window.showWarningMessage(
        `Unsupported language: ${language}. Falling back to Python.`,
      );
      return "python";
    }

    return language as SupportedLanguage;
  }

  static getSupportedLanguages(): readonly SupportedLanguage[] {
    return SUPPORTED_LANGUAGES;
  }
}
