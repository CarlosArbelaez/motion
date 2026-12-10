import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import { zColor } from "@remotion/zod-types";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AbsoluteFill,
  Interactive,
  Sequence,
  staticFile,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import { z } from "zod";
import { bodyFont } from "../fonts";
import { CaptionPage } from "./CaptionPage";

export const captionsSchema = z.object({
  accentColor: zColor(),
});

// Higher values = more words per page.
const SWITCH_CAPTIONS_EVERY_MS = 900;


export const CaptionsScene: React.FC<z.infer<typeof captionsSchema>> = ({
  accentColor,
}) => {
  const { fps } = useVideoConfig();
  const [captions, setCaptions] = useState<Caption[] | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading captions.json"));

  const fetchCaptions = useCallback(async () => {
    try {
      const response = await fetch(staticFile("captions.json"));
      setCaptions(await response.json());
      continueRender(handle);
    } catch (e) {
      cancelRender(e);
    }
  }, [continueRender, cancelRender, handle]);

  useEffect(() => {
    fetchCaptions();
  }, [fetchCaptions]);

  const pages = useMemo(() => {
    if (!captions) {
      return [];
    }
    return createTikTokStyleCaptions({
      captions,
      combineTokensWithinMilliseconds: SWITCH_CAPTIONS_EVERY_MS,
    }).pages;
  }, [captions]);

  return (
    <AbsoluteFill name="Captions" style={{ backgroundColor: "#12101F" }}>
      <Interactive.Div
        name="Captions label"
        style={{
          position: "absolute",
          top: 100,
          left: 160,
          fontFamily: bodyFont,
          fontWeight: 600,
          fontSize: 44,
          letterSpacing: 6,
          textTransform: "uppercase",
          color: "#8A8FA3",
        }}
      >
        TikTok-style captions
      </Interactive.Div>
      {pages.map((page, index) => {
        const nextPage = pages[index + 1] ?? null;
        const startFrame = Math.round((page.startMs / 1000) * fps);
        // Keep each page on screen until the next one starts (or until its last word ends).
        const endFrame = Math.round(
          ((nextPage ? nextPage.startMs : page.startMs + page.durationMs) / 1000) * fps,
        );
        const durationInFrames = endFrame - startFrame;
        if (durationInFrames <= 0) {
          return null;
        }
        return (
          <Sequence
            key={index}
            name={`Caption page ${index + 1}`}
            from={startFrame}
            durationInFrames={durationInFrames}
          >
            <CaptionPage page={page} highlightColor={accentColor} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
