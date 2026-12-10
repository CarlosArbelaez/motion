import { loadFont as loadDisplay } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadBody } from "@remotion/google-fonts/Inter";

export const { fontFamily: displayFont } = loadDisplay("normal", {
  weights: ["500", "700"],
  subsets: ["latin"],
});

export const { fontFamily: bodyFont } = loadBody("normal", {
  weights: ["400", "600"],
  subsets: ["latin"],
});
