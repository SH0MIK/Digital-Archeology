"use client";

import { useState } from "react";
import { AnalysisResult } from "@/lib/types";

export default function RepoForm({
  onResult,
}: {
  onResult: (r: AnalysisResult | null, loading: boolean, error: string | null) => void;
}) {
  const [repo, setRepo] = useState("");
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!repo.trim()) return;
    onResult(null, true, null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo, token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      onResult(data, false, null);
    } catch (err: any) {
      onResult(null, false, err.message ?? "Something went wrong");
    }
  }

  return (
    <form onSubmit={submit} style={styles.form}>
      <label style={styles.label} htmlFor="repo">
        Repository
      </label>
      <input
        id="repo"
        style={styles.input}
        placeholder="owner/repo or https://github.com/owner/repo"
        value={repo}
        onChange={(e) => setRepo(e.target.value)}
      />
      <button
        type="button"
        onClick={() => setShowToken((s) => !s)}
        style={styles.tokenToggle}
      >
        {showToken ? "hide token field" : "using a private repo or hitting rate limits? add a token"}
      </button>
      {showToken && (
        <input
          style={styles.input}
          placeholder="GitHub personal access token (kept in this request only)"
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
      )}
      <button type="submit" style={styles.submit}>
        Excavate
      </button>
    </form>
  );
}

const styles: Record<string, React.CSSProperties> = {
  form: { display: "flex", flexDirection: "column", gap: 10, maxWidth: 520 },
  label: { fontSize: 12, letterSpacing: "0.08em", color: "var(--bone-dim)", textTransform: "uppercase" },
  input: {
    background: "var(--basalt-2)",
    border: "1px solid var(--line)",
    color: "var(--bone)",
    padding: "10px 12px",
    fontFamily: "IBM Plex Mono, monospace",
    fontSize: 14,
    borderRadius: 2,
  },
  tokenToggle: {
    background: "none",
    border: "none",
    color: "var(--bone-dim)",
    textAlign: "left",
    fontSize: 12,
    cursor: "pointer",
    padding: 0,
    textDecoration: "underline",
  },
  submit: {
    background: "var(--rust)",
    border: "none",
    color: "var(--bone)",
    padding: "10px 16px",
    fontFamily: "Fraunces, serif",
    fontWeight: 600,
    fontSize: 15,
    cursor: "pointer",
    borderRadius: 2,
    marginTop: 4,
    width: "fit-content",
  },
};
