import React from "react";
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTransitStore } from "@/store/useTransitStore";
import { AlertTriangle, Info, ShieldAlert, RefreshCw } from "lucide-react-native";
import { api, type ServiceAlert } from "@/lib/api";
import { theme } from "@/lib/theme";
import { ScreenContainer } from "@/components/SharedComponents";

export default function AlertsScreen() {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const textColor = isDarkMode ? theme.colors.text.dark : theme.colors.text.light;
  const mutedColor = isDarkMode ? theme.colors.text.mutedDark : theme.colors.text.mutedLight;
  const bgCard = isDarkMode ? theme.colors.card.dark : theme.colors.card.light;
  const borderCol = isDarkMode ? theme.colors.border.dark : theme.colors.border.light;

  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ["service-alerts"],
    queryFn: () => api.getAlerts(),
    refetchInterval: 30_000,
  });

  const alerts = data?.alerts ?? [];

  const getSeverityStyle = (severity: ServiceAlert["severity"]) => {
    switch (severity) {
      case "critical":
        return {
          border: `border-red-500/30 ${isDarkMode ? "bg-red-950/20" : "bg-red-50"}`,
          icon: <ShieldAlert size={20} color={theme.colors.disruptionRed} />,
          titleText: "text-red-500",
          color: theme.colors.disruptionRed,
        };
      case "warning":
        return {
          border: `border-amber-500/30 ${isDarkMode ? "bg-amber-950/20" : "bg-amber-50"}`,
          icon: <AlertTriangle size={20} color={theme.colors.staleAmber} />,
          titleText: "text-amber-500",
          color: theme.colors.staleAmber,
        };
      default:
        return {
          border: `border-blue-500/30 ${isDarkMode ? "bg-blue-950/20" : "bg-blue-50"}`,
          icon: <Info size={20} color={theme.colors.acBlue} />,
          titleText: "text-blue-500",
          color: theme.colors.acBlue,
        };
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const style = getSeverityStyle(item.severity);
    const title = item.title?.en ?? "Alert";
    const desc = item.description?.en ?? "";
    
    // Check fields returned from the updated backend
    const isVerified = item.verification_state === "verified";
    const isDemo = item.demo_live_status === "demo";

    return (
      <View style={[styles.alertCard, { backgroundColor: bgCard, borderColor: borderCol }]}>
        <View style={styles.cardHeader}>
          <View style={styles.iconContainer}>{style.icon}</View>
          <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: theme.spacing.sm, flexWrap: "wrap" }}>
              <Text style={[styles.alertTitle, { color: style.color }]}>{title}</Text>
              
              <View style={[styles.badgeStyle, { backgroundColor: isVerified ? "rgba(34, 197, 94, 0.15)" : "rgba(168, 85, 247, 0.15)" }]}>
                <Text style={[styles.badgeText, { color: isVerified ? theme.colors.liveGreen : theme.colors.demoPurple }]}>
                  {isVerified ? "Verified Official" : "Demo Mode"}
                </Text>
              </View>
            </View>

            <Text style={[styles.alertDesc, { color: textColor }]}>{desc}</Text>
            
            <Text style={[styles.metaText, { color: mutedColor }]}>
              Source: {item.source || "Unknown"} · Severity: {item.severity.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <ScreenContainer edges={["top", "bottom"]}>
      <View style={[styles.header, { borderBottomColor: borderCol }]}>
        <Text style={[styles.title, { color: textColor }]}>Service Disruptions</Text>
        <Pressable onPress={() => refetch()} style={styles.refreshBtn}>
          {isRefetching ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : (
            <RefreshCw size={18} color={theme.colors.primary} />
          )}
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.center as any}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText as any, { color: mutedColor }]}>Loading service alerts...</Text>
        </View>
      ) : isError ? (
        <View style={styles.center as any}>
          <AlertTriangle size={48} color={theme.colors.disruptionRed} />
          <Text style={[styles.loadingText as any, { color: textColor, fontWeight: "700" }]}>Unable to load alerts</Text>
          <Text style={{ color: mutedColor, fontSize: 13, textAlign: "center", marginTop: 4 }}>
            Check your network connection and try again.
          </Text>
        </View>
      ) : alerts.length === 0 ? (
        <View style={styles.center as any}>
          <Info size={48} color={theme.colors.primary} />
          <Text style={[styles.loadingText as any, { color: textColor, fontWeight: "700" }]}>
            No verified service alerts are available.
          </Text>
          <Text style={{ color: mutedColor, fontSize: 13, textAlign: "center", marginTop: 4 }}>
            All tricity transit services are operating normally.
          </Text>
        </View>
      ) : (
        <FlatList
          data={alerts}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent as any}
          showsVerticalScrollIndicator={false}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "900",
  },
  refreshBtn: {
    padding: theme.spacing.sm,
  },
  listContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl * 2,
  },
  alertCard: {
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  iconContainer: {
    marginTop: 2,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  alertDesc: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 6,
  },
  metaText: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: theme.spacing.md,
  },
  badgeStyle: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: "900",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.xl,
  },
  loadingText: {
    fontSize: 15,
    marginTop: theme.spacing.md,
  },
});
