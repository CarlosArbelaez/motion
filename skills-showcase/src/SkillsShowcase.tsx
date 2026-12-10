import { Audio } from "@remotion/media";
import { linearTiming, springTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { zColor } from "@remotion/zod-types";
import { AbsoluteFill, staticFile, type CalculateMetadataFunction } from "remotion";
import { z } from "zod";
import { LightLeakOverlay } from "./LightLeakOverlay";
import { CaptionsScene } from "./scenes/CaptionsScene";
import { ChartScene } from "./scenes/ChartScene";
import { HighlightScene } from "./scenes/HighlightScene";
import { IntroScene } from "./scenes/IntroScene";
import { OutroScene } from "./scenes/OutroScene";

export const skillsShowcaseSchema = z.object({
  title: z.string(),
  accentColor: zColor(),
  bars: z.array(z.object({ label: z.string(), value: z.number().min(0).max(100) })),
});

type Props = z.infer<typeof skillsShowcaseSchema>;

// Only the output file name is dynamic; everything else stays inline on <Composition>.
export const calculateShowcaseMetadata: CalculateMetadataFunction<Props> = ({ props }) => {
  return {
    defaultOutName: props.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  };
};

// Timeline (30 fps): 120 + 150 + 150 + 180 + 120 - 15 (fade) - 20 (slide) - 20 (wipe) = 665
export const SkillsShowcase: React.FC<Props> = ({ title, accentColor, bars }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0D12" }}>
      <TransitionSeries>
        <TransitionSeries.Sequence name="Intro" durationInFrames={120}>
          <IntroScene title={title} accentColor={accentColor} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence name="Highlights" durationInFrames={150}>
          <HighlightScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Overlay durationInFrames={30}>
          <LightLeakOverlay />
        </TransitionSeries.Overlay>
        <TransitionSeries.Sequence name="Chart" durationInFrames={150}>
          <ChartScene accentColor={accentColor} bars={bars} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={springTiming({ config: { damping: 200 }, durationInFrames: 20 })}
        />
        <TransitionSeries.Sequence name="Captions" durationInFrames={180}>
          <CaptionsScene accentColor={accentColor} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={wipe({ direction: "from-left" })}
          timing={linearTiming({ durationInFrames: 20 })}
        />
        <TransitionSeries.Sequence name="Outro" durationInFrames={120}>
          <OutroScene accentColor={accentColor} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* Sound effects, placed on the cut points */}
      <Audio name="Whoosh: fade" src={staticFile("sfx/whoosh.wav")} from={95} volume={0.6} />
      <Audio name="Whoosh: light leak" src={staticFile("sfx/whoosh.wav")} from={240} volume={0.5} />
      <Audio name="Whoosh: slide" src={staticFile("sfx/whoosh.wav")} from={375} volume={0.6} />
      <Audio name="Whoosh: wipe" src={staticFile("sfx/whoosh.wav")} from={535} volume={0.6} />
      <Audio name="Ding: outro" src={staticFile("sfx/ding.wav")} from={560} volume={0.5} />
    </AbsoluteFill>
  );
};
