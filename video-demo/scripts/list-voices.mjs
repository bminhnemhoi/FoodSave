import { loadVideoEnv } from "./env.mjs";

const cfg = loadVideoEnv();

if (!cfg.apiKey) {
  console.error(`Chưa có ELEVENLABS_API_KEY trong ${cfg.envPath}`);
  process.exit(1);
}

const res = await fetch("https://api.elevenlabs.io/v1/voices", {
  headers: { "xi-api-key": cfg.apiKey },
});

if (!res.ok) {
  console.error(`Lỗi ElevenLabs HTTP ${res.status}:`, await res.text());
  process.exit(1);
}

const data = await res.json();
const voices = Array.isArray(data.voices) ? data.voices : [];

console.log(`Tìm thấy ${voices.length} giọng đọc trong tài khoản ElevenLabs:\n`);
for (const v of voices) {
  const labels = v.labels ? Object.values(v.labels).filter(Boolean).join(" · ") : "";
  console.log(`- ${v.name} | ID: ${v.voice_id}${labels ? ` | ${labels}` : ""}`);
}
console.log(`\nDán Voice ID bạn chọn vào ELEVENLABS_VOICE_ID trong .env.video.local`);
