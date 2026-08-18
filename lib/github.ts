import { CommitSummary, FileFossil, GhostBranch, AnalysisResult } from "./types";

const API = "https://api.github.com";

function headers(token?: string): HeadersInit {
  const h: HeadersInit = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function ghFetch(path: string, token?: string) {
  const res = await fetch(`${API}${path}`, { headers: headers(token) });
  if (!res.ok) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    if (res.status === 403 && remaining === "0") {
      throw new Error(
        "GitHub rate limit hit. Add a personal access token to raise the limit (60/hr -> 5000/hr)."
      );
    }
    if (res.status === 404) {
      throw new Error("Repo not found. Check the owner/repo and that it's public (or your token has access).");
    }
    throw new Error(`GitHub API error ${res.status}: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchRepoMeta(owner: string, repo: string, token?: string) {
  return ghFetch(`/repos/${owner}/${repo}`, token) as Promise<{
    default_branch: string;
    full_name: string;
  }>;
}

export async function fetchCommitList(
  owner: string,
  repo: string,
  token?: string,
  maxCommits = 120
) {
  const perPage = 100;
  const pages = Math.ceil(maxCommits / perPage);
  const all: any[] = [];
  for (let page = 1; page <= pages; page++) {
    const batch = await ghFetch(
      `/repos/${owner}/${repo}/commits?per_page=${perPage}&page=${page}`,
      token
    );
    if (!Array.isArray(batch) || batch.length === 0) break;
    all.push(...batch);
    if (all.length >= maxCommits) break;
  }
  return all.slice(0, maxCommits);
}

// Detailed fetch (files changed) is one API call per commit, so we cap it hard.
export async function fetchCommitDetails(
  owner: string,
  repo: string,
  shas: string[],
  token?: string
): Promise<CommitSummary[]> {
  const results: CommitSummary[] = [];
  // Sequential with small concurrency to stay polite to rate limits.
  const concurrency = 5;
  let i = 0;
  async function worker() {
    while (i < shas.length) {
      const idx = i++;
      const sha = shas[idx];
      const detail = await ghFetch(`/repos/${owner}/${repo}/commits/${sha}`, token);
      results.push({
        sha,
        date: detail.commit?.author?.date ?? detail.commit?.committer?.date,
        author: detail.commit?.author?.name ?? detail.author?.login ?? "unknown",
        message: (detail.commit?.message ?? "").split("\n")[0],
        filesChanged: (detail.files ?? []).map((f: any) => f.filename),
        additions: detail.stats?.additions ?? 0,
        deletions: detail.stats?.deletions ?? 0,
      });
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  results.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  return results;
}

export async function fetchBranches(owner: string, repo: string, token?: string) {
  return ghFetch(`/repos/${owner}/${repo}/branches?per_page=100`, token) as Promise<
    { name: string; commit: { sha: string } }[]
  >;
}

export async function fetchCompare(
  owner: string,
  repo: string,
  base: string,
  head: string,
  token?: string
) {
  return ghFetch(
    `/repos/${owner}/${repo}/compare/${encodeURIComponent(base)}...${encodeURIComponent(head)}`,
    token
  ) as Promise<{ ahead_by: number; behind_by: number; commits: any[] }>;
}

export function buildFossils(commits: CommitSummary[]): FileFossil[] {
  const now = Date.now();
  const map = new Map<string, { last: string; first: string; count: number }>();
  for (const c of commits) {
    for (const f of c.filesChanged) {
      const entry = map.get(f);
      if (!entry) {
        map.set(f, { last: c.date, first: c.date, count: 1 });
      } else {
        entry.count += 1;
        if (new Date(c.date) > new Date(entry.last)) entry.last = c.date;
        if (new Date(c.date) < new Date(entry.first)) entry.first = c.date;
      }
    }
  }
  const fossils: FileFossil[] = [];
  for (const [path, v] of map.entries()) {
    const daysSinceTouch = Math.floor((now - new Date(v.last).getTime()) / (1000 * 60 * 60 * 24));
    fossils.push({
      path,
      lastTouched: v.last,
      daysSinceTouch,
      timesTouched: v.count,
      firstSeen: v.first,
    });
  }
  fossils.sort((a, b) => b.daysSinceTouch - a.daysSinceTouch);
  return fossils;
}

export async function buildGhostBranches(
  owner: string,
  repo: string,
  defaultBranch: string,
  token?: string
): Promise<GhostBranch[]> {
  const branches = await fetchBranches(owner, repo, token);
  const others = branches.filter((b) => b.name !== defaultBranch).slice(0, 15); // cap API usage
  const results: GhostBranch[] = [];
  for (const b of others) {
    try {
      const cmp = await fetchCompare(owner, repo, defaultBranch, b.name, token);
      const lastCommit = cmp.commits[cmp.commits.length - 1];
      const lastDate = lastCommit?.commit?.author?.date ?? new Date().toISOString();
      const daysOld = (Date.now() - new Date(lastDate).getTime()) / (1000 * 60 * 60 * 24);
      let status: GhostBranch["status"] = "active";
      if (cmp.ahead_by === 0) status = "merged";
      else if (daysOld > 90) status = "stale";
      results.push({
        name: b.name,
        lastCommitDate: lastDate,
        aheadBy: cmp.ahead_by,
        behindBy: cmp.behind_by,
        status,
      });
    } catch {
      // skip branches we can't compare (e.g. permission edge cases)
    }
  }
  return results;
}

export async function analyzeRepo(
  ownerRepo: string,
  token?: string,
  maxCommits = 80
): Promise<AnalysisResult> {
  const [owner, repo] = ownerRepo.replace(/^https?:\/\/github\.com\//, "").split("/");
  if (!owner || !repo) throw new Error("Enter a repo as owner/repo or a full GitHub URL.");

  const meta = await fetchRepoMeta(owner, repo, token);
  const list = await fetchCommitList(owner, repo, token, maxCommits);
  const shas = list.map((c: any) => c.sha);
  const commits = await fetchCommitDetails(owner, repo, shas, token);
  const fossils = buildFossils(commits);
  const ghostBranches = await buildGhostBranches(owner, repo, meta.default_branch, token);
  const contributors = Array.from(new Set(commits.map((c) => c.author)));

  return {
    repo: meta.full_name,
    defaultBranch: meta.default_branch,
    commits,
    fossils,
    ghostBranches,
    contributors,
    analyzedCommitCount: commits.length,
    truncated: list.length >= maxCommits,
  };
}
