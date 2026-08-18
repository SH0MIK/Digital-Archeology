"use client";

import { FileFossil, GhostBranch } from "@/lib/types";

export function FossilList({ fossils }: { fossils: FileFossil[] }) {
  const top = fossils.slice(0, 12);
  return (
    <div style={styles.panel}>
      <h3 style={styles.heading}>Fossil files</h3>
      <p style={styles.sub}>Untouched the longest — bedrock nobody has disturbed.</p>
      <ul style={styles.list}>
        {top.map((f) => (
          <li key={f.path} style={styles.row}>
            <span style={styles.path} title={f.path}>
              {f.path}
            </span>
            <span style={styles.meta}>
              {f.daysSinceTouch}d idle · touched {f.timesTouched}x
            </span>
          </li>
        ))}
        {top.length === 0 && <li style={styles.meta}>No file-level data in this sample.</li>}
      </ul>
    </div>
  );
}

export function GhostBranchList({ branches }: { branches: GhostBranch[] }) {
  const statusColor: Record<GhostBranch["status"], string> = {
    merged: "var(--verdigris)",
    stale: "var(--rust)",
    active: "var(--ochre)",
  };
  return (
    <div style={styles.panel}>
      <h3 style={styles.heading}>Ghost branches</h3>
      <p style={styles.sub}>Species that split off the trunk — extinct, dormant, or still evolving.</p>
      <ul style={styles.list}>
        {branches.map((b) => (
          <li key={b.name} style={styles.row}>
            <span style={styles.path}>
              <span style={{ color: statusColor[b.status] }}>● </span>
              {b.name}
            </span>
            <span style={styles.meta}>
              {b.status} · +{b.aheadBy}/-{b.behindBy}
            </span>
          </li>
        ))}
        {branches.length === 0 && <li style={styles.meta}>Only the default branch exists.</li>}
      </ul>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  panel: {
    border: "1px solid var(--line)",
    background: "var(--basalt-2)",
    padding: 18,
    borderRadius: 2,
    flex: 1,
    minWidth: 280,
  },
  heading: { fontSize: 18, marginBottom: 4 },
  sub: { fontSize: 12, color: "var(--bone-dim)", margin: "0 0 12px 0" },
  list: { listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 },
  row: { display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13, borderBottom: "1px solid var(--line)", paddingBottom: 6 },
  path: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 260 },
  meta: { color: "var(--bone-dim)", whiteSpace: "nowrap", fontSize: 12 },
};
