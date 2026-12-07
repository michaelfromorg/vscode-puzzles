export const USER_AGENT =
  "vscode-puzzles (+https://github.com/michaelfromorg/vscode-puzzles)";

interface RequestOptions {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
}

export async function fetchText(
  url: string,
  { method = "GET", headers = {}, body }: RequestOptions = {},
): Promise<string> {
  const response = await fetch(url, {
    method,
    body,
    // Codeforces' bot check rejects every request that lacks an Accept header.
    headers: { "User-Agent": USER_AGENT, Accept: "*/*", ...headers },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(
      `Request to ${url} failed: ${response.status} ${response.statusText}`,
    );
  }
  return response.text();
}

export function pickRandom<T>(items: readonly T[]): T {
  const item = items[Math.floor(Math.random() * items.length)];
  if (item === undefined) {
    throw new Error("Cannot pick from an empty list");
  }
  return item;
}
