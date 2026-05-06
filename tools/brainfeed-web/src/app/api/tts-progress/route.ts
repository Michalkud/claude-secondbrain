import { NextResponse } from "next/server";
import fs from "fs/promises";

export const dynamic = "force-dynamic";

const PROGRESS_FILE = "/tmp/brainfeed-tts-progress.json";

interface TTSProgress {
  status: "idle" | "loading" | "running" | "done" | "error";
  current: number;
  total: number;
  percent: number;
  current_file: string;
  elapsed_seconds: number;
  eta_seconds: number;
  errors: string[];
}

const IDLE_STATE: TTSProgress = {
  status: "idle",
  current: 0,
  total: 0,
  percent: 0,
  current_file: "",
  elapsed_seconds: 0,
  eta_seconds: 0,
  errors: [],
};

async function readProgress(): Promise<TTSProgress> {
  try {
    const raw = await fs.readFile(PROGRESS_FILE, "utf-8");
    return JSON.parse(raw) as TTSProgress;
  } catch {
    return IDLE_STATE;
  }
}

/** SSE endpoint — streams TTS progress every 2 seconds. */
export async function GET() {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: TTSProgress) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      let lastJson = "";

      const poll = async () => {
        try {
          const progress = await readProgress();
          const json = JSON.stringify(progress);

          // Always send first event, then only on change
          if (json !== lastJson) {
            send(progress);
            lastJson = json;
          }

          // Stop streaming when done or error
          if (progress.status === "done" || progress.status === "error") {
            controller.close();
            return;
          }
        } catch {
          // File not ready yet, send idle
          if (!lastJson) {
            send(IDLE_STATE);
            lastJson = JSON.stringify(IDLE_STATE);
          }
        }
      };

      // Initial send
      await poll();

      // Poll every 2 seconds
      const interval = setInterval(async () => {
        try {
          await poll();
        } catch {
          clearInterval(interval);
          controller.close();
        }
      }, 2000);

      // Clean up on abort (client disconnects)
      // The stream will be garbage collected, but we clear the interval
      setTimeout(() => {
        clearInterval(interval);
        try {
          controller.close();
        } catch {
          // already closed
        }
      }, 4 * 60 * 60 * 1000); // Max 4 hours
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
