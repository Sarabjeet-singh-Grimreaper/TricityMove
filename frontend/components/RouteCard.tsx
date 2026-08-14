import React from "react";
import { View, Text, Pressable } from "react-native";
import { Bus, ChevronRight } from "lucide-react-native";
import type { Route } from "@/lib/api";

interface RouteCardProps {
  route: Route;
  liveBusCount?: number;
  onPress?: () => void;
  darkMode?: boolean;
}

export function RouteCard({
  route,
  liveBusCount = 0,
  onPress,
  darkMode = true,
}: RouteCardProps) {
  const bg = darkMode ? "bg-surface-card" : "bg-white";
  const textColor = darkMode ? "text-white" : "text-gray-900";
  const subColor = darkMode ? "text-gray-400" : "text-gray-500";

  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center p-4 rounded-xl mb-2 border border-surface-border ${bg}`}
    >
      <View className="w-12 h-12 rounded-xl bg-brand-600 items-center justify-center mr-3">
        <Text className="text-white font-bold text-lg">{route.route_number}</Text>
      </View>
      <View className="flex-1">
        <Text className={`font-semibold text-base ${textColor}`} numberOfLines={2}>
          {route.route_name}
        </Text>
        <View className="flex-row items-center mt-1">
          <Text className={`text-sm ${subColor}`}>₹{route.fare}</Text>
          {liveBusCount > 0 && (
            <View className="flex-row items-center ml-3">
              <Bus size={14} color="#22c55e" />
              <Text className="text-green-400 text-sm ml-1">
                {liveBusCount} live
              </Text>
            </View>
          )}
        </View>
      </View>
      <ChevronRight size={20} color="#64748b" />
    </Pressable>
  );
}
