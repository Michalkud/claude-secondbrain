import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

const VAULT_PATH = process.env.VAULT_PATH || process.cwd();
const AUDIO_DIR = path.join(VAULT_PATH, "brainfeed", "podcasts", "audio");

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;
  const filename = segments.join("/");

  // Prevent path traversal
  if (filename.includes("..") || !filename.endsWith(".mp3")) {
    return new NextResponse("Not found", { status: 404 });
  }

  const filePath = path.join(AUDIO_DIR, filename);

  try {
    const stat = await fs.stat(filePath);
    const file = await fs.readFile(filePath);

    return new NextResponse(file, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": stat.size.toString(),
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
