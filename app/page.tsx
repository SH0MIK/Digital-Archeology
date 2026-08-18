"use client";

import { useState } from "react";
import RepoForm from "@/components/RepoForm";
import StrataViz from "@/components/StrataViz";
import { FossilList, GhostBranchList } from "@/components/GhostFiles";
import { AnalysisResult } from "@/lib/types";

export default function Home() {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <main style={{ maxWidth: 980, margin: "0 auto", padding: "48px 24px 80px" }}>
      <header style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 12, letterSpacing: "0.12em", color: "var(--bone-dim)", marginBottom: 8 }}>
          DIGITAL ARCHAEOLOGY
        </div>
        <h1 style={{ fontSize: 34, lineHeight: 1.15, maxWidth: 640 }}>
          Every repo has strata. Dig through the commits and see what fossilized.
        </h1>
      </header>

      <RepoForm
        onResult={(r, l, e) => {
          setResult(r);
          setLoading(l);
          setError(e);
        }}
      />

      {loading && <p style={{ marginTop: 24, color: "var(--bone-dim)" }}>Excavating…</p>}
      {error && (
        <p style={{ marginTop: 24, color: "var(--rust)", maxWidth: 520 }}>{error}</p>
      )}

      {result && (
        <div style={{ marginTop: 40 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
            <h2 style={{ fontSize: 20 }}>{result.repo}</h2>
            <span style={{ fontSize: 12, color: "var(--bone-dim)" }}>
              {result.analyzedCommitCount} commits analyzed
              {result.truncated ? " (sample — history goes back further)" : ""}
            </span>
          </div>

          <StrataViz commits={result.commits} />

          <div style={{ display: "flex", gap: 20, marginTop: 32, flexWrap: "wrap" }}>
            <FossilList fossils={result.fossils} />
            <GhostBranchList branches={result.ghostBranches} />
          </div>
        </div>
      )}
    </main>
  );
}
