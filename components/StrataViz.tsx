"use client";

import { CommitSummary } from "@/lib/types";
import { useMemo } from "react";

const PALETTE = ["#c89b3c", "#a3491f", "#4c7a6e", "#7a5c4c", "#8a8360", "#6e5073", "#4c6a7a"];

function hashColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

function monthKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function StrataViz({ commits }: { commits: CommitSummary[] }) {
  const bands = useMemo(() => {
    const map = new Map<string, CommitSummary[]>();
    for (const c of commits) {
      const key = monthKey(c.date);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    }
    // oldest first in the array; we'll render bottom-to-top by reversing at render time
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  }, [commits]);

  if (bands.length === 0) return null;

  const width = 900;
  const bandHeight = 52;
  const height = bands.length * bandHeight;
  const marginLeft = 90;

  // Render newest at top (row 0, y=0) down to oldest at bottom (last row) —
  // like real sediment: recent deposits on the surface, old layers compressed below.
  const rows = [...bands].reverse().map(([key, list]) => ({ key, list }));

  return (
    <div style={{ overflowX: "auto" }}>
      <svg width={width} height={height} role="img" aria-label="Commit history rendered as sediment strata, oldest at bottom">
        {rows.map((row, i) => {
          const ageRatio = i / Math.max(rows.length - 1, 1); // 0 = top/newest, 1 = bottom/oldest
          // recent (top) = lighter bone tone, old (bottom) = darker basalt-rust compression
          const bg = `rgb(${Math.round(60 + 20 * (1 - ageRatio))}, ${Math.round(
            50 + 15 * (1 - ageRatio)
          )}, ${Math.round(40 + 10 * (1 - ageRatio))})`;
          const y = i * bandHeight;
          return (
            <g key={row.key} transform={`translate(0, ${y})`}>
              <rect x={marginLeft} y={0} width={width - marginLeft} height={bandHeight - 2} fill={bg} />
              <text
                x={marginLeft - 10}
                y={bandHeight / 2}
                textAnchor="end"
                dominantBaseline="middle"
                fill="var(--bone-dim)"
                fontSize={11}
                fontFamily="IBM Plex Mono, monospace"
              >
                {row.key}
              </text>
              {row.list.map((c, ci) => {
                const x =
                  marginLeft +
                  20 +
                  ((ci * 37) % (width - marginLeft - 40)) +
                  ((c.sha.charCodeAt(0) % 20));
                const r = 3 + Math.min(6, Math.log2(1 + c.additions + c.deletions));
                return (
                  <circle
                    key={c.sha}
                    cx={x}
                    cy={bandHeight / 2}
                    r={r}
                    fill={hashColor(c.author)}
                    opacity={0.85}
                  >
                    <title>
                      {c.author} — {c.message} ({new Date(c.date).toLocaleDateString()})
                    </title>
                  </circle>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
