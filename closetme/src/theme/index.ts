import { colors } from "./colors";
import { motion, staggerDelay } from "./motion";
import { radii, retroShadow, spacing, touchTargets } from "./spacing";
import { typography } from "./typography";

export const theme = {
  colors,
  typography,
  spacing,
  radii,
  touchTargets,
  retroShadow,
  motion,
} as const;

export type Theme = typeof theme;
export {
  colors,
  motion,
  radii,
  retroShadow,
  spacing,
  staggerDelay,
  touchTargets,
  typography,
};
