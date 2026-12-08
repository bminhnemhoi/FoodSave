import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { VIDEO_DIR } from "./env.mjs";

const timelinePath = path.join(VIDEO_DIR, "src", "generated", "timeline.json");
const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
const chunksDir = path.join(VIDEO_DIR, "out", "chunks");
const outFile = path.join(VIDEO_DIR, "out", "foodsave-full-walkthrough.mp4");
fs.mkdirSync(chunksDir, { recursive: true });

// 1. Đảm bảo mỗi clip có dư >= 0.4s ở cuối (clone frame cuối) để OffthreadVideo không bao giờ thiếu frame cuối
for (const scene of timeline.scenes) {
  const clipPath = path.join(VIDEO_DIR, "public", scene.videoSrc);
  const dur = Number.parseFloat(
    execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        clipPath,
      ],
      { encoding: "utf8" },
    ).trim(),
  );
  if (dur < scene.durationSec + 0.2) {
    const padSec = Number((scene.durationSec + 0.5 - dur).toFixed(2));
    const tmpPath = `${clipPath}.pad.mp4`;
    console.log(`[PAD] Kéo dài khung cuối ${scene.id} (+${padSec}s)...`);
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i",
        clipPath,
        "-vf",
        `tpad=stop_mode=clone:stop_duration=${padSec}`,
        "-r",
        "30",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "16",
        "-preset",
        "fast",
        "-an",
        tmpPath,
      ],
      { stdio: "ignore" },
    );
    fs.renameSync(tmpPath, clipPath);
  }
}

// 2. Render từng cảnh độc lập bằng Remotion (giải phóng bộ nhớ & proxy sau mỗi cảnh)
const chunkFiles = [];
for (const scene of timeline.scenes) {
  const startFrame = scene.fromFrame;
  const endFrame = scene.fromFrame + scene.durationInFrames - 1;
  const chunkOut = path.join(chunksDir, `${scene.id}.mp4`);
  chunkFiles.push(chunkOut);

  if (fs.existsSync(chunkOut) && fs.statSync(chunkOut).size > 500_000) {
    console.log(`[SKIP] Đã có sẵn đoạn ${scene.id}.mp4`);
    continue;
  }

  let ok = false;
  for (let attempt = 1; attempt <= 2 && !ok; attempt++) {
    console.log(
      `[RENDER] Cảnh ${scene.id} (frames ${startFrame}-${endFrame}, ${scene.durationInFrames}f) — lần ${attempt}...`,
    );
    try {
      execFileSync(
        "pnpm",
        [
          "exec",
          "remotion",
          "render",
          "src/index.ts",
          "FoodSaveDemo",
          chunkOut,
          `--frames=${startFrame}-${endFrame}`,
          "--codec=h264",
          "--crf=18",
          "--fps=30",
          "--concurrency=2",
        ],
        { cwd: VIDEO_DIR, stdio: "inherit" },
      );
      ok = true;
    } catch (err) {
      console.error(`  ! Cảnh ${scene.id} lỗi ở lần ${attempt}:`, err.message);
      if (attempt === 2) process.exit(1);
    }
  }
}

// 3. Ghép toàn bộ 9 đoạn thành 1 file MP4 hoàn chỉnh đồng bộ A/V chuẩn 30fps
const concatListPath = path.join(chunksDir, "concat.txt");
fs.writeFileSync(concatListPath, chunkFiles.map((f) => `file '${f.replaceAll("'", "'\\''")}'`).join("\n"));

console.log(`\n[CONCAT] Ghép ${chunkFiles.length} đoạn → ${outFile}...`);
execFileSync(
  "ffmpeg",
  [
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatListPath,
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    outFile,
  ],
  { stdio: "inherit" },
);

const probe = execFileSync(
  "ffprobe",
  [
    "-v",
    "error",
    "-show_entries",
    "format=duration,size:stream=codec_name,width,height,r_frame_rate",
    "-of",
    "compact",
    outFile,
  ],
  { encoding: "utf8" },
).trim();
console.log("\n=== HOÀN TẤT RENDER ===");
console.log(probe);
