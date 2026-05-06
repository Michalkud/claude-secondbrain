import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { writeJob } from "@/lib/vault";
import type { GenerationJob } from "@/lib/types";

interface GenerateItem {
  slug: string;
  kind: "article" | "video";
  outputs: string[];
}

export async function POST(req: NextRequest) {
  const { items } = (await req.json()) as { items: GenerateItem[] };

  if (!items || !Array.isArray(items) || items.length === 0) {
    return NextResponse.json(
      { error: "No items provided" },
      { status: 400 }
    );
  }

  const jobs: GenerationJob[] = [];
  const now = new Date().toISOString();

  for (const item of items) {
    for (const output of item.outputs) {
      const id = `gen-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const job: GenerationJob = {
        id,
        slug: item.slug,
        kind: item.kind,
        output,
        status: "queued",
        startedAt: now,
      };

      await writeJob(job);
      jobs.push(job);

      // Fire-and-forget: spawn detached claude process
      const cmd = `claude`;
      const args = [
        "-p",
        `/brainfeed-generate --slug ${item.slug} --kind ${item.kind} --output ${output} --job-id ${id}`,
      ];

      const child = spawn(cmd, args, {
        detached: true,
        stdio: "ignore",
        cwd: process.env.VAULT_PATH || process.cwd(),
      });
      child.unref();
    }
  }

  return NextResponse.json({ jobs });
}
