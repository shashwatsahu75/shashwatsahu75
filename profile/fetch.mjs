import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, "config.json");
const outDir = path.join(__dirname, "data");
const outPath = path.join(outDir, "github.json");

const QUERY = `
query ProfileData($login: String!) {
  user(login: $login) {
    login
    name
    followers {
      totalCount
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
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

function computeStreaks(days) {
  let longest = 0;
  let longestStart = null;
  let longestEnd = null;
  let run = 0;
  let runStart = null;

  for (const d of days) {
    if (d.contributionCount > 0) {
      if (run === 0) runStart = d.date;
      run += 1;
      if (run >= longest) {
        longest = run;
        longestStart = runStart;
        longestEnd = d.date;
      }
    } else {
      run = 0;
      runStart = null;
    }
  }

  let current = 0;
  let currentStart = null;
  let currentEnd = null;
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].contributionCount === 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].contributionCount > 0) {
    current += 1;
    if (!currentEnd) currentEnd = days[idx].date;
    currentStart = days[idx].date;
    idx -= 1;
  }

  return {
    currentStreak: { count: current, start: currentStart, end: currentEnd },
    longestStreak: { count: longest, start: longestStart, end: longestEnd },
  };
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log("GITHUB_TOKEN is not set; skipping GitHub API fetch (render will use sample data).");
    return;
  }

  const config = JSON.parse(await fs.readFile(configPath, "utf8"));
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "shashwatsahu75-profile-cards",
    },
    body: JSON.stringify({ query: QUERY, variables: { login: config.username } }),
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${await res.text()}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user '${config.username}' not found.`);
  }

  const repoNodes = user.repositories.nodes ?? [];
  const stars = repoNodes.reduce((sum, r) => sum + (r.stargazerCount ?? 0), 0);

  const langMap = new Map();
  for (const repo of repoNodes) {
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = langMap.get(name) ?? { name, color: edge.node?.color || "#E1141A", size: 0 };
      prev.size += edge.size ?? 0;
      langMap.set(name, prev);
    }
  }

  const totalLangBytes = Array.from(langMap.values()).reduce((s, l) => s + l.size, 0);
  const languages = Array.from(langMap.values())
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      name: l.name,
      color: l.color,
      size: l.size,
      percent: totalLangBytes > 0 ? Number(((l.size / totalLangBytes) * 100).toFixed(2)) : 0,
    }));

  const calendar = user.contributionsCollection.contributionCalendar;
  const flatDays = calendar.weeks.flatMap((w) => w.contributionDays);
  const { currentStreak, longestStreak } = computeStreaks(flatDays);

  const payload = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    followers: user.followers.totalCount,
    stats: {
      commits:
        user.contributionsCollection.totalCommitContributions +
        user.contributionsCollection.restrictedContributionsCount,
      prs: user.pullRequests.totalCount,
      issues: user.issues.totalCount,
      stars,
      repos: user.repositories.totalCount,
    },
    languages,
    totalContributions: calendar.totalContributions,
    currentStreak,
    longestStreak,
    weeks: calendar.weeks,
  };

  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(payload, null, 2), "utf8");
  console.log(`Saved GitHub data for @${user.login} to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
