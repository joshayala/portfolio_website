// Fetches public GitHub contribution data and writes data/activity.json.
// Only aggregate counts and public repository details are written; the token used
// in CI cannot read private repositories, so private work appears as counts only.

import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LOGIN = process.env.ACTIVITY_LOGIN || 'joshayala';
const TOKEN = process.env.GITHUB_TOKEN;
const EXCLUDED_REPOS = new Set(['portfolio_website']);
const RECENT_REPO_COUNT = 3;
const OUTPUT = resolve(dirname(fileURLToPath(import.meta.url)), '../data/activity.json');

const QUERY = `
  query ($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
      }
      repositories(
        first: 10
        privacy: PUBLIC
        ownerAffiliations: OWNER
        isFork: false
        orderBy: { field: PUSHED_AT, direction: DESC }
      ) {
        nodes {
          name
          url
          description
          isArchived
          isPrivate
          pushedAt
          primaryLanguage { name color }
        }
      }
    }
  }
`;

async function fetchGitHub() {
  if (!TOKEN) throw new Error('GITHUB_TOKEN is not set.');

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      'User-Agent': 'joshuaayala.com-activity',
    },
    body: JSON.stringify({ query: QUERY, variables: { login: LOGIN } }),
  });

  if (!response.ok) throw new Error(`GitHub API responded with ${response.status} ${response.statusText}`);

  const { data, errors } = await response.json();
  if (errors?.length) throw new Error(`GitHub API error: ${errors.map((e) => e.message).join('; ')}`);
  if (!data?.user) throw new Error(`User "${LOGIN}" not found.`);
  return data.user;
}

function longestStreak(counts) {
  let best = 0;
  let run = 0;
  for (const count of counts) {
    run = count > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

function busiestMonth(days) {
  const totals = new Map();
  for (const { date, contributionCount } of days) {
    const month = date.slice(0, 7);
    totals.set(month, (totals.get(month) || 0) + contributionCount);
  }
  let best = null;
  for (const [month, count] of totals) {
    // `>=` prefers the most recent month on ties.
    if (!best || count >= best.count) best = { month, count };
  }
  return best;
}

function buildActivity(user) {
  const calendar = user.contributionsCollection.contributionCalendar;
  const days = calendar.weeks.flatMap((week) => week.contributionDays).sort((a, b) => a.date.localeCompare(b.date));
  if (days.length < 365) throw new Error(`Expected a full year of calendar days, got ${days.length}.`);

  const counts = days.map((day) => day.contributionCount);

  const recentRepos = user.repositories.nodes
    .filter((repo) => !repo.isPrivate && !repo.isArchived && !EXCLUDED_REPOS.has(repo.name))
    .slice(0, RECENT_REPO_COUNT)
    .map((repo) => ({
      name: repo.name,
      url: repo.url,
      description: repo.description,
      language: repo.primaryLanguage?.name ?? null,
      languageColor: repo.primaryLanguage?.color ?? null,
      pushedAt: repo.pushedAt,
    }));

  return {
    generatedAt: new Date().toISOString(),
    login: LOGIN,
    calendar: { start: days[0].date, counts },
    stats: {
      total: calendar.totalContributions,
      activeDays: counts.filter((count) => count > 0).length,
      longestStreak: longestStreak(counts),
      busiestMonth: busiestMonth(days),
    },
    recentRepos,
  };
}

const activity = buildActivity(await fetchGitHub());
await mkdir(dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, `${JSON.stringify(activity, null, 2)}\n`);
console.log(
  `Wrote ${OUTPUT}: ${activity.stats.total} contributions, ${activity.stats.activeDays} active days, ` +
    `${activity.recentRepos.length} recent repos.`,
);
