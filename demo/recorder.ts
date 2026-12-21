import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { CDPSession, Page } from "@playwright/test";

/**
 * Records the page as sharp video. Playwright's built-in recorder is low bitrate, so instead we
 * take Chrome's screencast frames (JPEG, near lossless) with their timestamps, then ffmpeg turns
 * them into a 60 fps H.264 MP4 at the speed they were shown (or faster, for marked stretches).
 */
export class Recorder {
  private frames: { file: string; at: number }[] = [];
  private session: CDPSession | null = null;
  private speeds: { from: number; factor: number }[] = [];

  constructor(private readonly dir: string) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
  }

  async start(page: Page) {
    const session = await page.context().newCDPSession(page);
    this.session = session;
    session.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
      const file = path.join(this.dir, `f${String(this.frames.length).padStart(5, "0")}.jpg`);
      writeFileSync(file, Buffer.from(data, "base64"));
      this.frames.push({ file, at: metadata.timestamp ?? Date.now() / 1000 });
      void session.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    });
    await session.send("Page.startScreencast", {
      format: "jpeg",
      quality: 95,
      maxWidth: 1920,
      maxHeight: 1080,
      everyNthFrame: 1,
    });
  }

  /** From now on, play the video `factor` times faster (1 = real time). Used for form filling. */
  speed(factor: number) {
    this.speeds.push({ from: Date.now() / 1000, factor });
  }

  private factorAt(at: number) {
    let factor = 1;
    for (const s of this.speeds) if (s.from <= at) factor = s.factor;
    return factor;
  }

  async stop() {
    await this.session?.send("Page.stopScreencast");
    return this.frames.length;
  }

  /** Writes the MP4. Each frame stays on screen until the next one arrived. */
  encode(out: string, ffmpeg = process.env.FFMPEG ?? "ffmpeg") {
    if (this.frames.length < 2) throw new Error("No frames were recorded.");
    const lines = ["ffconcat version 1.0"];
    this.frames.forEach((f, i) => {
      const next = this.frames[i + 1];
      const seconds = next ? Math.max((next.at - f.at) / this.factorAt(f.at), 1 / 120) : 0.6;
      lines.push(`file '${f.file.replaceAll("\\", "/")}'`, `duration ${seconds.toFixed(4)}`);
    });
    // The concat format needs the last file listed twice for its duration to count.
    lines.push(`file '${this.frames.at(-1)!.file.replaceAll("\\", "/")}'`);
    const list = path.join(this.dir, "frames.ffconcat");
    writeFileSync(list, lines.join("\n"));
    execFileSync(
      ffmpeg,
      [
        "-y",
        "-loglevel",
        "error",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        list,
        "-vf",
        "scale=1920:1080:flags=lanczos,fps=60",
        "-c:v",
        "libx264",
        "-preset",
        "slow",
        "-crf",
        "14",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        out,
      ],
      { stdio: "inherit" },
    );
  }
}
