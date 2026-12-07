import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

export const CAPTION_BAR_HEIGHT = 112;

/**
 * Dải phụ đề cố định phía dưới khung giao diện (không bao giờ đè lên UI website).
 */
export const CaptionOverlay: React.FC<{
  captions: Caption[];
  fallbackText: string;
  fontFamily: string;
}> = ({ captions, fallbackText, fontFamily }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;

  const { pages } = useMemo(() => {
    if (!captions.length) return { pages: [] };
    return createTikTokStyleCaptions({
      captions,
      combineTokensWithinMilliseconds: 2400,
    });
  }, [captions]);

  const activePage = pages.find(
    (p, idx) =>
      currentMs >= p.startMs &&
      (idx === pages.length - 1 || currentMs < pages[idx + 1].startMs),
  );

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: CAPTION_BAR_HEIGHT,
        backgroundColor: "#052427",
        borderTop: "3px solid #FFBC38",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        paddingLeft: 96,
        paddingRight: 96,
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          fontFamily,
          textAlign: "center",
          lineHeight: 1.32,
          fontSize: 32,
          fontWeight: 700,
          color: "#F9F6EC",
          letterSpacing: "-0.01em",
          maxWidth: 1680,
          overflow: "hidden",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
        }}
      >
        {activePage ? (
          activePage.tokens.map((token, i) => {
            const isActive = currentMs >= token.fromMs && currentMs <= token.toMs;
            return (
              <span
                key={`${token.fromMs}-${i}`}
                style={{
                  color: isActive ? "#FFBC38" : "#F9F6EC",
                }}
              >
                {token.text}
              </span>
            );
          })
        ) : (
          <span>{fallbackText}</span>
        )}
      </div>
    </div>
  );
};
