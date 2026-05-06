import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";

const ALLOWED_SKILLS = [
  "brainfeed-fetch",
  "brainfeed-score",
  "brainfeed-podcast",
  "brainfeed-digest",
  "brainfeed-generate",
];

export async function POST(req: NextRequest) {
  const { skill, args } = await req.json();

  if (!skill || !ALLOWED_SKILLS.includes(skill)) {
    return NextResponse.json(
      { error: `Invalid skill. Allowed: ${ALLOWED_SKILLS.join(", ")}` },
      { status: 400 }
    );
  }

  const cmd = `claude -p "/${skill}${args ? " " + args : ""}"`;

  return new Promise<NextResponse>((resolve) => {
    exec(cmd, { timeout: 300_000 }, (error, stdout, stderr) => {
      if (error) {
        resolve(
          NextResponse.json(
            { message: `Error: ${stderr || error.message}` },
            { status: 500 }
          )
        );
      } else {
        resolve(
          NextResponse.json({ message: "Completed", output: stdout.trim() })
        );
      }
    });
  });
}
