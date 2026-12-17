export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
  huge: 56,
  screenPadding: 20,
} as const;

export const radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  card: 24,
  full: 999,
} as const;

export const touchTargets = {
  min: 48,
  button: 52,
  chip: 42,
} as const;

export const retroShadow = {
  soft: {
    shadowColor: "#2B2B2B",
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  button3D: {
    shadowColor: "#2B2B2B",
    shadowOffset: { width: 2, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
} as const;
