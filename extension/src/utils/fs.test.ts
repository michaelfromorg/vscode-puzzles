import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { writeFileIfMissing } from "./fs";

let dir: string;

beforeEach(async () => {
  dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "puzzles-"));
});

afterEach(async () => {
  await fs.promises.rm(dir, { recursive: true, force: true });
});

describe("writeFileIfMissing", () => {
  it("creates a file that does not exist yet", async () => {
    const filePath = path.join(dir, "solution.py");

    await writeFileIfMissing(filePath, "# template");

    expect(await fs.promises.readFile(filePath, "utf8")).toBe("# template");
  });

  it("leaves an existing file's contents alone", async () => {
    const filePath = path.join(dir, "solution.py");
    await fs.promises.writeFile(filePath, "print('my solution')");

    await writeFileIfMissing(filePath, "# template");

    expect(await fs.promises.readFile(filePath, "utf8")).toBe(
      "print('my solution')",
    );
  });

  it("reports whether it wrote the file", async () => {
    const filePath = path.join(dir, "solution.py");

    const results = [
      await writeFileIfMissing(filePath, "# template"),
      await writeFileIfMissing(filePath, "# template"),
    ];

    expect(results).toEqual([true, false]);
  });
});
