import { NextRequest, NextResponse } from "next/server";
import { analyzeRepo } from "@/lib/github";

export const runtime = "edge";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const repo = (body.repo ?? "").trim();
    const token = (body.token ?? "").trim() || undefined;
    if (!repo) {
      return NextResponse.json({ error: "Missing repo" }, { status: 400 });
    }
    const result = await analyzeRepo(repo, token);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Unknown error analyzing repo" },
      { status: 500 }
    );
  }
}
