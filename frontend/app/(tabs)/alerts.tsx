import React from "react";
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { useTransitStore } from "@/store/useTransitStore";
import { AlertTriangle, Info, ShieldAlert, RefreshCw } from "lucide-react-native";
import { api, type ServiceAlert } from "@/lib/api";

export default function AlertsScreen() {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const textColor = isDarkMode ? "text-white" : "text-gray-900";
  const mutedColor = isDarkMode ? "text-slate-400" : "text-gray-500";
  const bgCard = isDarkMode ? "bg-slate-800" : "bg-white";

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
          border: "border-red-500/30 bg-red-500/10",
          icon: <ShieldAlert size={20} color="#ef4444" />,
          titleText: "text-red-500",
        };
      case "warning":
        return {
          border: "border-amber-500/30 bg-amber-500/10",
          icon: <AlertTriangle size={20} color="#f59e0b" />,
          titleText: "text-amber-600 dark:text-amber-500",
        };
      default:
        return {
          border: "border-blue-500/30 bg-blue-500/10",
          icon: <Info size={20} color="#3b82f6" />,
          titleText: "text-blue-500",
        };
    }
  };

  const renderItem = ({ item }: { item: ServiceAlert }) => {
    const style = getSeverityStyle(item.severity);
    const title = item.title?.en ?? "Alert";
    const desc = item.description?.en ?? "";
    const isSimulated = item.source === "simulation" || item.status === "mocked" || !item.source;

    return (
      <View className={`p-4 rounded-xl border mb-3 flex-row items-start ${style.border} ${bgCard}`}>
        <View className="mt-0.5">{style.icon}</View>
        <View className="ml-3 flex-1">
          <View className="flex-row items-center flex-wrap">
            <Text className={`font-bold text-sm mr-2 ${style.titleText}`}>{title}</Text>
            {isSimulated ? (
              <View className="bg-purple-500/10 border border-purple-500/30 px-1.5 py-0.5 rounded">
                <Text className="text-purple-500 text-[10px] font-bold">Demo alert · not official</Text>
              </View>
            ) : (
              <View className="bg-green-500/10 border border-green-500/30 px-1.5 py-0.5 rounded">
                <Text className="text-green-500 text-[10px] font-bold">Official CTU</Text>
              </View>
            )}
          </View>
          <Text className={`text-xs mt-1.5 leading-relaxed ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
            {desc}
          </Text>
          <View className="flex-row items-center mt-2.5">
            <Text style={styles.metaText} className={mutedColor}>
              Source: {item.source || "Unknown"} • Severity: {item.severity.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView edges={["top", "bottom"]} style={[styles.container, isDarkMode ? styles.darkBg : styles.lightBg]} className="flex-1">
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-slate-700/20">
        <Text className={`text-lg font-bold ${textColor}`}>Disruptions & Service Status</Text>
        <Pressable onPress={() => refetch()} className="p-1">
          {isRefetching ? (
            <ActivityIndicator size="small" color="#f59e0b" />
          ) : (
            <RefreshCw size={18} color="#f59e0b" />
          )}
        </Pressable>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#f59e0b" />
          <Text className={`mt-2 text-sm ${mutedColor}`}>Loading service alerts...</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center p-6 text-center">
          <AlertTriangle size={48} color="#ef4444" />
          <Text className={`text-base font-bold mt-3 ${textColor}`}>Unable to load alerts</Text>
          <Text className={`text-sm text-center mt-1 mb-4 ${mutedColor}`}>
            Please check your network connection and try again.
          </Text>
          <Pressable onPress={() => refetch()} className="bg-brand-500 bg-amber-500 px-4 py-2 rounded-xl">
            <Text className="text-white font-bold text-sm">Retry</Text>
          </Pressable>
        </View>
      ) : alerts.length === 0 ? (
        <View className="flex-1 items-center justify-center p-6">
          <Info size={48} color="#f59e0b" />
          <Text className={`text-base font-bold mt-3 ${textColor}`}>No Active Disruptions</Text>
          <Text className={`text-sm text-center mt-1 ${mutedColor}`}>
            All tricity transit routes are currently operating normally.
          </Text>
        </View>
      ) : (
        <FlatList
          data={alerts}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  darkBg: { backgroundColor: "#0f172a" },
  lightBg: { backgroundColor: "#f8fafc" },
  metaText: { fontSize: 10, fontWeight: "500" },
});
