import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, FlatList } from "react-native";
import { useTransitStore } from "@/store/useTransitStore";
import { Search, MapPin, Route, Bus } from "lucide-react-native";

export default function ExploreScreen() {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const [searchText, setSearchText] = useState("");
  const textColor = isDarkMode ? "text-white" : "text-gray-900";
  const bgCard = isDarkMode ? "bg-slate-800" : "bg-white";

  return (
    <View style={[styles.container, isDarkMode ? styles.darkBg : styles.lightBg]} className="p-4 flex-1">
      <View className={`flex-row items-center px-3 py-2 rounded-xl mb-4 ${isDarkMode ? "bg-slate-850" : "bg-gray-150"} border border-slate-700`}>
        <Search size={20} color="#f59e0b" />
        <TextInput
          placeholder="Search routes, stops or buses..."
          placeholderTextColor={isDarkMode ? "#94a3b8" : "#64748b"}
          style={[styles.input, { color: isDarkMode ? "#fff" : "#000" }]}
          value={searchText}
          onChangeText={setSearchText}
          className="ml-2 flex-1"
        />
      </View>
      <Text className={`text-lg font-bold mb-3 ${textColor}`}>Categories</Text>
      <View className="flex-row justify-between mb-4">
        <Pressable className={`flex-1 p-4 rounded-xl mr-2 items-center ${bgCard} border border-slate-700`}>
          <Route size={24} color="#f59e0b" />
          <Text className={`font-semibold mt-2 ${textColor}`}>Routes</Text>
        </Pressable>
        <Pressable className={`flex-1 p-4 rounded-xl mr-2 items-center ${bgCard} border border-slate-700`}>
          <MapPin size={24} color="#f59e0b" />
          <Text className={`font-semibold mt-2 ${textColor}`}>Stops</Text>
        </Pressable>
        <Pressable className={`flex-1 p-4 rounded-xl items-center ${bgCard} border border-slate-700`}>
          <Bus size={24} color="#f59e0b" />
          <Text className={`font-semibold mt-2 ${textColor}`}>Buses</Text>
        </Pressable>
      </View>
      <Text className={`text-sm text-center mt-6 ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
        Explore section: search tools coming in next phase.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  darkBg: { backgroundColor: "#0f172a" },
  lightBg: { backgroundColor: "#f8fafc" },
  input: { fontSize: 14, height: 40 },
});
