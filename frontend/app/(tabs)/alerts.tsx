import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTransitStore } from "@/store/useTransitStore";
import { AlertTriangle } from "lucide-react-native";

export default function AlertsScreen() {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const textColor = isDarkMode ? "text-white" : "text-gray-900";
  const bgCard = isDarkMode ? "bg-slate-800" : "bg-white";

  return (
    <View style={[styles.container, isDarkMode ? styles.darkBg : styles.lightBg]} className="p-4 flex-1">
      <Text className={`text-lg font-bold mb-3 ${textColor}`}>Disruptions & Service Status</Text>

      <View className={`p-4 rounded-xl flex-row items-start ${bgCard} border border-amber-500/30 bg-amber-500/10 mb-3`}>
        <AlertTriangle size={20} color="#f59e0b" className="mt-0.5" />
        <View className="ml-3 flex-1">
          <Text className="text-amber-500 font-bold text-sm">Route 206 Construction Diversion</Text>
          <Text className={`text-xs mt-1 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
            Route 206 is temporarily diverted near Landran Chowk due to ongoing flyover construction. Expected delays: 10-15 mins.
          </Text>
        </View>
      </View>

      <Text className={`text-sm text-center mt-6 ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
        All other services are operating normally.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  darkBg: { backgroundColor: "#0f172a" },
  lightBg: { backgroundColor: "#f8fafc" },
});
