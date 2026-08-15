import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useTransitStore } from "@/store/useTransitStore";
import { Map, ArrowRight } from "lucide-react-native";
import { useRouter } from "expo-router";

export default function TripsScreen() {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const router = useRouter();
  const textColor = isDarkMode ? "text-white" : "text-gray-900";
  const bgCard = isDarkMode ? "bg-slate-800" : "bg-white";

  return (
    <View style={[styles.container, isDarkMode ? styles.darkBg : styles.lightBg]} className="p-4 flex-1">
      <Text className={`text-lg font-bold mb-3 ${textColor}`}>Saved & Recent Journeys</Text>
      
      <Pressable 
        onPress={() => router.push("/trip-planner")}
        className={`p-4 rounded-xl flex-row items-center justify-between mb-4 ${bgCard} border border-slate-700`}
      >
        <View className="flex-row items-center">
          <Map size={24} color="#f59e0b" />
          <View className="ml-3">
            <Text className={`font-semibold ${textColor}`}>Plan a Journey</Text>
            <Text className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>Find best options and connections</Text>
          </View>
        </View>
        <ArrowRight size={18} color="#f59e0b" />
      </Pressable>

      <Text className={`text-sm text-center mt-6 ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
        Your saved and recent trips will appear here.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  darkBg: { backgroundColor: "#0f172a" },
  lightBg: { backgroundColor: "#f8fafc" },
});
