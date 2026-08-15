export const theme = {
  colors: {
    // Mode-specific backgrounds
    background: {
      dark: "#0f172a", // Charcoal slate
      light: "#faf9f6", // Warm white
    },
    card: {
      dark: "#1e293b", // Slate 800
      light: "#ffffff", // Pure white
    },
    text: {
      dark: "#f8fafc", // White/slate-50
      light: "#1e293b", // Dark charcoal
      mutedDark: "#94a3b8", // Muted grey
      mutedLight: "#64748b", // Muted grey
    },
    border: {
      dark: "#334155",
      light: "#e2e8f0",
    },
    // Badges & Actions
    primary: "#f59e0b", // Amber/yellow-500
    primaryHover: "#d97706",
    acBlue: "#3b82f6", // Blue for AC
    liveGreen: "#22c55e", // Green for Live Status
    staleAmber: "#f59e0b", // Amber for Stale/Delayed
    disruptionRed: "#ef4444", // Red for Disruptions
    demoPurple: "#a855f7", // Purple for Demo
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
  },
  borderRadius: {
    sm: 6,
    md: 10,
    lg: 16,
    xl: 24,
    full: 9999,
  },
  shadows: {
    sm: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    md: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 3,
    },
  },
  touchTarget: {
    minHeight: 44,
  },
};
