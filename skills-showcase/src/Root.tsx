import { Composition, Folder } from "remotion";
import { calculateShowcaseMetadata, SkillsShowcase, skillsShowcaseSchema } from "./SkillsShowcase";
import { captionsSchema, CaptionsScene } from "./scenes/CaptionsScene";
import { chartSchema, ChartScene } from "./scenes/ChartScene";
import { HighlightScene } from "./scenes/HighlightScene";
import { introSchema, IntroScene } from "./scenes/IntroScene";
import { outroSchema, OutroScene } from "./scenes/OutroScene";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="SkillsShowcase"
        component={SkillsShowcase}
        width={1920}
        height={1080}
        fps={30}
        durationInFrames={665}
        schema={skillsShowcaseSchema}
        calculateMetadata={calculateShowcaseMetadata}
        defaultProps={{
          title: "Remotion Skills",
          accentColor: "#7C5CFF",
          bars: [
            { label: "Markup", value: 96 },
            { label: "Transitions", value: 88 },
            { label: "Effects", value: 74 },
            { label: "Captions", value: 82 },
            { label: "Highlights", value: 68 },
          ],
        }}
      />
      <Folder name="SkillsShowcase-Scenes">
        <Composition
          id="Intro"
          component={IntroScene}
          width={1920}
          height={1080}
          fps={30}
          durationInFrames={120}
          schema={introSchema}
          defaultProps={{ title: "Remotion Skills", accentColor: "#7C5CFF" }}
        />
        <Composition
          id="Highlights"
          component={HighlightScene}
          width={1920}
          height={1080}
          fps={30}
          durationInFrames={150}
        />
        <Composition
          id="Chart"
          component={ChartScene}
          width={1920}
          height={1080}
          fps={30}
          durationInFrames={150}
          schema={chartSchema}
          defaultProps={{
            accentColor: "#7C5CFF",
            bars: [
              { label: "Markup", value: 96 },
              { label: "Transitions", value: 88 },
              { label: "Effects", value: 74 },
              { label: "Captions", value: 82 },
              { label: "Highlights", value: 68 },
            ],
          }}
        />
        <Composition
          id="Captions"
          component={CaptionsScene}
          width={1920}
          height={1080}
          fps={30}
          durationInFrames={180}
          schema={captionsSchema}
          defaultProps={{ accentColor: "#7C5CFF" }}
        />
        <Composition
          id="Outro"
          component={OutroScene}
          width={1920}
          height={1080}
          fps={30}
          durationInFrames={120}
          schema={outroSchema}
          defaultProps={{ accentColor: "#7C5CFF" }}
        />
      </Folder>
    </>
  );
};
