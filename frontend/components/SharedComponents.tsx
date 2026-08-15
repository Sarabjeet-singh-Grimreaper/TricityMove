import React from "react";
import { View, Text, Pressable, ActivityIndicator, StyleSheet, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme } from "@/lib/theme";
import { useTransitStore } from "@/store/useTransitStore";
import { ChevronRight } from "lucide-react-native";

interface ScreenContainerProps {
  children: React.ReactNode;
  edges?: ("top" | "bottom" | "left" | "right")[];
}

export function ScreenContainer({ children, edges = ["top", "bottom"] }: ScreenContainerProps) {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const insets = useSafeAreaInsets();

  const containerStyle = {
    flex: 1,
    backgroundColor: isDarkMode ? theme.colors.background.dark : theme.colors.background.light,
    paddingTop: edges.includes("top") ? insets.top : 0,
    paddingBottom: edges.includes("bottom") ? insets.bottom : 0,
  };

  return <View style={containerStyle}>{children}</View>;
}

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  rightElement?: React.ReactNode;
}

export function AppHeader({ title, subtitle, rightElement }: AppHeaderProps) {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const textColor = isDarkMode ? theme.colors.text.dark : theme.colors.text.light;
  const subColor = isDarkMode ? theme.colors.text.mutedDark : theme.colors.text.mutedLight;

  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.headerTitle, { color: textColor }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.headerSubtitle, { color: subColor }]}>{subtitle}</Text>
        ) : null}
      </View>
      {rightElement}
    </View>
  );
}

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export function PrimaryButton({ title, onPress, loading, disabled, icon }: PrimaryButtonProps) {
  const isPressed = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isPressed}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: isPressed
            ? "#cbd5e1"
            : pressed
            ? theme.colors.primaryHover
            : theme.colors.primary,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#fff" size="small" />
      ) : (
        <View style={styles.buttonContent}>
          {icon}
          <Text style={styles.buttonText}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

interface SecondaryButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
}

export function SecondaryButton({ title, onPress, disabled }: SecondaryButtonProps) {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const borderColor = isDarkMode ? theme.colors.border.dark : theme.colors.border.light;
  const textColor = isDarkMode ? theme.colors.text.dark : theme.colors.text.light;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.buttonSecondary,
        {
          borderColor: borderColor,
          backgroundColor: pressed
            ? isDarkMode
              ? "#1e293b"
              : "#f1f5f9"
            : "transparent",
        },
      ]}
    >
      <Text style={[styles.buttonSecondaryText, { color: textColor }]}>{title}</Text>
    </Pressable>
  );
}

interface StatusBadgeProps {
  type: "demo" | "live" | "scheduled" | "stale" | "disruption" | "ac" | "non_ac" | "unknown";
}

export function StatusBadge({ type }: StatusBadgeProps) {
  let badgeColor = "#64748b";
  let textColor = "#fff";
  let label = type.toUpperCase();

  switch (type) {
    case "demo":
      badgeColor = "rgba(168, 85, 247, 0.15)";
      textColor = theme.colors.demoPurple;
      label = "Demo mode · Simulated";
      break;
    case "live":
      badgeColor = "rgba(34, 197, 94, 0.15)";
      textColor = theme.colors.liveGreen;
      label = "Live GPS";
      break;
    case "scheduled":
      badgeColor = "rgba(100, 116, 139, 0.15)";
      textColor = "#94a3b8";
      label = "Scheduled";
      break;
    case "stale":
      badgeColor = "rgba(245, 158, 11, 0.15)";
      textColor = theme.colors.staleAmber;
      label = "Stale Updates";
      break;
    case "disruption":
      badgeColor = "rgba(239, 68, 68, 0.15)";
      textColor = theme.colors.disruptionRed;
      label = "Service Alert";
      break;
    case "ac":
      badgeColor = "rgba(59, 130, 246, 0.15)";
      textColor = theme.colors.acBlue;
      label = "AC";
      break;
    case "non_ac":
      badgeColor = "rgba(100, 116, 139, 0.15)";
      textColor = "#64748b";
      label = "Non-AC";
      break;
    case "unknown":
      badgeColor = "rgba(100, 116, 139, 0.1)";
      textColor = "#64748b";
      label = "Unknown";
      break;
  }

  return (
    <View style={[styles.badge, { backgroundColor: badgeColor }]}>
      <Text style={[styles.badgeText, { color: textColor }]}>{label}</Text>
    </View>
  );
}

interface FreshnessLabelProps {
  ageSeconds: number | null;
}

export function FreshnessLabel({ ageSeconds }: FreshnessLabelProps) {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const textMuted = isDarkMode ? theme.colors.text.mutedDark : theme.colors.text.mutedLight;

  if (ageSeconds === null || ageSeconds === undefined) {
    return <Text style={[styles.freshness, { color: textMuted }]}>Schedule time</Text>;
  }

  let label = "";
  if (ageSeconds < 60) {
    label = "Live · updated seconds ago";
  } else {
    const mins = Math.floor(ageSeconds / 60);
    label = `Live · updated ${mins} min${mins > 1 ? "s" : ""} ago`;
  }

  return (
    <Text
      style={[
        styles.freshness,
        { color: ageSeconds > 180 ? theme.colors.staleAmber : theme.colors.liveGreen },
      ]}
    >
      {label}
    </Text>
  );
}

interface FilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function FilterChip({ label, selected, onPress }: FilterChipProps) {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const borderCol = isDarkMode ? theme.colors.border.dark : theme.colors.border.light;
  const activeColor = theme.colors.primary;

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderColor: selected ? activeColor : borderCol,
          backgroundColor: selected ? `${activeColor}15` : "transparent",
        },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          {
            color: selected
              ? activeColor
              : isDarkMode
              ? theme.colors.text.dark
              : theme.colors.text.light,
            fontWeight: selected ? "bold" : "normal",
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function LoadingSkeleton() {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const bgCard = isDarkMode ? theme.colors.card.dark : theme.colors.card.light;
  const pulseColor = isDarkMode ? "#334155" : "#f1f5f9";

  return (
    <View style={{ gap: theme.spacing.md, paddingVertical: theme.spacing.md }}>
      {[1, 2, 3].map((i) => (
        <View
          key={i}
          style={[
            styles.skeletonCard as any,
            { backgroundColor: bgCard, borderColor: isDarkMode ? "#334155" : "#e2e8f0" },
          ]}
        >
          <View style={[styles.skeletonLine as any, { backgroundColor: pulseColor, width: "40%" } as any]} />
          <View style={[styles.skeletonLine as any, { backgroundColor: pulseColor, width: "80%" } as any]} />
          <View style={[styles.skeletonLine as any, { backgroundColor: pulseColor, width: "60%" } as any]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  button: {
    minHeight: theme.touchTarget.minHeight,
    borderRadius: theme.borderRadius.lg,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  buttonSecondary: {
    minHeight: theme.touchTarget.minHeight,
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  buttonSecondaryText: {
    fontWeight: "600",
    fontSize: 15,
  },
  badge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.sm,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "800",
  },
  freshness: {
    fontSize: 11,
    fontWeight: "600",
  },
  chip: {
    minHeight: 36,
    borderWidth: 1,
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.md,
    justifyContent: "center",
    alignItems: "center",
  },
  chipText: {
    fontSize: 13,
  },
  skeletonCard: {
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    gap: theme.spacing.sm,
  },
  skeletonLine: {
    height: 14,
    borderRadius: theme.borderRadius.sm,
  },
});
