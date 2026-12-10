# Remotion Skills Showcase

A 22-second test video (1920×1080, 30 fps, 665 frames) that exercises the Remotion agent skills and best practices.

| Scene | What it demonstrates |
| --- | --- |
| Intro | Zod schema + `zColor()` props, Google Fonts, inline `interpolate()` with `Easing.spring` / `Easing.bezier`, `perceptual-scale`, `<Solid>` with `waves()` + `vignette()` effects |
| Highlights | `@remotion/rough-notation`: `<Highlight>`, `<Box>`, `<Underline>` driven by frame progress |
| Chart | Data-driven, staggered bar chart from props |
| Captions | `@remotion/captions` TikTok-style pages from `public/captions.json`, loaded with `useDelayRender()`, active-word highlight |
| Outro | Accent-colored end card with fade out |

The scenes are joined with a `<TransitionSeries>` that uses a `fade()`, a light-leak overlay (`lightLeak()`), a `slide()` with `springTiming`, and a `wipe()`. The sound effects are on the cut points and use `<Audio>` from `@remotion/media`.
Each scene is also registered as a **connected composition** in the `SkillsShowcase-Scenes` folder, so it has its own timeline in Studio. All styles are inline `Interactive.*` elements, so you can edit them visually in Studio.
`calculateMetadata` derives the output file name from the `title` prop.

The sound effects in `public/sfx` are synthesized locally by `python3 scripts/make-sfx.py`.

## Commands

```bash
npm i
npm run dev                      # Remotion Studio
npx remotion render SkillsShowcase
```

The effects use WebGL2. `remotion.config.ts` sets `Config.setChromiumOpenGlRenderer("angle")`.
