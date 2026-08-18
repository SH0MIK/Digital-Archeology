export interface CommitSummary {
  sha: string;
  date: string; // ISO
  author: string;
  message: string;
  filesChanged: string[];
  additions: number;
  deletions: number;
}

export interface FileFossil {
  path: string;
  lastTouched: string; // ISO date
  daysSinceTouch: number;
  timesTouched: number;
  firstSeen: string;
}

export interface GhostBranch {
  name: string;
  lastCommitDate: string;
  aheadBy: number;
  behindBy: number;
  status: "merged" | "stale" | "active";
}

export interface AnalysisResult {
  repo: string;
  defaultBranch: string;
  commits: CommitSummary[];
  fossils: FileFossil[];
  ghostBranches: GhostBranch[];
  contributors: string[];
  analyzedCommitCount: number;
  truncated: boolean;
}
