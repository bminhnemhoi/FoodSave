import type { Caption } from "@remotion/captions";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import React from "react";
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CAPTION_BAR_HEIGHT, CaptionOverlay } from "./CaptionOverlay";
import timelineData from "./generated/timeline.json";

const { fontFamily } = loadFont("normal", {
  weights: ["500", "700", "800"],
  subsets: ["vietnamese", "latin"],
});

export type TimelineScene = {
  id: string;
  role: string;
  narration: string;
  fromFrame: number;
  durationInFrames: number;
  durationSec: number;
  audioSrc: string | null;
  videoSrc: string | null;
  captions: Caption[];
};

/**
 * Thẻ hiển thị tên vai trò xuất hiện rõ khoảng ~2 giây mỗi khi chuyển role rồi tự fade out mượt mà,
 * đặt ngay dưới thanh header (top: 98px) để không che logo FoodSave.
 */
const RoleBadge: React.FC<{ label: string }> = ({ label }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const fadeInEnd = Math.round(0.35 * fps); // ~10 frames
  const holdEnd = Math.round(2.0 * fps); // 60 frames (2 giây)
  const fadeOutEnd = Math.round(2.55 * fps); // ~76 frames

  if (frame > fadeOutEnd) return null;

  const opacity = interpolate(
    frame,
    [0, fadeInEnd, holdEnd, fadeOutEnd],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const translateY = interpolate(
    frame,
    [0, fadeInEnd, holdEnd, fadeOutEnd],
    [-10, 0, 0, -6],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <div
      style={{
        position: "absolute",
        top: 100,
        left: 36,
        opacity,
        transform: `translateY(${translateY}px)`,
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        backgroundColor: "rgba(5, 68, 71, 0.94)",
        borderLeft: "5px solid #FFBC38",
        padding: "11px 22px",
        fontFamily,
        fontSize: 21,
        fontWeight: 800,
        letterSpacing: "0.06em",
        textTransform: "uppercase",
        color: "#F9F6EC",
        boxShadow: "0 12px 30px rgba(5, 36, 39, 0.34)",
        pointerEvents: "none",
      }}
    >
      <span
        style={{
          width: 9,
          height: 9,
          backgroundColor: "#FFBC38",
          display: "inline-block",
        }}
      />
      <span>{label}</span>
    </div>
  );
};

const SceneSlide: React.FC<{ scene: TimelineScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, height } = useVideoConfig();
  const uiHeight = height - CAPTION_BAR_HEIGHT;

  const fadeOut = interpolate(
    frame,
    [Math.max(0, durationInFrames - 6), durationInFrames],
    [1, 0.9],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#052427" }}>
      {/* Khung giao diện website 1920x968 tách biệt hoàn toàn với dải caption bên dưới */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: uiHeight,
          overflow: "hidden",
          backgroundColor: "#F9F6EC",
          opacity: fadeOut,
        }}
      >
        {scene.videoSrc ? (
          <OffthreadVideo
            src={staticFile(scene.videoSrc)}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <AbsoluteFill
            style={{
              justifyContent: "center",
              alignItems: "center",
              padding: 96,
              fontFamily,
              backgroundColor: "#054447",
              color: "#F9F6EC",
              textAlign: "center",
            }}
          >
            <p style={{ fontSize: 22, color: "#FFBC38", fontWeight: 800, letterSpacing: "0.1em" }}>
              {scene.role.toUpperCase()}
            </p>
          </AbsoluteFill>
        )}

        <RoleBadge label={scene.role} />
      </div>

      {scene.audioSrc ? <Audio src={staticFile(scene.audioSrc)} /> : null}

      {/* Dải phụ đề cố định 112px phía dưới — KHÔNG bao giờ đè lên giao diện */}
      <CaptionOverlay
        captions={scene.captions}
        fallbackText={scene.narration}
        fontFamily={fontFamily}
      />
    </AbsoluteFill>
  );
};

export const FoodSaveDemo: React.FC = () => {
  const scenes = timelineData.scenes as TimelineScene[];
  return (
    <AbsoluteFill style={{ backgroundColor: "#052427" }}>
      {scenes.map((scene) => (
        <Sequence
          key={scene.id}
          from={scene.fromFrame}
          durationInFrames={scene.durationInFrames}
          name={scene.role}
        >
          <SceneSlide scene={scene} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
