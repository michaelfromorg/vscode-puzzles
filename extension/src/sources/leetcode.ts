import { Problem, SupportedLanguage } from "../types";
import { fetchText } from "./http";
import { htmlToMarkdown } from "./markdown";

const BASE_URL = "https://leetcode.com";

// LeetCode's own site loads the daily problem through this GraphQL query. It
// is not a documented API, so it could change without notice.
const DAILY_QUERY = `query {
  activeDailyCodingChallengeQuestion {
    date
    link
    question {
      questionFrontendId
      title
      difficulty
      isPaidOnly
      content
      codeSnippets { langSlug code }
    }
  }
}`;

const SNIPPET_LANGUAGES: Record<SupportedLanguage, string> = {
  python: "python3",
  javascript: "javascript",
  typescript: "typescript",
  java: "java",
  cpp: "cpp",
};

interface DailyChallenge {
  date: string;
  link: string;
  question: {
    questionFrontendId: string;
    title: string;
    difficulty: string;
    isPaidOnly: boolean;
    content: string | null;
    codeSnippets: { langSlug: string; code: string }[] | null;
  };
}

export function parseDailyChallenge(
  json: string,
  language: SupportedLanguage,
): Omit<Problem, "source"> {
  const response = JSON.parse(json) as {
    data?: { activeDailyCodingChallengeQuestion?: DailyChallenge | null };
    errors?: { message: string }[];
  };
  const daily = response.data?.activeDailyCodingChallengeQuestion;
  if (!daily) {
    const reason = response.errors?.map((e) => e.message).join("; ");
    throw new Error(
      `LeetCode did not return a daily problem${reason ? `: ${reason}` : ""}`,
    );
  }

  const { question } = daily;
  const url = new URL(daily.link, BASE_URL).href;
  const statement = question.content
    ? htmlToMarkdown(question.content, { baseUrl: `${BASE_URL}/` })
    : `This problem is only available to LeetCode Premium subscribers. [Open it on LeetCode](${url}).`;
  const snippet = question.codeSnippets?.find(
    (s) => s.langSlug === SNIPPET_LANGUAGES[language],
  );

  const sections = [
    `_LeetCode daily problem for ${daily.date}, difficulty: ${question.difficulty}_`,
    statement,
  ];
  if (snippet) {
    sections.push(
      `### Starter code\n\n\`\`\`${language}\n${snippet.code.trimEnd()}\n\`\`\``,
    );
  }

  return {
    id: question.questionFrontendId,
    title: question.title,
    url,
    problem: sections.join("\n\n"),
  };
}

/** Fetch today's LeetCode daily problem, with starter code in `language`. */
export async function fetchLeetCodeDaily(
  language: SupportedLanguage,
): Promise<Problem> {
  const json = await fetchText(`${BASE_URL}/graphql`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: DAILY_QUERY }),
  });
  return { source: "leetcode", ...parseDailyChallenge(json, language) };
}
