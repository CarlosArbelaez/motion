import { waves } from "@remotion/effects/waves";
import { vignette } from "@remotion/effects/vignette";
import { zColor } from "@remotion/zod-types";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  Solid,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { z } from "zod";
import { bodyFont, displayFont } from "../fonts";

export const introSchema = z.object({
  title: z.string(),
  accentColor: zColor(),
});

export const IntroScene: React.FC<z.infer<typeof introSchema>> = ({
  title,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  return (
    <AbsoluteFill name="Intro" style={{ backgroundColor: "#0B0D12" }}>
      <Solid
        name="Wave background"
        width={width}
        height={height}
        color="#0B0D12"
        effects={[
          waves({
            colors: ["#151A2B", "#0F1320", "#1B1540"],
            thickness: 60,
            angle: -18,
            amplitude: 30,
            wavelength: 520,
            offset: interpolate(frame, [0, 4 * fps], [0, 240]),
          }),
          vignette({ amount: 0.8, radius: 0.45, feather: 0.6 }),
        ]}
      />
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          gap: 32,
        }}
      >
        <Interactive.Div
          name="Eyebrow"
          style={{
            fontFamily: bodyFont,
            fontWeight: 600,
            fontSize: 44,
            letterSpacing: 8,
            textTransform: "uppercase",
            color: accentColor,
            opacity: interpolate(frame, [0, 0.6 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
            translate: interpolate(frame, [0, 0.6 * fps], ["0px 30px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          Video test
        </Interactive.Div>
        <Interactive.Div
          name="Title"
          style={{
            fontFamily: displayFont,
            fontWeight: 700,
            fontSize: 168,
            lineHeight: 1,
            color: "#F5F7FF",
            textAlign: "center",
            scale: interpolate(frame, [0.2 * fps, 1.2 * fps], [0.6, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.spring({ damping: 14 }),
              output: "perceptual-scale",
            }),
            opacity: interpolate(frame, [0.2 * fps, 0.7 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {title}
        </Interactive.Div>
        <Interactive.Div
          name="Underline bar"
          style={{
            height: 12,
            width: 520,
            borderRadius: 6,
            backgroundColor: accentColor,
            transformOrigin: "left center",
            scale: interpolate(frame, [1 * fps, 1.8 * fps], ["0 1", "1 1"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.65, 0, 0.35, 1),
            }),
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
