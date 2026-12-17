import { colors } from "./colors";
import { radii, retroShadow, spacing, touchTargets } from "./spacing";
import { typography } from "./typography";

export const theme = {
  colors,
  typography,
  spacing,
  radii,
  touchTargets,
  retroShadow,
} as const;

export type Theme = typeof theme;
export { colors, radii, retroShadow, spacing, touchTargets, typography };

