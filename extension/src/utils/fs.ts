import * as fs from "fs";

/**
 * Write `content` to `filePath` unless the file already exists. Returns
 * whether it wrote. Used for solution files, so fetching a problem again never
 * replaces work the user has started.
 */
export async function writeFileIfMissing(
  filePath: string,
  content: string,
): Promise<boolean> {
  try {
    await fs.promises.writeFile(filePath, content, { flag: "wx" });
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      return false;
    }
    throw error;
  }
}
