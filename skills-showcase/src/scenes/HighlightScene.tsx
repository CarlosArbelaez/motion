import { Box, Highlight, Underline } from "@remotion/rough-notation";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { displayFont } from "../fonts";

export const HighlightScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      name="Highlights"
      style={{
        backgroundColor: "#F6F3EA",
        justifyContent: "center",
        alignItems: "center",
        padding: 160,
      }}
    >
      <Interactive.Div
        name="Statement"
        style={{
          fontFamily: displayFont,
          fontWeight: 500,
          fontSize: 96,
          lineHeight: 1.5,
          color: "#141414",
          textAlign: "center",
          maxWidth: 1400,
          opacity: interpolate(frame, [0, 0.5 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        Every frame is{" "}
        <Highlight
          color="rgba(255, 214, 10, 0.75)"
          progress={interpolate(frame, [0.8 * fps, 1.6 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        >
          a pure function
        </Highlight>{" "}
        of time,
        so the video is{" "}
        <Box
          color="#7C5CFF"
          strokeWidth={4}
          padding={{ left: 10, right: 10, top: 4, bottom: 4 }}
          progress={interpolate(frame, [2 * fps, 2.8 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        >
          deterministic
        </Box>{" "}
        and{" "}
        <Underline
          color="#E5484D"
          progress={interpolate(frame, [3 * fps, 3.6 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        >
          editable
        </Underline>
        .
      </Interactive.Div>
    </AbsoluteFill>
  );
};
