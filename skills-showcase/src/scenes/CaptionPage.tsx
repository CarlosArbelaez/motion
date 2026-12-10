import type { TikTokPage } from "@remotion/captions";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { displayFont } from "../fonts";

export const CaptionPage: React.FC<{ page: TikTokPage; highlightColor: string }> = ({
  page,
  highlightColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Current time relative to the start of the sequence, converted to absolute time.
  const absoluteTimeMs = page.startMs + (frame / fps) * 1000;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 160 }}>
      <div
        style={{
          fontFamily: displayFont,
          fontWeight: 700,
          fontSize: 120,
          textAlign: "center",
          whiteSpace: "pre-wrap",
          maxWidth: 1500,
          lineHeight: 1.2,
          color: "#F5F7FF",
          scale: interpolate(frame, [0, 0.25 * fps], [0.92, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.spring({ damping: 200 }),
            output: "perceptual-scale",
          }),
        }}
      >
        {page.tokens.map((token, i) => {
          const isActive = token.fromMs <= absoluteTimeMs && token.toMs > absoluteTimeMs;
          return (
            <span
              key={`${token.fromMs}-${i}`}
              style={{ color: isActive ? highlightColor : "#F5F7FF" }}
            >
              {token.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
