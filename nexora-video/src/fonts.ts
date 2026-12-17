import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Sora (SIL Open Font License), variable weight 100–800, bundled locally so
// renders never depend on network access.
export const display = "Sora";

loadFont({
  family: display,
  url: staticFile("fonts/Sora-latin.woff2"),
  weight: "100 800",
  format: "woff2",
});
