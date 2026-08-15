import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useTransitStore } from "@/store/useTransitStore";
import { Globe, Accessibility, Eye, HelpCircle, Sun, Moon } from "lucide-react-native";

export default function ProfileScreen() {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const toggleDarkMode = useTransitStore((s) => s.toggleDarkMode);
  const textColor = isDarkMode ? "text-white" : "text-gray-900";
  const bgCard = isDarkMode ? "bg-slate-800" : "bg-white";

  return (
    <View style={[styles.container, isDarkMode ? styles.darkBg : styles.lightBg]} className="p-4 flex-1">
      <Text className={`text-lg font-bold mb-3 ${textColor}`}>Settings & Preferences</Text>

      {/* Dark Mode toggle */}
      <Pressable 
        onPress={toggleDarkMode}
        className={`p-4 rounded-xl flex-row items-center justify-between mb-3 ${bgCard} border border-slate-700`}
      >
        <View className="flex-row items-center">
          {isDarkMode ? <Moon size={20} color="#f59e0b" /> : <Sun size={20} color="#f59e0b" />}
          <Text className={`font-semibold ml-3 ${textColor}`}>Theme</Text>
        </View>
        <Text className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
          {isDarkMode ? "Dark Theme" : "Light Theme"}
        </Text>
      </Pressable>

      {/* Language */}
      <View className={`p-4 rounded-xl flex-row items-center justify-between mb-3 ${bgCard} border border-slate-700`}>
        <View className="flex-row items-center">
          <Globe size={20} color="#f59e0b" />
          <Text className={`font-semibold ml-3 ${textColor}`}>Language</Text>
        </View>
        <Text className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>English (Hindi/Punjabi coming soon)</Text>
      </View>

      {/* Accessibility settings */}
      <View className={`p-4 rounded-xl flex-row items-center justify-between mb-3 ${bgCard} border border-slate-700`}>
        <View className="flex-row items-center">
          <Accessibility size={20} color="#f59e0b" />
          <Text className={`font-semibold ml-3 ${textColor}`}>Accessibility</Text>
        </View>
        <Text className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>Default size</Text>
      </View>

      {/* Help and FAQs */}
      <View className={`p-4 rounded-xl flex-row items-center justify-between mb-3 ${bgCard} border border-slate-700`}>
        <View className="flex-row items-center">
          <HelpCircle size={20} color="#f59e0b" />
          <Text className={`font-semibold ml-3 ${textColor}`}>Help & FAQs</Text>
        </View>
        <Text className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>FAQs & support center</Text>
      </View>

      <Text className={`text-xs text-center mt-6 ${isDarkMode ? "text-gray-500" : "text-gray-400"}`}>
        Tricity SmartBus v1.0.0 (Phase 1 Redesign)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  darkBg: { backgroundColor: "#0f172a" },
  lightBg: { backgroundColor: "#f8fafc" },
});
