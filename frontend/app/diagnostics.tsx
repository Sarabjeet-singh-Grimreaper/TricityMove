import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, RefreshCw, CheckCircle, XCircle, AlertTriangle, Cpu } from "lucide-react-native";
import { api, API_URL, WS_URL, isLocalhostNetworkConfigInvalid } from "@/lib/api";
import { useTransitStore } from "@/store/useTransitStore";
import { useLiveBuses } from "@/hooks/useLiveBuses";
import { theme } from "@/lib/theme";
import { ScreenContainer } from "@/components/SharedComponents";

export default function DiagnosticsScreen() {
  const router = useRouter();
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  
  const textColor = isDarkMode ? theme.colors.text.dark : theme.colors.text.light;
  const mutedText = isDarkMode ? theme.colors.text.mutedDark : theme.colors.text.mutedLight;
  const bgCard = isDarkMode ? theme.colors.card.dark : theme.colors.card.light;
  const borderCol = isDarkMode ? theme.colors.border.dark : theme.colors.border.light;

  const [lastRequestTime, setLastRequestTime] = useState<string | null>(null);
  const [lastRequestError, setLastRequestError] = useState<string | null>(null);

  // Health Query
  const healthQuery = useQuery({
    queryKey: ["api-health-diagnostics"],
    queryFn: async () => {
      try {
        const data = await api.getHealth();
        setLastRequestTime(new Date().toLocaleTimeString());
        setLastRequestError(null);
        return data;
      } catch (err: any) {
        setLastRequestError(err.message || String(err));
        throw err;
      }
    },
    refetchInterval: 10_000,
  });

  // Track live WS updates for Route 1 (sample)
  const { connectionState, smoothedBuses } = useLiveBuses(1);

  return (
    <ScreenContainer edges={["top", "bottom"]}>
      <View style={[styles.header, { borderBottomColor: borderCol }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={textColor} />
        </Pressable>
        <Text style={[styles.title, { color: textColor }]}>Developer Diagnostics</Text>
        <Pressable onPress={() => healthQuery.refetch()} style={styles.refreshBtn}>
          {healthQuery.isFetching ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : (
            <RefreshCw size={18} color={theme.colors.primary} />
          )}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Network config check */}
        <View style={[styles.card, { backgroundColor: bgCard, borderColor: borderCol }]}>
          <Text style={[styles.cardTitle, { color: textColor }]}>Network Configuration</Text>
          
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: mutedText }]}>API URL</Text>
            <Text style={[styles.infoValue, { color: textColor }]}>{API_URL}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: mutedText }]}>WebSocket URL</Text>
            <Text style={[styles.infoValue, { color: textColor }]}>{WS_URL}</Text>
          </View>

          {isLocalhostNetworkConfigInvalid ? (
            <View style={styles.errorBanner}>
              <AlertTriangle size={18} color={theme.colors.disruptionRed} />
              <Text style={styles.errorBannerText}>
                Localhost detected on physical device. Configure EXPO_PUBLIC_API_URL with your computer's LAN IP address.
              </Text>
            </View>
          ) : (
            <View style={styles.successBanner}>
              <CheckCircle size={18} color={theme.colors.liveGreen} />
              <Text style={styles.successBannerText}>Network path verified (not localhost on native)</Text>
            </View>
          )}
        </View>

        {/* Backend health status */}
        <View style={[styles.card, { backgroundColor: bgCard, borderColor: borderCol }]}>
          <Text style={[styles.cardTitle, { color: textColor }]}>Backend Health Checks</Text>
          
          {healthQuery.isLoading ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : healthQuery.isError ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <XCircle size={20} color={theme.colors.disruptionRed} />
              <Text style={{ color: theme.colors.disruptionRed, fontWeight: "bold" }}>Unreachable</Text>
            </View>
          ) : (
            <>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: mutedText }]}>Status</Text>
                <Text style={[styles.infoValue, { color: healthQuery.data?.status === "healthy" ? theme.colors.liveGreen : theme.colors.staleAmber, fontWeight: "bold" }]}>
                  {healthQuery.data?.status}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: mutedText }]}>Version</Text>
                <Text style={[styles.infoValue, { color: textColor }]}>{healthQuery.data?.version}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: mutedText }]}>Environment</Text>
                <Text style={[styles.infoValue, { color: textColor }]}>{healthQuery.data?.environment}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: mutedText }]}>Data Mode</Text>
                <Text style={[styles.infoValue, { color: theme.colors.primary, fontWeight: "bold" }]}>
                  {healthQuery.data?.data_mode}
                </Text>
              </View>
              
              <View style={[styles.divider, { backgroundColor: borderCol }]} />
              
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: mutedText }]}>Database</Text>
                <Text style={[styles.infoValue, { color: healthQuery.data?.services?.database === "connected" ? theme.colors.liveGreen : theme.colors.disruptionRed }]}>
                  {healthQuery.data?.services?.database}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: mutedText }]}>Redis Cache</Text>
                <Text style={[styles.infoValue, { color: healthQuery.data?.services?.redis === "connected" ? theme.colors.liveGreen : theme.colors.disruptionRed }]}>
                  {healthQuery.data?.services?.redis}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: mutedText }]}>GPS Feed State</Text>
                <Text style={[styles.infoValue, { color: textColor }]}>{healthQuery.data?.gps_feed}</Text>
              </View>
            </>
          )}
        </View>

        {/* Real-time Websocket Connection info */}
        <View style={[styles.card, { backgroundColor: bgCard, borderColor: borderCol }]}>
          <Text style={[styles.cardTitle, { color: textColor }]}>WebSocket Diagnostics</Text>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: mutedText }]}>WS Connection State</Text>
            <Text style={[styles.infoValue, { color: connectionState === "connected" ? theme.colors.liveGreen : theme.colors.staleAmber, fontWeight: "bold" }]}>
              {connectionState.toUpperCase()}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: mutedText }]}>Live Vehicles tracked</Text>
            <Text style={[styles.infoValue, { color: textColor }]}>{smoothedBuses.length}</Text>
          </View>
        </View>

        {/* Telemetry Logs */}
        <View style={[styles.card, { backgroundColor: bgCard, borderColor: borderCol }]}>
          <Text style={[styles.cardTitle, { color: textColor }]}>HTTP Telemetry Logs</Text>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: mutedText }]}>Last Successful Request</Text>
            <Text style={[styles.infoValue, { color: textColor }]}>{lastRequestTime ?? "None yet"}</Text>
          </View>
          {lastRequestError && (
            <View style={styles.errorLogBox}>
              <Text style={styles.errorLogLabel}>Last Error:</Text>
              <Text style={styles.errorLogText}>{lastRequestError}</Text>
            </View>
          )}
        </View>
      </ScrollView>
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
  backBtn: {
    padding: theme.spacing.sm,
  },
  title: {
    fontSize: 16,
    fontWeight: "900",
  },
  refreshBtn: {
    padding: theme.spacing.sm,
  },
  container: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.xl * 2,
  },
  card: {
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "800",
    marginBottom: theme.spacing.md,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  infoLabel: {
    fontSize: 13,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: "600",
  },
  divider: {
    height: 1,
    marginVertical: theme.spacing.sm,
  },
  errorBanner: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.25)",
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    flexDirection: "row",
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    alignItems: "center",
  },
  errorBannerText: {
    color: theme.colors.disruptionRed,
    fontSize: 11,
    fontWeight: "700",
    flex: 1,
    lineHeight: 14,
  },
  successBanner: {
    backgroundColor: "rgba(34, 197, 94, 0.1)",
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    flexDirection: "row",
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    alignItems: "center",
  },
  successBannerText: {
    color: theme.colors.liveGreen,
    fontSize: 12,
    fontWeight: "700",
  },
  errorLogBox: {
    backgroundColor: "rgba(239, 68, 68, 0.05)",
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginTop: theme.spacing.md,
  },
  errorLogLabel: {
    color: theme.colors.disruptionRed,
    fontWeight: "bold",
    fontSize: 12,
  },
  errorLogText: {
    color: "#ef4444",
    fontSize: 11,
    marginTop: 4,
    lineHeight: 14,
  },
});
