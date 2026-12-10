import { zColor } from "@remotion/zod-types";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { z } from "zod";
import { bodyFont, displayFont } from "../fonts";

export const outroSchema = z.object({
  accentColor: zColor(),
});

export const OutroScene: React.FC<z.infer<typeof outroSchema>> = ({ accentColor }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  return (
    <AbsoluteFill
      name="Outro"
      style={{
        backgroundColor: accentColor,
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        gap: 40,
      }}
    >
      <Interactive.Div
        name="Outro title"
        style={{
          fontFamily: displayFont,
          fontWeight: 700,
          fontSize: 150,
          color: "#FFFFFF",
          scale: interpolate(frame, [0, 0.8 * fps], [0.8, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.spring({ damping: 12 }),
            output: "perceptual-scale",
          }),
          opacity: interpolate(
            frame,
            [0, 0.4 * fps, durationInFrames - 15, durationInFrames],
            [0, 1, 1, 0],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            },
          ),
        }}
      >
        Made with Remotion
      </Interactive.Div>
      <Interactive.Div
        name="Outro subtitle"
        style={{
          fontFamily: bodyFont,
          fontWeight: 400,
          fontSize: 52,
          color: "rgba(255,255,255,0.85)",
          opacity: interpolate(
            frame,
            [0.6 * fps, 1.2 * fps, durationInFrames - 15, durationInFrames],
            [0, 1, 1, 0],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            },
          ),
          translate: interpolate(frame, [0.6 * fps, 1.2 * fps], ["0px 24px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        React in, MP4 out.
      </Interactive.Div>
    </AbsoluteFill>
  );
};
