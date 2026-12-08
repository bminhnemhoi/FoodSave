import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { VIDEO_DIR, loadVideoEnv } from "./env.mjs";

const cfg = loadVideoEnv();
if (!cfg.apiKey) {
  console.error(`Thiếu ELEVENLABS_API_KEY trong ${cfg.envPath}`);
  process.exit(1);
}
if (!cfg.voiceId) {
  console.error(
    `Thiếu ELEVENLABS_VOICE_ID trong ${cfg.envPath}. Chạy 'pnpm --dir video-demo voices' để chọn ID.`,
  );
  process.exit(1);
}

const scriptPath = path.join(VIDEO_DIR, "script.json");
const spec = JSON.parse(fs.readFileSync(scriptPath, "utf8"));
const audioDir = path.join(VIDEO_DIR, "public", "audio");
const genDir = path.join(VIDEO_DIR, "src", "generated");
fs.mkdirSync(audioDir, { recursive: true });
fs.mkdirSync(genDir, { recursive: true });

const forceRegen = process.argv.includes("--force");

function probeDurationSec(filePath) {
  const out = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { encoding: "utf8" },
  ).trim();
  return Number.parseFloat(out);
}

function hashNarration(scene) {
  return crypto
    .createHash("sha256")
    .update(`${cfg.voiceId}|${cfg.modelId}|${scene.narration}`)
    .digest("hex")
    .slice(0, 16);
}

/**
 * Chuyển alignment theo ký tự từ ElevenLabs sang chuẩn @remotion/captions Caption[] theo từng từ,
 * giữ nguyên khoảng trắng trước mỗi từ để createTikTokStyleCaptions ghép chuẩn tiếng Việt.
 */
function alignmentToWordCaptions(alignment) {
  if (!alignment?.characters?.length) return [];
  const chars = alignment.characters;
  const starts = alignment.character_start_times_seconds;
  const ends = alignment.character_end_times_seconds;

  const captions = [];
  let buf = "";
  let wordStart = null;
  let wordEnd = 0;

  const flush = () => {
    const trimmed = buf.trim();
    if (!trimmed || wordStart === null) {
      buf = "";
      wordStart = null;
      return;
    }
    const startMs = Math.round(wordStart * 1000);
    const endMs = Math.max(startMs + 80, Math.round(wordEnd * 1000));
    captions.push({
      text: captions.length === 0 ? trimmed : ` ${trimmed}`,
      startMs,
      endMs,
      timestampMs: Math.round((startMs + endMs) / 2),
      confidence: null,
    });
    buf = "";
    wordStart = null;
  };

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (/\s/.test(ch)) {
      flush();
    } else {
      if (wordStart === null) wordStart = starts[i] ?? 0;
      wordEnd = ends[i] ?? wordStart + 0.1;
      buf += ch;
    }
  }
  flush();
  return captions;
}

const totalChars = spec.scenes.reduce((acc, s) => acc + s.narration.length, 0);
console.log(`[TTS] Tổng ${spec.scenes.length} cảnh · ${totalChars} ký tự · model=${cfg.modelId}`);

const timelineScenes = [];
let cursorFrame = 0;
const fps = spec.fps || cfg.fps || 30;
const SCENE_PAD_SEC = 0.4;

for (const scene of spec.scenes) {
  const audioRel = `audio/${scene.id}.mp3`;
  const audioAbs = path.join(VIDEO_DIR, "public", audioRel);
  const metaAbs = path.join(audioDir, `${scene.id}.meta.json`);
  const digest = hashNarration(scene);

  let captions = [];
  if (!forceRegen && fs.existsSync(audioAbs) && fs.existsSync(metaAbs)) {
    const meta = JSON.parse(fs.readFileSync(metaAbs, "utf8"));
    if (meta.digest === digest && Array.isArray(meta.captions)) {
      captions = meta.captions;
      const audioSec = probeDurationSec(audioAbs);
      const sceneSec = Number((audioSec + SCENE_PAD_SEC).toFixed(2));
      const durationInFrames = Math.ceil(sceneSec * fps);
      timelineScenes.push({
        id: scene.id,
        role: scene.role,
        narration: scene.narration,
        fromFrame: cursorFrame,
        durationInFrames,
        durationSec: sceneSec,
        audioSrc: audioRel,
        videoSrc: `clips/${scene.id}.mp4`,
        captions,
      });
      cursorFrame += durationInFrames;
      console.log(
        `  ↺ [CACHE] ${audioRel} (${audioSec.toFixed(2)}s audio → ${sceneSec}s cảnh, ${captions.length} từ)`,
      );
      continue;
    }
  }

  console.log(`[TTS] Tạo giọng đọc cho cảnh ${scene.id} (${scene.role}, ${scene.narration.length} ký tự)...`);
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(cfg.voiceId)}/with-timestamps`;
  const requestBody = {
    text: scene.narration,
    model_id: cfg.modelId,
    voice_settings:
      cfg.modelId === "eleven_v3"
        ? { stability: 0.5 }
        : {
            stability: 0.5,
            similarity_boost: 0.78,
            style: 0.15,
            use_speaker_boost: true,
          },
  };
  if (/flash_v2_5|turbo_v2_5|eleven_v3/i.test(cfg.modelId)) {
    requestBody.language_code = "vi";
  }

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": cfg.apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`Lỗi ElevenLabs ở cảnh ${scene.id} (HTTP ${res.status}):`, errText);
    process.exit(1);
  }

  const payload = await res.json();
  const audioBuffer = Buffer.from(payload.audio_base64, "base64");
  fs.writeFileSync(audioAbs, audioBuffer);
  captions = alignmentToWordCaptions(payload.alignment || payload.normalized_alignment);
  fs.writeFileSync(metaAbs, JSON.stringify({ digest, captions }, null, 2));

  const audioSec = probeDurationSec(audioAbs);
  const sceneSec = Number((audioSec + SCENE_PAD_SEC).toFixed(2));
  const durationInFrames = Math.ceil(sceneSec * fps);

  timelineScenes.push({
    id: scene.id,
    role: scene.role,
    narration: scene.narration,
    fromFrame: cursorFrame,
    durationInFrames,
    durationSec: sceneSec,
    audioSrc: audioRel,
    videoSrc: `clips/${scene.id}.mp4`,
    captions,
  });

  cursorFrame += durationInFrames;
  console.log(`  ✓ ${audioRel} (${audioSec.toFixed(2)}s audio → ${sceneSec}s cảnh, ${captions.length} từ)`);
}

const timeline = {
  title: spec.title,
  fps,
  width: spec.width || cfg.width || 1920,
  height: spec.height || cfg.height || 1080,
  totalFrames: cursorFrame,
  totalSeconds: Number((cursorFrame / fps).toFixed(2)),
  generatedAt: new Date().toISOString(),
  scenes: timelineScenes,
};

const outPath = path.join(genDir, "timeline.json");
fs.writeFileSync(outPath, JSON.stringify(timeline, null, 2));
console.log(
  `\nHoàn tất! Tổng thời lượng: ${timeline.totalSeconds}s (${timeline.totalFrames} frames @ ${fps}fps)`,
);
console.log(`Đã lưu timeline + phụ đề tại: ${outPath}`);
