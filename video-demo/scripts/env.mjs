import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const VIDEO_DIR = path.resolve(__dirname, "..");
export const ROOT_DIR = path.resolve(VIDEO_DIR, "..");

export function loadVideoEnv() {
  const envPath = path.join(ROOT_DIR, ".env.video.local");
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
  return {
    envPath,
    apiKey: process.env.ELEVENLABS_API_KEY?.trim() || "",
    voiceId: process.env.ELEVENLABS_VOICE_ID?.trim() || "",
    modelId: process.env.ELEVENLABS_MODEL_ID?.trim() || "eleven_v3",
    baseUrl: (process.env.VIDEO_BASE_URL?.trim() || "https://foodsavevietnam.vercel.app").replace(/\/$/, ""),
    fps: Number(process.env.VIDEO_FPS || 30),
    width: Number(process.env.VIDEO_WIDTH || 1920),
    height: Number(process.env.VIDEO_HEIGHT || 1080),
    accounts: {
      buyer: {
        email: process.env.DEMO_BUYER_EMAIL?.trim() || "",
        password: process.env.DEMO_BUYER_PASSWORD?.trim() || "",
      },
      support: {
        email: process.env.DEMO_SUPPORT_EMAIL?.trim() || "",
        password: process.env.DEMO_SUPPORT_PASSWORD?.trim() || "",
      },
      store: {
        email: process.env.DEMO_STORE_EMAIL?.trim() || "",
        password: process.env.DEMO_STORE_PASSWORD?.trim() || "",
      },
      charity: {
        email: process.env.DEMO_CHARITY_EMAIL?.trim() || "",
        password: process.env.DEMO_CHARITY_PASSWORD?.trim() || "",
      },
      admin: {
        email: process.env.DEMO_ADMIN_EMAIL?.trim() || "",
        password: process.env.DEMO_ADMIN_PASSWORD?.trim() || "",
        totpSecret: process.env.DEMO_ADMIN_TOTP_SECRET?.trim() || "",
      },
    },
  };
}
