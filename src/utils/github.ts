export interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

const LEVEL_MAP: Record<string, 0 | 1 | 2 | 3 | 4> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const CONTRIBUTIONS_QUERY = `
query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

interface GraphQLContributionDay {
  date: string;
  contributionCount: number;
  contributionLevel: string;
}

interface GraphQLResponse {
  data?: {
    user?: {
      contributionsCollection?: {
        contributionCalendar?: {
          weeks?: {
            contributionDays?: GraphQLContributionDay[];
          }[];
        };
      };
    };
  };
}

async function fetchViaGraphQL(
  username: string,
  token: string,
  daysCount: number
): Promise<ContributionDay[] | null> {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "JiPai-Moe-Build",
    },
    body: JSON.stringify({
      query: CONTRIBUTIONS_QUERY,
      variables: { login: username },
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) return null;

  const json = (await res.json()) as GraphQLResponse;
  const weeks =
    json?.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!Array.isArray(weeks)) return null;

  const days: ContributionDay[] = [];
  for (const week of weeks) {
    for (const day of week.contributionDays ?? []) {
      days.push({
        date: day.date,
        count: day.contributionCount,
        level: LEVEL_MAP[day.contributionLevel] ?? 0,
      });
    }
  }

  return days.length > 0 ? days.slice(-daysCount) : null;
}

async function fetchViaOfficialHtml(
  username: string,
  daysCount: number
): Promise<ContributionDay[] | null> {
  const res = await fetch(
    `https://github.com/users/${encodeURIComponent(username)}/contributions`,
    {
      headers: {
        "User-Agent": "JiPai-Moe-Build",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(8000),
    }
  );

  if (!res.ok) return null;
  const html = await res.text();

  // 解析 <tool-tip for="contribution-day-component-...">N contributions on ...</tool-tip>
  const countById = new Map<string, number>();
  const tooltipRegex =
    /<tool-tip[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  for (const match of html.matchAll(tooltipRegex)) {
    const id = match[1];
    const text = match[2].trim();
    const numMatch = text.match(/^(\d[\d,]*)\s+contribution/i);
    countById.set(id, numMatch ? Number(numMatch[1].replace(/,/g, "")) : 0);
  }

  // 解析 <td ... data-date="YYYY-MM-DD" ... id="..." ... data-level="0-4" ...>
  const days: ContributionDay[] = [];
  const tdRegex = /<td\b[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g;
  for (const match of html.matchAll(tdRegex)) {
    const tag = match[0];
    const date = match[1];
    const levelMatch = tag.match(/data-level="([0-4])"/);
    const idMatch = tag.match(/\bid="([^"]+)"/);
    const level = (levelMatch ? Number(levelMatch[1]) : 0) as
      | 0
      | 1
      | 2
      | 3
      | 4;
    const count = idMatch ? (countById.get(idMatch[1]) ?? 0) : 0;
    days.push({ date, count, level });
  }

  if (days.length === 0) return null;

  days.sort((a, b) => a.date.localeCompare(b.date));
  return days.slice(-daysCount);
}

/**
 * 构建期直连 GitHub 官方拉取贡献日历（仅保留 date / count / level，不暴露任何私有仓库信息）：
 * 1. 优先使用 GH_CONTRIB_TOKEN（个人 PAT，可包含私有仓库贡献计数）或 GITHUB_TOKEN 调官方 GraphQL API
 * 2. 未配置 Token 或 GraphQL 失败时，回退直连 GitHub 官方公开贡献片段页
 */
export async function fetchGitHubContributions(
  username = "PaiJi",
  daysCount = 140
): Promise<ContributionDay[]> {
  const token =
    import.meta.env.GH_CONTRIB_TOKEN ||
    import.meta.env.GITHUB_TOKEN ||
    process.env.GH_CONTRIB_TOKEN ||
    process.env.GITHUB_TOKEN;

  if (token) {
    try {
      const graphqlDays = await fetchViaGraphQL(username, token, daysCount);
      if (graphqlDays) return graphqlDays;
    } catch {
      // fall through to official HTML fallback
    }
  }

  try {
    const htmlDays = await fetchViaOfficialHtml(username, daysCount);
    if (htmlDays) return htmlDays;
  } catch {
    // offline or unreachable during build
  }

  return [];
}
