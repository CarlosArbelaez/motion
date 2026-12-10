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

export const chartSchema = z.object({
  accentColor: zColor(),
  bars: z.array(z.object({ label: z.string(), value: z.number().min(0).max(100) })),
});

const STAGGER_FRAMES = 6;

export const ChartScene: React.FC<z.infer<typeof chartSchema>> = ({
  accentColor,
  bars,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      name="Chart"
      style={{
        backgroundColor: "#0B0D12",
        padding: "120px 160px",
        flexDirection: "column",
        justifyContent: "center",
        gap: 72,
      }}
    >
      <Interactive.Div
        name="Chart title"
        style={{
          fontFamily: displayFont,
          fontWeight: 700,
          fontSize: 96,
          color: "#F5F7FF",
          opacity: interpolate(frame, [0, 0.5 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Skills used in this video
      </Interactive.Div>
      <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
        {bars.map((bar, i) => {
          // Data-driven rows: each bar is staggered from the props array.
          const progress = interpolate(
            frame - 0.5 * fps - i * STAGGER_FRAMES,
            [0, 1 * fps],
            [0, 1],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.spring({ damping: 200 }),
            },
          );
          return (
            <div
              key={bar.label}
              style={{ display: "flex", alignItems: "center", gap: 32, opacity: progress }}
            >
              <div
                style={{
                  width: 380,
                  fontFamily: bodyFont,
                  fontWeight: 600,
                  fontSize: 44,
                  color: "#C9CEDD",
                }}
              >
                {bar.label}
              </div>
              <div
                style={{
                  flex: 1,
                  height: 64,
                  borderRadius: 12,
                  backgroundColor: "#1A1F2E",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${bar.value * progress}%`,
                    height: "100%",
                    borderRadius: 12,
                    backgroundColor: accentColor,
                  }}
                />
              </div>
              <div
                style={{
                  width: 140,
                  textAlign: "right",
                  fontFamily: displayFont,
                  fontWeight: 700,
                  fontSize: 48,
                  color: "#F5F7FF",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {Math.round(bar.value * progress)}%
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
